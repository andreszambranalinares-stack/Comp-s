// Pruebas de la ficha 08 (abrir apps y elegir navegador): CA-27 a CA-33 y CA-04 para las rutas nuevas.
// Las apps y los navegadores son falsos: ninguna prueba abre nada en el PC.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';
import type { FastifyInstance } from 'fastify';
import { Motor, type Estado } from '../src/motor.ts';
import type { Paso } from '../src/pasos.ts';
import { argumentosWeb, type AppInicio, type FuenteApps, type Navegador } from '../src/apps.ts';
import { prepararCertificados } from '../src/certificado.ts';
import { Datos } from '../src/datos.ts';
import { Emparejamiento } from '../src/emparejamiento.ts';
import { crearApp } from '../src/app.ts';
import { AyudanteFalso } from './ayudante-falso.ts';

const SPOTIFY = 'SpotifyAB.SpotifyMusic_zpdnekdrzrea0!Spotify';
const CLAUDE = 'Claude_pzs8sxrjxfjjc!Claude';
const OPERA: Navegador = { clave: 'Opera GXStable', nombre: 'Opera GX Stable', exe: 'C:\\Users\\x\\AppData\\Local\\Programs\\Opera GX\\opera.exe' };
const BRAVE: Navegador = { clave: 'Brave', nombre: 'Brave', exe: 'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe' };

class AppsFalsas implements FuenteApps {
  datos: { apps: AppInicio[]; navegadores: Navegador[] } | null = null;
  lecturas = 0;
  lista() { return this.datos; }
  async leer() { this.lecturas++; }
  carpetaIconos() { return null; }
  iconos() { /* nada */ }
}
// 230 apps, como en el PC del usuario: Spotify y Claude entre otras que también contienen «spo».
function muchas(): AppInicio[] {
  const a: AppInicio[] = Array.from({ length: 227 }, (_, i) => ({ id: `App.Relleno_${i}!App`, nombre: `Aplicación ${i}` }));
  a.push({ id: 'App.Desporte!App', nombre: 'Deportes' }, { id: SPOTIFY, nombre: 'Spotify' }, { id: CLAUDE, nombre: 'Claude' });
  return a;
}

let n = 0;
const paso = (type: Paso['type'], data: Record<string, unknown>): Paso => ({ id: `a_${++n}`, type, enabled: true, data });

function banco(apps = new AppsFalsas()) {
  const ayudante = new AyudanteFalso();
  const estados: Estado[] = [];
  const webs: { url: string; con?: { exe: string; args: string[] } }[] = [];
  const motor = new Motor({ ayudante, apps, enviar: (_d, e) => estados.push(e), abrirWeb: (url, con) => webs.push({ url, con }) });
  const final = async (req: string) => {
    for (let i = 0; i < 500; i++) {
      const e = estados.find(x => x.req === req && !['cola', 'ejecutando'].includes(x.estado));
      if (e) return e;
      await new Promise(r => setTimeout(r, 5));
    }
    throw new Error(`sin estado final para ${req}`);
  };
  return { ayudante, estados, motor, final, webs, apps };
}

// ---------- motor ----------
test('CA-28: un paso «Abrir app» manda abrir-app con su id y nada más', async () => {
  const b = banco();
  b.apps.datos = { apps: muchas(), navegadores: [] };
  b.motor.pedir('t', 'r', null, [paso('app', { app: SPOTIFY, name: 'Spotify' })], 'stop');
  assert.equal((await b.final('r')).estado, 'ok');
  assert.deepEqual(b.ayudante.acciones(), [`abrir-app ${SPOTIFY}`, 'soltar']);
});

test('CA-29: una app que no está en la lista falla con aviso, tras leer la lista otra vez, y no se abre', async () => {
  const b = banco();
  b.apps.datos = { apps: muchas(), navegadores: [] };
  b.motor.pedir('t', 'r', null, [paso('app', { app: 'Inventada!App', name: 'X' })], 'stop');
  const e = await b.final('r');
  assert.equal(e.estado, 'fallo');
  assert.match(e.error!, /ya no está instalada/);
  assert.equal(b.apps.lecturas, 1);
  assert.ok(!b.ayudante.acciones().some(a => a.startsWith('abrir-app')));
});

// Ficha 11: «Atajo en una app».
test('CA-51: «Atajo en una app» manda el atajo a la ventana del programa aunque esté detrás', async () => {
  const b = banco();
  b.ayudante.ventanas.add('opera.exe');
  b.motor.pedir('t', 'r', null, [paso('appkey', { program: 'opera.exe', mods: ['Ctrl'], key: 'T', open: '' })], 'stop');
  assert.equal((await b.final('r')).estado, 'ok');
  const a = b.ayudante.acciones();
  assert.equal(a.length, 2);
  assert.match(a[0]!, /^atajo-en opera\.exe \S+ t$/i);
});

test('CA-52: sin ventana abierta, «Atajo en una app» abre la app elegida, espera su ventana y pulsa', async () => {
  const b = banco();
  b.apps.datos = { apps: muchas(), navegadores: [] };
  setTimeout(() => b.ayudante.ventanas.add('Spotify.exe'), 300);
  b.motor.pedir('t', 'r', null, [paso('appkey', { program: 'Spotify.exe', mods: [], key: 'Espacio', open: SPOTIFY })], 'stop');
  assert.equal((await b.final('r')).estado, 'ok');
  const a = b.ayudante.acciones();
  assert.equal(a[0], `abrir-app ${SPOTIFY}`);
  assert.match(a[1]!, /^atajo-en Spotify\.exe/);
});

test('sin ventana y sin app que abrir, «Atajo en una app» falla con aviso y no pulsa nada', async () => {
  const b = banco();
  b.motor.pedir('t', 'r', null, [paso('appkey', { program: 'opera.exe', mods: ['Ctrl'], key: 'T', open: '' })], 'stop');
  const e = await b.final('r');
  assert.equal(e.estado, 'fallo');
  assert.match(e.error!, /No hay ninguna ventana de opera\.exe/);
  assert.ok(!b.ayudante.acciones().some(x => x.startsWith('atajo-en')));
});

test('CA-31: una web se abre en el navegador elegido, con sus opciones y la dirección normalizada', async () => {
  const b = banco();
  b.apps.datos = { apps: [], navegadores: [OPERA, BRAVE] };
  b.motor.pedir('t', 'r', null, [paso('web', { url: 'https://ejemplo.com/a b', browser: 'Brave', mode: 'private' })], 'stop');
  assert.equal((await b.final('r')).estado, 'ok');
  assert.deepEqual(b.webs, [{ url: 'https://ejemplo.com/a b', con: { exe: BRAVE.exe, args: ['--incognito', 'https://ejemplo.com/a%20b'] } }]);
  assert.deepEqual(argumentosWeb(OPERA.exe, 'window', 'https://x.es'), ['--new-window', 'https://x.es/']);
  assert.deepEqual(argumentosWeb('C:\\raro\\otro.exe', 'private', 'https://x.es'), ['https://x.es/']);
});

test('CA-32: si el navegador elegido desaparece, el paso falla con aviso y no abre otro', async () => {
  const b = banco();
  b.apps.datos = { apps: [], navegadores: [BRAVE] };
  b.motor.pedir('t', 'r', null, [paso('web', { url: 'https://ejemplo.com', browser: 'Opera GXStable', mode: 'normal' })], 'stop');
  const e = await b.final('r');
  assert.equal(e.estado, 'fallo');
  assert.match(e.error!, /Opera GXStable ya no está en este PC/);
  assert.deepEqual(b.webs, []);
});

// ---------- API ----------
const dir = mkdtempSync(join(tmpdir(), 'compas-apps-'));
let datos: Datos;
let tablet: FastifyInstance;
let pc: FastifyInstance;
const apps = new AppsFalsas();
let puerto = 0;
let puertoPC = 0;
let galleta = '';
let navegador: Browser;
const HOST = () => `localhost:${puerto}`;
const HOSTPC = () => `127.0.0.1:${puertoPC}`;
const cab = () => ({ host: HOST(), origin: `https://${HOST()}`, 'x-compas': '1', 'content-type': 'application/json', cookie: galleta });
const lista = (pasos: Paso[]) => [{ id: 'l_a', name: 'Apps', color: '#1D4ED8', cols: 5, rows: 3, pages: [{ '0-0': {
  id: 'k_a', type: 'macro', label: 'A', textPos: 'bottom', color: '#262626', icon: null, image: null, confirm: 'none',
  macros: { tap: { onError: 'stop', steps: pasos }, longPress: null },
} }] }];
const guardar = async (pasos: Paso[]) => {
  const { revision } = (await tablet.inject({ url: '/api/perfil', headers: cab() })).json();
  return tablet.inject({ method: 'PUT', url: '/api/perfil', headers: cab(), payload: { revision, listas: lista(pasos) } });
};

before(async () => {
  const certs = prepararCertificados(dir, ['127.0.0.1'], ['localhost']);
  datos = new Datos(join(dir, 'compas.db'));
  const emp = new Emparejamiento();
  const comun = {
    datos, emparejamiento: emp, sockets: new Map(), ayudante: new AyudanteFalso(), abrirWeb: () => {}, apps,
    autoridad: { pem: certs.autoridad, huella: certs.huella }, direcciones: () => [], ventanaPC: () => `http://${HOSTPC()}`,
    iconoPrograma: async () => { throw new Error('sin iconos en las pruebas'); },
  };
  tablet = await crearApp({ ...comun, hosts: () => [HOST()] }, { tipo: 'tablet', https: { key: certs.clave, cert: certs.certificado } });
  await tablet.listen({ host: '127.0.0.1', port: 0 });
  puerto = (tablet.server.address() as { port: number }).port;
  pc = await crearApp({ ...comun, hosts: () => [HOSTPC()] }, { tipo: 'pc' });
  await pc.listen({ host: '127.0.0.1', port: 0 });
  puertoPC = (pc.server.address() as { port: number }).port;
  const { codigo } = emp.nuevo();
  const r = await tablet.inject({ method: 'POST', url: '/api/emparejar', headers: cab(), payload: { codigo, nombre: 'Apps' } });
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

test('CA-04: las rutas de apps no dan nada sin emparejar', async () => {
  const sin = { host: HOST(), origin: `https://${HOST()}`, 'x-compas': '1', 'content-type': 'application/json' };
  assert.equal((await tablet.inject({ url: '/api/apps', headers: sin })).statusCode, 401);
  assert.equal((await tablet.inject({ url: `/api/apps/icono/${'a'.repeat(40)}`, headers: sin })).statusCode, 401);
  assert.equal((await tablet.inject({ method: 'POST', url: '/api/apps/imagen', headers: sin, payload: { app: SPOTIFY } })).statusCode, 401);
});

test('mientras no se ha leído la lista, guardar una app pide esperar (503)', async () => {
  apps.datos = null;
  const r = await guardar([paso('app', { app: SPOTIFY, name: 'Spotify' })]);
  assert.equal(r.statusCode, 503);
  assert.match(r.json().error, /leyendo las apps/);
});

test('CA-27: la lista llega a la tablet con las apps de la Store y sin rutas de .exe', async () => {
  apps.datos = { apps: muchas(), navegadores: [OPERA, BRAVE] };
  const r = await tablet.inject({ url: '/api/apps', headers: cab() });
  assert.equal(r.statusCode, 200);
  const j = r.json();
  assert.ok(j.apps.some((a: AppInicio) => a.id === SPOTIFY) && j.apps.some((a: AppInicio) => a.id === CLAUDE));
  assert.deepEqual(j.navegadores, [
    { clave: 'Opera GXStable', nombre: 'Opera GX Stable', opciones: ['normal', 'window', 'private'] },
    { clave: 'Brave', nombre: 'Brave', opciones: ['normal', 'window', 'private'] },
  ]);
  assert.ok(!r.body.includes('.exe'));
});

test('CA-29 y CA-32: desde la tablet no se guardan apps ni navegadores inventados; los de la lista sí', async () => {
  apps.datos = { apps: muchas(), navegadores: [OPERA, BRAVE] };
  assert.equal((await guardar([paso('app', { app: 'Inventada!App', name: 'X' })])).statusCode, 400);
  assert.equal((await guardar([paso('web', { url: 'https://a.es', browser: 'Navegador inventado' })])).statusCode, 400);
  const bien = [paso('app', { app: SPOTIFY, name: 'Spotify' }), paso('web', { url: 'https://a.es', browser: 'Opera GXStable', mode: 'private' })];
  assert.equal((await guardar(bien)).statusCode, 200);
  // Desinstalar una app no impide guardar el resto del perfil: los pasos sin cambios no se miran.
  apps.datos = { apps: [], navegadores: [] };
  assert.equal((await guardar(bien)).statusCode, 200);
});

test('el panel abierto en el propio PC por la red sabe que está en el PC y dónde está su ventana', async () => {
  const j = (await tablet.inject({ url: '/api/estado', headers: cab(), remoteAddress: '127.0.0.1' })).json();
  assert.equal(j.enEstePC, true);
  assert.equal(j.ventanaPC, `http://${HOSTPC()}`);
  const otra = (await tablet.inject({ url: '/api/estado', headers: cab(), remoteAddress: '192.168.1.77' })).json();
  assert.equal(otra.enEstePC, undefined);
});

// ---------- editor ----------
async function editor(url: string, conGalleta: boolean): Promise<Page & { errores: string[] }> {
  datos.guardarPerfil(datos.leerPerfil().revision, [{ id: 'l_e', name: 'Editor', color: '#1D4ED8', cols: 5, rows: 3, pages: [{}] }] as never);
  const ctx = await navegador.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1200, height: 780 }, hasTouch: true });
  if (conGalleta) {
    const [nombre, valor] = galleta.split('=') as [string, string];
    await ctx.addCookies([{ name: nombre, value: valor, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Strict' }]);
  }
  const page = await ctx.newPage() as Page & { errores: string[] };
  page.errores = [];
  page.on('pageerror', e => page.errores.push(e.message));
  await page.goto(url);
  await page.locator('.estado.ok').waitFor({ timeout: 10_000 });
  await page.locator('[data-act="editar"]').click();
  await page.locator('[data-act="hueco"]').first().click();
  await page.locator('#ed-t').waitFor();
  return page;
}

test('CA-30: buscar «spo» muestra Spotify la primera en menos de 100 ms, y elegirla nombra la tecla', { timeout: 60_000 }, async () => {
  apps.datos = { apps: muchas(), navegadores: [OPERA, BRAVE] };
  const page = await editor(`https://${HOST()}/panel.html`, true);
  await page.locator('[data-act="anadir-paso"]').click();
  await page.locator('.tipo-paso[data-d="app"]').click();
  await page.locator('.app-op').first().waitFor();
  const ms = await page.evaluate(() => {
    const i = document.querySelector<HTMLInputElement>('[data-apps]')!;
    const t0 = performance.now();
    i.value = 'spo';
    i.dispatchEvent(new Event('input', { bubbles: true }));
    return performance.now() - t0;
  });
  assert.ok(ms < 100, `${ms} ms`);
  assert.equal(await page.locator('.app-op span').first().innerText(), 'Spotify');
  await page.locator('.app-op').first().click();
  assert.equal(await page.locator('.app-op[aria-selected="true"] span').innerText(), 'Spotify');
  assert.match(await page.locator('.paso .s').first().innerText(), /Spotify/);
  await page.locator('[data-act="ed-guardar"]').click();
  await page.waitForFunction(() => !document.querySelector('#ed-t'));
  for (let i = 0; i < 100 && !Object.keys(datos.leerPerfil().listas[0]!.pages[0]!).length; i++) await new Promise(r => setTimeout(r, 50));
  const k = Object.values(datos.leerPerfil().listas[0]!.pages[0]!)[0] as unknown as { label: string; macros: { tap: { steps: Paso[] } } };
  assert.equal(k.label, 'Spotify');
  assert.deepEqual(k.macros.tap.steps[0]!.data, { app: SPOTIFY, name: 'Spotify' });
  assert.deepEqual(page.errores, []);
  await page.context().close();
});

test('«Abrir web» ofrece los navegadores del PC y sus modos', { timeout: 60_000 }, async () => {
  apps.datos = { apps: muchas(), navegadores: [OPERA, BRAVE] };
  const page = await editor(`https://${HOST()}/panel.html`, true);
  await page.locator('[data-act="anadir-paso"]').click();
  await page.locator('.tipo-paso[data-d="web"]').click();
  const sel = page.locator('select[data-sf="browser"]');
  await page.waitForFunction(() => (document.querySelector('select[data-sf="browser"]') as HTMLSelectElement | null)?.options.length === 3);
  assert.deepEqual(await sel.locator('option').allInnerTexts(), ['Predeterminado', 'Opera GX Stable', 'Brave']);
  await sel.selectOption('Opera GXStable');
  await page.locator('[data-act="set"][data-sf="mode"][data-v="private"]').click();
  assert.match(await page.locator('.paso .s').first().innerText(), /Opera GX Stable · privada/);
  assert.deepEqual(page.errores, []);
  await page.context().close();
});

test('CA-33: en el PC, argumentos con un archivo que no es .exe se marcan antes de guardar', { timeout: 60_000 }, async () => {
  const page = await editor(`http://${HOSTPC()}/panel.html`, false);
  await page.locator('[data-act="anadir-paso"]').click();
  await page.locator('.tipo-paso[data-d="program"]').click();
  await page.locator('input[data-sf="path"]').fill('C:\\Users\\x\\Desktop\\juego.lnk');
  await page.locator('input[data-sf="args"]').fill('--rapido');
  await page.locator('[data-act="ed-guardar"]').click();
  await page.locator('.paso.err').waitFor();
  assert.match(await page.locator('.paso.err').innerText(), /solo funcionan con un programa \.exe/);
  assert.deepEqual(page.errores, []);
  await page.context().close();
});
