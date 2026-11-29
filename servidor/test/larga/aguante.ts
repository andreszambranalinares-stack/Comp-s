// Prueba de aguante (CA-08): uso intenso y continuo con cortes de conexión, midiendo memoria y rapidez.
// Uso: npm run prueba:larga -- <minutos>   (por defecto 3; la especificación pide 480 = 8 horas)
// Usa el ayudante falso: no pulsa teclas en el escritorio.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import WebSocket from 'ws';
import { prepararCertificados } from '../../src/certificado.ts';
import { Datos } from '../../src/datos.ts';
import { Emparejamiento } from '../../src/emparejamiento.ts';
import { crearApp } from '../../src/app.ts';
import { perfilDeFabrica } from '../../src/perfil.ts';
import { AyudanteFalso } from '../ayudante-falso.ts';

const minutos = Number(process.argv[2] ?? 3);
const TABLETS = 3;
const dir = mkdtempSync(join(tmpdir(), 'compas-aguante-'));
const certs = prepararCertificados(dir, ['127.0.0.1'], ['localhost']);
const datos = new Datos(join(dir, 'compas.db'));
const emp = new Emparejamiento();
const falso = new AyudanteFalso();
falso.retraso = 2;   // Windows real tarda ~0,2 ms; se exagera un poco
let puerto = 0;
const HOST = () => `localhost:${puerto}`;
const app = await crearApp({
  datos, emparejamiento: emp, sockets: new Map(), ayudante: falso, abrirWeb: () => {},
  autoridad: { pem: certs.autoridad, huella: certs.huella }, direcciones: () => [], hosts: () => [HOST()],
}, { tipo: 'tablet', https: { key: certs.clave, cert: certs.certificado } });
await app.listen({ host: '127.0.0.1', port: 0 });
puerto = (app.server.address() as { port: number }).port;
const cab = { host: HOST(), origin: `https://${HOST()}`, 'x-compas': '1', 'content-type': 'application/json' };

const galletas: string[] = [];
for (let i = 0; i < TABLETS; i++) {
  const { codigo } = emp.nuevo();
  const r = await app.inject({ method: 'POST', url: '/api/emparejar', headers: cab, payload: { codigo, nombre: `T${i}` } });
  galletas.push(String(r.headers['set-cookie']).split(';')[0]!);
}
const tecla = (id: string) => ({
  id, type: 'macro', label: id, textPos: 'bottom', color: '#262626', icon: null, image: null, confirm: 'none',
  macros: { tap: { onError: 'stop', steps: [
    { id: `s1${id}`, type: 'shortcut', enabled: true, data: { mods: ['Ctrl'], key: 'C' } },
    { id: `s2${id}`, type: 'text', enabled: true, data: { text: 'hola', speed: 'instant' } },
    { id: `s3${id}`, type: 'wait', enabled: true, data: { amount: 20, unit: 'ms' } },
  ] }, longPress: null },
});
await app.inject({ method: 'PUT', url: '/api/perfil', headers: { ...cab, cookie: galletas[0]! }, payload: { revision: 0, listas: [{ ...perfilDeFabrica()[0], pages: [{ '0-0': tecla('k_a'), '0-1': tecla('k_b') }] }] } });

const fin = Date.now() + minutos * 60_000;
const lat: number[] = [];
let toques = 0, terminadas = 0, rechazadas = 0, errores = 0, reconexiones = 0, guardados = 0;

async function tablet(i: number) {
  while (Date.now() < fin) {
    await new Promise<void>(resolver => {
      const ws = new WebSocket(`wss://${HOST()}/ws`, { rejectUnauthorized: false, origin: `https://${HOST()}`, headers: { cookie: galletas[i]! } });
      const enviados = new Map<string, number>();
      let n = 0;
      const vida = 5_000 + Math.random() * 10_000;   // cada 5-15 s se corta la conexión
      const corte = setTimeout(() => ws.terminate(), vida);
      ws.on('open', () => {
        ws.send(JSON.stringify({ type: 'hello', version: 'aguante' }));
        const tocar = () => {
          if (ws.readyState !== ws.OPEN || Date.now() > fin) return;
          const req = `t${i}_${n++}_${Date.now()}`;
          enviados.set(req, performance.now());
          toques++;
          ws.send(JSON.stringify({ type: 'press', req, key: n % 2 ? 'k_a' : 'k_b', gesto: 'tap' }));
          setTimeout(tocar, 40 + Math.random() * 120);
        };
        tocar();
      });
      ws.on('message', b => {
        const m = JSON.parse(String(b));
        if (m.type !== 'run.status') return;
        // Rapidez (CA-05) solo de los toques que no tuvieron que esperar en la cola.
        if (m.estado === 'cola') enviados.delete(m.req);
        if (m.estado === 'ejecutando' && m.paso === 0 && enviados.has(m.req)) { lat.push(performance.now() - enviados.get(m.req)!); enviados.delete(m.req); }
        if (m.estado === 'ok') terminadas++;
        if (m.estado === 'rechazada') rechazadas++;   // cola llena: es lo esperado con tantos toques
        if (m.estado === 'fallo') errores++;
      });
      ws.on('error', () => { /* el corte provoca errores; se reconecta */ });
      ws.on('close', () => { clearTimeout(corte); reconexiones++; resolver(); });
    });
  }
}

// Mientras, alguien edita las listas de vez en cuando.
const editor = (async () => {
  while (Date.now() < fin) {
    await new Promise(r => setTimeout(r, 2_000));
    const p = (await app.inject({ url: '/api/perfil', headers: { ...cab, cookie: galletas[1]! } })).json();
    p.listas[0].name = `Lista ${guardados}`;
    const r = await app.inject({ method: 'PUT', url: '/api/perfil', headers: { ...cab, cookie: galletas[1]! }, payload: { revision: p.revision, listas: p.listas } });
    if (r.statusCode === 200) guardados++;
  }
})();

const memoria: number[] = [];
const muestreo = setInterval(() => {
  global.gc?.();
  memoria.push(process.memoryUsage().heapUsed / 1024 / 1024);
  const q = [...lat].sort((a, b) => a - b);
  console.log(`${Math.round((fin - Date.now()) / 1000)} s · toques ${toques} · terminadas ${terminadas} · cola llena ${rechazadas} · fallos ${errores} · reconexiones ${reconexiones} · memoria ${memoria.at(-1)!.toFixed(1)} MB · p95 ${q[Math.floor(q.length * 0.95)]?.toFixed(1) ?? '-'} ms`);
  falso.ordenes.length = 0;   // el ayudante falso apunta todo: se vacía para no medir su memoria
}, 15_000);

await Promise.all([...Array.from({ length: TABLETS }, (_, i) => tablet(i)), editor]);
clearInterval(muestreo);
await new Promise(r => setTimeout(r, 1_000));

const q = lat.sort((a, b) => a - b);
const p95 = q[Math.floor(q.length * 0.95)] ?? Infinity;
const crecimiento = memoria.length > 4 ? Math.min(...memoria.slice(-3)) - Math.min(...memoria.slice(1, 4)) : 0;
const ok = errores === 0 && p95 < 150 && crecimiento < 30 && terminadas > 0;
console.log(`\nResultado: ${ok ? 'BIEN' : 'MAL'} · ${minutos} min · ${terminadas} macros · ${reconexiones} reconexiones · ${guardados} guardados · p95 ${p95.toFixed(1)} ms · memoria +${crecimiento.toFixed(1)} MB`);
await app.close();
datos.cerrar();
rmSync(dir, { recursive: true, force: true });
process.exit(ok ? 0 : 1);
