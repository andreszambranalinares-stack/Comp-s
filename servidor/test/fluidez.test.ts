// Pruebas de la ficha 06 (fluidez): carrusel que sigue al dedo, deslizar o arrastrar en modo edición,
// decisión por velocidad, rendimiento y «reducir movimiento» (CA-15 a CA-20).
// Los toques se simulan con CDP (Input.dispatchTouchEvent), como un dedo en la tablet.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Browser, type CDPSession, type Page } from 'playwright';
import type { FastifyInstance } from 'fastify';
import { prepararCertificados } from '../src/certificado.ts';
import { Datos } from '../src/datos.ts';
import { Emparejamiento } from '../src/emparejamiento.ts';
import { crearApp } from '../src/app.ts';
import { AyudanteFalso } from './ayudante-falso.ts';

const dir = mkdtempSync(join(tmpdir(), 'compas-fluidez-'));
let datos: Datos;
let tablet: FastifyInstance;
let puerto = 0;
let galleta = '';
let navegador: Browser;

const HOST = () => `localhost:${puerto}`;
const cab = () => ({ host: HOST(), origin: `https://${HOST()}`, 'x-compas': '1', 'content-type': 'application/json', cookie: galleta });
const tecla = (id: string) => ({
  id, type: 'macro', label: id, textPos: 'bottom', color: '#262626', icon: null, image: null, confirm: 'none',
  macros: { tap: { onError: 'stop', steps: [] }, longPress: null },
});
type Perfil = { revision: number; listas: { pages: Record<string, { id: string }>[] }[] };
const leer = async () => (await tablet.inject({ url: '/api/perfil', headers: cab() })).json() as Perfil;
const espera = (ms: number) => new Promise(r => setTimeout(r, ms));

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
  const r = await tablet.inject({ method: 'POST', url: '/api/emparejar', headers: cab(), payload: { codigo, nombre: 'Fluidez' } });
  galleta = String(r.headers['set-cookie']).split(';')[0]!;
  navegador = await chromium.launch();
});

after(async () => {
  await navegador?.close();
  await tablet.close();
  datos.cerrar();
  rmSync(dir, { recursive: true, force: true });
});

/** Tres páginas: dos teclas en la primera, una en la segunda y la tercera vacía. */
async function prepararPerfil() {
  const { revision } = await leer();
  const listas = [{ id: 'l_f', name: 'Fluidez', color: '#1D4ED8', cols: 5, rows: 3,
    pages: [{ '0-0': tecla('k1'), '0-1': tecla('k2') }, { '0-0': tecla('k3') }, {}] }];
  const r = await tablet.inject({ method: 'PUT', url: '/api/perfil', headers: cab(), payload: { revision, listas } });
  assert.equal(r.statusCode, 200, r.body);
}

async function abrir(opciones: { movimiento?: 'reduce' | 'no-preference' } = {}): Promise<{ page: Page; cdp: CDPSession; errores: string[] }> {
  const ctx = await navegador.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1200, height: 780 }, hasTouch: true, reducedMotion: opciones.movimiento ?? 'no-preference' });
  const [nombre, valor] = galleta.split('=') as [string, string];
  await ctx.addCookies([{ name: nombre, value: valor, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Strict' }]);
  const page = await ctx.newPage();
  const errores: string[] = [];
  page.on('pageerror', e => errores.push(e.message));
  await page.goto(`https://${HOST()}/panel.html`);
  await page.locator('.estado.ok').waitFor({ timeout: 10_000 });
  await page.locator('.hoja.actual .tecla[data-k="k1"]').waitFor();
  return { page, cdp: await ctx.newCDPSession(page), errores };
}

// Un dedo: poner, mover y quitar. `t` (s) fija la hora del evento: así la velocidad que ve el panel
// es la del gesto y no depende de lo que tarde CDP en entregar cada evento.
const dedo = (cdp: CDPSession) => ({
  poner: (x: number, y: number, t?: number) => cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }], ...(t ? { timestamp: t } : {}) }),
  mover: (x: number, y: number, t?: number) => cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y, id: 1 }], ...(t ? { timestamp: t } : {}) }),
  quitar: (t?: number) => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], ...(t ? { timestamp: t } : {}) }),
});
/** Desliza dx px en horizontal durante ms milisegundos. */
async function deslizar(cdp: CDPSession, x: number, y: number, dx: number, ms: number, pasos = 8) {
  const d = dedo(cdp), t0 = Date.now() / 1000, paso = ms / pasos;
  await d.poner(x, y, t0);
  for (let i = 1; i <= pasos; i++) { await espera(paso); await d.mover(x + (dx * i) / pasos, y, t0 + (i * paso) / 1000); }
  await d.quitar(t0 + (ms + 1) / 1000);
}
const centro = async (page: Page, sel: string) => {
  const b = (await page.locator(sel).boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
const paginaVisible = (page: Page) => page.locator('.punto[aria-current="true"]').getAttribute('data-i').then(Number);
async function esperarPagina(page: Page, i: number) {
  for (let n = 0; n < 40; n++) { if (await paginaVisible(page) === i && !(await page.locator('#pista.animando').count())) return; await espera(25); }
  assert.equal(await paginaVisible(page), i);
}
const desplazamientoPista = (page: Page) => page.evaluate(() => new Promise<number>(ok => requestAnimationFrame(() => requestAnimationFrame(() => {
  const p = document.querySelector('#pista')!, v = document.querySelector('#ventana')!;
  ok(new DOMMatrix(getComputedStyle(p).transform).m41 + v.clientWidth);   // 0 en reposo
}))));

test('CA-15: durante el gesto la rejilla se desplaza lo mismo que el dedo', { timeout: 60_000 }, async () => {
  await prepararPerfil();
  const { page, cdp, errores } = await abrir();
  const d = dedo(cdp), y = 400, x = 800;
  await d.poner(x, y);
  for (const dx of [-20, -60, -110, -150]) {
    await d.mover(x + dx, y);
    const real = await desplazamientoPista(page);
    assert.ok(Math.abs(real - dx) <= 2, `el dedo se movió ${dx} px y la rejilla ${real} px`);
  }
  // Hacia la izquierda de la primera página no hay nada: resistencia, no 1:1.
  await d.mover(x, y);
  await d.mover(x + 100, y);
  const resistencia = await desplazamientoPista(page);
  assert.ok(resistencia > 20 && resistencia < 50, `en el extremo debería frenar (${resistencia} px)`);
  await d.quitar();
  await esperarPagina(page, 0);
  assert.deepEqual(errores, []);
  await page.context().close();
});

test('CA-18: un gesto rápido y corto pasa de página; uno lento de la misma distancia, no', { timeout: 60_000 }, async () => {
  await prepararPerfil();
  const { page, cdp, errores } = await abrir();
  await deslizar(cdp, 800, 400, -80, 1000, 10);
  await espera(400);
  assert.equal(await paginaVisible(page), 0, 'el gesto lento no debe pasar de página');
  await deslizar(cdp, 800, 400, -80, 120, 6);
  await esperarPagina(page, 1);
  await page.locator('.hoja.actual .tecla[data-k="k3"]').waitFor();
  // Y de vuelta, rápido hacia la derecha.
  await deslizar(cdp, 600, 400, 80, 120, 6);
  await esperarPagina(page, 0);
  assert.deepEqual(errores, []);
  await page.context().close();
});

test('CA-16: en modo edición, deslizar rápido sobre una tecla cambia de página y no la mueve', { timeout: 60_000 }, async () => {
  await prepararPerfil();
  const antes = await leer();
  const { page, cdp, errores } = await abrir();
  await page.locator('[data-act="editar"]').click();
  const k = await centro(page, '.hoja.actual .tecla[data-k="k1"]');
  await deslizar(cdp, k.x, k.y, -260, 150, 6);
  await esperarPagina(page, 1);
  await espera(600);   // el guardado va con 250 ms de retraso: si se hubiera movido algo, ya estaría
  assert.equal((await leer()).revision, antes.revision, 'el perfil no debe cambiar');
  assert.equal(await page.locator('.fantasma-arrastre').count(), 0);
  assert.equal(await page.locator('.pantalla').count(), 0, 'no debe abrir el editor');
  assert.deepEqual(errores, []);
  await page.context().close();
});

test('CA-17: mantener 300 ms y mover arrastra la tecla; en el borde 600 ms pasa a la página vecina', { timeout: 60_000 }, async () => {
  await prepararPerfil();
  const { page, cdp, errores } = await abrir();
  await page.locator('[data-act="editar"]').click();
  const d = dedo(cdp);

  // Dentro de la misma página: de 0-0 al hueco 1-2.
  const k = await centro(page, '.hoja.actual .tecla[data-k="k1"]');
  const h = await centro(page, '.hoja.actual .celda[data-rc="1-2"]');
  await d.poner(k.x, k.y);
  await espera(400);
  assert.equal(await page.locator('.fantasma-arrastre').count(), 1, 'a los 300 ms la tecla se levanta');
  for (let i = 1; i <= 6; i++) { await d.mover(k.x + ((h.x - k.x) * i) / 6, k.y + ((h.y - k.y) * i) / 6); await espera(30); }
  await d.quitar();
  let p = await leer();
  for (let i = 0; i < 40 && !p.listas[0]!.pages[0]!['1-2']; i++) { await espera(100); p = await leer(); }
  assert.equal(p.listas[0]!.pages[0]!['1-2']?.id, 'k1');

  // A otra página: llevarla al borde derecho, esperar y soltarla en un hueco de la página 2.
  const k2 = await centro(page, '.hoja.actual .tecla[data-k="k2"]');
  const r = (await page.locator('#rejilla').boundingBox())!;
  await d.poner(k2.x, k2.y);
  await espera(400);
  for (let i = 1; i <= 6; i++) { await d.mover(k2.x + ((r.x + r.width - 8 - k2.x) * i) / 6, k2.y); await espera(30); }
  await espera(1000);
  assert.equal(await paginaVisible(page), 1, 'con la tecla en el borde pasa a la página siguiente');
  const destino = await centro(page, '.hoja.actual .celda[data-rc="2-3"]');
  for (let i = 1; i <= 6; i++) { await d.mover(r.x + r.width - 8 + ((destino.x - (r.x + r.width - 8)) * i) / 6, k2.y + ((destino.y - k2.y) * i) / 6); await espera(30); }
  await d.quitar();
  p = await leer();
  for (let i = 0; i < 40 && !p.listas[0]!.pages[1]!['2-3']; i++) { await espera(100); p = await leer(); }
  assert.equal(p.listas[0]!.pages[1]!['2-3']?.id, 'k2');
  assert.equal(p.listas[0]!.pages[0]!['0-1'], undefined, 'ya no está en la página 1');
  assert.deepEqual(errores, []);
  await page.context().close();
});

test('en modo edición, un toque corto sobre una tecla sigue abriendo el editor', { timeout: 60_000 }, async () => {
  await prepararPerfil();
  const { page, cdp, errores } = await abrir();
  await page.locator('[data-act="editar"]').click();
  const k = await centro(page, '.hoja.actual .tecla[data-k="k1"]');
  const d = dedo(cdp);
  await d.poner(k.x, k.y); await espera(80); await d.quitar();
  await page.locator('.pantalla #ed-t').waitFor();
  assert.deepEqual(errores, []);
  await page.context().close();
});

test('CA-19: deslizar mantiene 55 fps o más con la CPU 4 veces más lenta', { timeout: 60_000 }, async () => {
  await prepararPerfil();
  const { page, cdp, errores } = await abrir();
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.evaluate(() => {
    const w = window as unknown as { cuadros: number[] }; w.cuadros = [];
    const f = (t: number) => { w.cuadros.push(t); if (w.cuadros.length < 400) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
  // Un gesto largo y lento (sin cambiar de página) con eventos a ~120 Hz.
  const d = dedo(cdp);
  await d.poner(900, 400);
  for (let i = 1; i <= 90; i++) { await d.mover(900 - i * 2, 400); await espera(8); }
  await d.quitar();
  const fps = await page.evaluate(() => {
    const c = (window as unknown as { cuadros: number[] }).cuadros;
    const huecos = c.slice(1).map((t, i) => t - c[i]!).sort((a, b) => a - b);
    return 1000 / huecos[Math.floor(huecos.length / 2)]!;   // mediana: un fotograma suelto no cuenta
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  assert.ok(fps >= 55, `${fps.toFixed(1)} fps`);
  assert.deepEqual(errores, []);
  await page.context().close();
});

test('CA-20: con «reducir movimiento» no hay animaciones y deslizar funciona igual', { timeout: 60_000 }, async () => {
  await prepararPerfil();
  const { page, cdp, errores } = await abrir({ movimiento: 'reduce' });
  const d = dedo(cdp);
  await d.poner(800, 400);
  await d.mover(700, 400);
  assert.equal(await desplazamientoPista(page), 0, 'la rejilla no sigue al dedo');
  await d.mover(600, 400);
  await d.quitar();
  assert.equal(await paginaVisible(page), 1, 'el cambio es instantáneo al soltar');
  assert.equal(await page.locator('#pista.animando, #pista.siguiendo').count(), 0);
  const transicion = await page.locator('#pista').evaluate(e => getComputedStyle(e).transitionDuration);
  assert.equal(transicion, '0s');
  assert.deepEqual(errores, []);
  await page.context().close();
});

test('en la tablet no se puede ampliar con dos dedos y un dedo sigue desplazando', { timeout: 60_000 }, async () => {
  await prepararPerfil();
  const { page, errores } = await abrir();
  const r = await page.evaluate(() => {
    const t = document.querySelector('.hoja.actual .tecla')!;
    const toque = (id: number, x: number) => new Touch({ identifier: id, target: t, clientX: x, clientY: 300 });
    const mover = (dedos: Touch[]) => { const e = new TouchEvent('touchmove', { touches: dedos, cancelable: true, bubbles: true }); t.dispatchEvent(e); return e.defaultPrevented; };
    return {
      meta: document.querySelector('meta[name="viewport"]')!.getAttribute('content'),
      accion: getComputedStyle(document.documentElement).touchAction,
      dosDedos: mover([toque(1, 300), toque(2, 500)]),
      unDedo: mover([toque(1, 300)]),
    };
  });
  assert.match(r.meta!, /user-scalable=no/);
  assert.match(r.meta!, /maximum-scale=1/);
  assert.equal(r.accion, 'pan-x pan-y');
  assert.equal(r.dosDedos, true, 'el pellizco debe cancelarse');
  assert.equal(r.unDedo, false, 'un dedo no se cancela aquí (lo gestiona el deslizamiento)');
  assert.deepEqual(errores, []);
  await page.context().close();
});
