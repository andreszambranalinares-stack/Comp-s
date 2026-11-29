// Pruebas de la ficha 09 (acciones de Windows y fallos que no avisan): CA-34 a CA-41.
// El ayudante es falso: ninguna prueba bloquea, suspende ni apaga el PC.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import WebSocket from 'ws';
import { chromium, type Browser } from 'playwright';
import type { FastifyInstance } from 'fastify';
import { Motor, type Estado } from '../src/motor.ts';
import type { Paso } from '../src/pasos.ts';
import { revisar, type Lista } from '../src/perfil.ts';
import { prepararCertificados } from '../src/certificado.ts';
import { Datos } from '../src/datos.ts';
import { Emparejamiento } from '../src/emparejamiento.ts';
import { crearApp } from '../src/app.ts';
import { AyudanteFalso } from './ayudante-falso.ts';
import { spawn } from 'node:child_process';
import { AyudanteAHK, RUTA_AHK, RUTA_SCRIPT } from '../src/ayudante.ts';

let n = 0;
const paso = (type: Paso['type'], data: Record<string, unknown>): Paso => ({ id: `w_${++n}`, type, enabled: true, data });

function banco(cuentaAtrasMs = 300) {
  const ayudante = new AyudanteFalso();
  const estados: Estado[] = [];
  const motor = new Motor({ ayudante, enviar: (_d, e) => estados.push(e), abrirWeb: () => {}, cuentaAtrasMs });
  const final = (req: string) => new Promise<Estado>((ok, mal) => {
    const fin = Date.now() + 5000;
    const mirar = () => {
      const e = estados.find(x => x.req === req && !['cola', 'ejecutando'].includes(x.estado));
      if (e) return ok(e);
      if (Date.now() > fin) return mal(new Error(`sin estado final para ${req}`));
      setTimeout(mirar, 5);
    };
    mirar();
  });
  return { ayudante, estados, motor, final };
}

// ---------- motor ----------
test('CA-34: un atajo Win+L manda la orden bloquear y ninguna pulsación', async () => {
  const b = banco();
  b.motor.pedir('t', 'r', null, [paso('shortcut', { mods: ['Win'], key: 'L' })], 'stop');
  assert.equal((await b.final('r')).estado, 'ok');
  assert.deepEqual(b.ayudante.acciones(), ['bloquear', 'soltar']);
});

test('CA-35: cada acción del paso «Windows» manda su orden y nada más', async () => {
  const ordenes = { lock: 'bloquear', screenoff: 'apagar-pantalla', sleep: 'suspender', restart: 'reiniciar', shutdown: 'apagar' };
  for (const [accion, orden] of Object.entries(ordenes)) {
    const b = banco(20);
    b.motor.pedir('t', accion, null, [paso('system', { action: accion })], 'stop');
    assert.equal((await b.final(accion)).estado, 'ok', accion);
    assert.deepEqual(b.ayudante.acciones(), [orden, 'soltar'], accion);
  }
});

test('CA-36: con una ventana de administrador delante, el atajo falla con el aviso y se sueltan las teclas', async () => {
  const b = banco();
  b.ayudante.fallos.set('pulsar', 'ventana-elevada');
  b.motor.pedir('t', 'r', null, [paso('shortcut', { mods: ['Ctrl'], key: 'C' })], 'stop');
  const e = await b.final('r');
  assert.equal(e.estado, 'fallo');
  assert.match(e.error!, /abierta como administrador/);
  assert.equal(b.ayudante.acciones().at(-1), 'soltar');
});

test('CA-38: reiniciar y apagar esperan la cuenta atrás y Parar la cancela sin mandar nada', async () => {
  const b = banco(300);
  b.motor.pedir('t', 'r', null, [paso('system', { action: 'shutdown' })], 'stop');
  await new Promise(r => setTimeout(r, 100));
  const ejecutando = b.estados.find(e => e.estado === 'ejecutando' && e.cuentaAtras);
  assert.equal(ejecutando?.cuentaAtras, 300);
  b.motor.cancelar('t', ejecutando!.run);
  assert.equal((await b.final('r')).estado, 'parada');
  assert.ok(!b.ayudante.acciones().includes('apagar'));
});

test('CA-41: el motor rechaza Ctrl+Alt+Supr con un aviso que lleva al paso «Windows»', async () => {
  const b = banco();
  b.motor.pedir('t', 'r', null, [paso('shortcut', { mods: ['Ctrl', 'Alt'], key: 'Supr' })], 'stop');
  const e = await b.final('r');
  assert.equal(e.estado, 'fallo');
  assert.match(e.error!, /Ctrl\+Alt\+Supr/);
  assert.deepEqual(b.ayudante.acciones(), ['soltar']);
});

// ---------- confirmación obligatoria ----------
const tecla = (confirm: string, accion: string, donde: 'tap' | 'long' = 'tap') => {
  const p = paso('system', { action: accion });
  return {
    id: `k_${++n}`, type: 'macro', label: 'PC', textPos: 'bottom', color: '#262626', icon: null, image: null, confirm,
    macros: { tap: { onError: 'stop', steps: donde === 'tap' ? [p] : [] }, longPress: donde === 'long' ? { onError: 'stop', steps: [p] } : null },
  };
};
const perfil = (k: ReturnType<typeof tecla>): Lista[] => [{ id: 'l_w', name: 'Windows', color: '#1D4ED8', cols: 5, rows: 3, pages: [{ '0-0': k }] }] as unknown as Lista[];

test('CA-37: suspender, reiniciar o apagar no se guardan en una tecla sin confirmación, ni desde el PC', () => {
  for (const accion of ['sleep', 'restart', 'shutdown']) {
    for (const esPC of [false, true]) assert.equal(revisar(perfil(tecla('none', accion)), [], esPC)?.codigo, 400, `${accion} ${esPC}`);
    assert.equal(revisar(perfil(tecla('hold', accion)), []), null);
    assert.equal(revisar(perfil(tecla('dialog', accion)), []), null);
    assert.equal(revisar(perfil(tecla('none', accion, 'long')), []), null);
  }
  assert.equal(revisar(perfil(tecla('none', 'lock')), []), null);
  assert.equal(revisar(perfil(tecla('none', 'screenoff')), []), null);
});

// ---------- app: press sobre un perfil restaurado y cuadro «Abrir» ----------
const dir = mkdtempSync(join(tmpdir(), 'compas-windows-'));
let datos: Datos;
let tablet: FastifyInstance;
let pc: FastifyInstance;
let falso: AyudanteFalso;
let motor: Motor;
let puerto = 0;
let galleta = '';
let navegador: Browser;
const HOST = () => `localhost:${puerto}`;
const cab = () => ({ host: HOST(), origin: `https://${HOST()}`, 'x-compas': '1', 'content-type': 'application/json', cookie: galleta });

before(async () => {
  const certs = prepararCertificados(dir, ['127.0.0.1'], ['localhost']);
  datos = new Datos(join(dir, 'compas.db'));
  const emp = new Emparejamiento();
  falso = new AyudanteFalso();
  const sockets = new Map();
  motor = new Motor({ ayudante: falso, abrirWeb: () => {}, cuentaAtrasMs: 20, enviar: (d, m) => { for (const s of sockets.get(d) ?? []) s.send(JSON.stringify(m)); } });
  const comun = {
    datos, emparejamiento: emp, sockets, ayudante: falso, abrirWeb: () => {}, motor,
    autoridad: { pem: certs.autoridad, huella: certs.huella }, direcciones: () => [],
    // Un cuadro «Abrir» que nadie cierra nunca (CA-40).
    elegir: () => new Promise<string>(() => {}),
  };
  tablet = await crearApp({ ...comun, hosts: () => [HOST()] }, { tipo: 'tablet', https: { key: certs.clave, cert: certs.certificado } });
  await tablet.listen({ host: '127.0.0.1', port: 0 });
  puerto = (tablet.server.address() as { port: number }).port;
  pc = await crearApp({ ...comun, hosts: () => ['127.0.0.1:1'] }, { tipo: 'pc' });
  const { codigo } = emp.nuevo();
  const r = await tablet.inject({ method: 'POST', url: '/api/emparejar', headers: cab(), payload: { codigo, nombre: 'Windows' } });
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

function conectar(): Promise<{ ws: WebSocket; estados: Estado[] }> {
  return new Promise((ok, mal) => {
    const ws = new WebSocket(`wss://${HOST()}/ws`, { headers: { cookie: galleta, origin: `https://${HOST()}` }, rejectUnauthorized: false });
    const estados: Estado[] = [];
    ws.on('message', b => { const m = JSON.parse(String(b)); if (m.type === 'run.status') estados.push(m); });
    ws.on('open', () => { ws.send(JSON.stringify({ type: 'hello', version: '0' })); ok({ ws, estados }); });
    ws.on('error', mal);
  });
}
const esperarEstado = async (estados: Estado[], req: string) => {
  for (let i = 0; i < 200; i++) {
    const e = estados.find(x => x.req === req && !['cola', 'ejecutando'].includes(x.estado));
    if (e) return e;
    await new Promise(r => setTimeout(r, 10));
  }
  throw new Error(`sin estado para ${req}`);
};

test('CA-37: un press sobre un perfil restaurado sin confirmación se rechaza y no apaga nada', async () => {
  const k = tecla('none', 'shutdown');
  // Restaurar una copia escribe el perfil sin pasar por revisar.
  datos.guardarPerfil(datos.leerPerfil().revision, perfil(k));
  const { ws, estados } = await conectar();
  falso.limpiar();
  ws.send(JSON.stringify({ type: 'press', req: 'rp1', key: k.id, gesto: 'tap' }));
  const e = await esperarEstado(estados, 'rp1');
  ws.close();
  assert.equal(e.estado, 'rechazada');
  assert.match(e.error!, /necesita confirmación/);
  assert.deepEqual(falso.acciones(), []);
});

test('CA-40: con el cuadro «Abrir» abierto, las macros siguen funcionando', async () => {
  void pc.inject({ method: 'POST', url: '/api/pc/elegir', headers: { host: '127.0.0.1:1', origin: 'http://127.0.0.1:1', 'x-compas': '1', 'content-type': 'application/json' }, remoteAddress: '127.0.0.1', payload: { tipo: 'programa' } });
  await new Promise(r => setTimeout(r, 50));
  falso.limpiar();
  const estados: Estado[] = [];
  const m = new Motor({ ayudante: falso, abrirWeb: () => {}, enviar: (_d, e) => estados.push(e) });
  m.pedir('t', 'r40', null, [paso('shortcut', { mods: ['Ctrl'], key: 'C' })], 'stop');
  assert.equal((await esperarEstado(estados, 'r40')).estado, 'ok');
  assert.ok(!falso.ordenes.some(o => o.nombre === 'elegir'), 'el cuadro no pasa por el ayudante de las macros');
});

test('CA-41: el editor marca Ctrl+Alt+Supr en rojo y «Bloquear el PC» crea el paso «Windows»', { timeout: 60_000 }, async () => {
  const { revision } = datos.leerPerfil();
  datos.guardarPerfil(revision, [{ id: 'l_e', name: 'Editor', color: '#1D4ED8', cols: 5, rows: 3, pages: [{}] }] as unknown as Lista[]);
  const ctx = await navegador.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1200, height: 780 }, hasTouch: true });
  const [nombre, valor] = galleta.split('=') as [string, string];
  await ctx.addCookies([{ name: nombre, value: valor, domain: 'localhost', path: '/', secure: true, httpOnly: true, sameSite: 'Strict' }]);
  const page = await ctx.newPage();
  const errores: string[] = [];
  page.on('pageerror', e => errores.push(e.message));
  await page.goto(`https://${HOST()}/panel.html`);
  await page.locator('.estado.ok').waitFor({ timeout: 10_000 });
  await page.locator('[data-act="editar"]').click();
  await page.locator('[data-act="hueco"]').first().click();
  await page.locator('#ed-t').waitFor();
  // Ctrl+Alt+Supr
  await page.locator('[data-act="anadir-paso"]').click();
  await page.locator('.tipo-paso[data-d="shortcut"]').click();
  await page.locator('.chip[data-v="Ctrl"]').click();
  await page.locator('.chip[data-v="Alt"]').click();
  await page.locator('.paso-form select[data-sf="key"]').selectOption('Supr');
  await page.locator('[data-act="ed-guardar"]').click();
  await page.locator('.paso.err').waitFor();
  assert.match(await page.locator('.paso.err').innerText(), /Ctrl\+Alt\+Supr/);
  // «Atajos comunes» › «Bloquear el PC» convierte el paso en «Windows › Bloquear el PC».
  await page.locator('.sel-comun').selectOption({ label: 'Bloquear el PC · paso «Windows»' });
  assert.match(await page.locator('.paso .s').first().innerText(), /Bloquear el PC/);
  // Apagar en la pulsación corta: el editor le pone «Mantener 1 s» y lo dice.
  await page.locator('[data-act="anadir-paso"]').click();
  await page.locator('.tipo-paso[data-d="system"]').click();
  await page.locator('.paso-form select[data-sf="action"]').last().selectOption('shutdown');
  assert.match(await page.locator('#avisos').innerText(), /Mantener 1 s/);
  assert.equal(await page.locator('[data-act="confirm"][data-v="hold"]').getAttribute('aria-pressed'), 'true');
  await page.locator('[data-act="ed-guardar"]').click();
  await page.waitForFunction(() => !document.querySelector('#ed-t'));
  for (let i = 0; i < 100 && !Object.keys(datos.leerPerfil().listas[0]!.pages[0]!).length; i++) await new Promise(r => setTimeout(r, 50));
  const guardada = Object.values(datos.leerPerfil().listas[0]!.pages[0]!)[0] as unknown as { confirm: string; macros: { tap: { steps: Paso[] } } };
  assert.equal(guardada.confirm, 'hold');
  assert.deepEqual(guardada.macros.tap.steps.map(s => [s.type, s.data.action]), [['system', 'lock'], ['system', 'shutdown']]);
  assert.deepEqual(errores, []);
  await ctx.close();
});

test('CA-39: el ayudante real no ejecuta una orden caducada', { skip: !AyudanteAHK.disponible() && 'falta AutoHotkey (npm run preparar)' }, async () => {
  const p = spawn(RUTA_AHK, ['/ErrorStdOut', '/CP65001', RUTA_SCRIPT], { windowsHide: true, stdio: 'pipe' });
  let salida = '';
  p.stdout.setEncoding('utf8').on('data', (t: string) => { salida += t; });
  const ahora = Date.now();
  p.stdin.write(`1\t${ahora - 1}\tping\n2\t${ahora + 5000}\tping\n`);
  for (let i = 0; i < 100 && salida.split('\n').length < 3; i++) await new Promise(r => setTimeout(r, 20));
  p.stdin.end(); p.kill();
  assert.deepEqual(salida.trim().split(/\r?\n/), ['1\terror\tcaducada', '2\tok\tpong']);
});
