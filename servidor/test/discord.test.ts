// Pruebas de la ficha 10 (Discord con F13 a F24): grupo de teclas libres en el selector, plantillas
// de Discord y el asistente «Enlazar con Discord» (CA-42 a CA-44). El ayudante es falso: no pulsa nada.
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

const dir = mkdtempSync(join(tmpdir(), 'compas-discord-'));
let datos: Datos;
let tablet: FastifyInstance;
let falso: AyudanteFalso;
let puerto = 0;
let galleta = '';
let navegador: Browser;

const HOST = () => `localhost:${puerto}`;
const cab = () => ({ host: HOST(), origin: `https://${HOST()}`, 'x-compas': '1', 'content-type': 'application/json', cookie: galleta });
type Paso = { type: string; enabled: boolean; data: { mods: string[]; key: string } };
type Tecla = Record<string, unknown> & { macros: { tap: { steps: Paso[] }; longPress: unknown }; alt: Record<string, unknown> & { steps: Paso[] } };
type Perfil = { revision: number; listas: { pages: Record<string, Tecla>[] }[] };
const leer = async () => (await tablet.inject({ url: '/api/perfil', headers: cab() })).json() as Perfil;
const espera = (ms: number) => new Promise(r => setTimeout(r, ms));

before(async () => {
  const certs = prepararCertificados(dir, ['127.0.0.1'], ['localhost']);
  datos = new Datos(join(dir, 'compas.db'));
  const emp = new Emparejamiento();
  falso = new AyudanteFalso();
  tablet = await crearApp({
    datos, emparejamiento: emp, sockets: new Map(), ayudante: falso, abrirWeb: () => {},
    autoridad: { pem: certs.autoridad, huella: certs.huella }, direcciones: () => [], hosts: () => [HOST()],
  }, { tipo: 'tablet', https: { key: certs.clave, cert: certs.certificado } });
  await tablet.listen({ host: '127.0.0.1', port: 0 });
  puerto = (tablet.server.address() as { port: number }).port;
  const { codigo } = emp.nuevo();
  const r = await tablet.inject({ method: 'POST', url: '/api/emparejar', headers: cab(), payload: { codigo, nombre: 'Discord' } });
  galleta = String(r.headers['set-cookie']).split(';')[0]!;
  navegador = await chromium.launch();
});

after(async () => {
  await navegador?.close();
  await tablet.close();
  datos.cerrar();
  rmSync(dir, { recursive: true, force: true });
});

/** Perfil con una lista vacía y el editor de una tecla nueva abierto. */
async function editorNuevo(): Promise<Page & { errores: string[] }> {
  const { revision } = await leer();
  const r = await tablet.inject({ method: 'PUT', url: '/api/perfil', headers: cab(), payload: { revision, listas: [{ id: 'l_d', name: 'Discord', color: '#1D4ED8', cols: 5, rows: 3, pages: [{}] }] } });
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
  await page.locator('[data-act="hueco"]').first().click();
  await page.locator('#ed-t').waitFor();
  return page;
}

test('CA-42: F13 a F24 salen en el grupo «Teclas libres para atajos globales» del selector', { timeout: 60_000 }, async () => {
  const page = await editorNuevo();
  for (const tipo of ['shortcut', 'hold']) {
    await page.locator('[data-act="anadir-paso"]').click();
    await page.locator(`.tipo-paso[data-d="${tipo}"]`).click();
    const sel = page.locator('.paso-form select[data-sf="key"]');
    const libres = await sel.locator('optgroup[label="Teclas libres para atajos globales"] option').evaluateAll(o => o.map(x => (x as HTMLOptionElement).value));
    assert.deepEqual(libres, Array.from({ length: 12 }, (_, i) => `F${i + 13}`), tipo);
    // Fuera del grupo siguen F1 a F12 y no se repiten las libres.
    const fuera = await sel.locator(':scope > option').evaluateAll(o => o.map(x => (x as HTMLOptionElement).value));
    assert.ok(fuera.includes('F1') && fuera.includes('F12'), fuera.join(','));
    assert.ok(!fuera.some(v => /^F(1[3-9]|2[0-4])$/.test(v)), fuera.join(','));
  }
  // Elegir F13 en la lista deja el paso con esa tecla y ofrece el asistente.
  await page.locator('.paso').first().locator('[data-act="paso-abrir"]').click();
  await page.locator('.paso-form select[data-sf="key"]').selectOption('F13');
  await page.locator('[data-act="discord"]').waitFor();
  assert.deepEqual(page.errores, []);
  await page.context().close();
});

test('CA-43: la plantilla «Silenciar en Discord» guarda un interruptor con F13 en los dos estados', { timeout: 60_000 }, async () => {
  const page = await editorNuevo();
  await page.locator('[data-act="plantilla"]', { hasText: 'Silenciar en Discord' }).click();
  // La plantilla rellena el borrador, sin guardar nada todavía.
  assert.equal(await page.locator('#f-nombre').inputValue(), 'Silenciar');
  assert.equal(await page.locator('[data-act="plantilla"]').count(), 0, 'la fila de plantillas se va al rellenar la tecla');
  assert.equal(Object.keys((await leer()).listas[0]!.pages[0]!).length, 0);
  await page.locator('[data-act="ed-guardar"]').click();
  await page.getByText('Tecla creada.').waitFor();
  let p = await leer();
  for (let i = 0; i < 40 && !Object.keys(p.listas[0]!.pages[0]!).length; i++) { await espera(100); p = await leer(); }
  const k = Object.values(p.listas[0]!.pages[0]!)[0]!;
  const atajo = (s: Paso[]) => s.map(x => [x.type, x.enabled, x.data.mods, x.data.key]);
  assert.equal(k.type, 'toggle');
  assert.deepEqual([k.label, k.icon], ['Silenciar', 'lucide:mic']);
  assert.deepEqual([k.alt.label, k.alt.icon, k.alt.color], ['Activar micro', 'lucide:mic-off', '#B91C1C']);
  assert.deepEqual(atajo(k.macros.tap.steps), [['shortcut', true, [], 'F13']]);
  assert.deepEqual(atajo(k.alt.steps), [['shortcut', true, [], 'F13']]);
  assert.equal(k.source, 'last');
  assert.equal(k.macros.longPress, null);
  assert.deepEqual(page.errores, []);
  await page.context().close();
});

test('la plantilla «Ensordecer en Discord» usa F14 y los auriculares; una tecla con nombre no ofrece plantillas', { timeout: 60_000 }, async () => {
  const page = await editorNuevo();
  await page.locator('#f-nombre').fill('Mía');
  await page.locator('[data-act="tipo"][data-v="toggle"]').click();
  assert.equal(await page.locator('[data-act="plantilla"]').count(), 0);
  await page.locator('#f-nombre').fill('');
  await page.locator('[data-act="tipo"][data-v="macro"]').click();
  await page.locator('[data-act="plantilla"]', { hasText: 'Ensordecer en Discord' }).click();
  await page.locator('[data-act="ed-guardar"]').click();
  await page.getByText('Tecla creada.').waitFor();
  let p = await leer();
  for (let i = 0; i < 40 && !Object.keys(p.listas[0]!.pages[0]!).length; i++) { await espera(100); p = await leer(); }
  const k = Object.values(p.listas[0]!.pages[0]!)[0]!;
  assert.deepEqual([k.type, k.label, k.icon, k.alt.label, k.alt.icon], ['toggle', 'Ensordecer', 'lucide:headphones', 'Activar sonido', 'lucide:headphone-off']);
  assert.deepEqual([k.macros.tap.steps[0]!.data.key, k.alt.steps[0]!.data.key], ['F14', 'F14']);
  assert.deepEqual(page.errores, []);
  await page.context().close();
});

test('CA-44: «Enviar F13 ahora» pulsa F13 en el PC tras 3 s; el plan B usa Ctrl+Mayús+F13', { timeout: 60_000 }, async () => {
  const page = await editorNuevo();
  await page.locator('[data-act="plantilla"]', { hasText: 'Silenciar en Discord' }).click();
  await page.locator('[data-act="discord"]').click();
  const dlg = page.getByRole('dialog', { name: 'Enlazar con Discord' });
  await dlg.waitFor();
  falso.limpiar();
  await dlg.getByRole('button', { name: 'Enviar F13 ahora' }).click();
  const t0 = Date.now();
  await page.locator('.cuenta').getByText('Discord tiene que estar grabando el atajo').waitFor();
  await espera(2500 - (Date.now() - t0));
  assert.ok(!falso.acciones().includes('pulsar  F13'), `antes de 3 s: ${falso.acciones().join(' | ')}`);
  for (let i = 0; i < 60 && !falso.acciones().includes('pulsar  F13'); i++) await espera(50);
  assert.ok(falso.acciones().includes('pulsar  F13'), falso.acciones().join(' | '));
  assert.ok(Date.now() - t0 >= 2900, `llegó a los ${Date.now() - t0} ms`);
  // El diálogo sigue abierto para los pasos siguientes.
  await dlg.waitFor();

  // Plan B: los dos estados pasan a Ctrl+Mayús+F13 y el diálogo vuelve con el botón nuevo.
  await dlg.getByRole('button', { name: 'Usar Ctrl+Mayús+F13' }).click();
  await page.getByRole('dialog', { name: 'Enlazar con Discord' }).getByRole('button', { name: 'Enviar Ctrl+Mayús+F13 ahora' }).waitFor();
  assert.equal(await page.getByRole('button', { name: /^Usar Ctrl/ }).count(), 0);
  falso.limpiar();
  await page.getByRole('button', { name: 'Enviar Ctrl+Mayús+F13 ahora' }).click();
  for (let i = 0; i < 100 && !falso.acciones().includes('pulsar Ctrl,Shift F13'); i++) await espera(50);
  assert.ok(falso.acciones().includes('pulsar Ctrl,Shift F13'), falso.acciones().join(' | '));
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await page.locator('[data-act="ed-guardar"]').click();
  await page.getByText('Tecla creada.').waitFor();
  let p = await leer();
  for (let i = 0; i < 40 && !Object.keys(p.listas[0]!.pages[0]!).length; i++) { await espera(100); p = await leer(); }
  const k = Object.values(p.listas[0]!.pages[0]!)[0]!;
  assert.deepEqual([k.macros.tap.steps[0]!.data.mods, k.alt.steps[0]!.data.mods], [['Ctrl', 'Mayús'], ['Ctrl', 'Mayús']]);
  assert.deepEqual(page.errores, []);
  await page.context().close();
});
