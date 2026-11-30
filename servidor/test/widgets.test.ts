// Pruebas de la ficha 14 (widgets): campo widget en las teclas, mensajes widgets/sensores y reparto (CA-51 a CA-55).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { FastifyInstance } from 'fastify';
import WebSocket from 'ws';
import { prepararCertificados } from '../src/certificado.ts';
import { Datos } from '../src/datos.ts';
import { Emparejamiento } from '../src/emparejamiento.ts';
import { crearApp } from '../src/app.ts';
import { perfilDeFabrica } from '../src/perfil.ts';
import { RepartoSensores } from '../src/widgets.ts';
import { parsearLineaMusica, parsearNvidiaSmi, nombreApp, usoCpu } from '../src/sensores.ts';
import type { FuenteSensores, Lecturas, TipoSensor } from '../src/sensores-tipos.ts';
import { AyudanteFalso } from './ayudante-falso.ts';

/** Fuente falsa: apunta cada lectura y devuelve datos fijos. */
class SensoresFalsos implements FuenteSensores {
  lecturas: TipoSensor[][] = [];
  paradas = 0;
  portada = 'data:image/jpeg;base64,AAAA';
  async leer(tipos: ReadonlySet<TipoSensor>): Promise<Lecturas> {
    this.lecturas.push([...tipos].sort());
    const todo: Lecturas = {
      cpu: { uso: 37 }, ram: { uso: 52, usadaGB: 8.2, totalGB: 16 }, gpu: null,
      musica: { app: 'Spotify', titulo: 'Canción', artista: 'Grupo', estado: 'sonando', portada: this.portada },
    };
    return Object.fromEntries([...tipos].map(t => [t, todo[t]])) as Lecturas;
  }
  parar() { this.paradas++; }
}

const esperar = (ms: number) => new Promise(r => setTimeout(r, ms));
const dir = mkdtempSync(join(tmpdir(), 'compas-widgets-'));
let datos: Datos;
let tablet: FastifyInstance;
let falsos: SensoresFalsos;
let puerto = 0;
let galleta = '';
const HOST = () => `localhost:${puerto}`;
const cab = () => ({ host: HOST(), origin: `https://${HOST()}`, 'x-compas': '1', 'content-type': 'application/json' });

before(async () => {
  const certs = prepararCertificados(dir, ['127.0.0.1'], ['localhost']);
  datos = new Datos(join(dir, 'compas.db'));
  const emp = new Emparejamiento();
  falsos = new SensoresFalsos();
  tablet = await crearApp({
    datos, emparejamiento: emp, sockets: new Map(), ayudante: new AyudanteFalso(), abrirWeb: () => {},
    autoridad: { pem: certs.autoridad, huella: certs.huella }, direcciones: () => [], hosts: () => [HOST()],
    sensores: falsos, intervaloSensores: 150,
  }, { tipo: 'tablet', https: { key: certs.clave, cert: certs.certificado } });
  await tablet.listen({ host: '127.0.0.1', port: 0 });
  puerto = (tablet.server.address() as { port: number }).port;
  const { codigo } = emp.nuevo();
  const r = await tablet.inject({ method: 'POST', url: '/api/emparejar', headers: cab(), payload: { codigo, nombre: 'W' } });
  galleta = String(r.headers['set-cookie']).split(';')[0]!;
});

after(async () => {
  await tablet.close();
  datos.cerrar();
  rmSync(dir, { recursive: true, force: true });
});

async function abrir() {
  const ws = new WebSocket(`wss://localhost:${puerto}/ws`, { rejectUnauthorized: false, origin: `https://${HOST()}`, headers: { cookie: galleta } });
  const recibidos: Record<string, unknown>[] = [];
  ws.on('message', b => { const m = JSON.parse(String(b)); if (m.type === 'sensores') recibidos.push(m.datos); });
  await new Promise(r => ws.on('open', r));
  return { ws, recibidos, pedir: (tipos: string[]) => ws.send(JSON.stringify({ type: 'widgets', tipos })) };
}

const tecla = (widget: unknown) => ({
  id: 'k_w', type: 'macro', label: 'CPU', textPos: 'bottom', color: '#1D4ED8', icon: null, image: null, confirm: 'none',
  macros: { tap: { onError: 'stop', steps: [] }, longPress: null }, widget,
});

test('CA-51: una tecla con widget se guarda y se lee; un tipo desconocido se rechaza', async () => {
  const lista = (w: unknown) => ({ ...perfilDeFabrica()[0]!, pages: [{ '0-0': tecla(w) }] });
  const bien = await tablet.inject({ method: 'PUT', url: '/api/perfil', headers: { ...cab(), cookie: galleta }, payload: { revision: 0, listas: [lista({ tipo: 'musica' })] } });
  assert.equal(bien.statusCode, 200, bien.body);
  const p = datos.leerPerfil();
  assert.deepEqual((p.listas[0] as unknown as { pages: Record<string, { widget: unknown }>[] }).pages[0]!['0-0']!.widget, { tipo: 'musica' });
  const mal = await tablet.inject({ method: 'PUT', url: '/api/perfil', headers: { ...cab(), cookie: galleta }, payload: { revision: p.revision, listas: [lista({ tipo: 'tiempo' })] } });
  assert.equal(mal.statusCode, 400);
});

test('el mensaje widgets solo acepta tipos conocidos y como mucho 4', async () => {
  const { ws } = await abrir();
  const errores: string[] = [];
  ws.on('message', b => { const m = JSON.parse(String(b)); if (m.type === 'error') errores.push(m.mensaje); });
  ws.send(JSON.stringify({ type: 'widgets', tipos: ['hora'] }));
  ws.send(JSON.stringify({ type: 'widgets', tipos: ['cpu', 'ram', 'gpu', 'musica', 'cpu'] }));
  await esperar(100);
  assert.equal(errores.length, 2);
  ws.close();
});

test('CA-52: tras pedir cpu llega sensores solo con cpu, antes de 500 ms', async () => {
  const { ws, recibidos, pedir } = await abrir();
  const t0 = performance.now();
  pedir(['cpu']);
  while (!recibidos.length && performance.now() - t0 < 500) await esperar(10);
  assert.ok(recibidos.length, 'no llegó nada en 500 ms');
  assert.deepEqual(recibidos[0], { cpu: { uso: 37 } });
  ws.close();
  await esperar(50);
});

test('CA-53: con dos pestañas, una lectura por ciclo con la unión y cada una recibe lo suyo', async () => {
  const a = await abrir(), b = await abrir();
  a.pedir(['cpu']); b.pedir(['ram', 'musica']);
  await esperar(100);
  falsos.lecturas = [];
  a.recibidos.length = 0; b.recibidos.length = 0;
  await esperar(320); // dos ciclos de 150 ms
  assert.ok(falsos.lecturas.length >= 1 && falsos.lecturas.length <= 3, `lecturas: ${falsos.lecturas.length}`);
  for (const l of falsos.lecturas) assert.deepEqual(l, ['cpu', 'musica', 'ram']);
  for (const d of a.recibidos) assert.deepEqual(Object.keys(d), ['cpu']);
  for (const d of b.recibidos) assert.deepEqual(Object.keys(d).sort(), ['musica', 'ram']);
  // La portada ya la tiene: en los ciclos siguientes no se repite.
  for (const d of b.recibidos) assert.ok(!('portada' in (d.musica as object)), 'la portada se repitió');
  a.ws.close(); b.ws.close();
  await esperar(50);
});

test('CA-54: al mandar [] o cerrar la última pestaña se para el temporizador y la fuente', async () => {
  const a = await abrir(), b = await abrir();
  a.pedir(['gpu']); b.pedir(['cpu']);
  await esperar(50);
  const paradas = falsos.paradas;
  a.pedir([]);
  await esperar(50);
  assert.equal(falsos.paradas, paradas, 'se paró con una pestaña aún mirando');
  b.ws.close();
  await esperar(100);
  assert.equal(falsos.paradas, paradas + 1);
  falsos.lecturas = [];
  await esperar(320);
  assert.equal(falsos.lecturas.length, 0, 'siguió leyendo sin nadie mirando');
  a.ws.close();
});

test('el reparto nunca hace dos lecturas a la vez y manda la portada otra vez al cambiar', async () => {
  let enCurso = 0, maximo = 0;
  const lenta: FuenteSensores = {
    async leer(t) { enCurso++; maximo = Math.max(maximo, enCurso); await esperar(80); enCurso--; return falsos.leer(t); },
    parar() {},
  };
  const r = new RepartoSensores(lenta, 20);
  const llegadas: Lecturas[] = [];
  const x = {};
  r.suscribir(x, ['musica'], d => llegadas.push(d));
  await esperar(200);
  assert.equal(maximo, 1);
  assert.equal(llegadas[0]!.musica!.portada, falsos.portada);
  assert.ok(!('portada' in llegadas[1]!.musica!));
  falsos.portada = 'data:image/jpeg;base64,BBBB';
  await esperar(200);
  assert.ok(llegadas.some(d => d.musica?.portada === 'data:image/jpeg;base64,BBBB'));
  r.quitar(x);
  assert.equal(r.activo, false);
});

test('CA-55: parsearNvidiaSmi entiende la línea de nvidia-smi y rechaza las rotas', () => {
  assert.deepEqual(parsearNvidiaSmi('NVIDIA GeForce RTX 3060 Ti, 12, 43, 1086, 8192\r\n'),
    { nombre: 'NVIDIA GeForce RTX 3060 Ti', uso: 12, temp: 43, memUsadaMB: 1086, memTotalMB: 8192 });
  assert.equal(parsearNvidiaSmi(''), null);
  assert.equal(parsearNvidiaSmi('NVIDIA, [N/A], 43, 1, 2'), null);
  assert.equal(parsearNvidiaSmi('NVIDIA-SMI has failed because it could not communicate with the NVIDIA driver.'), null);
});

test('CA-55: usoCpu calcula el porcentaje entre dos lecturas', () => {
  const cpu = (user: number, idle: number) => ({ model: '', speed: 0, times: { user, nice: 0, sys: 0, idle, irq: 0 } });
  assert.equal(usoCpu([cpu(100, 100), cpu(0, 0)], [cpu(190, 110), cpu(50, 50)]), 70);
  assert.equal(usoCpu([cpu(1, 1)], [cpu(1, 1)]), 0);
  assert.equal(usoCpu([], []), 0);
});

test('CA-55: nombreApp da nombres legibles', () => {
  assert.equal(nombreApp('SpotifyAB.SpotifyMusic_zpdnekdrzrea0!Spotify'), 'Spotify');
  assert.equal(nombreApp('Spotify.exe'), 'Spotify');
  assert.equal(nombreApp('Brave'), 'Brave');
  assert.equal(nombreApp('chrome'), 'Chrome');
  assert.equal(nombreApp('MSEdge'), 'Edge');
  assert.equal(nombreApp('C:\\Programas\\Foobar\\foobar2000.exe'), 'foobar2000');
  assert.equal(nombreApp('Algo.Raro_123!App'), 'Algo.Raro_123');
  assert.equal(nombreApp(''), 'Otra app');
});

test('CA-55: parsearLineaMusica lee las líneas del script y descarta las rotas', () => {
  assert.equal(parsearLineaMusica('{"nada":true}'), null);
  assert.deepEqual(parsearLineaMusica('{"app":"Spotify.exe","titulo":"Hola","artista":"","estado":"pausa"}'),
    { app: 'Spotify', titulo: 'Hola', artista: '', estado: 'pausa' });
  assert.equal(parsearLineaMusica('{"app":"x","titulo":"t","artista":"a","estado":"sonando","portada":"data:image/jpeg;base64,QUJD"}')!.portada,
    'data:image/jpeg;base64,QUJD');
  assert.equal(parsearLineaMusica('{"app":"x","titulo":"t","estado":"sonando","portada":"javascript:alert(1)"}')!.portada, null);
  assert.equal(parsearLineaMusica('{"app":"x","titulo":"t","estado":"sonando"}')!.titulo, 't');
  assert.equal(parsearLineaMusica('{"app":"x","titulo":"' + 'a'.repeat(300) + '","estado":"sonando"}')!.titulo.length, 120);
  assert.equal(parsearLineaMusica('no es json'), undefined);
  assert.equal(parsearLineaMusica('{"estado":"parado","app":"x","titulo":"t"}'), undefined);
  assert.equal(parsearLineaMusica('[1,2]'), undefined);
});
