// Pruebas de la fase 4: exportar e importar (CA-09), aprobación en el PC (CA-11),
// copias de seguridad y reconexión (CA-07).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { strToU8, zipSync } from 'fflate';
import sharp from 'sharp';
import WebSocket from 'ws';
import { chromium, type Browser } from 'playwright';
import type { FastifyInstance } from 'fastify';
import { prepararCertificados } from '../src/certificado.ts';
import { Datos } from '../src/datos.ts';
import { Emparejamiento } from '../src/emparejamiento.ts';
import { crearApp, type OpcionesApp } from '../src/app.ts';
import { Copias } from '../src/copias.ts';
import { perfilDeFabrica } from '../src/perfil.ts';
import { AyudanteFalso } from './ayudante-falso.ts';

const dir = mkdtempSync(join(tmpdir(), 'compas-f4-'));
let datos: Datos;
let copias: Copias;
let tablet: FastifyInstance;
let pc: FastifyInstance;
let falso: AyudanteFalso;
let opciones: OpcionesApp;
let certs: ReturnType<typeof prepararCertificados>;
let puerto = 0;
let galleta = '';
let navegador: Browser;
const HOST = () => `localhost:${puerto}`;
const cab = () => ({ host: HOST(), origin: `https://${HOST()}`, 'x-compas': '1', 'content-type': 'application/json', cookie: galleta });
const cabPC = { host: 'localhost:9', origin: 'http://localhost:9', 'x-compas': '1', 'content-type': 'application/json' };

async function arrancarTablet() {
  tablet = await crearApp(opciones, { tipo: 'tablet', https: { key: certs.clave, cert: certs.certificado } });
  await tablet.listen({ host: '127.0.0.1', port: puerto });
  puerto = (tablet.server.address() as { port: number }).port;
}

before(async () => {
  certs = prepararCertificados(dir, ['127.0.0.1'], ['localhost']);
  datos = new Datos(join(dir, 'compas.db'));
  copias = new Copias(datos, dir);
  falso = new AyudanteFalso();
  const emp = new Emparejamiento();
  opciones = {
    datos, emparejamiento: emp, sockets: new Map(), ayudante: falso, abrirWeb: () => {}, copias,
    autoridad: { pem: certs.autoridad, huella: certs.huella }, direcciones: () => [], hosts: () => [HOST(), 'localhost:9'],
  };
  await arrancarTablet();
  pc = await crearApp({ ...opciones, hosts: () => ['localhost:9'] }, { tipo: 'pc' });
  await pc.ready();
  const { codigo } = emp.nuevo();
  const r = await tablet.inject({ method: 'POST', url: '/api/emparejar', headers: cab(), payload: { codigo, nombre: 'F4' } });
  galleta = String(r.headers['set-cookie']).split(';')[0]!;
  navegador = await chromium.launch();
});

after(async () => {
  await navegador?.close();
  await tablet.close();
  await pc.close();
  datos.cerrar();
  rmSync(dir, { recursive: true, force: true });
});

const leer = async () => (await tablet.inject({ url: '/api/perfil', headers: cab() })).json() as { revision: number; listas: Record<string, any>[] };
const guardar = (revision: number, listas: unknown) => tablet.inject({ method: 'PUT', url: '/api/perfil', headers: cab(), payload: { revision, listas } });
const importar = (zip: Uint8Array | Buffer) => tablet.inject({ method: 'POST', url: '/api/importar', headers: { ...cab(), 'content-type': 'application/zip' }, payload: Buffer.from(zip) });
const tecla = (id: string, label: string, extra: Record<string, unknown> = {}) => ({
  id, type: 'macro', label, textPos: 'bottom', color: '#262626', icon: null, image: null, confirm: 'none',
  macros: { tap: { onError: 'stop', steps: [{ id: `s_${id}`, type: 'shortcut', enabled: true, data: { mods: ['Ctrl'], key: 'C' } }] }, longPress: null }, ...extra,
});
const pulsar = (key: string) => new Promise<{ estado: string; error?: string }>((ok, mal) => {
  const ws = new WebSocket(`wss://localhost:${puerto}/ws`, { rejectUnauthorized: false, origin: `https://${HOST()}`, headers: { cookie: galleta } });
  ws.on('open', () => ws.send(JSON.stringify({ type: 'press', req: `p_${Math.random().toString(36).slice(2)}`, key, gesto: 'tap' })));
  ws.on('message', b => {
    const m = JSON.parse(String(b));
    if (m.type === 'run.status' && !['cola', 'ejecutando'].includes(m.estado)) { ws.close(); ok(m); }
  });
  ws.on('error', mal);
});

// ---------- CA-09 ----------
test('CA-09: exportar, borrar e importar recupera la lista y sus imágenes', async () => {
  const png = await sharp({ create: { width: 64, height: 64, channels: 3, background: '#6D28D9' } }).png().toBuffer();
  const img = (await tablet.inject({ method: 'POST', url: '/api/imagenes', headers: cab(), payload: { dataUrl: `data:image/png;base64,${png.toString('base64')}` } })).json().url;
  const { revision } = await leer();
  const juegos = { id: 'l_juegos', name: 'Juegos', color: '#6D28D9', cols: 5, rows: 3, pages: [{
    '0-0': tecla('k_foto', 'Con foto', { image: img }),
    '0-1': { ...tecla('k_carpeta', 'Carpeta'), type: 'folder', macros: { tap: { onError: 'stop', steps: [] }, longPress: null }, pages: [{ '0-1': tecla('k_dentro', 'Dentro') }] },
  }] };
  assert.equal((await guardar(revision, [perfilDeFabrica()[0], juegos])).statusCode, 200);

  const exp = await tablet.inject({ url: '/api/listas/l_juegos/exportar', headers: cab() });
  assert.equal(exp.statusCode, 200);
  assert.equal(exp.headers['content-type'], 'application/zip');
  assert.match(String(exp.headers['content-disposition']), /Comp%C3%A1s%20-%20Juegos\.zip/);

  // Borrar la lista
  const p = await leer();
  assert.equal((await guardar(p.revision, p.listas.filter(l => l.id !== 'l_juegos'))).statusCode, 200);

  const r = await importar(exp.rawPayload);
  assert.equal(r.statusCode, 200, r.body);
  assert.equal(r.json().nombre, 'Juegos');
  assert.equal(r.json().pendientes, 2);

  const despues = await leer();
  const nueva = despues.listas.find(l => l.name === 'Juegos')!;
  assert.ok(nueva && nueva.id !== 'l_juegos', 'la lista importada lleva ids nuevos');
  const k = Object.values(nueva.pages[0]).find((x: any) => x.label === 'Con foto') as any;
  assert.ok(k.image, 'la imagen vuelve');
  const bin = await tablet.inject({ url: k.image, headers: cab() });
  assert.equal(bin.statusCode, 200);
  const carpeta = Object.values(nueva.pages[0]).find((x: any) => x.type === 'folder') as any;
  assert.equal(Object.values(carpeta.pages[0] as object)[0].label, 'Dentro');
});

test('archivos dañados, ajenos o enormes se rechazan sin tocar nada', async () => {
  const antes = (await leer()).revision;
  assert.equal((await importar(Buffer.from('esto no es un zip'))).statusCode, 400);
  assert.equal((await importar(zipSync({ 'otra-cosa.txt': strToU8('hola') }))).statusCode, 400);
  assert.equal((await importar(zipSync({ 'compas-lista.json': strToU8('{"formato":1,"version":"x","lista":{"id":"l","name":"","color":"rojo"}}') }))).statusCode, 400);
  // Bomba: mucho contenido que comprime muy bien.
  const bomba = zipSync({ 'compas-lista.json': new Uint8Array(70 * 1024 * 1024) }, { level: 9 });
  assert.equal((await importar(bomba)).statusCode, 400);
  assert.equal((await leer()).revision, antes);
});

// ---------- CA-11 ----------
test('CA-11: una tecla importada no se ejecuta hasta aprobarla en el PC', async () => {
  const k = (await leer()).listas.find(l => l.name === 'Juegos')!;
  const id = (Object.values(k.pages[0]).find((x: any) => x.label === 'Con foto') as any).id;
  falso.limpiar();
  const r1 = await pulsar(id);
  assert.equal(r1.estado, 'rechazada');
  assert.match(r1.error!, /Apruébala en Compás del PC/);
  assert.equal(falso.acciones().length, 0);

  const pend = (await pc.inject({ url: '/api/pc/pendientes', headers: cabPC, remoteAddress: '127.0.0.1' })).json();
  assert.ok(pend.some((p: any) => p.id === id && p.pasos[0].tipo === 'shortcut'));
  const ap = await pc.inject({ method: 'POST', url: '/api/pc/aprobar', headers: cabPC, remoteAddress: '127.0.0.1', payload: { ids: [id] } });
  assert.equal(ap.json().aprobadas, 1);

  const r2 = await pulsar(id);
  assert.equal(r2.estado, 'ok');
  assert.ok(falso.acciones().includes('pulsar Ctrl c'));
});

test('la tablet no puede quitarse sola la marca de pendiente', async () => {
  const p = await leer();
  const lista = p.listas.find(l => l.name === 'Juegos')!;
  const carpeta = Object.values(lista.pages[0]).find((x: any) => x.type === 'folder') as any;
  const dentro = Object.values(carpeta.pages[0])[0] as any;
  assert.equal(dentro.pendiente, true);
  delete dentro.pendiente;
  const r = await guardar(p.revision, p.listas);
  assert.equal(r.statusCode, 403);
  assert.match(r.json().error, /solo se aprueban desde Compás del PC/);
});

test('aprobar desde el PC no está al alcance de la tablet', async () => {
  const r = await tablet.inject({ method: 'POST', url: '/api/pc/aprobar', headers: cab(), payload: { ids: 'todas' } });
  assert.equal(r.statusCode, 404);
  const fuera = await pc.inject({ method: 'POST', url: '/api/pc/aprobar', headers: cabPC, remoteAddress: '192.168.1.50', payload: { ids: 'todas' } });
  assert.equal(fuera.statusCode, 403);
});

// ---------- copias ----------
test('copia diaria una sola vez al día y se guardan las 7 últimas', () => {
  for (let d = 1; d <= 10; d++) {
    const dia = new Date(2026, 10, d, 9, 0, 0);
    assert.ok(copias.diariaSiFalta(dia));
    assert.equal(copias.diariaSiFalta(new Date(2026, 10, d, 18, 0, 0)), null);
  }
  const diarias = copias.lista().filter(c => c.motivo === 'diaria');
  assert.equal(diarias.length, 7);
  assert.ok(diarias[0]!.nombre.startsWith('compas-2026-11-10_'));
});

test('restaurar una copia recupera las listas, avisa a las tablets y guarda antes el estado actual', async () => {
  const hecha = (await pc.inject({ method: 'POST', url: '/api/pc/copias', headers: cabPC, remoteAddress: '127.0.0.1', payload: {} })).json();
  const antes = await leer();
  // Algo se estropea: se borran todas las listas menos una vacía.
  assert.equal((await guardar(antes.revision, perfilDeFabrica())).statusCode, 200);
  const r = await pc.inject({ method: 'POST', url: '/api/pc/copias/restaurar', headers: cabPC, remoteAddress: '127.0.0.1', payload: { nombre: hecha.nombre } });
  assert.equal(r.statusCode, 200, r.body);
  const despues = await leer();
  assert.ok(despues.revision > antes.revision + 1, 'la revisión sube para que las tablets recarguen');
  assert.deepEqual(despues.listas.map(l => l.name), antes.listas.map(l => l.name));
  assert.ok(copias.lista().some(c => c.motivo === 'antes-de-restaurar'));
  const mal = await pc.inject({ method: 'POST', url: '/api/pc/copias/restaurar', headers: cabPC, remoteAddress: '127.0.0.1', payload: { nombre: '../../compas.db' } });
  assert.equal(mal.statusCode, 400);
});

test('una copia dañada no se restaura y no se pisa nada', async () => {
  writeFileSync(join(copias.carpeta, 'compas-2026-01-01_000000-manual.db'), 'basura');
  const antes = await leer();
  const r = await pc.inject({ method: 'POST', url: '/api/pc/copias/restaurar', headers: cabPC, remoteAddress: '127.0.0.1', payload: { nombre: 'compas-2026-01-01_000000-manual.db' } });
  assert.equal(r.statusCode, 400);
  assert.equal((await leer()).revision, antes.revision);
  assert.ok(readdirSync(copias.carpeta).length > 0);
});

// ---------- navegador ----------
test('importar desde el panel muestra la lista con las teclas bloqueadas', { timeout: 60_000 }, async () => {
  const exp = await tablet.inject({ url: `/api/listas/${(await leer()).listas.find(l => l.name === 'Juegos')!.id}/exportar`, headers: cab() });
  const archivo = join(dir, 'juegos.zip');
  writeFileSync(archivo, exp.rawPayload);
  const ctx = await navegador.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1200, height: 780 } });
  const [n, v] = galleta.split('=') as [string, string];
  await ctx.addCookies([{ name: n, value: v, domain: 'localhost', path: '/', secure: true }]);
  const page = await ctx.newPage();
  const errores: string[] = [];
  page.on('pageerror', e => errores.push(e.message));
  await page.goto(`https://${HOST()}/panel.html`);
  await page.locator('.estado.ok').waitFor();
  const elegir = page.waitForEvent('filechooser');
  await page.locator('[data-act="importar-lista"]').click();
  await (await elegir).setFiles(archivo);
  await page.getByText(/quedan bloqueadas hasta que la apruebes/).waitFor({ timeout: 10_000 });
  await page.locator('.tecla .insignia.pendiente').first().waitFor();
  await page.locator('.tecla', { hasText: 'Con foto' }).click();
  await page.getByText(/Apruébala en Compás del PC/).first().waitFor();
  assert.deepEqual(errores, []);
  await ctx.close();
});

test('CA-07: tras un corte, el panel vuelve a «Conectado» en menos de 20 s', { timeout: 90_000 }, async () => {
  const ctx = await navegador.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1200, height: 780 } });
  const [n, v] = galleta.split('=') as [string, string];
  await ctx.addCookies([{ name: n, value: v, domain: 'localhost', path: '/', secure: true }]);
  const page = await ctx.newPage();
  await page.goto(`https://${HOST()}/panel.html`);
  await page.locator('.estado.ok').waitFor();
  // Corte largo: el panel llega a su espera máxima entre intentos (15 s).
  await tablet.close();
  await page.locator('.estado.error, .estado.aviso').first().waitFor();
  await new Promise(r => setTimeout(r, 25_000));
  const t0 = Date.now();
  await arrancarTablet();
  await page.locator('.estado.ok').waitFor({ timeout: 20_000 });
  const s = (Date.now() - t0) / 1000;
  assert.ok(s < 20, `tardó ${s} s`);
  await ctx.close();
});
