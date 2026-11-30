// Pruebas de la fase 2: listas, teclas, imágenes y edición (CA-01, 02, 03, 10, 12, 13).
// Las de navegador usan el Chromium de Playwright con el panel real servido por HTTPS.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { chromium, type Browser, type Page } from 'playwright';
import type { FastifyInstance } from 'fastify';
import { prepararCertificados } from '../src/certificado.ts';
import { Datos } from '../src/datos.ts';
import { Emparejamiento } from '../src/emparejamiento.ts';
import { crearApp } from '../src/app.ts';
import { AyudanteFalso } from './ayudante-falso.ts';
import { perfilDeFabrica } from '../src/perfil.ts';

const dir = mkdtempSync(join(tmpdir(), 'compas-f2-'));
let datos: Datos;
let emp: Emparejamiento;
let tablet: FastifyInstance;
let puerto = 0;
let galleta = '';
let navegador: Browser;

const HOST = () => `localhost:${puerto}`;
const cab = () => ({ host: HOST(), origin: `https://${HOST()}`, 'x-compas': '1', 'content-type': 'application/json', cookie: galleta });

async function arrancar() {
  const certs = prepararCertificados(dir, ['127.0.0.1'], ['localhost']);
  datos = new Datos(join(dir, 'compas.db'));
  emp = new Emparejamiento();
  tablet = await crearApp({
    datos, emparejamiento: emp, sockets: new Map(), ayudante: new AyudanteFalso(), abrirWeb: () => {}, autoridad: { pem: certs.autoridad, huella: certs.huella },
    direcciones: () => [], hosts: () => [HOST()],
  }, { tipo: 'tablet', https: { key: certs.clave, cert: certs.certificado } });
  await tablet.listen({ host: '127.0.0.1', port: puerto });
  puerto = (tablet.server.address() as { port: number }).port;
}

before(async () => {
  await arrancar();
  const { codigo } = emp.nuevo();
  const r = await tablet.inject({ method: 'POST', url: '/api/emparejar', headers: cab(), payload: { codigo, nombre: 'Prueba' } });
  galleta = String(r.headers['set-cookie']).split(';')[0]!;
  navegador = await chromium.launch();
});

after(async () => {
  await navegador?.close();
  await tablet.close();
  datos.cerrar();
  rmSync(dir, { recursive: true, force: true });
});

const leer = async () => (await tablet.inject({ url: '/api/perfil', headers: cab() })).json() as { revision: number; listas: ReturnType<typeof perfilDeFabrica> };
const guardar = (revision: number, listas: unknown) => tablet.inject({ method: 'PUT', url: '/api/perfil', headers: cab(), payload: { revision, listas } });
const tecla = (id: string, extra: Record<string, unknown> = {}) => ({
  id, type: 'macro', label: 'T', textPos: 'bottom', color: '#262626', icon: null, image: null, confirm: 'none',
  macros: { tap: { onError: 'stop', steps: [] }, longPress: null }, ...extra,
});

// ---------- API ----------
test('CA-01: una instalación nueva tiene una lista vacía, sin teclas ni macros', async () => {
  const p = await leer();
  assert.equal(p.revision, 0);
  assert.equal(p.listas.length, 1);
  assert.deepEqual(p.listas[0]!.pages, [{}]);
});

test('sin emparejar no se leen ni se cambian las listas', async () => {
  const r1 = await tablet.inject({ url: '/api/perfil', headers: { host: HOST() } });
  const r2 = await tablet.inject({ method: 'PUT', url: '/api/perfil', headers: { ...cab(), cookie: '' }, payload: { revision: 0, listas: perfilDeFabrica() } });
  assert.equal(r1.statusCode, 401);
  assert.equal(r2.statusCode, 401);
});

test('CA-12: no se acepta una rejilla fuera de 3 × 2 a 8 × 4 ni teclas fuera de ella', async () => {
  const { revision } = await leer();
  const grande = [{ ...perfilDeFabrica()[0], cols: 9 }];
  assert.equal((await guardar(revision, grande)).statusCode, 400);
  const fuera = [{ ...perfilDeFabrica()[0], cols: 3, rows: 2, pages: [{ '2-0': tecla('k_fuera') }] }];
  assert.equal((await guardar(revision, fuera)).statusCode, 400);
});

test('CA-10: la tablet no puede crear pasos que abren programas o scripts', async () => {
  const { revision } = await leer();
  const programa = { id: 's_p', type: 'program', enabled: true, data: { path: 'C:\\Windows\\System32\\cmd.exe', args: '' } };
  const listas = [{ ...perfilDeFabrica()[0], pages: [{ '0-0': tecla('k_p', { macros: { tap: { onError: 'stop', steps: [programa] }, longPress: null } }) }] }];
  const r = await guardar(revision, listas);
  assert.equal(r.statusCode, 403);
  assert.match(r.json().error, /solo se puede editar desde el PC/);
});

test('dos ediciones con la misma revisión: la segunda recibe conflicto y no pisa nada', async () => {
  const { revision } = await leer();
  const a = [{ ...perfilDeFabrica()[0], name: 'Desde A' }];
  const b = [{ ...perfilDeFabrica()[0], name: 'Desde B' }];
  assert.equal((await guardar(revision, a)).statusCode, 200);
  const r = await guardar(revision, b);
  assert.equal(r.statusCode, 409);
  assert.equal(r.json().listas[0].name, 'Desde A');
});

test('las imágenes se convierten a 512 px WebP y solo las ve una tablet emparejada', async () => {
  const png = await sharp({ create: { width: 900, height: 600, channels: 3, background: '#B91C1C' } }).png().toBuffer();
  const r = await tablet.inject({ method: 'POST', url: '/api/imagenes', headers: cab(), payload: { dataUrl: `data:image/png;base64,${png.toString('base64')}` } });
  assert.equal(r.statusCode, 200);
  const url = r.json().url as string;
  const img = await tablet.inject({ url, headers: cab() });
  assert.equal(img.headers['content-type'], 'image/webp');
  const meta = await sharp(img.rawPayload).metadata();
  assert.equal(meta.width, 512);
  assert.equal(meta.height, 512);
  assert.equal((await tablet.inject({ url, headers: { host: HOST() } })).statusCode, 401);
  const malo = await tablet.inject({ method: 'POST', url: '/api/imagenes', headers: cab(), payload: { dataUrl: 'data:text/html;base64,PGgxPg==' } });
  assert.equal(malo.statusCode, 400);
});

test('un GIF animado se guarda como WebP animado y ?quieto da solo el primer fotograma (ficha 12)', async () => {
  const cuadro = (c: string) => sharp({ create: { width: 64, height: 64, channels: 3, background: c } }).png().toBuffer();
  const gif = await sharp([await cuadro('#B91C1C'), await cuadro('#15803D'), await cuadro('#1D4ED8')], { join: { animated: true } }).gif().toBuffer();
  const r = await tablet.inject({ method: 'POST', url: '/api/imagenes', headers: cab(), payload: { dataUrl: `data:image/gif;base64,${gif.toString('base64')}` } });
  assert.equal(r.statusCode, 200, r.body);
  const url = r.json().url as string;
  assert.match(url, /\?anim$/);
  const animada = await sharp((await tablet.inject({ url, headers: cab() })).rawPayload, { animated: true }).metadata();
  assert.equal(animada.pages, 3);
  const quieta = await tablet.inject({ url: url + '&quieto', headers: cab() });
  assert.equal(quieta.headers['content-type'], 'image/webp');
  assert.equal((await sharp(quieta.rawPayload, { animated: true }).metadata()).pages ?? 1, 1);
});

// ---------- navegador ----------
async function abrirPanel(): Promise<Page> {
  const ctx = await navegador.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1200, height: 780 }, hasTouch: true });
  const [nombre, valor] = galleta.split('=') as [string, string];
  await ctx.addCookies([{ name: nombre, value: valor, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Strict' }]);
  const page = await ctx.newPage();
  const errores: string[] = [];
  page.on('pageerror', e => errores.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
  (page as Page & { errores: string[] }).errores = errores;
  await page.goto(`https://${HOST()}/panel.html`);
  await page.locator('.estado.ok').waitFor({ timeout: 10_000 });
  return page;
}

test('con «Animar los GIF», solo 6 teclas animadas se mueven y la séptima se queda quieta (ficha 12)', { timeout: 60_000 }, async () => {
  const cuadro = (c: string) => sharp({ create: { width: 32, height: 32, channels: 3, background: c } }).png().toBuffer();
  const gif = await sharp([await cuadro('#B91C1C'), await cuadro('#15803D')], { join: { animated: true } }).gif().toBuffer();
  const url = (await tablet.inject({ method: 'POST', url: '/api/imagenes', headers: cab(), payload: { dataUrl: `data:image/gif;base64,${gif.toString('base64')}` } })).json().url as string;
  const pagina: Record<string, unknown> = {};
  for (let i = 0; i < 7; i++) {
    pagina[`${Math.floor(i / 5)}-${i % 5}`] ={ id: `k_gif${i}`, type: 'macro', label: `G${i}`, textPos: 'bottom', color: '#262626', icon: null, image: url, confirm: 'none',
      macros: { tap: { onError: 'stop', steps: [] }, longPress: null }, alt: null, state: 0, source: 'last', target: null, pages: null, revision: 1 };
  }
  const { revision } = await leer();
  assert.equal((await guardar(revision, [{ id: 'l_gif', name: 'GIF', color: '#1D4ED8', cols: 5, rows: 3, pages: [pagina] }])).statusCode, 200);
  const page = await abrirPanel();
  const fondos = () => page.locator('button.tecla[data-k^="k_gif"]').evaluateAll(els => els.map(e => (e as HTMLElement).style.backgroundImage));
  await page.locator('button.tecla[data-k="k_gif6"]').waitFor();
  assert.ok((await fondos()).every(f => f.includes('quieto')), 'sin el ajuste, ninguna se anima');
  await page.evaluate(() => { const c = 'compas-panel-v1'; const s = JSON.parse(localStorage.getItem(c) || '{}'); s.settings = { ...s.settings, gifs: true }; localStorage.setItem(c, JSON.stringify(s)); });
  await page.reload();
  await page.locator('button.tecla[data-k="k_gif6"]').waitFor();
  const f = await fondos();
  assert.equal(f.length, 7);
  assert.equal(f.filter(x => !x.includes('quieto')).length, 6);
  await page.context().close();
});

test('una página de plantillas se añade en 4 toques: Editar, +, Página desde plantilla y el grupo (ficha 11)', { timeout: 60_000 }, async () => {
  const { revision } = await leer();
  assert.equal((await guardar(revision, perfilDeFabrica())).statusCode, 200);
  const page = await abrirPanel();
  await page.locator('[data-act="editar"]').click();
  await page.locator('[data-act="nueva-pagina"]').click();
  await page.getByRole('menuitem', { name: 'Página desde plantilla…' }).click();
  await page.locator('[data-g="Multimedia"]').click();
  await page.getByText('Página «Multimedia» añadida.').waitFor();
  let p = await leer();
  for (let i = 0; i < 40 && p.listas[0]!.pages.length < 2; i++) { await new Promise(r => setTimeout(r, 100)); p = await leer(); }
  const teclas = Object.values(p.listas[0]!.pages.at(-1)!) as unknown as { label: string; macros: { tap: { steps: { type: string }[] } } }[];
  assert.deepEqual(teclas.map(k => k.label), ['Reproducir o pausar', 'Anterior', 'Siguiente', 'Bajar volumen', 'Subir volumen', 'Silenciar el PC']);
  assert.equal(teclas[0]!.macros.tap.steps[0]!.type, 'media');
  assert.deepEqual((page as Page & { errores: string[] }).errores, []);
  await page.context().close();
});

test('CA-02 y CA-03: se crea una tecla con imagen y macro desde el panel, y sigue ahí tras reiniciar', { timeout: 60_000 }, async () => {
  // Empezamos de fábrica para que el recorrido sea el de una instalación nueva.
  const { revision } = await leer();
  assert.equal((await guardar(revision, perfilDeFabrica())).statusCode, 200);

  const page = await abrirPanel();
  await page.getByRole('button', { name: 'Crear tu primera tecla' }).click();
  await page.locator('#f-nombre').fill('Silenciar');

  const png = await sharp({ create: { width: 300, height: 300, channels: 3, background: '#1D4ED8' } }).png().toBuffer();
  await page.locator('[data-act="img-tab"][data-v="subir"]').click();
  await page.locator('#f-img').setInputFiles({ name: 'azul.png', mimeType: 'image/png', buffer: png });
  await page.locator('[data-act="rec-usar"]').click();

  await page.locator('[data-act="anadir-paso"]').click();
  await page.locator('.tipo-paso[data-d="text"]').click();
  await page.locator('.paso [data-sf="text"]').fill('hola');
  await page.locator('[data-act="ed-guardar"]').click();
  await page.getByText('Tecla creada.').waitFor();

  // Espera a que el PC confirme el guardado.
  let p = await leer();
  for (let i = 0; i < 40 && !JSON.stringify(p.listas).includes('Silenciar'); i++) { await new Promise(r => setTimeout(r, 100)); p = await leer(); }
  const k = Object.values(p.listas[0]!.pages[0]!)[0] as Record<string, unknown> & { macros: { tap: { steps: { type: string }[] } } };
  assert.equal(k.label, 'Silenciar');
  assert.match(String(k.image), /^\/api\/imagenes\/[0-9a-f]{64}$/);
  assert.equal(k.macros.tap.steps[0]!.type, 'text');
  assert.deepEqual((page as Page & { errores: string[] }).errores, []);

  // CA-03: reiniciar el servidor (misma base de datos) y volver a abrir el panel.
  await page.context().close();
  await tablet.close();
  datos.cerrar();
  await arrancar();
  const otra = await abrirPanel();
  await otra.locator('.tecla', { hasText: 'Silenciar' }).waitFor();
  const fondo = await otra.locator('.tecla', { hasText: 'Silenciar' }).evaluate(e => getComputedStyle(e).backgroundImage);
  assert.match(fondo, /\/api\/imagenes\//);
  await otra.context().close();
});

test('CA-13: borrar una tecla se puede deshacer, también en el PC', { timeout: 60_000 }, async () => {
  const page = await abrirPanel();
  await page.locator('.tecla', { hasText: 'Silenciar' }).waitFor();
  await page.locator('[data-act="editar"]').click();
  await page.locator('[data-act="kmenu"]').first().click();
  await page.getByRole('menuitem', { name: /Borrar/ }).click();

  const esperar = async (hay: boolean) => {
    for (let i = 0; i < 40; i++) {
      if (JSON.stringify((await leer()).listas).includes('Silenciar') === hay) return;
      await new Promise(r => setTimeout(r, 100));
    }
    assert.fail(`El PC no llegó a ${hay ? 'recuperar' : 'borrar'} la tecla`);
  };
  await esperar(false);
  await page.locator('[data-act="deshacer"]').click();
  await page.locator('.tecla', { hasText: 'Silenciar' }).waitFor();
  await esperar(true);
  assert.deepEqual((page as Page & { errores: string[] }).errores, []);
  await page.context().close();
});

test('un cambio en una tablet aparece solo en otra', { timeout: 60_000 }, async () => {
  const a = await abrirPanel();
  const b = await abrirPanel();
  const { revision, listas } = await leer();
  listas[0]!.name = 'Renombrada';
  assert.equal((await guardar(revision, listas)).statusCode, 200);
  await a.getByRole('heading', { name: 'Renombrada' }).waitFor({ timeout: 5000 });
  await b.getByRole('heading', { name: 'Renombrada' }).waitFor({ timeout: 5000 });
  await a.context().close();
  await b.context().close();
});

test('el nombre de la tecla sale tal cual en «¿Ejecutar…?», sin interpretarse como HTML', { timeout: 60_000 }, async () => {
  const { revision, listas } = await leer();
  (listas[0] as { pages: unknown[] }).pages = [{ '0-0': tecla('k_html', { label: '<b>Copia</b> <i>', confirm: 'dialog' }) }];
  assert.equal((await guardar(revision, listas)).statusCode, 200);
  const page = await abrirPanel();
  await page.locator('.hoja.actual .tecla[data-k="k_html"]').click();
  const titulo = page.locator('.dialogo h2');
  await titulo.waitFor();
  assert.equal(await titulo.textContent(), '¿Ejecutar «<b>Copia</b> <i>»?');
  assert.equal(await page.locator('.dialogo h2 b, .dialogo h2 i').count(), 0);
  assert.deepEqual((page as Page & { errores: string[] }).errores, []);
  await page.context().close();
});
