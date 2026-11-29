// «Pintar todas las teclas» en los ajustes de la lista: un color de fondo para todas las teclas de golpe,
// también dentro de las carpetas y en el segundo estado de los interruptores. El ayudante es falso.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';
import type { FastifyInstance } from 'fastify';
import { prepararCertificados } from '../src/certificado.ts';
import { Datos } from '../src/datos.ts';
import { Emparejamiento } from '../src/emparejamiento.ts';
import { crearApp } from '../src/app.ts';
import { AyudanteFalso } from './ayudante-falso.ts';

const dir = mkdtempSync(join(tmpdir(), 'compas-colores-'));
let datos: Datos;
let tablet: FastifyInstance;
let puerto = 0;
let galleta = '';
let navegador: Browser;

const HOST = () => `localhost:${puerto}`;
const cab = () => ({ host: HOST(), origin: `https://${HOST()}`, 'x-compas': '1', 'content-type': 'application/json', cookie: galleta });
type Tecla = { color: string; alt: { color: string } | null; pages: Record<string, Tecla>[] | null };
type Perfil = { revision: number; listas: { color: string; pages: Record<string, Tecla>[] }[] };
const leer = async () => (await tablet.inject({ url: '/api/perfil', headers: cab() })).json() as Perfil;

before(async () => {
  const certs = prepararCertificados(dir, ['127.0.0.1'], ['localhost']);
  datos = new Datos(join(dir, 'compas.db'));
  const emp = new Emparejamiento();
  tablet = await crearApp({
    datos, emparejamiento: emp, sockets: new Map(), ayudante: new AyudanteFalso(), abrirWeb: () => {},
    autoridad: { pem: certs.autoridad, huella: certs.huella }, direcciones: () => [], hosts: () => [HOST()],
  }, { tipo: 'tablet', https: { key: certs.clave, cert: certs.certificado } });
  await tablet.listen({ host: '127.0.0.1', port: 0 });
  puerto = (tablet.server.address() as { port: number }).port;
  const { codigo } = emp.nuevo();
  const r = await tablet.inject({ method: 'POST', url: '/api/emparejar', headers: cab(), payload: { codigo, nombre: 'Colores' } });
  galleta = String(r.headers['set-cookie']).split(';')[0]!;
  navegador = await chromium.launch();
});

after(async () => {
  await navegador?.close();
  await tablet.close();
  datos.cerrar();
  rmSync(dir, { recursive: true, force: true });
});

const macro = (id: string, color: string) => ({
  id, type: 'macro', label: id, textPos: 'bottom', color, icon: null, image: null, confirm: 'none',
  macros: { tap: { onError: 'stop', steps: [] }, longPress: null }, alt: null, state: 0, source: 'last', target: null, pages: null, revision: 1,
});

/** Lista con una macro azul, un interruptor rojo/verde y una carpeta con una tecla violeta. Abre sus ajustes. */
async function ajustesDeLista(): Promise<Page & { errores: string[] }> {
  const { revision } = await leer();
  const interruptor = { ...macro('k_t', '#B91C1C'), type: 'toggle', alt: { label: 'b', color: '#166534', icon: null, image: null, onError: 'stop', steps: [] } };
  const carpeta = { ...macro('k_f', '#9A3412'), type: 'folder', pages: [{ '0-0': macro('k_d', '#6D28D9') }] };
  const lista = { id: 'l_c', name: 'Colegio', color: '#1D4ED8', cols: 5, rows: 3, pages: [{ '0-0': macro('k_a', '#1D4ED8'), '0-1': interruptor, '0-2': carpeta }] };
  const r = await tablet.inject({ method: 'PUT', url: '/api/perfil', headers: cab(), payload: { revision, listas: [lista] } });
  assert.equal(r.statusCode, 200, r.body);
  const ctx = await navegador.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1200, height: 780 }, hasTouch: true });
  const [nombre, valor] = galleta.split('=') as [string, string];
  await ctx.addCookies([{ name: nombre, value: valor, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Strict' }]);
  const page = await ctx.newPage() as Page & { errores: string[] };
  page.errores = [];
  page.on('pageerror', e => page.errores.push(e.message));
  await page.goto(`https://${HOST()}/panel.html`);
  await page.locator('.estado.ok').waitFor({ timeout: 10_000 });
  await page.locator('[data-act="editar"]').click();
  await page.locator('[data-act="menu-lista"][data-id="l_c"]').click();
  await page.getByRole('menuitem', { name: 'Ajustes de la lista' }).click();
  await page.locator('[data-d="todas"][data-v="#000000"]').waitFor();
  return page;
}

const colores = (p: Perfil) => {
  const out: string[] = [];
  const ver = (pags: Record<string, Tecla>[]) => { for (const pg of pags) for (const k of Object.values(pg)) { out.push(k.color); if (k.alt) out.push(k.alt.color); if (k.pages) ver(k.pages); } };
  ver(p.listas[0]!.pages);
  return out;
};

test('«Pintar todas las teclas» en negro cambia el fondo de todas, carpetas y segundo estado incluidos', { timeout: 60_000 }, async () => {
  const page = await ajustesDeLista();
  await page.locator('[data-d="todas"][data-v="#000000"]').click();
  assert.equal(await page.locator('[data-d="todas"][data-v="#000000"]').getAttribute('aria-pressed'), 'true');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await page.getByText('4 teclas cambiadas de color.').waitFor();
  await page.waitForTimeout(800);
  const p = await leer();
  assert.deepEqual(colores(p), Array(5).fill('#000000'));
  assert.equal(p.listas[0]!.color, '#1D4ED8', 'el color de la lista no cambia');
  assert.deepEqual(page.errores, []);
});

test('tocar otra vez el color lo quita y guardar no cambia ninguna tecla', { timeout: 60_000 }, async () => {
  const page = await ajustesDeLista();
  const negro = page.locator('[data-d="todas"][data-v="#000000"]');
  await negro.click();
  await negro.click();
  assert.equal(await negro.getAttribute('aria-pressed'), 'false');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await page.getByText('Lista guardada.').waitFor();
  await page.waitForTimeout(800);
  assert.deepEqual(colores(await leer()), ['#1D4ED8', '#B91C1C', '#166534', '#9A3412', '#6D28D9']);
  assert.deepEqual(page.errores, []);
});

test('«Otro» pinta todas las teclas con el color elegido', { timeout: 60_000 }, async () => {
  const page = await ajustesDeLista();
  await page.locator('#todas-libre').evaluate((el: HTMLInputElement) => { el.value = '#123456'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.getByRole('button', { name: 'Guardar' }).click();
  await page.getByText('teclas cambiadas de color').waitFor();
  await page.waitForTimeout(800);
  assert.deepEqual(colores(await leer()), Array(5).fill('#123456'));
  assert.deepEqual(page.errores, []);
});
