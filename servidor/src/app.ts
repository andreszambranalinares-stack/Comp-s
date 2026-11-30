// Aplicación Fastify. Se construye sin escuchar para poder probarla con inject().
import Fastify, { LogController, type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify';
import fastifyStatic from '@fastify/static';
import fastifyWebsocket from '@fastify/websocket';
import type { WebSocket } from 'ws';
import { createRequire } from 'node:module';
import { hostname } from 'node:os';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from './config.ts';
import type { Datos, Dispositivo } from './datos.ts';
import type { Emparejamiento } from './emparejamiento.ts';
import type { FuenteSensores } from './sensores-tipos.ts';
import { repartoPara, sinSensores } from './widgets.ts';
import { MensajeTablet, PeticionEmparejar, type MensajePC } from './protocolo.ts';
import { PeticionGuardar, buscarTecla, faltaConfirmacion, MENSAJE_CONFIRMACION, pasosSoloPCConocidos, revisar } from './perfil.ts';
import { Motor } from './motor.ts';
import { aprobar, exportarLista, leerImportacion, MAX_ZIP, pendientes } from './intercambio.ts';
import type { Lista } from './perfil.ts';
import type { Copias } from './copias.ts';
import { elegirArchivo, type Ayudante, type TipoElegir } from './ayudante.ts';
import type { Paso } from './pasos.ts';
import { procesarBuffer, procesarImagen, primerFotograma, urlImagen } from './imagenes.ts';
import { archivoIcono, iconos } from './iconos.ts';
import { iconoDePrograma, type IconoPrograma } from './icono-programa.ts';
import { readFile } from 'node:fs/promises';
import { hashApp, modosDe, type FuenteApps } from './apps.ts';
import { ipsLocales } from './config.ts';
import { z } from 'zod';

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
  /** Quien pulsa las teclas en Windows (AutoHotkey) y cómo se abren las webs. En pruebas, falsos. */
  ayudante: Ayudante;
  abrirWeb: (url: string) => void;
  /** Motor compartido por las dos apps (la del PC lo para y lo pausa). Si falta, la tablet crea uno. */
  motor?: Motor;
  /** Copias de seguridad (la ventana del PC las lista, crea y restaura). */
  copias?: Copias;
  /** Datos en vivo de los widgets (ficha 14). Compartida por las dos apps. Si falta, todo llega null. */
  sensores?: FuenteSensores;
  /** Solo para pruebas: cada cuánto se reparten los datos de los widgets. */
  intervaloSensores?: number;
  /** Conexiones abiertas por tablet. Se comparte entre las dos apps para poder revocar desde el PC. */
  sockets: Map<string, Set<WebSocket>>;
  registro?: boolean;
  /** Saca el icono de un programa del PC. En pruebas se puede cambiar por uno falso. */
  iconoPrograma?: IconoPrograma;
  /** Cuadro «Abrir» de Windows en su propio proceso. En pruebas, uno falso. */
  elegir?: (tipo: TipoElegir) => Promise<string>;
  /** Apps del menú Inicio y navegadores del PC. En pruebas, una lista falsa. */
  apps?: FuenteApps;
  /** Dirección de la ventana del PC, para avisar al panel abierto en el propio PC por la red. */
  ventanaPC?: () => string;
}

/**
 * «tablet»: HTTPS en la red local, para el panel.
 * «pc»: HTTP solo en 127.0.0.1, para la ventana de Compás del PC. No sale del equipo,
 * así el navegador del PC no necesita confiar en la autoridad local.
 */
export type Modo = { tipo: 'tablet'; https: { key: string; cert: string } } | { tipo: 'pc' };

declare module 'fastify' {
  interface FastifyRequest { dispositivo: Dispositivo | null }
  interface FastifyInstance { motor?: Motor }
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

/** Avisa a todas las tablets de que el perfil cambió. La que hizo el cambio lo ignora por la revisión. */
function avisarCambio(sockets: Map<string, Set<WebSocket>>, revision: number, autor: string) {
  const msg = JSON.stringify({ type: 'changed', revision, autor } satisfies MensajePC);
  for (const lista of sockets.values()) for (const s of lista) if (s.readyState === s.OPEN) s.send(msg);
}

/** Cambia el perfil leyendo la última versión; reintenta si otro lo cambió a la vez. */
function cambiarPerfil(o: OpcionesApp, autor: string, cambio: (listas: Lista[]) => boolean): { ok: boolean; revision: number } {
  for (let i = 0; i < 5; i++) {
    const p = o.datos.leerPerfil();
    if (!cambio(p.listas)) return { ok: false, revision: p.revision };
    const r = o.datos.guardarPerfil(p.revision, p.listas);
    if (r.ok) { avisarCambio(o.sockets, r.revision, autor); return { ok: true, revision: r.revision }; }
  }
  return { ok: false, revision: o.datos.leerPerfil().revision };
}

export async function crearApp(o: OpcionesApp, modo: Modo): Promise<FastifyInstance> {
  const esquema = modo.tipo === 'tablet' ? 'https' : 'http';
  const app = Fastify({
    forceCloseConnections: true,
    logController: new LogController({ disableRequestLogging: true }),
    logger: o.registro ? { level: 'info', redact: ['req.headers.cookie', 'res.headers["set-cookie"]'] } : false,
    ...(modo.tipo === 'tablet' ? { https: modo.https } : {}),
  }) as unknown as FastifyInstance;

  const sockets = o.sockets;
  // Primer fotograma de las imágenes animadas ya pedidas (pocas, en memoria).
  const quietas = new Map<string, Buffer>();
  const reparto = repartoPara(o.sensores ?? sinSensores, o.intervaloSensores);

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
      "default-src 'self'; connect-src 'self'; img-src 'self' data: blob:; style-src 'self'; style-src-attr 'unsafe-inline'; font-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('Referrer-Policy', 'no-referrer');
    if (!reply.hasHeader('Cache-Control')) reply.header('Cache-Control', 'no-store');
    return carga;
  });

  const soloTablet = async (req: FastifyRequest, reply: FastifyReply) => {
    if (!req.dispositivo) return reply.code(401).send({ error: 'Esta tablet no está emparejada' });
  };
  const soloPC = async (req: FastifyRequest, reply: FastifyReply) => {
    if (!esBucle(req.socket.remoteAddress)) return reply.code(403).send({ error: 'Esto solo se puede abrir en el PC' });
  };

  await app.register(fastifyWebsocket, { options: { maxPayload: 1024 * 1024 } });
  await app.register(fastifyStatic, { root: join(raiz, 'servidor', 'web'), index: modo.tipo === 'tablet' ? ['index.html'] : false });
  await app.register(fastifyStatic, { root: join(raiz, 'recursos'), prefix: '/recursos/', decorateReply: false });
  await app.register(fastifyStatic, { root: carpetaFuente('@fontsource/barlow-semi-condensed'), prefix: '/fuentes/barlow/', decorateReply: false });
  await app.register(fastifyStatic, { root: carpetaFuente('@fontsource/atkinson-hyperlegible'), prefix: '/fuentes/atkinson/', decorateReply: false });

  // Iconos y logos: públicos como las fuentes (no tienen datos del usuario) y en caché para siempre.
  const { base } = iconos();
  const PARA_SIEMPRE = 'public, max-age=31536000, immutable';
  app.get<{ Params: { ver: string; tipo: string; archivo: string } }>('/iconos/:ver/:tipo/:archivo', async (req, reply) => {
    const { ver, tipo, archivo } = req.params;
    const ruta = `/iconos/${ver}` === base && (tipo === 'lucide' || tipo === 'marcas') ? archivoIcono(tipo, archivo) : null;
    if (!ruta) return reply.code(404).send({ error: 'No existe ese icono' });
    return reply.type('image/svg+xml').header('Cache-Control', PARA_SIEMPRE).send(await readFile(ruta));
  });
  app.get<{ Params: { ver: string } }>('/iconos/:ver/indice.json', async (req, reply) => {
    if (`/iconos/${req.params.ver}` !== base) return reply.code(404).send({ error: 'No existe ese índice' });
    const c = iconos();
    reply.type('application/json').header('Cache-Control', PARA_SIEMPRE).header('Vary', 'Accept-Encoding');
    if (/gzip/.test(String(req.headers['accept-encoding'] ?? ''))) return reply.header('Content-Encoding', 'gzip').send(c.gzip);
    return reply.send(c.json);
  });

  const esPC = modo.tipo === 'pc';
  // En la ventana del PC no hay emparejamiento: vale con que la petición venga del propio equipo.
  const DISPOSITIVO_PC: Dispositivo = { id: 'pc', nombre: 'Este PC', creado: '', ultimoUso: null };
  const autenticar = esPC
    ? async (req: FastifyRequest, reply: FastifyReply) => {
      if (!esBucle(req.socket.remoteAddress)) return reply.code(403).send({ error: 'Esto solo se puede abrir en el PC' });
      req.dispositivo = DISPOSITIVO_PC;
    }
    : soloTablet;
  // «Toda edición solo desde el PC» (especificación §11): la tablet usa teclas, pero no cambia nada.
  const puedeEditar = async (req: FastifyRequest, reply: FastifyReply) => {
    if (!esPC && o.datos.soloEdicionPC()) return reply.code(403).send({ error: 'Está activado «Toda edición solo desde el PC». Edita desde la ventana del PC o desactívalo allí.' });
  };
  const editar = [autenticar, puedeEditar];

  const enviarA = (dispositivo: string, m: MensajePC) => {
    const texto = JSON.stringify(m);
    for (const s of sockets.get(dispositivo) ?? []) if (s.readyState === s.OPEN) s.send(texto);
  };
  const motor = o.motor ?? new Motor({
    ayudante: o.ayudante,
    abrirWeb: o.abrirWeb,
    apps: o.apps,
    enviar: enviarA,
    registro: (msg, datos) => app.log.info(datos, msg),
  });
  app.decorate('motor', motor);

  if (esPC) { rutasPC(); rutasPanel(); return app; }

  // ---------- público: lo justo para emparejar ----------
  app.get('/compas-autoridad.crt', async (_req, reply) =>
    reply.type('application/x-x509-ca-cert').header('Content-Disposition', 'attachment; filename="compas-autoridad.crt"').send(o.autoridad.pem));

  app.get('/api/estado', async req => ({
    version: VERSION,
    iconos: base,
    emparejado: !!req.dispositivo,
    dispositivo: req.dispositivo ? { id: req.dispositivo.id, nombre: req.dispositivo.nombre } : null,
    huella: o.autoridad.huella,
    // Sin emparejar no se da ningún dato del PC (CA-04).
    ...(req.dispositivo ? { nombrePC: hostname(), soloEdicionPC: o.datos.soloEdicionPC() } : {}),
    // Solo un aviso para el panel abierto en el propio PC por :8443. No da ningún permiso: la IP no prueba nada.
    ...(req.dispositivo && (esBucle(req.socket.remoteAddress) || ipsLocales().includes(String(req.socket.remoteAddress).replace(/^::ffff:/, '')))
      ? { enEstePC: true, ventanaPC: o.ventanaPC?.() ?? null } : {}),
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

  rutasPanel();

  function desconectar(id: string) {
    for (const s of sockets.get(id) ?? []) s.close(4401, 'revocado');
    sockets.delete(id);
  }

  return app;

  // ---------- panel: tablet emparejada o el propio PC ----------
  function rutasPanel() {
  app.get('/ws', { websocket: true, preValidation: autenticar }, (socket, req) => {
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
      if (m.data.type === 'press') {
        const { req: r, key, gesto } = m.data;
        const k = buscarTecla(o.datos.leerPerfil().listas, key);
        const rechazo = (error: string) => enviar({ type: 'run.status', run: r, req: r, key, estado: 'rechazada', error });
        if (!k) return rechazo('Esa tecla ya no existe. Recarga el panel.');
        if (k.pendiente) return rechazo('Esta tecla viene de una lista importada. Apruébala en Compás del PC antes de usarla.');
        if (k.type !== 'macro' && k.type !== 'toggle') return;
        const macro = k.type === 'toggle' ? (k.state === 1 ? k.alt : k.macros.tap) : gesto === 'long' ? k.macros.longPress : k.macros.tap;
        if (!macro) return rechazo('Esta tecla no tiene macro para esa pulsación.');
        // Restaurar una copia no pasa por revisar: se comprueba otra vez aquí.
        if ((k.type === 'toggle' || gesto !== 'long') && faltaConfirmacion(k)) return rechazo(MENSAJE_CONFIRMACION);
        motor.pedir(d.id, r, key, macro.steps as Paso[], macro.onError);
        return;
      }
      if (m.data.type === 'probar') {
        // Desde la tablet solo se pueden probar pasos de programas o scripts que ya creó el PC, sin cambios.
        if (!esPC && !pasosSoloPCConocidos(m.data.pasos as Paso[], o.datos.leerPerfil().listas)) {
          return enviar({ type: 'run.status', run: m.data.req, req: m.data.req, key: null, estado: 'rechazada', error: 'Abrir programas y ejecutar scripts solo se puede editar desde el PC.' });
        }
        motor.pedir(d.id, m.data.req, null, m.data.pasos as Paso[], m.data.onError);
        return;
      }
      if (m.data.type === 'cancel') { motor.cancelar(d.id, m.data.run); return; }
      if (m.data.type === 'widgets') {
        reparto.suscribir(socket, m.data.tipos, datos => { if (socket.readyState === socket.OPEN) enviar({ type: 'sensores', datos }); });
        return;
      }
      if (m.data.type === 'hello') {
        const p = o.datos.leerPerfil();
        return enviar({ type: 'snapshot', revision: p.revision, listas: p.listas, dispositivo: { id: d.id, nombre: d.nombre } });
      }
    });
    socket.on('close', () => {
      reparto.quitar(socket);
      lista!.delete(socket);
      if (!lista!.size) motor.desconectado(d.id);
    });
  });

  // ---------- listas, teclas e imágenes ----------
  app.get('/api/perfil', { preHandler: autenticar }, async () => o.datos.leerPerfil());

  // ---------- apps del menú Inicio y navegadores ----------
  // Sin rutas de .exe: la tablet solo ve ids, nombres y claves.
  app.get('/api/apps', { preHandler: autenticar }, async (_req, reply) => {
    if (!o.apps) return reply.code(503).send({ error: 'Este PC no puede abrir apps desde Compás.' });
    await o.apps.leer();
    const l = o.apps.lista();
    if (!l) return reply.code(503).send({ error: 'Aún estoy leyendo las apps del PC. Vuelve a intentarlo en unos segundos.' });
    const carpeta = o.apps.carpetaIconos();
    if (!carpeta || l.apps.some(a => !existsSync(join(carpeta, hashApp(a.id) + '.png')))) o.apps.iconos();
    return {
      apps: l.apps.map(a => {
        const h = hashApp(a.id);
        return { id: a.id, nombre: a.nombre, icono: carpeta && existsSync(join(carpeta, h + '.png')) ? `/api/apps/icono/${h}` : null };
      }),
      navegadores: l.navegadores.map(n => ({ clave: n.clave, nombre: n.nombre, opciones: modosDe(n.exe) })),
    };
  });
  app.get<{ Params: { h: string } }>('/api/apps/icono/:h', { preHandler: autenticar }, async (req, reply) => {
    const carpeta = o.apps?.carpetaIconos();
    if (!carpeta || !/^[0-9a-f]{40}$/.test(req.params.h)) return reply.code(404).send({ error: 'No existe ese icono' });
    try { return reply.type('image/png').header('Cache-Control', 'private, max-age=86400').send(await readFile(join(carpeta, req.params.h + '.png'))); } catch {
      return reply.code(404).send({ error: 'No existe ese icono' });
    }
  });
  // Pone el icono grande de una app como imagen de la tecla.
  app.post('/api/apps/imagen', { preHandler: editar }, async (req, reply) => {
    const p = z.object({ app: z.string().min(1).max(300) }).safeParse(req.body);
    const l = o.apps?.lista();
    if (!p.success || !l?.apps.some(a => a.id === p.data.app)) return reply.code(400).send({ error: 'Esa app no está en el menú Inicio del PC.' });
    let r;
    try { r = await (o.iconoPrograma ?? iconoDePrograma)({ app: p.data.app }); } catch {
      return reply.code(422).send({ error: 'No se pudo sacar el icono de esa app. Elige uno de la galería.' });
    }
    const img = await procesarBuffer(r.png);
    if (!img.ok) return reply.code(422).send({ error: 'El icono de esa app no se pudo convertir. Elige uno de la galería.' });
    return { url: urlImagen(o.datos.guardarImagen(img.datos, img.tipo), img.animada) };
  });

  app.put('/api/perfil', { preHandler: editar, bodyLimit: 4 * 1024 * 1024 }, async (req, reply) => {
    const p = PeticionGuardar.safeParse(req.body);
    if (!p.success) {
      app.log.warn({ problemas: p.error.issues.slice(0, 3).map(i => `${i.path.join('.')}: ${i.message}`) }, 'perfil rechazado');
      return reply.code(400).send({ error: 'Los cambios no tienen un formato válido. Recarga el panel y vuelve a intentarlo.' });
    }
    const actual = o.datos.leerPerfil();
    const problema = revisar(p.data.listas, actual.listas, esPC, o.apps);
    if (problema) return reply.code(problema.codigo).send({ error: problema.error });
    const r = o.datos.guardarPerfil(p.data.revision, p.data.listas);
    if (!r.ok) return reply.code(409).send({ error: 'Alguien cambió las listas desde otro dispositivo.', revision: r.revision, listas: r.listas });
    avisarCambio(sockets, r.revision, req.dispositivo!.id);
    return { revision: r.revision };
  });

  app.post('/api/imagenes', { preHandler: editar, bodyLimit: 8 * 1024 * 1024 }, async (req, reply) => {
    const p = z.object({ dataUrl: z.string().max(8 * 1024 * 1024) }).safeParse(req.body);
    if (!p.success) return reply.code(400).send({ error: 'Falta la imagen.' });
    const img = await procesarImagen(p.data.dataUrl);
    if (!img.ok) return reply.code(400).send({ error: img.error });
    return { url: urlImagen(o.datos.guardarImagen(img.datos, img.tipo), img.animada) };
  });

  app.get<{ Params: { id: string } }>('/api/imagenes/:id', { preHandler: autenticar }, async (req, reply) => {
    if (!/^[0-9a-f]{64}$/.test(req.params.id)) return reply.code(404).send({ error: 'No existe esa imagen' });
    const img = o.datos.imagen(req.params.id);
    if (!img) return reply.code(404).send({ error: 'No existe esa imagen' });
    // ?quieto: primer fotograma, para las teclas animadas que pasan del máximo visible.
    if ('quieto' in (req.query as object)) {
      let q = quietas.get(req.params.id);
      if (!q) {
        try { q = await primerFotograma(img.datos); } catch { q = img.datos; }
        if (quietas.size >= 50) quietas.delete(quietas.keys().next().value!);
        quietas.set(req.params.id, q);
      }
      return reply.type('image/webp').header('Cache-Control', 'private, max-age=31536000, immutable').send(q);
    }
    // El id es el hash del contenido: nunca cambia, así que se puede guardar en caché para siempre.
    return reply.type(img.tipo).header('Cache-Control', 'private, max-age=31536000, immutable').send(img.datos);
  });

  // ---------- exportar e importar (CA-09, CA-11) ----------
  app.get<{ Params: { id: string } }>('/api/listas/:id/exportar', { preHandler: autenticar }, async (req, reply) => {
    const r = exportarLista(o.datos, req.params.id);
    if (!r) return reply.code(404).send({ error: 'Esa lista ya no existe.' });
    const archivo = `Compás - ${r.nombre.replace(/[\\/:*?"<>|]/g, '_')}.zip`;
    return reply.type('application/zip')
      .header('Content-Disposition', `attachment; filename="compas-lista.zip"; filename*=UTF-8''${encodeURIComponent(archivo)}`)
      .send(Buffer.from(r.zip));
  });

  if (!app.hasContentTypeParser('application/zip')) app.addContentTypeParser('application/zip', { parseAs: 'buffer', bodyLimit: MAX_ZIP }, (_req, cuerpo, hecho) => hecho(null, cuerpo));
  app.post('/api/importar', { preHandler: editar, bodyLimit: MAX_ZIP }, async (req, reply) => {
    if (!Buffer.isBuffer(req.body)) return reply.code(400).send({ error: 'Elige un archivo .zip exportado desde Compás.' });
    const r = await leerImportacion(o.datos, req.body);
    if (!r.ok) return reply.code(400).send({ error: r.error });
    const g = cambiarPerfil(o, req.dispositivo!.id, listas => {
      if (listas.length >= 50) return false;
      listas.push(r.lista);
      return true;
    });
    if (!g.ok) return reply.code(409).send({ error: 'No se pudo añadir la lista. Ya hay 50 listas o alguien las está cambiando; vuelve a intentarlo.' });
    app.log.info({ teclasPendientes: r.pendientes }, 'lista importada');
    return { lista: r.lista.id, nombre: r.lista.name, pendientes: r.pendientes, revision: g.revision };
  });
  }

  // ---------- solo desde el propio PC ----------
  function rutasPC() {
  app.get('/', { preHandler: soloPC }, async (_req, reply) => reply.sendFile('pc.html'));
  app.get('/compas-autoridad.crt', { preHandler: soloPC }, async (_req, reply) =>
    reply.type('application/x-x509-ca-cert').header('Content-Disposition', 'attachment; filename="compas-autoridad.crt"').send(o.autoridad.pem));

  app.get('/api/pc/estado', { preHandler: soloPC }, async () => ({
    version: VERSION,
    pausado: o.motor?.pausado ?? false,
    soloEdicionPC: o.datos.soloEdicionPC(),
    codigo: o.emparejamiento.estado(),
    direcciones: o.direcciones(),
    huella: o.autoridad.huella,
    dispositivos: o.datos.dispositivos().map(d => ({ ...d, conectado: (sockets.get(d.id)?.size ?? 0) > 0 })),
  }));

  app.post('/api/pc/codigo', { preHandler: soloPC }, async () => o.emparejamiento.nuevo());

  // El panel abierto en el PC: siempre «emparejado» y con permiso para pasos de programas y scripts.
  app.get('/api/estado', { preHandler: autenticar }, async () => ({ version: VERSION, iconos: base, emparejado: true, pc: true, nombrePC: hostname(), dispositivo: { id: 'pc', nombre: 'Este PC' } }));

  // Abre el cuadro «Abrir» de Windows en el PC y devuelve la ruta elegida ('' si se cancela).
  app.post('/api/pc/elegir', { preHandler: soloPC }, async (req, reply) => {
    const p = z.object({ tipo: z.enum(['programa', 'script']) }).safeParse(req.body);
    if (!p.success) return reply.code(400).send({ error: 'Petición no válida' });
    try {
      return { ruta: await (o.elegir ?? elegirArchivo)(p.data.tipo) };
    } catch {
      return reply.code(503).send({ error: 'No se pudo abrir el cuadro de Windows. Escribe la ruta a mano.' });
    }
  });

  // Saca el icono de un programa (.exe, acceso directo…) y lo guarda como imagen de 512 px.
  app.post('/api/pc/icono-programa', { preHandler: soloPC }, async (req, reply) => {
    const p = z.object({ ruta: z.string().min(4).max(1000).regex(/^([A-Za-z]:\\|\\\\)/) }).safeParse(req.body);
    if (!p.success) return reply.code(400).send({ error: 'Elige un programa con «Examinar…» o escribe su ruta completa.' });
    let r;
    try { r = await (o.iconoPrograma ?? iconoDePrograma)(p.data.ruta); } catch {
      return reply.code(422).send({ error: 'No se pudo sacar el icono de ese archivo. Comprueba que existe o prueba con el .exe del programa.' });
    }
    const img = await procesarBuffer(r.png);
    if (!img.ok) return reply.code(422).send({ error: 'El icono de ese programa no se pudo convertir. Prueba con otro archivo.' });
    return { url: urlImagen(o.datos.guardarImagen(img.datos, img.tipo), img.animada), pequeno: r.pequeno };
  });

  // Para el icono de la bandeja.
  app.post('/api/pc/solo-edicion', { preHandler: soloPC }, async (req, reply) => {
    const p = z.object({ activo: z.boolean() }).safeParse(req.body);
    if (!p.success) return reply.code(400).send({ error: 'Falta si se activa o no.' });
    o.datos.ponerSoloEdicionPC(p.data.activo);
    const msg = JSON.stringify({ type: 'ajustes', soloEdicionPC: p.data.activo } satisfies MensajePC);
    for (const lista of sockets.values()) for (const s of lista) if (s.readyState === s.OPEN) s.send(msg);
    return { soloEdicionPC: p.data.activo };
  });
  app.post('/api/pc/parar', { preHandler: soloPC }, async () => { o.motor?.cancelar('pc', 'todas'); return { ok: true }; });
  app.post('/api/pc/pausa', { preHandler: soloPC }, async (req, reply) => {
    const p = z.object({ pausado: z.boolean() }).safeParse(req.body);
    if (!p.success || !o.motor) return reply.code(400).send({ error: 'Petición no válida' });
    o.motor.pausado = p.data.pausado;
    if (p.data.pausado) o.motor.cancelar('pc', 'todas');
    return { pausado: o.motor.pausado };
  });

  app.get('/api/pc/copias', { preHandler: soloPC }, async () => ({ carpeta: o.copias?.carpeta ?? null, copias: o.copias?.lista() ?? [] }));
  app.post('/api/pc/copias', { preHandler: soloPC }, async (_req, reply) => {
    if (!o.copias) return reply.code(503).send({ error: 'Las copias no están disponibles.' });
    try { return o.copias.hacer('manual'); } catch { return reply.code(500).send({ error: 'No se pudo hacer la copia. Comprueba que queda espacio en el disco.' }); }
  });
  app.post('/api/pc/copias/restaurar', { preHandler: soloPC }, async (req, reply) => {
    const p = z.object({ nombre: z.string().max(100) }).safeParse(req.body);
    if (!p.success || !o.copias) return reply.code(400).send({ error: 'Petición no válida' });
    try {
      const r = o.copias.restaurar(p.data.nombre);
      avisarCambio(o.sockets, r.revision, 'pc');
      app.log.info({ copia: p.data.nombre }, 'copia restaurada');
      return { ok: true, revision: r.revision };
    } catch (e) {
      const m = (e as Error).message;
      const msg = m === 'copia-danada' ? 'Esa copia está dañada. Prueba con otra.' : m === 'copia-vacia' ? 'Esa copia no tiene listas guardadas.' : 'No se pudo restaurar esa copia.';
      return reply.code(400).send({ error: msg });
    }
  });

  app.get('/api/pc/pendientes', { preHandler: soloPC }, async () => pendientes(o.datos.leerPerfil().listas));
  app.post('/api/pc/aprobar', { preHandler: soloPC }, async (req, reply) => {
    const p = z.object({ ids: z.union([z.literal('todas'), z.array(z.string().max(64)).max(1000)]) }).safeParse(req.body);
    if (!p.success) return reply.code(400).send({ error: 'Petición no válida' });
    let n = 0;
    const g = cambiarPerfil(o, 'pc', listas => (n = aprobar(listas, p.data.ids === 'todas' ? 'todas' : new Set(p.data.ids))) > 0);
    return { aprobadas: g.ok ? n : 0 };
  });
  app.delete('/api/pc/codigo', { preHandler: soloPC }, async () => { o.emparejamiento.anular(); return { ok: true }; });

  app.delete<{ Params: { id: string } }>('/api/pc/dispositivos/:id', { preHandler: soloPC }, async (req, reply) => {
    desconectar(req.params.id);
    return o.datos.revocar(req.params.id) ? { ok: true } : reply.code(404).send({ error: 'Esa tablet ya no estaba emparejada' });
  });
  }
}
