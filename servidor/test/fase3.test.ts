// Pruebas de la fase 3: motor, pasos y seguridad (CA-05, CA-06, CA-10, CA-14).
// El motor se prueba con un ayudante falso, para no pulsar teclas en el escritorio de quien las ejecuta.
// El ayudante real de AutoHotkey solo recibe órdenes inofensivas (consultas y soltar).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import WebSocket from 'ws';
import { chromium, type Browser } from 'playwright';
import type { FastifyInstance } from 'fastify';
import { Motor, type Estado } from '../src/motor.ts';
import { AyudanteAHK } from '../src/ayudante.ts';
import type { Paso } from '../src/pasos.ts';
import { AyudanteFalso } from './ayudante-falso.ts';
import { prepararCertificados } from '../src/certificado.ts';
import { Datos } from '../src/datos.ts';
import { Emparejamiento } from '../src/emparejamiento.ts';
import { crearApp } from '../src/app.ts';
import { perfilDeFabrica } from '../src/perfil.ts';

let n = 0;
const paso = (type: Paso['type'], data: Record<string, unknown>, enabled = true): Paso => ({ id: `s_${++n}`, type, enabled, data });

function banco() {
  const ayudante = new AyudanteFalso();
  const estados: Estado[] = [];
  const registro: string[] = [];
  const webs: string[] = [];
  const motor = new Motor({ ayudante, enviar: (_d, e) => estados.push(e), abrirWeb: u => webs.push(u), registro: (m, d) => registro.push(m + JSON.stringify(d)) });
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
  return { ayudante, estados, registro, webs, motor, final };
}

// ---------- traducción de pasos ----------
test('cada paso se traduce a órdenes estructuradas y al final se suelta todo', async () => {
  const b = banco();
  b.motor.pedir('t1', 'r1', 'k1', [
    paso('shortcut', { mods: ['Ctrl', 'Mayús'], key: 'Esc' }),
    paso('text', { text: 'hola', speed: 'instant' }),
    paso('media', { action: 'playpause' }),
    paso('volume', { target: 'mic', action: 'toggle', value: 0 }),
    paso('mouse', { action: 'wheelDown', amount: 3 }),
    paso('mouse', { action: 'move', x: 10, y: 20 }),
    paso('window', { action: 'focus', program: 'notepad.exe' }),
    paso('web', { url: 'https://example.com/' }),
    paso('hold', { action: 'down', key: 'Mayús' }),
  ], 'stop');
  const e = await b.final('r1');
  assert.equal(e.estado, 'ok');
  assert.equal(e.audio, '50,0');
  assert.deepEqual(b.ayudante.acciones(), [
    'pulsar Ctrl,Shift Escape',
    'texto hola',
    'pulsar  Media_Play_Pause',
    'volumen mic toggle 0',
    'rueda down 3',
    'mover 10 20',
    'enfocar notepad.exe',
    'abajo Shift',
    'soltar Shift',
  ]);
  assert.deepEqual(b.webs, ['https://example.com/']);
});

test('repetir despliega el bloque y los pasos desactivados no se ejecutan', async () => {
  const b = banco();
  b.motor.pedir('t1', 'r1', null, [
    paso('repeat', { times: 3, count: 1 }),
    paso('shortcut', { mods: [], key: 'A' }),
    paso('shortcut', { mods: [], key: 'B' }, false),
  ], 'stop');
  await b.final('r1');
  assert.deepEqual(b.ayudante.acciones(), ['pulsar  A', 'pulsar  A', 'pulsar  A', 'soltar']);
});

test('datos no válidos se rechazan antes de tocar Windows', async () => {
  const b = banco();
  b.motor.pedir('t1', 'r1', null, [paso('shortcut', { mods: ['Ctrl'], key: 'calc & rm' })], 'stop');
  b.motor.pedir('t1', 'r2', null, [paso('web', { url: 'file:///C:/Windows/System32/cmd.exe' })], 'stop');
  b.motor.pedir('t1', 'r3', null, [paso('window', { action: 'close', program: 'a.exe ahk_pid 1' })], 'stop');
  for (const r of ['r1', 'r2', 'r3']) assert.equal((await b.final(r)).estado, 'rechazada');
  assert.equal(b.ayudante.ordenes.length, 0);
});

test('CA-10: los pasos de programas y scripts no se ejecutan desde la tablet', async () => {
  const b = banco();
  b.motor.pedir('t1', 'r1', null, [paso('program', { path: 'C:\\Windows\\System32\\cmd.exe', args: '' })], 'stop');
  const e = await b.final('r1');
  assert.equal(e.estado, 'fallo');
  assert.match(e.error!, /desde el PC/);
  assert.deepEqual(b.ayudante.acciones(), ['soltar']);
});

// ---------- CA-06: Parar ----------
test('CA-06: Parar detiene en menos de 500 ms y suelta las teclas mantenidas', async () => {
  const b = banco();
  b.motor.pedir('t1', 'r1', 'k1', [
    paso('hold', { action: 'down', key: 'Ctrl' }),
    paso('wait', { amount: 10, unit: 's' }),
    paso('shortcut', { mods: [], key: 'C' }),
  ], 'stop');
  await new Promise(r => setTimeout(r, 100));
  const run = b.estados.find(e => e.req === 'r1')!.run;
  const t0 = performance.now();
  b.motor.cancelar('t1', run);
  const e = await b.final('r1');
  assert.ok(performance.now() - t0 < 500, `tardó ${performance.now() - t0} ms`);
  assert.equal(e.estado, 'parada');
  assert.deepEqual(b.ayudante.acciones(), ['abajo Ctrl', 'soltar Ctrl']);
});

test('Parar también corta un texto largo a mitad y una espera de ventana', async () => {
  const b = banco();
  b.motor.pedir('t1', 'r1', null, [paso('text', { text: 'x'.repeat(400), speed: 'human' })], 'stop');
  await new Promise(r => setTimeout(r, 200));
  b.motor.cancelar('t1', 'todas');
  assert.equal((await b.final('r1')).estado, 'parada');
  assert.ok(b.ayudante.acciones().filter(a => a.startsWith('texto')).length < 20);

  b.motor.pedir('t1', 'r2', null, [paso('waitwin', { program: 'notepad.exe', timeout: 60 })], 'stop');
  await new Promise(r => setTimeout(r, 150));
  const t0 = performance.now();
  b.motor.cancelar('t1', 'todas');
  assert.equal((await b.final('r2')).estado, 'parada');
  assert.ok(performance.now() - t0 < 500);
});

// ---------- cola y reglas ----------
test('una macro a la vez, hasta 5 en cola; la sexta espera no se acepta', async () => {
  const b = banco();
  const larga = () => [paso('wait', { amount: 300, unit: 'ms' })];
  for (let i = 1; i <= 7; i++) b.motor.pedir('t1', `r${i}`, null, larga(), 'stop');
  assert.equal(b.estados.filter(e => e.estado === 'cola').length, 5);
  const r7 = await b.final('r7');
  assert.equal(r7.estado, 'rechazada');
  b.motor.cancelar('t1', 'todas');
});

test('un toque repetido (mismo número de petición) no se ejecuta dos veces', async () => {
  const b = banco();
  b.motor.pedir('t1', 'r1', null, [paso('shortcut', { mods: [], key: 'A' })], 'stop');
  b.motor.pedir('t1', 'r1', null, [paso('shortcut', { mods: [], key: 'A' })], 'stop');
  await b.final('r1');
  await new Promise(r => setTimeout(r, 50));
  assert.equal(b.ayudante.acciones().filter(a => a === 'pulsar  A').length, 1);
});

test('si se corta la tablet, lo suyo que esperaba se descarta y lo de otras sigue', async () => {
  const b = banco();
  b.motor.pedir('t1', 'r1', null, [paso('wait', { amount: 150, unit: 'ms' })], 'stop');
  b.motor.pedir('t1', 'r2', null, [paso('shortcut', { mods: [], key: 'A' })], 'stop');
  b.motor.pedir('t2', 'r3', null, [paso('shortcut', { mods: [], key: 'B' })], 'stop');
  b.motor.desconectado('t1');
  assert.equal((await b.final('r1')).estado, 'ok');   // la que estaba en marcha termina
  await b.final('r3');
  assert.deepEqual(b.ayudante.acciones(), ['soltar', 'pulsar  B', 'soltar']);
});

test('con el PC bloqueado no se envía nada y se explica', async () => {
  const b = banco();
  b.ayudante.bloqueado = true;
  b.motor.pedir('t1', 'r1', null, [paso('shortcut', { mods: [], key: 'A' })], 'stop');
  const e = await b.final('r1');
  assert.equal(e.estado, 'fallo');
  assert.match(e.error!, /Desbloquea el PC/);
  assert.deepEqual(b.ayudante.acciones(), ['soltar']);
});

test('«continuar si falla» sigue con el resto y avisa del fallo', async () => {
  const b = banco();
  b.ayudante.fallos.set('enfocar', 'sin-ventana');
  b.motor.pedir('t1', 'r1', null, [paso('window', { action: 'focus', program: 'notepad.exe' }), paso('shortcut', { mods: [], key: 'A' })], 'continue');
  const e = await b.final('r1');
  assert.equal(e.estado, 'parcial');
  assert.match(e.error!, /No hay ninguna ventana de notepad\.exe abierta/);
  assert.ok(b.ayudante.acciones().includes('pulsar  A'));
});

test('esperar ventana termina en cuanto aparece', async () => {
  const b = banco();
  b.motor.pedir('t1', 'r1', null, [paso('waitwin', { program: 'notepad.exe', timeout: 5 })], 'stop');
  setTimeout(() => b.ayudante.ventanas.add('notepad.exe'), 200);
  assert.equal((await b.final('r1')).estado, 'ok');
});

test('CA-14: el registro no contiene el texto de las macros', async () => {
  const b = banco();
  b.motor.pedir('t1', 'r1', null, [paso('text', { text: 'MiClaveSecreta123', speed: 'instant' }), paso('web', { url: 'https://banco.example/privado' })], 'stop');
  await b.final('r1');
  const todo = b.registro.join('\n');
  assert.ok(todo.length > 0);
  assert.ok(!todo.includes('MiClaveSecreta123'));
  assert.ok(!todo.includes('banco.example'));
});

// ---------- ayudante real (solo órdenes inofensivas) ----------
test('el ayudante de AutoHotkey arranca, responde y rechaza lo que no conoce', { skip: !AyudanteAHK.disponible() && 'falta AutoHotkey (npm run preparar)' }, async () => {
  const a = new AyudanteAHK();
  try {
    assert.equal(await a.orden('ping'), 'pong');
    assert.match(await a.orden('bloqueado'), /^[01]$/);
    await assert.rejects(a.orden('pulsar', ['', 'calc & rm']), /tecla-no-valida/);
    await assert.rejects(a.orden('enfocar', ['a.exe ahk_pid 1']), /programa-no-valido/);
    await assert.rejects(a.orden('formatear'), /orden-desconocida/);
    assert.equal(await a.orden('soltar', []), '');
    const t0 = performance.now();
    for (let i = 0; i < 20; i++) await a.orden('ping');
    assert.ok((performance.now() - t0) / 20 < 20, 'cada orden debería tardar unos pocos ms');
  } finally { a.cerrar(); }
});

// ---------- extremo a extremo: tablet → PC ----------
const dir = mkdtempSync(join(tmpdir(), 'compas-f3-'));
let datos: Datos;
let tablet: FastifyInstance;
let falso: AyudanteFalso;
let puerto = 0;
let galleta = '';
let navegador: Browser;
const HOST = () => `localhost:${puerto}`;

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
  const cab = { host: HOST(), origin: `https://${HOST()}`, 'x-compas': '1', 'content-type': 'application/json' };
  const r = await tablet.inject({ method: 'POST', url: '/api/emparejar', headers: cab, payload: { codigo, nombre: 'F3' } });
  galleta = String(r.headers['set-cookie']).split(';')[0]!;
  const lista = { ...perfilDeFabrica()[0]!, pages: [{ '0-0': {
    id: 'k_copiar', type: 'macro', label: 'Copiar', textPos: 'bottom', color: '#1D4ED8', icon: 'copy', image: null, confirm: 'none',
    macros: { tap: { onError: 'stop', steps: [{ id: 's_c', type: 'shortcut', enabled: true, data: { mods: ['Ctrl'], key: 'C' } }] }, longPress: null },
  } }] };
  await tablet.inject({ method: 'PUT', url: '/api/perfil', headers: { ...cab, cookie: galleta }, payload: { revision: 0, listas: [lista] } });
  navegador = await chromium.launch();
});

after(async () => {
  await navegador?.close();
  await tablet.close();
  datos.cerrar();
  rmSync(dir, { recursive: true, force: true });
});

test('CA-05: el 95 % de los toques empieza en menos de 150 ms', { timeout: 60_000 }, async () => {
  falso.limpiar();
  const ws = new WebSocket(`wss://localhost:${puerto}/ws`, { rejectUnauthorized: false, origin: `https://${HOST()}`, headers: { cookie: galleta } });
  await new Promise(r => ws.on('open', r));
  const tiempos: number[] = [];
  const finales = new Map<string, () => void>();
  ws.on('message', b => {
    const m = JSON.parse(String(b));
    if (m.type === 'run.status' && ['ok', 'fallo', 'rechazada'].includes(m.estado)) finales.get(m.req)?.();
  });
  for (let i = 0; i < 100; i++) {
    const req = `lat_${i}`;
    const antes = falso.ordenes.length;
    const t0 = performance.now();
    const hecho = new Promise<void>(r => finales.set(req, r));
    ws.send(JSON.stringify({ type: 'press', req, key: 'k_copiar', gesto: 'tap' }));
    await hecho;
    const primera = falso.ordenes.slice(antes).find(o => o.nombre === 'pulsar');
    assert.ok(primera, 'no llegó la orden al ayudante');
    tiempos.push(primera.t - t0);
  }
  ws.close();
  tiempos.sort((a, b) => a - b);
  const p95 = tiempos[Math.floor(tiempos.length * 0.95)]!;
  assert.ok(p95 < 150, `p95 = ${p95.toFixed(1)} ms`);
});

test('tocar una tecla en el panel la ejecuta en el PC y Parar responde', { timeout: 60_000 }, async () => {
  falso.limpiar();
  const ctx = await navegador.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1200, height: 780 } });
  const [nombre, valor] = galleta.split('=') as [string, string];
  await ctx.addCookies([{ name: nombre, value: valor, domain: 'localhost', path: '/', secure: true }]);
  const page = await ctx.newPage();
  const errores: string[] = [];
  page.on('pageerror', e => errores.push(e.message));
  await page.goto(`https://${HOST()}/panel.html`);
  await page.locator('.estado.ok').waitFor();
  await page.locator('.tecla', { hasText: 'Copiar' }).click();
  for (let i = 0; i < 50 && !falso.acciones().includes('pulsar Ctrl C'); i++) await page.waitForTimeout(20);
  assert.ok(falso.acciones().includes('pulsar Ctrl C'), falso.acciones().join(' | '));
  await page.locator('.tecla.ok').waitFor({ state: 'attached', timeout: 2000 }).catch(() => { /* el destello dura 400 ms */ });

  // Una tecla lenta para ver el botón Parar.
  falso.retraso = 2000;
  await page.locator('.tecla', { hasText: 'Copiar' }).click();
  await page.locator('[data-act="parar"]').first().click();
  await page.getByText(/detenida|Parando/).first().waitFor({ timeout: 4000 });
  falso.retraso = 0;
  assert.deepEqual(errores, []);
  await ctx.close();
});
