// Pruebas de la ficha 15 (Ajustes): el nombre del PC solo se da a la tablet emparejada (CA-47).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { hostname, tmpdir } from 'node:os';
import { join } from 'node:path';
import type { FastifyInstance } from 'fastify';
import { prepararCertificados } from '../src/certificado.ts';
import { Datos } from '../src/datos.ts';
import { Emparejamiento } from '../src/emparejamiento.ts';
import { crearApp, type OpcionesApp } from '../src/app.ts';
import { AyudanteFalso } from './ayudante-falso.ts';

const dir = mkdtempSync(join(tmpdir(), 'compas-ajustes-'));
const HOST = 'localhost:8443';
const ORIGEN = `https://${HOST}`;
const cambiaPC = () => ({ host: HOST, origin: `http://${HOST}`, 'x-compas': '1', 'content-type': 'application/json' });
const cambia = () => ({ host: HOST, origin: ORIGEN, 'x-compas': '1', 'content-type': 'application/json' });

let datos: Datos;
let emp: Emparejamiento;
let tablet: FastifyInstance;
let pc: FastifyInstance;

before(async () => {
  const certs = prepararCertificados(dir, ['127.0.0.1'], ['localhost']);
  datos = new Datos(join(dir, 'compas.db'));
  emp = new Emparejamiento();
  const comun: Omit<OpcionesApp, 'hosts'> = {
    datos, emparejamiento: emp, sockets: new Map(), ayudante: new AyudanteFalso(), abrirWeb: () => {},
    autoridad: { pem: certs.autoridad, huella: certs.huella }, direcciones: () => [],
  };
  tablet = await crearApp({ ...comun, hosts: () => [HOST] }, { tipo: 'tablet', https: { key: certs.clave, cert: certs.certificado } });
  await tablet.ready();
  pc = await crearApp({ ...comun, hosts: () => [HOST] }, { tipo: 'pc' });
  await pc.ready();
});

after(async () => {
  await tablet.close();
  await pc.close();
  datos.cerrar();
  rmSync(dir, { recursive: true, force: true });
});

async function emparejar(): Promise<string> {
  const { codigo } = emp.nuevo();
  const r = await tablet.inject({ method: 'POST', url: '/api/emparejar', headers: cambia(), payload: { codigo, nombre: 'Tablet de prueba' } });
  assert.equal(r.statusCode, 200, r.body);
  return String(r.headers['set-cookie']).split(';')[0]!;
}

test('sin emparejar, el estado no da el nombre del PC', async () => {
  const r = await tablet.inject({ url: '/api/estado', headers: { host: HOST } });
  assert.equal(r.statusCode, 200);
  assert.equal(r.json().emparejado, false);
  assert.equal('nombrePC' in r.json(), false);
});

test('emparejada, el estado da el nombre del PC', async () => {
  const galleta = await emparejar();
  const r = await tablet.inject({ url: '/api/estado', headers: { host: HOST, cookie: galleta } });
  assert.equal(r.json().emparejado, true);
  assert.equal(r.json().nombrePC, hostname());
});

test('la ventana del PC también da el nombre del equipo', async () => {
  const r = await pc.inject({ url: '/api/estado', headers: { host: HOST } });
  assert.equal(r.statusCode, 200);
  assert.equal(r.json().nombrePC, hostname());
});

// Ficha 12: «Toda edición solo desde el PC» (especificación §11).
test('con «Toda edición solo desde el PC», la tablet no puede guardar listas ni imágenes', async () => {
  const galleta = await emparejar();
  const conGalleta = { ...cambia(), cookie: galleta };
  const act = await pc.inject({ method: 'POST', url: '/api/pc/solo-edicion', headers: cambiaPC(), payload: { activo: true } });
  assert.equal(act.statusCode, 200, act.body);
  const est = await tablet.inject({ url: '/api/estado', headers: { host: HOST, cookie: galleta } });
  assert.equal(est.json().soloEdicionPC, true);
  const perfil = datos.leerPerfil();
  const put = await tablet.inject({ method: 'PUT', url: '/api/perfil', headers: conGalleta, payload: { revision: perfil.revision, listas: perfil.listas } });
  assert.equal(put.statusCode, 403);
  assert.match(put.json().error, /solo desde el PC/);
  const img = await tablet.inject({ method: 'POST', url: '/api/imagenes', headers: conGalleta, payload: { dataUrl: 'data:image/png;base64,AA==' } });
  assert.equal(img.statusCode, 403);
  // La ventana del PC sigue pudiendo guardar.
  const delPC = await pc.inject({ method: 'PUT', url: '/api/perfil', headers: cambiaPC(), payload: { revision: perfil.revision, listas: perfil.listas } });
  assert.equal(delPC.statusCode, 200, delPC.body);
  await pc.inject({ method: 'POST', url: '/api/pc/solo-edicion', headers: cambiaPC(), payload: { activo: false } });
  const otra = datos.leerPerfil();
  const put2 = await tablet.inject({ method: 'PUT', url: '/api/perfil', headers: conGalleta, payload: { revision: otra.revision, listas: otra.listas } });
  assert.equal(put2.statusCode, 200, put2.body);
});

test('la tablet no puede activar ni desactivar el bloqueo de edición', async () => {
  const galleta = await emparejar();
  const r = await tablet.inject({ method: 'POST', url: '/api/pc/solo-edicion', headers: { ...cambia(), cookie: galleta }, payload: { activo: false } });
  assert.notEqual(r.statusCode, 200);
});
