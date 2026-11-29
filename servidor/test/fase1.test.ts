// Pruebas de la fase 1: certificado, emparejamiento y CA-04 (sin emparejar no se lee ni se ejecuta nada).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { X509Certificate } from 'node:crypto';
import WebSocket from 'ws';
import forge from 'node-forge';
import type { FastifyInstance } from 'fastify';
import { prepararCertificados } from '../src/certificado.ts';
import { Datos } from '../src/datos.ts';
import { Emparejamiento, DURACION_MS, INTENTOS } from '../src/emparejamiento.ts';
import { crearApp, type OpcionesApp } from '../src/app.ts';
import { AyudanteFalso } from './ayudante-falso.ts';

const dir = mkdtempSync(join(tmpdir(), 'compas-'));
const IPS = ['127.0.0.1', '192.168.1.50'];
const DNS = ['localhost'];
let certs: ReturnType<typeof prepararCertificados>;
let datos: Datos;
let emp: Emparejamiento;
let tablet: FastifyInstance;
let pc: FastifyInstance;
let puerto = 0;
const sockets = new Map();

const HOST = () => `localhost:${puerto}`;
const ORIGEN = () => `https://${HOST()}`;
const cambia = () => ({ host: HOST(), origin: ORIGEN(), 'x-compas': '1', 'content-type': 'application/json' });

before(async () => {
  certs = prepararCertificados(dir, IPS, DNS);
  datos = new Datos(join(dir, 'compas.db'));
  emp = new Emparejamiento();
  const comun: Omit<OpcionesApp, 'hosts'> = {
    datos, emparejamiento: emp, sockets, ayudante: new AyudanteFalso(), abrirWeb: () => {}, autoridad: { pem: certs.autoridad, huella: certs.huella }, direcciones: () => [],
  };
  tablet = await crearApp({ ...comun, hosts: () => [HOST(), `192.168.1.50:${puerto}`] }, { tipo: 'tablet', https: { key: certs.clave, cert: certs.certificado } });
  await tablet.listen({ host: '127.0.0.1', port: 0 });
  puerto = (tablet.server.address() as { port: number }).port;
  pc = await crearApp({ ...comun, hosts: () => ['localhost:9999'] }, { tipo: 'pc' });
  await pc.ready();
});

after(async () => {
  await tablet.close();
  await pc.close();
  datos.cerrar();
  rmSync(dir, { recursive: true, force: true });
});

async function emparejar(nombre = 'Tablet de prueba'): Promise<string> {
  const { codigo } = emp.nuevo();
  const r = await tablet.inject({ method: 'POST', url: '/api/emparejar', headers: cambia(), payload: { codigo, nombre } });
  assert.equal(r.statusCode, 200, r.body);
  const setCookie = String(r.headers['set-cookie']);
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /Secure/);
  assert.match(setCookie, /SameSite=Strict/);
  return setCookie.split(';')[0]!;
}

// ---------- certificado ----------
test('el certificado del servidor lo firma la autoridad y cubre IPs y nombres', () => {
  const ca = new X509Certificate(certs.autoridad);
  const servidor = new X509Certificate(certs.certificado);
  assert.ok(servidor.verify(ca.publicKey));
  assert.ok(ca.ca);
  for (const ip of IPS) assert.ok(servidor.subjectAltName?.includes(`IP Address:${ip}`));
  assert.ok(servidor.subjectAltName?.includes('DNS:localhost'));
  assert.match(certs.huella, /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
});

// Chrome y Brave son más estrictos que Node: un PrintableString con «á» da ERR_SSL_SERVER_CERT_BAD_FORMAT.
function revisarCadenas(pem: string): void {
  const der = Buffer.from(pem.replace(/-----[^-]+-----|\s/g, ''), 'base64');
  const imprimible = /^[A-Za-z0-9 '()+,\-./:=?]*$/;
  const recorrer = (n: forge.asn1.Asn1): void => {
    if (Array.isArray(n.value)) { n.value.forEach(recorrer); return; }
    if (n.tagClass !== forge.asn1.Class.UNIVERSAL) return;
    if (n.type === forge.asn1.Type.PRINTABLESTRING) assert.match(n.value, imprimible, `PrintableString inválido: ${n.value}`);
    if (n.type === forge.asn1.Type.UTF8) new TextDecoder('utf-8', { fatal: true }).decode(Buffer.from(n.value, 'binary'));
  };
  recorrer(forge.asn1.fromDer(der.toString('binary')));
}

test('los certificados tienen un formato que aceptan Chrome y Brave', () => {
  for (const pem of certs.certificado.split(/(?<=-----END CERTIFICATE-----)/).filter(p => p.includes('BEGIN'))) revisarCadenas(pem);
  assert.equal(new X509Certificate(certs.autoridad).subject, 'CN=Compás autoridad local\nO=Compás');
});

test('si cambia la IP, se firma otro certificado con la misma autoridad', () => {
  const otro = prepararCertificados(dir, ['127.0.0.1', '10.0.0.7'], DNS);
  assert.equal(otro.regenerado, true);
  assert.equal(otro.huella, certs.huella);
  const igual = prepararCertificados(dir, ['127.0.0.1', '10.0.0.7'], DNS);
  assert.equal(igual.regenerado, false);
});

// ---------- código ----------
test('el código caduca a los 2 minutos', () => {
  let t = 0;
  const e = new Emparejamiento(() => t);
  const { codigo } = e.nuevo();
  t = DURACION_MS;
  assert.deepEqual(e.comprobar(codigo), { ok: false, motivo: 'caducado', quedan: 0 });
});

test('el código admite 5 intentos y después se anula', () => {
  const e = new Emparejamiento();
  const { codigo } = e.nuevo();
  const malo = codigo === '000000' ? '111111' : '000000';
  for (let i = 1; i < INTENTOS; i++) assert.equal(e.comprobar(malo).ok, false);
  assert.deepEqual(e.comprobar(malo), { ok: false, motivo: 'agotado', quedan: 0 });
  assert.deepEqual(e.comprobar(codigo), { ok: false, motivo: 'sin-codigo', quedan: 0 });
});

test('un código correcto solo sirve una vez', () => {
  const e = new Emparejamiento();
  const { codigo } = e.nuevo();
  assert.deepEqual(e.comprobar(codigo), { ok: true });
  assert.equal(e.comprobar(codigo).ok, false);
});

// ---------- CA-04 ----------
test('CA-04: sin emparejar, el estado dice que no y la conexión en tiempo real se rechaza', async () => {
  const r = await tablet.inject({ url: '/api/estado', headers: { host: HOST() } });
  assert.equal(r.json().emparejado, false);

  await assert.rejects(new Promise((ok, mal) => {
    const ws = new WebSocket(`wss://localhost:${puerto}/ws`, { ca: certs.autoridad, origin: ORIGEN() });
    ws.on('open', () => ok(null));
    ws.on('unexpected-response', (q, res) => { q.destroy(); mal(new Error(String(res.statusCode))); });
    ws.on('error', mal);
  }), /401/);
});

test('CA-04: un token inventado no vale', async () => {
  const r = await tablet.inject({ method: 'POST', url: '/api/salir', headers: { ...cambia(), cookie: 'compas=inventado' }, payload: {} });
  assert.equal(r.statusCode, 401);
});

test('se rechaza un Host desconocido (DNS rebinding)', async () => {
  const r = await tablet.inject({ url: '/api/estado', headers: { host: `atacante.example:${puerto}` } });
  assert.equal(r.statusCode, 421);
});

test('se rechazan peticiones de otra web o sin la cabecera de Compás', async () => {
  const { codigo } = emp.nuevo();
  const otraWeb = await tablet.inject({ method: 'POST', url: '/api/emparejar', headers: { ...cambia(), origin: 'https://malvada.example' }, payload: { codigo, nombre: 'x' } });
  assert.equal(otraWeb.statusCode, 403);
  const sinCabecera = await tablet.inject({ method: 'POST', url: '/api/emparejar', headers: { ...cambia(), 'x-compas': '' }, payload: { codigo, nombre: 'x' } });
  assert.equal(sinCabecera.statusCode, 403);
  // El código no se ha gastado en esos intentos.
  assert.equal(emp.estado().intentos, INTENTOS);
});

test('la tablet no puede pedir códigos ni ver dispositivos', async () => {
  const r1 = await tablet.inject({ method: 'POST', url: '/api/pc/codigo', headers: cambia(), payload: {} });
  const r2 = await tablet.inject({ url: '/api/pc/estado', headers: { host: HOST() } });
  assert.equal(r1.statusCode, 404);
  assert.equal(r2.statusCode, 404);
});

test('la ventana del PC solo responde desde el propio equipo', async () => {
  const fuera = await pc.inject({ url: '/api/pc/estado', headers: { host: 'localhost:9999' }, remoteAddress: '192.168.1.77' });
  assert.equal(fuera.statusCode, 403);
  const dentro = await pc.inject({ url: '/api/pc/estado', headers: { host: 'localhost:9999' }, remoteAddress: '127.0.0.1' });
  assert.equal(dentro.statusCode, 200);
  assert.equal(dentro.json().codigo.activo, true);
});

test('un código incorrecto informa de los intentos que quedan', async () => {
  const { codigo } = emp.nuevo();
  const malo = codigo === '000000' ? '111111' : '000000';
  const r = await tablet.inject({ method: 'POST', url: '/api/emparejar', headers: cambia(), payload: { codigo: malo, nombre: 'x' } });
  assert.equal(r.statusCode, 401);
  assert.match(r.json().error, /Te quedan 4 intentos/);
});

// ---------- emparejada ----------
test('emparejada: recibe el estado, conecta por WSS y revocar la desconecta', async () => {
  const galleta = await emparejar();
  const r = await tablet.inject({ url: '/api/estado', headers: { host: HOST(), cookie: galleta } });
  assert.equal(r.json().emparejado, true);
  assert.equal(r.json().dispositivo.nombre, 'Tablet de prueba');

  const ws = new WebSocket(`wss://localhost:${puerto}/ws`, { ca: certs.autoridad, origin: ORIGEN(), headers: { cookie: galleta } });
  const snapshot = await new Promise<{ type: string; listas: unknown[] }>((ok, mal) => {
    ws.on('open', () => ws.send(JSON.stringify({ type: 'hello', version: '0.1.0' })));
    ws.on('message', m => ok(JSON.parse(String(m))));
    ws.on('error', mal);
  });
  assert.equal(snapshot.type, 'snapshot');
  assert.equal(snapshot.listas.length, 1);

  const cerrado = new Promise<number>(ok => ws.on('close', codigo => ok(codigo)));
  const id = r.json().dispositivo.id;
  const borrar = await pc.inject({
    method: 'DELETE', url: `/api/pc/dispositivos/${id}`, remoteAddress: '127.0.0.1',
    headers: { host: 'localhost:9999', origin: 'http://localhost:9999', 'x-compas': '1' },
  });
  assert.equal(borrar.statusCode, 200);
  assert.equal(await cerrado, 4401);

  const despues = await tablet.inject({ url: '/api/estado', headers: { host: HOST(), cookie: galleta } });
  assert.equal(despues.json().emparejado, false);
});

test('WSS rechaza conexiones de otra web aunque tengan la galleta', async () => {
  const galleta = await emparejar('Otra');
  await assert.rejects(new Promise((ok, mal) => {
    const ws = new WebSocket(`wss://localhost:${puerto}/ws`, { ca: certs.autoridad, origin: 'https://malvada.example', headers: { cookie: galleta } });
    ws.on('open', () => ok(null));
    ws.on('unexpected-response', (q, res) => { q.destroy(); mal(new Error(String(res.statusCode))); });
    ws.on('error', mal);
  }), /403/);
});

test('el token se guarda como hash, nunca en claro', async () => {
  const galleta = await emparejar('Hash');
  const token = decodeURIComponent(galleta.split('=')[1]!);
  const filas = datos.db.prepare('SELECT token_hash FROM dispositivos').all() as { token_hash: string }[];
  assert.ok(filas.every(f => f.token_hash !== token && f.token_hash.length === 64));
});
