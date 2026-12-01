// Capturas del README: arranca Compás con un perfil de ejemplo (nunca tus datos) en una carpeta temporal,
// abre el panel en Chromium a tamaño de la TCL Tab 11 y guarda las imágenes en docs/capturas/.
// Uso: node servidor/scripts/capturas.mjs   (necesita ffmpeg en el PATH para el GIF)
import { mkdtempSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
const { prepararCertificados } = await import('../src/certificado.ts');
const { Datos } = await import('../src/datos.ts');
const { Emparejamiento } = await import('../src/emparejamiento.ts');
const { crearApp } = await import('../src/app.ts');
const { existeIcono } = await import('../src/iconos.ts');
const { AyudanteFalso } = await import('../test/ayudante-falso.ts');
const { AppsWindows } = await import('../src/apps.ts');

const SALIDA = resolve('docs/capturas');
mkdirSync(SALIDA, { recursive: true });

// ---------- perfil de ejemplo ----------
let n = 0;
const uid = p => `${p}_${(++n).toString(36)}`;
const icono = i => (i && existeIcono(i) ? i : (console.log(`  (sin icono ${i})`), null));
const atajo = (key, mods = []) => ({ id: uid('s'), type: 'shortcut', enabled: true, data: { mods, key } });
// Las claves de abajo son «columna-fila»; el panel usa «fila-columna».
const girar = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k.split('-').reverse().join('-'), v]));
const paso = (type, data) => ({ id: uid('s'), type, enabled: true, data });
function tecla(label, color, ic, pasos, extra = {}) {
  return { id: uid('k'), type: 'macro', label, textPos: 'bottom', color, icon: icono(ic), image: null, confirm: 'none',
    macros: { tap: { onError: 'stop', steps: pasos }, longPress: null }, alt: null, ...extra };
}
function interruptor(label, color, ic, key, [l2, c2, i2], state = 0) {
  return { ...tecla(label, color, ic, [atajo(key)]), type: 'toggle', state,
    alt: { label: l2, color: c2, icon: icono(i2), image: null, onError: 'stop', steps: [atajo(key)] } };
}
const carpeta = (label, color, ic, pagina) => ({ ...tecla(label, color, ic, []), type: 'folder', pages: [pagina] });

const escenas = {
  '1-0': tecla('Principal', '#1E293B', 'lucide:monitor', [atajo('F1', ['Ctrl', 'Alt'])]),
  '2-0': tecla('Cámara', '#1E293B', 'lucide:webcam', [atajo('F2', ['Ctrl', 'Alt'])]),
  '3-0': tecla('Vuelvo enseguida', '#1E293B', 'lucide:coffee', [atajo('F3', ['Ctrl', 'Alt'])]),
};
const streaming = {
  '0-0': tecla('OBS', '#302E31', 'marca:obsstudio', [atajo('O', ['Ctrl', 'Alt'])]),
  '1-0': interruptor('Directo', '#B91C1C', 'lucide:radio', 'F15', ['En directo', '#DC2626', 'lucide:radio-tower']),
  '2-0': interruptor('Grabar', '#262626', 'lucide:circle-dot', 'F16', ['Grabando', '#DC2626', 'lucide:square']),
  '3-0': carpeta('Escenas', '#334155', 'lucide:layers', girar(escenas)),
  '4-0': tecla('Twitch', '#9146FF', 'marca:twitch', [paso('web', { url: 'https://www.twitch.tv' })]),
  '0-1': interruptor('Silenciar', '#5865F2', 'lucide:mic', 'F13', ['Activar micro', '#B91C1C', 'lucide:mic-off']),
  '1-1': interruptor('Ensordecer', '#5865F2', 'lucide:headphones', 'F14', ['Activar sonido', '#B91C1C', 'lucide:headphone-off']),
  '2-1': tecla('Discord', '#5865F2', 'marca:discord', [atajo('D', ['Ctrl', 'Alt'])]),
  '3-1': tecla('Captura', '#0F766E', 'lucide:camera', [atajo('S', ['Win', 'Mayús'])]),
  '4-1': tecla('Clip 30 s', '#0F766E', 'lucide:clapperboard', [atajo('F10', ['Alt'])]),
  '0-2': tecla('Spotify', '#1DB954', 'marca:spotify', [paso('media', { action: 'playpause' })]),
  '1-2': tecla('Anterior', '#14532D', 'lucide:skip-back', [paso('media', { action: 'prev' })]),
  '2-2': tecla('Siguiente', '#14532D', 'lucide:skip-forward', [paso('media', { action: 'next' })]),
  '3-2': tecla('Bajar volumen', '#262626', 'lucide:volume-1', [paso('volume', { target: 'vol', action: 'down', value: 5 })]),
  '4-2': tecla('Subir volumen', '#262626', 'lucide:volume-2', [paso('volume', { target: 'vol', action: 'up', value: 5 })]),
};
const streaming2 = {
  '0-0': tecla('Pantalla completa', '#334155', 'lucide:maximize', [atajo('F11')]),
  '1-0': tecla('Cerrar ventana', '#7F1D1D', 'lucide:x', [atajo('F4', ['Alt'])], { confirm: 'dialog' }),
  '2-0': tecla('Cambiar ventana', '#334155', 'lucide:app-window', [atajo('Tab', ['Alt'])]),
  '0-1': tecla('YouTube', '#FF0000', 'marca:youtube', [paso('web', { url: 'https://www.youtube.com' })]),
  '1-1': tecla('Steam', '#1B2838', 'marca:steam', [atajo('S', ['Ctrl', 'Alt'])]),
  '2-1': tecla('Saludo en el chat', '#7C3AED', 'lucide:message-circle', [paso('text', { text: '¡Hola a todos!', speed: 'fast' })]),
};
const trabajo = {
  '0-0': tecla('Copiar', '#1D4ED8', 'lucide:copy', [atajo('C', ['Ctrl'])]),
  '1-0': tecla('Pegar', '#1D4ED8', 'lucide:clipboard-paste', [atajo('V', ['Ctrl'])]),
  '2-0': tecla('Deshacer', '#1D4ED8', 'lucide:undo-2', [atajo('Z', ['Ctrl'])]),
  '3-0': tecla('Escritorio', '#334155', 'lucide:layout-dashboard', [atajo('D', ['Win'])]),
  '4-0': tecla('Bloquear PC', '#7F1D1D', 'lucide:lock', [paso('system', { action: 'lock' })]),
  '0-1': tecla('Firma', '#0F766E', 'lucide:pen-line', [paso('text', { text: 'Un saludo.', speed: 'instant' })]),
  '1-1': tecla('Correo', '#EA4335', 'marca:gmail', [paso('web', { url: 'https://mail.google.com' })]),
  '2-1': tecla('GitHub', '#181717', 'marca:github', [paso('web', { url: 'https://github.com' })]),
  '3-1': tecla('Terminal', '#262626', 'lucide:square-terminal', [atajo('Intro', ['Ctrl', 'Alt'])]),
  '4-1': tecla('Explorador', '#B45309', 'lucide:folder-open', [atajo('E', ['Win'])]),
  '0-2': tecla('Spotify', '#1DB954', 'marca:spotify', [paso('app', { app: 'SpotifyAB.SpotifyMusic_zpdnekdrzrea0!Spotify', name: 'Spotify' })]),
  '1-2': tecla('Docs privado', '#4285F4', 'marca:googledocs', [paso('web', { url: 'https://docs.google.com', browser: 'Brave', mode: 'private' })]),
  '4-2': tecla('Apagar PC', '#7F1D1D', 'lucide:power', [paso('system', { action: 'shutdown' })], { confirm: 'hold' }),
};
const listas = [
  { id: 'l_stream', name: 'Streaming', color: '#7C3AED', cols: 5, rows: 3, pages: [girar(streaming), girar(streaming2)] },
  { id: 'l_trabajo', name: 'Trabajo', color: '#0F766E', cols: 5, rows: 3, pages: [girar(trabajo)] },
  { id: 'l_juegos', name: 'Juegos', color: '#B91C1C', cols: 5, rows: 3, pages: [{}] },
];

// ---------- servidor temporal ----------
const dir = mkdtempSync(join(tmpdir(), 'compas-capturas-'));
const certs = prepararCertificados(dir, ['127.0.0.1'], ['localhost']);
const datos = new Datos(join(dir, 'compas.db'));
const r0 = datos.guardarPerfil(0, listas);
if (!r0.ok) throw new Error('No se pudo guardar el perfil de ejemplo');
const emp = new Emparejamiento();
let pt = 0, pp = 0;
// Apps reales del PC (con sus iconos), pero solo unas conocidas: la captura no enseña todo lo instalado.
const MOSTRAR = /^(Spotify|Discord|Steam|Claude|Google Chrome|Brave|Opera GX.*|Bloc de notas|Calculadora|Configuración|Explorador de archivos|Paint|Visual Studio Code|OBS Studio|Microsoft Edge|Correo|Fotos|Reloj|Recortes|Terminal|Símbolo del sistema|Administrador de tareas|Xbox|WhatsApp|Telegram.*)$/;
const reales = new AppsWindows(dir);
await reales.leer();
const filtradas = () => { const l = reales.lista(); return l && { apps: l.apps.filter(a => MOSTRAR.test(a.nombre)), navegadores: l.navegadores }; };
const apps = { lista: filtradas, leer: f => reales.leer(f), carpetaIconos: () => reales.carpetaIconos(), iconos: () => reales.iconos() };
reales.iconos();
const comun = { datos, emparejamiento: emp, sockets: new Map(), ayudante: new AyudanteFalso(), abrirWeb: () => {}, apps,
  autoridad: { pem: certs.autoridad, huella: certs.huella }, direcciones: () => ['https://192.168.1.131:8443'] };
const tablet = await crearApp({ ...comun, hosts: () => [`localhost:${pt}`] }, { tipo: 'tablet', https: { key: certs.clave, cert: certs.certificado } });
await tablet.listen({ host: '127.0.0.1', port: 0 }); pt = tablet.server.address().port;
const pc = await crearApp({ ...comun, hosts: () => [`localhost:${pp}`] }, { tipo: 'pc' });
await pc.listen({ host: '127.0.0.1', port: 0 }); pp = pc.server.address().port;

const { codigo } = emp.nuevo();
const r = await tablet.inject({ method: 'POST', url: '/api/emparejar', headers: { host: `localhost:${pt}`, origin: `https://localhost:${pt}`, 'x-compas': '1' }, payload: { codigo, nombre: 'TCL Tab 11' } });
const [name, value] = String(r.headers['set-cookie']).split(';')[0].split('=');

const b = await chromium.launch();
const TABLET = { width: 1333, height: 800 };
async function panel(viewport = TABLET, video) {
  const ctx = await b.newContext({ ignoreHTTPSErrors: true, viewport, deviceScaleFactor: video ? 1 : 2, hasTouch: true, ...(video ? { recordVideo: { dir: video, size: viewport } } : {}) });
  await ctx.addCookies([{ name, value, domain: 'localhost', path: '/', secure: true }]);
  const p = await ctx.newPage();
  await p.goto(`https://localhost:${pt}/panel.html`);
  await p.locator('.estado.ok').waitFor();
  await p.waitForTimeout(800);
  return { ctx, p };
}
const foto = async (p, nombre) => { await p.waitForTimeout(500); await p.screenshot({ path: join(SALIDA, `${nombre}.png`) }); console.log(`  ${nombre}.png`); };

// 1. Panel en horizontal
let { ctx, p } = await panel();
await foto(p, 'panel');
// 2. Otra lista
await p.locator('.pestana', { hasText: 'Trabajo' }).click();
await foto(p, 'lista-trabajo');
// 3. Carpeta
await p.locator('.pestana', { hasText: 'Streaming' }).click();
await p.locator('button.tecla', { hasText: 'Escenas' }).click();
await foto(p, 'carpeta');
await p.locator('button.tecla.volver, .tecla.volver').first().click();
// 4. Modo edición
await p.locator('[data-act="editar"]').click();
await foto(p, 'edicion');
// 5. Editor de tecla
await p.locator('button.tecla', { hasText: 'Silenciar' }).click();
await p.locator('#capa-pantalla .editor, #capa-pantalla [class*="editor"]').first().waitFor();
await foto(p, 'editor-tecla');
// 6. Editor: logos de marcas
await p.locator('[data-act="ed-cancelar"]').click().catch(() => {});
await p.waitForTimeout(300);
await p.locator('button.tecla', { hasText: 'Spotify' }).click();
await p.waitForTimeout(400);
await p.locator('[data-act="img-tab"][data-v="logos"]').evaluate(el => el.closest('.tabs').scrollIntoView({ block: 'start' }));
await p.waitForTimeout(800);
await foto(p, 'editor-logos');
await p.locator('[data-act="ed-cancelar"]').click().catch(() => {});
await p.waitForTimeout(300);
// 6b. Paso «Windows»: apagar con confirmación y cuenta atrás
await p.locator('[data-act="terminar"]').click();
await p.locator('.pestana', { hasText: 'Trabajo' }).click();
await p.locator('[data-act="editar"]').click();
await p.locator('button.tecla', { hasText: 'Apagar PC' }).click();
await p.waitForTimeout(400);
await p.locator('.paso-txt').first().click();
await foto(p, 'editor-windows');
await p.locator('[data-act="ed-cancelar"]').click().catch(() => {});
await p.waitForTimeout(300);
// 6c. «Abrir app»: rejilla con las apps del menú Inicio
await p.locator('[data-act="terminar"]').click();
await p.locator('.pestana', { hasText: 'Juegos' }).click();
await p.locator('[data-act="editar"]').click();
await p.locator('[data-act="hueco"]').first().click();
await p.locator('[data-act="anadir-paso"]').click();
await p.locator('.tipo-paso[data-d="app"]').click();
await p.locator('.app-op').first().waitFor({ timeout: 30_000 });
for (let i = 0; i < 30 && await p.locator('.app-op img').count() < await p.locator('.app-op').count(); i++) await p.waitForTimeout(1000);
await p.locator('.app-op', { hasText: 'Spotify' }).click();
await p.waitForTimeout(1500);
await p.locator('.sel-apps').evaluate(el => el.closest('.paso').scrollIntoView({ block: 'start' }));
await foto(p, 'editor-apps');
await p.locator('[data-act="ed-cancelar"]').click().catch(() => {});
await p.waitForTimeout(300);
await p.locator('[data-act="dl-descartar"], .dialogo .btn.peligro').first().click({ timeout: 2000 }).catch(() => {});
await p.locator('[data-act="terminar"]').click();
// 6d. Galería: página desde plantilla (0.8.6)
await p.locator('.pestana', { hasText: 'Juegos' }).click();
await p.locator('[data-act="editar"]').click();
await p.locator('[data-act="nueva-pagina"]').click();
await p.getByRole('menuitem', { name: 'Página desde plantilla…' }).click();
await p.locator('[data-g="Multimedia"]').waitFor();
await foto(p, 'galeria');
await p.locator('.dialogo .botones .btn', { hasText: 'Cancelar' }).click();
// 6e. Paso «Atajo en una app» (0.8.6)
await p.locator('[data-act="hueco"]').first().click();
await p.locator('[data-act="anadir-paso"]').click();
await p.locator('.tipo-paso[data-d="appkey"]').click();
await p.locator('.chip[data-v="opera.exe"]').click();
await p.locator('select[data-sf="key"]').selectOption('T');
await p.waitForTimeout(400);
await p.locator('input[data-sf="program"]').evaluate(el => el.closest('.paso').scrollIntoView({ block: 'start' }));
await foto(p, 'editor-atajo-app');
await p.locator('[data-act="ed-cancelar"]').click().catch(() => {});
await p.waitForTimeout(300);
await p.locator('[data-act="dl-descartar"], .dialogo .btn.peligro').first().click({ timeout: 2000 }).catch(() => {});
await p.locator('[data-act="terminar"]').click();
await p.locator('.pestana', { hasText: 'Streaming' }).click();
// 7. Ajustes
await p.locator('[data-act="ajustes"]').click();
await foto(p, 'ajustes');
await ctx.close();

// 8. Vertical
({ ctx, p } = await panel({ width: 800, height: 1333 }));
await foto(p, 'panel-vertical');
await ctx.close();

// 9. Ventana del PC con código de emparejamiento
{
  const c = await b.newContext({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 2 });
  const q = await c.newPage();
  await q.goto(`http://localhost:${pp}/`);
  await q.waitForTimeout(800);
  await q.locator('#mostrar').click().catch(() => {});
  await q.waitForTimeout(600);
  await q.screenshot({ path: join(SALIDA, 'ventana-pc.png'), fullPage: true }); console.log('  ventana-pc.png');
  await c.close();
}

// 10. GIF: tocar teclas, abrir carpeta, cambiar de lista y de página
{
  const vid = mkdtempSync(join(tmpdir(), 'compas-video-'));
  ({ ctx, p } = await panel(TABLET, vid));
  await p.waitForTimeout(600);
  const tocar = async t => { await p.locator('button.tecla', { hasText: t }).first().tap(); await p.waitForTimeout(700); };
  await tocar('Silenciar');
  await tocar('Directo');
  await tocar('Escenas');
  await p.locator('button.tecla.volver, .tecla.volver').first().tap(); await p.waitForTimeout(700);
  // Deslizar a la página 2 y volver
  const v = await p.locator('#ventana').boundingBox();
  const deslizar = async (x0, x1) => {
    const y = v.y + v.height / 2;
    await p.mouse.move(x0, y); await p.mouse.down();
    for (let i = 1; i <= 12; i++) { await p.mouse.move(x0 + (x1 - x0) * i / 12, y); await p.waitForTimeout(16); }
    await p.mouse.up(); await p.waitForTimeout(800);
  };
  await deslizar(v.x + v.width * 0.8, v.x + v.width * 0.2);
  await deslizar(v.x + v.width * 0.2, v.x + v.width * 0.8);
  await p.locator('.pestana', { hasText: 'Trabajo' }).click(); await p.waitForTimeout(900);
  await p.locator('.pestana', { hasText: 'Streaming' }).click(); await p.waitForTimeout(900);
  await tocar('Activar micro');
  await tocar('En directo');
  await p.waitForTimeout(500);
  await ctx.close();
  const webm = join(vid, readdirSync(vid).find(f => f.endsWith('.webm')));
  const gif = join(SALIDA, 'demo.gif');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '1.2', '-i', webm, '-vf',
    'fps=12,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer:bayer_scale=4', gif]);
  console.log('  demo.gif');
  rmSync(vid, { recursive: true, force: true });
}

await b.close(); await tablet.close(); await pc.close(); datos.cerrar();
rmSync(dir, { recursive: true, force: true });
