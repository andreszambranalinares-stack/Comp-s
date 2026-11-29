// Pruebas de la ficha 07 (iconos): Lucide con buscador, logos de Simple Icons, nombres antiguos,
// icono de un programa y validación en el servidor (CA-21 a CA-26).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import sharp from 'sharp';
import { chromium, type Browser, type Page } from 'playwright';
import type { FastifyInstance } from 'fastify';
import type { WebSocket as WS } from 'ws';
import { prepararCertificados } from '../src/certificado.ts';
import { Datos } from '../src/datos.ts';
import { Emparejamiento } from '../src/emparejamiento.ts';
import { crearApp, type OpcionesApp } from '../src/app.ts';
import { iconos } from '../src/iconos.ts';
import { AyudanteFalso } from './ayudante-falso.ts';

const dir = mkdtempSync(join(tmpdir(), 'compas-iconos-'));
let datos: Datos;
let tablet: FastifyInstance;
let pc: FastifyInstance;
let puerto = 0;
let puertoPC = 0;
let galleta = '';
let navegador: Browser;

const HOST = () => `localhost:${puerto}`;
const HOSTPC = () => `localhost:${puertoPC}`;
const cab = () => ({ host: HOST(), origin: `https://${HOST()}`, 'x-compas': '1', 'content-type': 'application/json', cookie: galleta });
const cabPC = () => ({ host: HOSTPC(), origin: `http://${HOSTPC()}`, 'x-compas': '1', 'content-type': 'application/json' });
const BASE = iconos().base;
const tecla = (id: string, extra: Record<string, unknown> = {}) => ({
  id, type: 'macro', label: '', textPos: 'bottom', color: '#262626', icon: null, image: null, confirm: 'none',
  macros: { tap: { onError: 'stop', steps: [] }, longPress: null }, ...extra,
});
type Perfil = { revision: number; listas: { pages: Record<string, Record<string, unknown>>[] }[] };
const leer = async () => (await tablet.inject({ url: '/api/perfil', headers: cab() })).json() as Perfil;
const guardar = async (pages: unknown[]) => {
  const { revision } = await leer();
  return tablet.inject({ method: 'PUT', url: '/api/perfil', headers: cab(), payload: { revision, listas: [{ id: 'l_i', name: 'Iconos', color: '#1D4ED8', cols: 5, rows: 3, pages }] } });
};
const espera = (ms: number) => new Promise(r => setTimeout(r, ms));

before(async () => {
  const certs = prepararCertificados(dir, ['127.0.0.1'], ['localhost']);
  datos = new Datos(join(dir, 'compas.db'));
  const emp = new Emparejamiento();
  const comun: Omit<OpcionesApp, 'hosts'> = {
    datos, emparejamiento: emp, sockets: new Map<string, Set<WS>>(), ayudante: new AyudanteFalso(), abrirWeb: () => {}, elegir: async () => 'C:\\Windows\\notepad.exe',
    autoridad: { pem: certs.autoridad, huella: certs.huella }, direcciones: () => [],
  };
  tablet = await crearApp({ ...comun, hosts: () => [HOST()] }, { tipo: 'tablet', https: { key: certs.clave, cert: certs.certificado } });
  await tablet.listen({ host: '127.0.0.1', port: 0 });
  puerto = (tablet.server.address() as { port: number }).port;
  pc = await crearApp({ ...comun, hosts: () => [HOSTPC()] }, { tipo: 'pc' });
  await pc.listen({ host: '127.0.0.1', port: 0 });
  puertoPC = (pc.server.address() as { port: number }).port;
  const { codigo } = emp.nuevo();
  const r = await tablet.inject({ method: 'POST', url: '/api/emparejar', headers: cab(), payload: { codigo, nombre: 'Iconos' } });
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

async function abrirPanel(): Promise<Page & { errores: string[]; fuera: string[] }> {
  const ctx = await navegador.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1200, height: 780 }, hasTouch: true });
  const [nombre, valor] = galleta.split('=') as [string, string];
  await ctx.addCookies([{ name: nombre, value: valor, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Strict' }]);
  const page = await ctx.newPage() as Page & { errores: string[]; fuera: string[] };
  page.errores = []; page.fuera = [];
  page.on('pageerror', e => page.errores.push(e.message));
  page.on('console', m => { if (m.type() === 'error') page.errores.push(m.text()); });
  // CA-25: nada sale de la red local. Cualquier petición a otro sitio se corta y se anota.
  await ctx.route(u => !u.href.startsWith(`https://${HOST()}/`), r => { page.fuera.push(r.request().url()); return r.abort(); });
  await page.goto(`https://${HOST()}/panel.html`);
  await page.locator('.estado.ok').waitFor({ timeout: 10_000 });
  return page;
}

// ---------- servidor ----------
test('CA-26: el servidor rechaza iconos que no existen o con caracteres raros', async () => {
  for (const icon of ['lucide:no-existe-este', 'lucide:../../package', 'marca:<b>', 'otro:mic', 'microfono', 'x'.repeat(90)]) {
    const r = await guardar([{ '0-0': tecla('k1', { icon }) }]);
    assert.equal(r.statusCode, 400, `debería rechazar ${icon}`);
  }
  for (const icon of ['lucide:mic', 'marca:spotify', 'mic', null]) {
    const r = await guardar([{ '0-0': tecla('k1', { icon }) }]);
    assert.equal(r.statusCode, 200, `debería aceptar ${icon}: ${r.body}`);
  }
});

test('los SVG y el índice se sirven sin emparejar, con caché para siempre y solo si existen', async () => {
  const svg = await tablet.inject({ url: `${BASE}/lucide/mic.svg`, headers: { host: HOST() } });
  assert.equal(svg.statusCode, 200);
  assert.equal(svg.headers['content-type'], 'image/svg+xml');
  assert.match(String(svg.headers['cache-control']), /immutable/);
  assert.equal((await tablet.inject({ url: `${BASE}/marcas/spotify.svg`, headers: { host: HOST() } })).statusCode, 200);
  for (const url of [`${BASE}/lucide/no-existe.svg`, '/iconos/v0-0/lucide/mic.svg', `${BASE}/lucide/..%2F..%2Fpackage.json`, `${BASE}/otros/mic.svg`, `${BASE}/lucide/MIC.svg`]) {
    assert.equal((await tablet.inject({ url, headers: { host: HOST() } })).statusCode, 404, url);
  }
  const ind = await fetch(`http://${HOSTPC()}${BASE}/indice.json`, { headers: { 'accept-encoding': 'gzip' } });
  assert.equal(ind.status, 200);
  assert.equal(ind.headers.get('content-encoding'), 'gzip');
  assert.ok(Number(ind.headers.get('content-length')) < 200_000, 'comprimido pesa poco');
  const j = await ind.json() as { lucide: unknown[]; marcas: [string, string, string, string][] };
  assert.ok(JSON.stringify(gunzipSync(iconos().gzip).length));
  assert.ok(j.lucide.length > 1500 && j.marcas.length > 3000);
  assert.deepEqual(j.marcas.find(m => m[0] === 'spotify')?.slice(1, 3), ['Spotify', '1ED760']);
});

test('CA-24: el icono de un .exe se guarda a 512 px y solo se pide desde el PC', { skip: process.platform !== 'win32', timeout: 30_000 }, async () => {
  const r = await pc.inject({ method: 'POST', url: '/api/pc/icono-programa', headers: cabPC(), remoteAddress: '127.0.0.1', payload: { ruta: 'C:\\Windows\\notepad.exe' } });
  assert.equal(r.statusCode, 200, r.body);
  const { url, pequeno } = r.json() as { url: string; pequeno: boolean };
  assert.equal(pequeno, false, 'notepad.exe trae icono de 256 px');
  const img = await pc.inject({ url, headers: { host: HOSTPC() }, remoteAddress: '127.0.0.1' });
  const m = await sharp(img.rawPayload).metadata();
  assert.deepEqual([m.format, m.width, m.height, m.hasAlpha], ['webp', 512, 512, true]);
  const mal = await pc.inject({ method: 'POST', url: '/api/pc/icono-programa', headers: cabPC(), remoteAddress: '127.0.0.1', payload: { ruta: 'C:\\no\\existe.exe' } });
  assert.equal(mal.statusCode, 422);
  assert.equal((await pc.inject({ method: 'POST', url: '/api/pc/icono-programa', headers: cabPC(), remoteAddress: '127.0.0.1', payload: { ruta: 'notepad' } })).statusCode, 400);
  assert.equal((await tablet.inject({ method: 'POST', url: '/api/pc/icono-programa', headers: cab(), payload: { ruta: 'C:\\Windows\\notepad.exe' } })).statusCode, 404);
});

// ---------- navegador ----------
test('CA-21: buscar «micro» o «mic» muestra el micrófono entre los 6 primeros en menos de 100 ms', { timeout: 60_000 }, async () => {
  assert.equal((await guardar([{}])).statusCode, 200);
  const page = await abrirPanel();
  await page.locator('[data-act="editar"]').click();
  await page.locator('[data-act="hueco"]').first().click();
  await page.locator('#ic-rejilla .icono-op').first().waitFor();
  for (const q of ['micro', 'mic', 'micrófono']) {
    const ms = await page.evaluate(q => {
      const i = document.querySelector('#ic-buscar') as HTMLInputElement, t = performance.now();
      i.value = q; i.dispatchEvent(new Event('input', { bubbles: true }));
      return performance.now() - t;
    }, q);
    const primeros = await page.locator('#ic-rejilla .icono-op').evaluateAll(b => b.slice(0, 6).map(x => (x as HTMLElement).dataset.v));
    assert.ok(primeros.includes('lucide:mic'), `«${q}»: ${primeros.join(', ')}`);
    assert.ok(ms < 100, `«${q}» tardó ${ms.toFixed(1)} ms`);
  }
  // Elegirlo y guardar.
  await page.locator('#ic-rejilla [data-v="lucide:mic"]').click();
  await page.locator('[data-act="ed-guardar"]').click();
  await page.getByText('Tecla creada.').waitFor();
  let p = await leer();
  for (let i = 0; i < 40 && !JSON.stringify(p).includes('lucide:mic'); i++) { await espera(100); p = await leer(); }
  assert.equal(Object.values(p.listas[0]!.pages[0]!)[0]!.icon, 'lucide:mic');
  assert.deepEqual(page.errores, []);
  assert.deepEqual(page.fuera, []);
  await page.context().close();
});

test('CA-22 y CA-25: el icono toma el color del texto de la tecla y todo se carga del PC', { timeout: 60_000 }, async () => {
  const colores = { k_claro: '#FFD84D', k_oscuro: '#1D4ED8', k_gris: '#808080' };
  assert.equal((await guardar([Object.fromEntries(Object.entries(colores).map(([id, color], i) => [`0-${i}`, tecla(id, { color, icon: 'lucide:volume-2' })]))])).statusCode, 200);
  const page = await abrirPanel();
  for (const id of Object.keys(colores)) {
    const ico = page.locator(`.hoja.actual .tecla[data-k="${id}"] span.ico`);
    await ico.waitFor();
    const [fondo, texto, mascara] = await ico.evaluate(e => [getComputedStyle(e).backgroundColor, getComputedStyle(e.parentElement!).color, getComputedStyle(e).maskImage]);
    assert.equal(fondo, texto, `${id}: el icono es del color del texto de la tecla`);
    assert.match(mascara, /\/lucide\/volume-2\.svg/);
  }
  assert.equal(await page.locator('.hoja.actual .tecla[data-k="k_claro"]').evaluate(e => getComputedStyle(e).color), 'rgb(0, 0, 0)');
  assert.equal(await page.locator('.hoja.actual .tecla[data-k="k_oscuro"]').evaluate(e => getComputedStyle(e).color), 'rgb(255, 255, 255)');
  // El SVG se ha descargado de verdad (si no, la máscara deja la tecla sin icono).
  const ok = await page.evaluate(u => fetch(u).then(r => r.ok), `${BASE}/lucide/volume-2.svg`);
  assert.ok(ok);
  assert.deepEqual(page.errores, []);
  assert.deepEqual(page.fuera, []);
  await page.context().close();
});

test('CA-23: las teclas con iconos de la 0.5 se ven con su equivalente y se guardan con el nombre nuevo', { timeout: 60_000 }, async () => {
  assert.equal((await guardar([{ '0-0': tecla('k_v', { icon: 'mic', label: 'Antigua' }), '0-1': tecla('k_c', { type: 'folder', icon: 'folder', pages: [{}] }) }])).statusCode, 200);
  const page = await abrirPanel();
  const mascara = await page.locator('.hoja.actual .tecla[data-k="k_v"] span.ico').evaluate(e => getComputedStyle(e).maskImage);
  assert.match(mascara, /\/lucide\/mic\.svg/);
  assert.match(await page.locator('.hoja.actual .tecla[data-k="k_c"] span.ico').evaluate(e => getComputedStyle(e).maskImage), /\/lucide\/folder\.svg/);
  await page.locator('[data-act="editar"]').click();
  await page.locator('.hoja.actual .tecla[data-k="k_v"]').click();
  await page.locator('#ic-rejilla [data-v="lucide:mic"][aria-pressed="true"]').waitFor();
  await page.locator('[data-act="ed-guardar"]').click();
  await page.getByText('Tecla guardada.').waitFor();
  let p = await leer();
  for (let i = 0; i < 40 && p.listas[0]!.pages[0]!['0-0']!.icon !== 'lucide:mic'; i++) { await espera(100); p = await leer(); }
  assert.equal(p.listas[0]!.pages[0]!['0-0']!.icon, 'lucide:mic');
  assert.equal(p.listas[0]!.pages[0]!['0-1']!.icon, 'folder', 'las que no se tocan siguen igual');
  assert.deepEqual(page.errores, []);
  await page.context().close();
});

test('un logo de marca se elige buscando y puede poner el color de la marca a la tecla', { timeout: 60_000 }, async () => {
  assert.equal((await guardar([{}])).statusCode, 200);
  const page = await abrirPanel();
  await page.locator('[data-act="editar"]').click();
  await page.locator('[data-act="hueco"]').first().click();
  await page.locator('[data-act="img-tab"][data-v="logos"]').click();
  await page.locator('#ic-buscar').fill('spoti');
  await page.locator('#ic-rejilla [data-v="marca:spotify"]').click();
  await page.getByText('Cada logo pertenece a su marca').waitFor();
  await page.locator('[data-act="color-marca"]').click();
  await page.locator('[data-act="ed-guardar"]').click();
  await page.getByText('Tecla creada.').waitFor();
  let p = await leer();
  for (let i = 0; i < 40 && !JSON.stringify(p).includes('marca:spotify'); i++) { await espera(100); p = await leer(); }
  const k = Object.values(p.listas[0]!.pages[0]!)[0]!;
  assert.deepEqual([k.icon, k.color], ['marca:spotify', '#1ED760']);
  const tk = page.locator('.hoja.actual .tecla[data-k]').first();
  assert.equal(await tk.evaluate(e => getComputedStyle(e).color), 'rgb(0, 0, 0)', 'sobre verde claro el logo va en negro');
  assert.deepEqual(page.errores, []);
  assert.deepEqual(page.fuera, []);
  await page.context().close();
});

test('en el PC, la pestaña «De un programa» pone el icono del .exe en la tecla', { skip: process.platform !== 'win32', timeout: 60_000 }, async () => {
  const ctx = await navegador.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const errores: string[] = [];
  page.on('pageerror', e => errores.push(e.message));
  await page.goto(`http://${HOSTPC()}/panel.html`);
  await page.locator('.estado.ok').waitFor();
  await page.locator('[data-act="editar"]').click();
  await page.locator('[data-act="hueco"]').first().click();
  await page.locator('[data-act="img-tab"][data-v="programa"]').click();
  // «Examinar…» usa el ayudante falso, que devuelve C:\Windows\notepad.exe.
  await page.locator('[data-act="prog-examinar"]').click();
  await page.getByText('Icono del programa puesto en la tecla.').waitFor({ timeout: 20_000 });
  assert.match(await page.locator('.tecla.muestra').evaluate(e => getComputedStyle(e).backgroundImage), /\/api\/imagenes\/[0-9a-f]{64}/);
  assert.deepEqual(errores, []);
  await ctx.close();
});
