// Pruebas con Windows de verdad: el motor y el ayudante real pulsan teclas en un Bloc de notas
// abierto para la ocasión y se comprueba el resultado leyendo Windows (mirar.ahk).
// Mueven ventanas y el ratón un momento, por eso no van en «npm run prueba». Uso: npm run prueba:real
// IMPORTANTE: no toques el ratón ni el teclado mientras corren (unos 20 s). Antes de cada macro que
// pulsa teclas se comprueba que el Bloc de notas está delante; si no, la prueba falla sin enviar nada.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AyudanteAHK, RUTA_AHK } from '../../src/ayudante.ts';
import { Motor, type Estado } from '../../src/motor.ts';
import type { Paso } from '../../src/pasos.ts';

const MIRAR = join(dirname(fileURLToPath(import.meta.url)), 'mirar.ahk');
const mirar = (orden: string, arg = '') => execFileSync(RUTA_AHK, ['/ErrorStdOut', MIRAR, orden, arg], { timeout: 10_000 }).toString('utf8');
// El Bloc de notas procesa las teclas a su ritmo: se espera un poco antes de leer su contenido.
const leerBloc = async () => { await pausa(150); return mirar('texto', String(bloc.pid)); };
const pausa = (ms: number) => new Promise(r => setTimeout(r, ms));

let ayudante: AyudanteAHK;
let motor: Motor;
let bloc: ChildProcess;
const estados: Estado[] = [];
let n = 0;
const paso = (type: Paso['type'], data: Record<string, unknown>): Paso => ({ id: `s${++n}`, type, enabled: true, data });

const TECLADO = new Set(['shortcut', 'hold', 'text']);
async function ejecutar(pasos: Paso[], onError: 'stop' | 'continue' = 'stop', delanteDebe = 'notepad.exe'): Promise<Estado> {
  if (pasos.some(p => TECLADO.has(p.type)) && pasos[0]?.type !== 'window') {
    const activa = mirar('activa').toLowerCase();
    if (activa !== delanteDebe) throw new Error(`Delante está ${activa}, no ${delanteDebe}: no se envía ninguna tecla.`);
  }
  const req = `r${++n}`;
  motor.pedir('prueba', req, null, pasos, onError);
  for (let i = 0; i < 300; i++) {
    const e = estados.find(x => x.req === req && !['cola', 'ejecutando'].includes(x.estado));
    if (e) return e;
    await pausa(20);
  }
  throw new Error('la macro no terminó');
}

/** Vacía el Bloc de notas (sin teclas: Ctrl + A es «Abrir» en el Bloc de notas en español) y lo pone delante. */
async function blocLimpio() {
  mirar('limpiar', String(bloc.pid));
  const e = await ejecutar([paso('window', { action: 'focus', program: 'notepad.exe' })]);
  assert.equal(e.estado, 'ok', e.error);
  assert.equal((await leerBloc()), '');
}

const omitir = !AyudanteAHK.disponible() && 'falta AutoHotkey (npm run preparar)';

before(async () => {
  if (omitir) return;
  console.log('Pruebas reales: no toques el teclado ni el ratón durante unos 20 segundos.');
  await pausa(3000);
  ayudante = new AyudanteAHK();
  motor = new Motor({ ayudante, enviar: (_d, e) => estados.push(e), abrirWeb: () => {} });
  bloc = spawn('notepad.exe', [], { stdio: 'ignore' });
  for (let i = 0; i < 50 && await ayudante.orden('existe', ['notepad.exe']) !== '1'; i++) await pausa(100);
});

after(async () => {
  if (omitir) return;
  await ayudante.orden('soltar', []).catch(() => {});
  ayudante.cerrar();
  try { bloc.kill(); } catch { /* ya cerrado */ }
});

test('texto con tildes, eñe, símbolos y saltos de línea', { skip: omitir }, async () => {
  await blocLimpio();
  const texto = 'Hola ñandú: áéíóú ÁÉÍÓÚ ü € @ # ~ {} [] ^ ¡¿?!\nSegunda línea\tcon tabulador';
  assert.equal((await ejecutar([paso('text', { text: texto, speed: 'instant' })])).estado, 'ok');
  assert.equal((await leerBloc()).replace(/\r\n/g, '\n'), texto);
});

test('velocidad rápida y humana escriben lo mismo', { skip: omitir }, async () => {
  await blocLimpio();
  await ejecutar([paso('text', { text: 'rápido ', speed: 'fast' }), paso('text', { text: 'humano', speed: 'human' })]);
  assert.equal((await leerBloc()), 'rápido humano');
});

test('los atajos con modificadores funcionan (Ctrl + Retroceso, Mayús + Inicio)', { skip: omitir }, async () => {
  await blocLimpio();
  await ejecutar([paso('text', { text: 'uno dos', speed: 'instant' }), paso('shortcut', { mods: ['Ctrl'], key: 'Retroceso' })]);
  assert.equal((await leerBloc()), 'uno ');
  await ejecutar([paso('shortcut', { mods: ['Mayús'], key: 'Inicio' }), paso('text', { text: 'X', speed: 'instant' })]);
  assert.equal((await leerBloc()), 'X');
});

test('una letra sola sale en minúscula, sin Mayús de más', { skip: omitir }, async () => {
  await blocLimpio();
  await ejecutar([paso('shortcut', { mods: [], key: 'D' }), paso('shortcut', { mods: ['Mayús'], key: 'D' }), paso('shortcut', { mods: [], key: '7' })]);
  assert.equal((await leerBloc()), 'dD7');
});

test('mantener Mayús afecta a los pasos siguientes hasta soltarla', { skip: omitir }, async () => {
  await blocLimpio();
  await ejecutar([
    paso('hold', { action: 'down', key: 'Mayús' }),
    paso('shortcut', { mods: [], key: 'A' }),
    paso('shortcut', { mods: [], key: 'B' }),
    paso('hold', { action: 'up', key: 'Mayús' }),
    paso('shortcut', { mods: [], key: 'C' }),
  ]);
  assert.equal((await leerBloc()), 'ABc');
});

test('una tecla mantenida se suelta al terminar aunque la macro no la suelte', { skip: omitir }, async () => {
  await blocLimpio();
  await ejecutar([paso('hold', { action: 'down', key: 'Mayús' })]);
  await ejecutar([paso('shortcut', { mods: [], key: 'Z' })]);
  assert.equal((await leerBloc()), 'z');
});

test('Win + R abre Ejecutar y Esc lo cierra', { skip: omitir }, async () => {
  assert.equal((await ejecutar([paso('shortcut', { mods: ['Win'], key: 'R' })])).estado, 'ok');
  let abierto = '0';
  for (let i = 0; i < 30 && abierto !== '1'; i++) { await pausa(100); abierto = mirar('titulo', 'Ejecutar ahk_class #32770'); }
  assert.equal(abierto, '1', 'no se abrió el cuadro Ejecutar');
  await ejecutar([paso('shortcut', { mods: [], key: 'Esc' })], 'stop', 'explorer.exe');
  await pausa(300);
  assert.equal(mirar('titulo', 'Ejecutar ahk_class #32770'), '0');
});

test('Win + D muestra el escritorio y otra vez lo devuelve', { skip: omitir }, async () => {
  await blocLimpio();
  await ejecutar([paso('shortcut', { mods: ['Win'], key: 'D' })]);
  await pausa(600);
  assert.equal(mirar('activa').toLowerCase(), 'explorer.exe', 'tras Win + D lo de delante debería ser el escritorio');
  await ejecutar([paso('shortcut', { mods: ['Win'], key: 'D' })], 'stop', 'explorer.exe');
  await pausa(600);
  assert.notEqual(mirar('activa').toLowerCase(), 'explorer.exe', 'Win + D otra vez debería devolver las ventanas');
});

test('tres teclas juntas: Ctrl + Mayús + Inicio selecciona hasta el principio', { skip: omitir }, async () => {
  // (Ctrl + Mayús + Esc abriría el Administrador de tareas, que va como administrador y no se puede cerrar desde aquí.)
  await blocLimpio();
  await ejecutar([paso('text', { text: 'uno\ndos', speed: 'instant' }), paso('shortcut', { mods: ['Ctrl', 'Mayús'], key: 'Inicio' }), paso('text', { text: 'X', speed: 'instant' })]);
  assert.equal((await leerBloc()), 'X');
});

test('el volumen sube, baja y se fija con el valor exacto', { skip: omitir }, async () => {
  const antes = (await ayudante.orden('volumen', ['vol', 'get', 0])).split(',');
  try {
    const e1 = await ejecutar([paso('volume', { target: 'vol', action: 'set', value: 30 })]);
    assert.equal(e1.audio, '30,' + antes[1]);
    const e2 = await ejecutar([paso('volume', { target: 'vol', action: 'up', value: 5 })]);
    assert.equal(e2.audio!.split(',')[0], '35');
    const e3 = await ejecutar([paso('volume', { target: 'vol', action: 'down', value: 10 })]);
    assert.equal(e3.audio!.split(',')[0], '25');
  } finally {
    await ayudante.orden('volumen', ['vol', 'set', antes[0]!]);
  }
});

test('el micrófono se silencia y se reactiva, y se devuelve el estado real', { skip: omitir }, async () => {
  const antes = (await ayudante.orden('volumen', ['mic', 'get', 0])).split(',');
  try {
    assert.equal((await ejecutar([paso('volume', { target: 'mic', action: 'mute' })])).audio!.split(',')[1], '1');
    assert.equal((await ejecutar([paso('volume', { target: 'mic', action: 'toggle' })])).audio!.split(',')[1], '0');
  } finally {
    await ayudante.orden('volumen', ['mic', antes[1] === '1' ? 'mute' : 'unmute', 0]);
  }
});

test('el ratón va a la posición indicada', { skip: omitir }, async () => {
  const antes = mirar('raton').split(',');
  try {
    await ejecutar([paso('mouse', { action: 'move', x: 200, y: 150 })]);
    assert.equal(mirar('raton'), '200,150');
  } finally {
    await ayudante.orden('mover', [antes[0]!, antes[1]!]);
  }
});

test('enfocar y esperar ventana con el programa real', { skip: omitir }, async () => {
  const e = await ejecutar([paso('waitwin', { program: 'notepad.exe', timeout: 3 }), paso('window', { action: 'focus', program: 'notepad.exe' })]);
  assert.equal(e.estado, 'ok', e.error);
  assert.equal(mirar('activa').toLowerCase(), 'notepad.exe');
});

test('Parar corta un texto lento a mitad y no deja teclas pulsadas', { skip: omitir }, async () => {
  await blocLimpio();
  const req = `r${++n}`;
  motor.pedir('prueba', req, null, [paso('hold', { action: 'down', key: 'Mayús' }), paso('text', { text: 'abcdefghijklmnopqrstuvwxyz', speed: 'human' })], 'stop');
  await pausa(400);
  const run = estados.find(x => x.req === req)!.run;
  motor.cancelar('prueba', run);
  await pausa(300);
  const escrito = (await leerBloc());
  assert.ok(escrito.length > 0 && escrito.length < 26, `escribió «${escrito}»`);
  await ejecutar([paso('shortcut', { mods: [], key: 'Q' })]);
  assert.ok((await leerBloc()).endsWith('q'), 'Mayús se quedó pulsada');
});
