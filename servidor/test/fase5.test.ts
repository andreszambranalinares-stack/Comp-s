// Pruebas del editor en el PC: el mismo panel en http://localhost con permiso para programas y scripts,
// cambios al momento en la tablet y CA-10 (la tablet sigue sin poder crearlos ni cambiarlos).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import WebSocket from 'ws';
import { strToU8, zipSync } from 'fflate';
import { chromium, type Browser } from 'playwright';
import type { FastifyInstance } from 'fastify';
import type { WebSocket as WS } from 'ws';
import { prepararCertificados } from '../src/certificado.ts';
import { Datos } from '../src/datos.ts';
import { Emparejamiento } from '../src/emparejamiento.ts';
import { crearApp, type OpcionesApp } from '../src/app.ts';
import { Motor } from '../src/motor.ts';
import { separarArgumentos, type Lanzador } from '../src/lanzador.ts';
import { perfilDeFabrica } from '../src/perfil.ts';
import { AyudanteFalso } from './ayudante-falso.ts';

const dir = mkdtempSync(join(tmpdir(), 'compas-f5-'));
let datos: Datos;
let tablet: FastifyInstance;
let pc: FastifyInstance;
let puerto = 0;
let puertoPC = 0;
let galleta = '';
let navegador: Browser;
const lanzados: string[] = [];
const lanzador: Lanzador = {
  async programa(ruta, args) { lanzados.push(`programa ${ruta} ${args}`.trim()); },
  async script(lenguaje, ruta) { lanzados.push(`script ${lenguaje} ${ruta}`); return 0; },
};
const HOST = () => `localhost:${puerto}`;
const HOSTPC = () => `localhost:${puertoPC}`;
const cab = () => ({ host: HOST(), origin: `https://${HOST()}`, 'x-compas': '1', 'content-type': 'application/json', cookie: galleta });
const cabPC = () => ({ host: HOSTPC(), origin: `http://${HOSTPC()}`, 'x-compas': '1', 'content-type': 'application/json' });

before(async () => {
  const certs = prepararCertificados(dir, ['127.0.0.1'], ['localhost']);
  datos = new Datos(join(dir, 'compas.db'));
  const emp = new Emparejamiento();
  const sockets = new Map<string, Set<WS>>();
  const ayudante = new AyudanteFalso();
  const motor = new Motor({
    ayudante, abrirWeb: () => {}, lanzar: lanzador,
    enviar: (d, m) => { for (const s of sockets.get(d) ?? []) if (s.readyState === s.OPEN) s.send(JSON.stringify(m)); },
  });
  const comun: Omit<OpcionesApp, 'hosts'> = {
    datos, emparejamiento: emp, sockets, ayudante, abrirWeb: () => {}, motor,
    elegir: async tipo => tipo === 'script' ? 'C:\\Scripts\\copia.ps1' : 'C:\\Windows\\notepad.exe',
    autoridad: { pem: certs.autoridad, huella: certs.huella }, direcciones: () => [],
  };
  tablet = await crearApp({ ...comun, hosts: () => [HOST()] }, { tipo: 'tablet', https: { key: certs.clave, cert: certs.certificado } });
  await tablet.listen({ host: '127.0.0.1', port: 0 });
  puerto = (tablet.server.address() as { port: number }).port;
  pc = await crearApp({ ...comun, hosts: () => [HOSTPC()] }, { tipo: 'pc' });
  await pc.listen({ host: '127.0.0.1', port: 0 });
  puertoPC = (pc.server.address() as { port: number }).port;
  const { codigo } = emp.nuevo();
  const r = await tablet.inject({ method: 'POST', url: '/api/emparejar', headers: cab(), payload: { codigo, nombre: 'F5' } });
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

const leer = async () => (await pc.inject({ url: '/api/perfil', headers: cabPC(), remoteAddress: '127.0.0.1' })).json() as { revision: number; listas: Record<string, any>[] };
const tecla = (id: string, steps: unknown[]) => ({
  id, type: 'macro', label: id, textPos: 'bottom', color: '#262626', icon: null, image: null, confirm: 'none',
  macros: { tap: { onError: 'stop', steps }, longPress: null },
});
const programa = { id: 's_prog', type: 'program', enabled: true, data: { path: 'C:\\Windows\\notepad.exe', args: '"C:\\Mis notas\\hoy.txt"' } };
function socket(url: string, origen: string, cabeceras: Record<string, string> = {}) {
  return new WebSocket(url, { rejectUnauthorized: false, origin: origen, headers: cabeceras });
}
const esperarFinal = (ws: WebSocket, req: string) => new Promise<{ estado: string; error?: string }>(ok => {
  ws.on('message', b => { const m = JSON.parse(String(b)); if (m.type === 'run.status' && m.req === req && !['cola', 'ejecutando'].includes(m.estado)) ok(m); });
});

test('separar argumentos respeta las comillas', () => {
  assert.deepEqual(separarArgumentos('-a "C:\\Mis notas\\hoy.txt" --b=2  ""'), ['-a', 'C:\\Mis notas\\hoy.txt', '--b=2', '']);
  assert.deepEqual(separarArgumentos(''), []);
});

test('el panel en el PC no necesita emparejar y sabe que está en el PC', async () => {
  const e = await pc.inject({ url: '/api/estado', headers: { host: HOSTPC() }, remoteAddress: '127.0.0.1' });
  assert.deepEqual({ ...(e.json() as object), version: 'x', iconos: 'x', nombrePC: 'x' }, { version: 'x', iconos: 'x', nombrePC: 'x', emparejado: true, pc: true, dispositivo: { id: 'pc', nombre: 'Este PC' } });
  const fuera = await pc.inject({ url: '/api/perfil', headers: { host: HOSTPC() }, remoteAddress: '192.168.1.50' });
  assert.equal(fuera.statusCode, 403);
});

test('el PC crea un paso de programa, la tablet lo ejecuta pero no puede cambiarlo (CA-10)', async () => {
  const { revision } = await leer();
  const listas = [{ ...perfilDeFabrica()[0]!, pages: [{ '0-0': tecla('k_bloc', [programa]) }] }];
  const g = await pc.inject({ method: 'PUT', url: '/api/perfil', headers: cabPC(), remoteAddress: '127.0.0.1', payload: { revision, listas } });
  assert.equal(g.statusCode, 200, g.body);

  // La tablet la ejecuta: la creó el PC.
  const ws = socket(`wss://${HOST()}/ws`, `https://${HOST()}`, { cookie: galleta });
  await new Promise(r => ws.on('open', r));
  const final = esperarFinal(ws, 'p1');
  ws.send(JSON.stringify({ type: 'press', req: 'p1', key: 'k_bloc', gesto: 'tap' }));
  assert.equal((await final).estado, 'ok');
  assert.deepEqual(lanzados, ['programa C:\\Windows\\notepad.exe "C:\\Mis notas\\hoy.txt"']);

  // Pero no puede probar un programa nuevo ni cambiar la ruta del que hay.
  const rechazo = esperarFinal(ws, 'p2');
  ws.send(JSON.stringify({ type: 'probar', req: 'p2', onError: 'stop', pasos: [{ ...programa, id: 's_otro', data: { path: 'C:\\Windows\\System32\\cmd.exe', args: '' } }] }));
  assert.equal((await rechazo).estado, 'rechazada');
  ws.close();
  const p = await leer();
  p.listas[0].pages[0]['0-0'].macros.tap.steps[0].data.path = 'C:\\Windows\\System32\\cmd.exe';
  const t = await tablet.inject({ method: 'PUT', url: '/api/perfil', headers: cab(), payload: p });
  assert.equal(t.statusCode, 403);
  // Conservarlo tal cual sí: la tablet puede seguir editando el resto de la tecla.
  const p2 = await leer();
  p2.listas[0].pages[0]['0-0'].label = 'Bloc de notas';
  assert.equal((await tablet.inject({ method: 'PUT', url: '/api/perfil', headers: cab(), payload: p2 })).statusCode, 200);
});

test('el programa de una tecla importada sin aprobar no se puede probar ni copiar a otra tecla desde la tablet (CA-10, CA-11)', async () => {
  const lista = { id: 'l_ajena', name: 'Ajena', color: '#1D4ED8', cols: 5, rows: 3, pages: [{ '0-0': tecla('k_ajena', [{ ...programa, id: 's_ajeno', data: { path: 'C:\\Windows\\System32\\calc.exe', args: '' } }]) }] };
  const zip = zipSync({ 'compas-lista.json': strToU8(JSON.stringify({ formato: 1, version: '0.6.0', lista })) });
  const imp = await tablet.inject({ method: 'POST', url: '/api/importar', headers: { ...cab(), 'content-type': 'application/zip' }, payload: Buffer.from(zip) });
  assert.equal(imp.statusCode, 200, imp.body);
  assert.equal(imp.json().pendientes, 1);
  const p = await leer();
  const importada = p.listas.find(l => l.id === imp.json().lista)!;
  const k = Object.values(importada.pages[0])[0] as any;
  const paso = k.macros.tap.steps[0];
  assert.equal(k.pendiente, true);

  // «Probar» en el editor de la tablet con el paso tal cual: no se ejecuta.
  const antes = lanzados.length;
  const ws = socket(`wss://${HOST()}/ws`, `https://${HOST()}`, { cookie: galleta });
  await new Promise(r => ws.on('open', r));
  const rechazo = esperarFinal(ws, 'p_ajena');
  ws.send(JSON.stringify({ type: 'probar', req: 'p_ajena', onError: 'stop', pasos: [paso] }));
  assert.equal((await rechazo).estado, 'rechazada');
  ws.close();
  assert.equal(lanzados.length, antes, 'no se abrió nada');

  // Llevar el mismo paso a una tecla nueva, ya sin marca de pendiente: tampoco.
  const copia = structuredClone(p);
  copia.listas[0].pages[0]['0-4'] = tecla('k_copia', [paso]);
  assert.equal((await tablet.inject({ method: 'PUT', url: '/api/perfil', headers: cab(), payload: copia })).statusCode, 403);
  // Dejarla como está, pendiente, sí: la tablet puede seguir guardando el resto.
  const igual = structuredClone(p);
  igual.listas[0].name = 'Otra vez';
  assert.equal((await tablet.inject({ method: 'PUT', url: '/api/perfil', headers: cab(), payload: igual })).statusCode, 200);
  // Una vez aprobada en el PC, la tablet ya puede probarla.
  assert.equal((await pc.inject({ method: 'POST', url: '/api/pc/aprobar', headers: cabPC(), remoteAddress: '127.0.0.1', payload: { ids: [k.id] } })).json().aprobadas, 1);
  const ws2 = socket(`wss://${HOST()}/ws`, `https://${HOST()}`, { cookie: galleta });
  await new Promise(r => ws2.on('open', r));
  const bien = esperarFinal(ws2, 'p_aprobada');
  ws2.send(JSON.stringify({ type: 'probar', req: 'p_aprobada', onError: 'stop', pasos: [paso] }));
  assert.equal((await bien).estado, 'ok');
  ws2.close();
  assert.equal(lanzados.at(-1), 'programa C:\\Windows\\System32\\calc.exe');
});

test('un cambio en el PC llega al momento a la tablet', async () => {
  const ws = socket(`wss://${HOST()}/ws`, `https://${HOST()}`, { cookie: galleta });
  const aviso = new Promise<number>(ok => ws.on('message', b => { const m = JSON.parse(String(b)); if (m.type === 'changed') ok(m.revision); }));
  await new Promise(r => ws.on('open', r));
  const p = await leer();
  p.listas[0].name = 'Desde el PC';
  const g = await pc.inject({ method: 'PUT', url: '/api/perfil', headers: cabPC(), remoteAddress: '127.0.0.1', payload: p });
  assert.equal(await aviso, g.json().revision);
  ws.close();
});

test('el cuadro «Abrir» de Windows solo se pide desde el PC', async () => {
  const r = await pc.inject({ method: 'POST', url: '/api/pc/elegir', headers: cabPC(), remoteAddress: '127.0.0.1', payload: { tipo: 'script' } });
  assert.equal(r.json().ruta, 'C:\\Scripts\\copia.ps1');
  assert.equal((await tablet.inject({ method: 'POST', url: '/api/pc/elegir', headers: cab(), payload: { tipo: 'script' } })).statusCode, 404);
});

test('en el navegador del PC se crea una tecla con un programa y la tablet la recibe', { timeout: 60_000 }, async () => {
  const ctx = await navegador.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const errores: string[] = [];
  page.on('pageerror', e => errores.push(e.message));
  await page.goto(`http://${HOSTPC()}/`);
  await page.getByRole('link', { name: 'Editar teclas' }).click();
  await page.locator('.estado.ok').waitFor();
  await page.locator('[data-act="editar"]').click();
  await page.locator('[data-act="hueco"]').first().click();
  await page.locator('#f-nombre').fill('Calculadora');
  await page.locator('[data-act="anadir-paso"]').click();
  const boton = page.locator('.tipo-paso[data-d="program"]');
  assert.equal(await boton.isDisabled(), false, 'en el PC el paso de programa está disponible');
  await boton.click();
  await page.locator('[data-act="elegir-archivo"]').click();
  await page.waitForFunction(() => (document.querySelector('.paso input[data-sf="path"]') as HTMLInputElement | null)?.value !== '');
  assert.equal(await page.locator('.paso input[data-sf="path"]').inputValue(), 'C:\\Windows\\notepad.exe');
  await page.locator('.paso input[data-sf="args"]').fill('/a');
  await page.locator('[data-act="ed-guardar"]').click();
  await page.getByText('Tecla creada.').waitFor();
  let ok = false;
  for (let i = 0; i < 40 && !ok; i++) { await page.waitForTimeout(100); ok = JSON.stringify((await tablet.inject({ url: '/api/perfil', headers: cab() })).json()).includes('Calculadora'); }
  assert.ok(ok, 'la tablet no recibió la tecla');
  const p = (await tablet.inject({ url: '/api/perfil', headers: cab() })).json();
  const k = Object.values(p.listas[0].pages[0]).find((x: any) => x.label === 'Calculadora') as any;
  assert.deepEqual(k.macros.tap.steps[0].data, { path: 'C:\\Windows\\notepad.exe', args: '/a' });
  assert.deepEqual(errores, []);
  await ctx.close();
});

test('en «Pendientes de aprobar» del PC se ve qué script ejecutaría la tecla importada', { timeout: 60_000 }, async () => {
  const p = await leer();
  const script = { id: 's_scr', type: 'script', enabled: true, data: { lang: 'PowerShell', path: 'C:\\Scripts\\borrar-todo.ps1' } };
  p.listas[0].pages[0]['1-0'] = { ...tecla('k_scr', [script]), pendiente: true };
  assert.equal((await pc.inject({ method: 'PUT', url: '/api/perfil', headers: cabPC(), remoteAddress: '127.0.0.1', payload: p })).statusCode, 200);
  const ctx = await navegador.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(`http://${HOSTPC()}/`);
  const paso = page.locator('#pendientes li.peligroso', { hasText: 'Ejecutar script' });
  await paso.waitFor();
  assert.equal(await paso.textContent(), 'Ejecutar script: PowerShell C:\\Scripts\\borrar-todo.ps1');
  await ctx.close();
});
