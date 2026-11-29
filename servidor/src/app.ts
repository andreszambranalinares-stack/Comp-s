// Aplicación Fastify. Se construye sin escuchar para poder probarla con inject().
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify';
import fastifyStatic from '@fastify/static';
import fastifyWebsocket from '@fastify/websocket';
import type { WebSocket } from 'ws';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from './config.ts';
import type { Datos, Dispositivo } from './datos.ts';
import type { Emparejamiento } from './emparejamiento.ts';
import { MensajeTablet, PeticionEmparejar, type MensajePC } from './protocolo.ts';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..');
const requerir = createRequire(import.meta.url);
const carpetaFuente = (paquete: string) => join(dirname(requerir.resolve(`${paquete}/package.json`)), 'files');

export const COOKIE = 'compas';
const DIEZ_ANOS = 10 * 365 * 24 * 60 * 60;

export interface OpcionesApp {
  datos: Datos;
  emparejamiento: Emparejamiento;
  /** Valores de Host aceptados, con puerto: «192.168.1.131:8443». Protege frente a DNS rebinding. */
  hosts: () => string[];
  autoridad: { pem: string; huella: string };
  /** Direcciones que se muestran en el PC para abrir desde la tablet. */
  direcciones: () => string[];
  /** Conexiones abiertas por tablet. Se comparte entre las dos apps para poder revocar desde el PC. */
  sockets: Map<string, Set<WebSocket>>;
  registro?: boolean;
}

/**
 * «tablet»: HTTPS en la red local, para el panel.
 * «pc»: HTTP solo en 127.0.0.1, para la ventana de Compás del PC. No sale del equipo,
 * así el navegador del PC no necesita confiar en la autoridad local.
 */
export type Modo = { tipo: 'tablet'; https: { key: string; cert: string } } | { tipo: 'pc' };

declare module 'fastify' {
  interface FastifyRequest { dispositivo: Dispositivo | null }
}

const esBucle = (ip: string | undefined) => ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';

function leerCookie(req: FastifyRequest, nombre: string): string | null {
  const cabecera = req.headers.cookie;
  if (!cabecera) return null;
  for (const parte of cabecera.split(';')) {
    const i = parte.indexOf('=');
    if (i > 0 && parte.slice(0, i).trim() === nombre) return decodeURIComponent(parte.slice(i + 1).trim());
  }
  return null;
}

function cookie(valor: string, maxAge: number): string {
  return `${COOKIE}=${encodeURIComponent(valor)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
}

export async function crearApp(o: OpcionesApp, modo: Modo): Promise<FastifyInstance> {
  const esquema = modo.tipo === 'tablet' ? 'https' : 'http';
  const app = Fastify({
    forceCloseConnections: true,
    disableRequestLogging: true,
    logger: o.registro ? { level: 'info', redact: ['req.headers.cookie', 'res.headers["set-cookie"]'] } : false,
    ...(modo.tipo === 'tablet' ? { https: modo.https } : {}),
  }) as unknown as FastifyInstance;

  const sockets = o.sockets;

  app.decorateRequest('dispositivo', null);

  // 1. Host conocido. 2. En peticiones que cambian algo, Origin igual al Host y cabecera propia,
  // que obliga a una comprobación previa CORS que nunca se concede. 3. Identificar la tablet.
  app.addHook('onRequest', async (req, reply) => {
    const host = (req.headers.host ?? '').toLowerCase();
    if (!o.hosts().includes(host)) return reply.code(421).send({ error: 'Dirección no reconocida' });

    const cambia = req.method !== 'GET' && req.method !== 'HEAD';
    const esWs = req.headers.upgrade?.toLowerCase() === 'websocket';
    if (cambia || esWs) {
      if (req.headers.origin !== `${esquema}://${host}`) return reply.code(403).send({ error: 'Origen no permitido' });
      if (cambia && req.headers['x-compas'] !== '1') return reply.code(403).send({ error: 'Falta la cabecera de Compás' });
    }

    const token = leerCookie(req, COOKIE);
    req.dispositivo = token ? o.datos.dispositivoPorToken(token) : null;
  });

  app.addHook('onSend', async (_req, reply, carga) => {
    reply.header('Content-Security-Policy',
      "default-src 'self'; connect-src 'self'; img-src 'self' data: blob:; style-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('Referrer-Policy', 'no-referrer');
    reply.header('Cache-Control', 'no-store');
    return carga;
  });

  const soloTablet = async (req: FastifyRequest, reply: FastifyReply) => {
    if (!req.dispositivo) return reply.code(401).send({ error: 'Esta tablet no está emparejada' });
  };
  const soloPC = async (req: FastifyRequest, reply: FastifyReply) => {
    if (!esBucle(req.socket.remoteAddress)) return reply.code(403).send({ error: 'Esto solo se puede abrir en el PC' });
  };

  await app.register(fastifyWebsocket, { options: { maxPayload: 64 * 1024 } });
  await app.register(fastifyStatic, { root: join(raiz, 'servidor', 'web'), index: modo.tipo === 'tablet' ? ['index.html'] : false });
  await app.register(fastifyStatic, { root: join(raiz, 'recursos'), prefix: '/recursos/', decorateReply: false });
  await app.register(fastifyStatic, { root: carpetaFuente('@fontsource/barlow-semi-condensed'), prefix: '/fuentes/barlow/', decorateReply: false });
  await app.register(fastifyStatic, { root: carpetaFuente('@fontsource/atkinson-hyperlegible'), prefix: '/fuentes/atkinson/', decorateReply: false });

  if (modo.tipo === 'pc') { rutasPC(); return app; }

  // ---------- público: lo justo para emparejar ----------
  app.get('/compas-autoridad.crt', async (_req, reply) =>
    reply.type('application/x-x509-ca-cert').header('Content-Disposition', 'attachment; filename="compas-autoridad.crt"').send(o.autoridad.pem));

  app.get('/api/estado', async req => ({
    version: VERSION,
    emparejado: !!req.dispositivo,
    dispositivo: req.dispositivo ? { id: req.dispositivo.id, nombre: req.dispositivo.nombre } : null,
    huella: o.autoridad.huella,
  }));

  app.post('/api/emparejar', async (req, reply) => {
    const p = PeticionEmparejar.safeParse(req.body);
    if (!p.success) return reply.code(400).send({ error: 'Escribe las 6 cifras del código que muestra el PC.' });
    const r = o.emparejamiento.comprobar(p.data.codigo);
    if (!r.ok) {
      const mensajes = {
        'sin-codigo': 'No hay ningún código activo. Pide uno nuevo en el PC.',
        caducado: 'El código ha caducado. Pide uno nuevo en el PC.',
        agotado: 'Demasiados intentos. Pide un código nuevo en el PC.',
        incorrecto: `Código incorrecto. Te quedan ${r.quedan} intentos.`,
      } as const;
      return reply.code(r.motivo === 'incorrecto' ? 401 : 410).send({ error: mensajes[r.motivo], quedan: r.quedan });
    }
    const { dispositivo, token } = o.datos.crearDispositivo(p.data.nombre);
    app.log.info({ dispositivo: dispositivo.id }, 'tablet emparejada');
    return reply.header('Set-Cookie', cookie(token, DIEZ_ANOS)).send({ ok: true, dispositivo: { id: dispositivo.id, nombre: dispositivo.nombre } });
  });

  // ---------- tablet emparejada ----------
  app.post('/api/salir', { preHandler: soloTablet }, async (req, reply) => {
    desconectar(req.dispositivo!.id);
    o.datos.revocar(req.dispositivo!.id);
    return reply.header('Set-Cookie', cookie('', 0)).send({ ok: true });
  });

  app.get('/ws', { websocket: true, preValidation: soloTablet }, (socket, req) => {
    const d = req.dispositivo!;
    let lista = sockets.get(d.id);
    if (!lista) sockets.set(d.id, (lista = new Set()));
    lista.add(socket);
    o.datos.marcarUso(d.id);

    const enviar = (m: MensajePC) => socket.send(JSON.stringify(m));
    socket.on('message', (bruto: Buffer) => {
      let json: unknown;
      try { json = JSON.parse(bruto.toString()); } catch { return enviar({ type: 'error', mensaje: 'Mensaje ilegible' }); }
      const m = MensajeTablet.safeParse(json);
      if (!m.success) return enviar({ type: 'error', mensaje: 'Mensaje no reconocido' });
      if (m.data.type === 'ping') return enviar({ type: 'pong' });
      if (m.data.type === 'hello') return enviar({ type: 'snapshot', revision: 0, listas: [], dispositivo: { id: d.id, nombre: d.nombre } });
    });
    socket.on('close', () => { lista!.delete(socket); });
  });

  function desconectar(id: string) {
    for (const s of sockets.get(id) ?? []) s.close(4401, 'revocado');
    sockets.delete(id);
  }

  return app;

  // ---------- solo desde el propio PC ----------
  function rutasPC() {
  app.get('/', { preHandler: soloPC }, async (_req, reply) => reply.sendFile('pc.html'));
  app.get('/compas-autoridad.crt', { preHandler: soloPC }, async (_req, reply) =>
    reply.type('application/x-x509-ca-cert').header('Content-Disposition', 'attachment; filename="compas-autoridad.crt"').send(o.autoridad.pem));

  app.get('/api/pc/estado', { preHandler: soloPC }, async () => ({
    version: VERSION,
    codigo: o.emparejamiento.estado(),
    direcciones: o.direcciones(),
    huella: o.autoridad.huella,
    dispositivos: o.datos.dispositivos().map(d => ({ ...d, conectado: (sockets.get(d.id)?.size ?? 0) > 0 })),
  }));

  app.post('/api/pc/codigo', { preHandler: soloPC }, async () => o.emparejamiento.nuevo());
  app.delete('/api/pc/codigo', { preHandler: soloPC }, async () => { o.emparejamiento.anular(); return { ok: true }; });

  app.delete<{ Params: { id: string } }>('/api/pc/dispositivos/:id', { preHandler: soloPC }, async (req, reply) => {
    desconectar(req.params.id);
    return o.datos.revocar(req.params.id) ? { ok: true } : reply.code(404).send({ error: 'Esa tablet ya no estaba emparejada' });
  });
  }
}
