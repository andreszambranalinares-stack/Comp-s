// Panel de la tablet. Nació de la maqueta de la fase 0; las listas se guardan en el PC.
(() => {
'use strict';

// ================= constantes =================
const CLAVE = 'compas-panel-v1';   // solo ajustes de esta tablet
const COLORES = [['Grafito','#262626'],['Azul','#1D4ED8'],['Rojo','#B91C1C'],['Verde','#166534'],['Violeta','#6D28D9'],['Naranja','#9A3412'],['Rosa','#9D174D']];
const LOGO = '<svg class="logo" viewBox="0 0 64 64" aria-hidden="true"><rect x=".5" y=".5" width="63" height="63" rx="14" fill="#000" stroke="#333"/><rect x="10" y="10" width="20" height="20" rx="5" fill="#1D4ED8"/><rect x="34" y="10" width="20" height="20" rx="5" fill="#262626"/><rect x="10" y="34" width="20" height="20" rx="5" fill="#262626"/><rect x="34.6" y="34.6" width="18.8" height="18.8" rx="4.7" fill="#B91C1C"/></svg>';
const ICON = {
  app:'M3 4h18v16H3zM3 9h18M7 6.5h.01M10 6.5h.01',
  play:'M7 4l13 8-13 8z', pause:'M7 4h3v16H7zM14 4h3v16h-3z', playpause:'M3 5l8 7-8 7zM15 5v14M20 5v14',
  next:'M5 4l10 8-10 8zM19 4v16', prev:'M19 4L9 12l10 8zM5 4v16',
  mic:'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  micoff:'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3M3 3l18 18',
  volume:'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12',
  voldown:'M4 9h4l5-4v14l-5-4H4zM16 12h5', volup:'M4 9h4l5-4v14l-5-4H4zM16 12h6M19 9v6', mute:'M4 9h4l5-4v14l-5-4H4zM16 9l5 6M21 9l-5 6',
  globe:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18',
  folder:'M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z',
  terminal:'M3 5h18v14H3zM7 10l3 2-3 2M12 15h5', keyboard:'M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M7 14h10',
  camera:'M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', crop:'M6 2v14h14M2 6h14v14',
  monitor:'M3 4h18v12H3zM8 20h8M12 16v4', mail:'M3 5h18v14H3zM3 6l9 7 9-7',
  star:'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3l-5.5 2.9 1-6.2L3 9.6l6.2-.9z', power:'M12 3v9M6.3 6.3a8 8 0 1 0 11.4 0',
  bulb:'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z',
  code:'M8 7l-5 5 5 5M16 7l5 5-5 5', message:'M4 4h16v12H8l-4 4z', clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 7v5l3 2',
  mouse:'M7 9a5 5 0 0 1 10 0v6a5 5 0 0 1-10 0zM12 4v5', type:'M5 7V4h14v3M12 4v16M9 20h6', window:'M3 4h18v16H3zM3 9h18',
  repeat:'M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3',
  game:'M6 8h12a4 4 0 0 1 4 4v2a3 3 0 0 1-5.4 1.8L15 14H9l-1.6 1.8A3 3 0 0 1 2 14v-2a4 4 0 0 1 4-4zM7 10v4M5 12h4M16 11h.01M18 13h.01',
  lock:'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4', image:'M3 4h18v16H3zM3 16l5-5 5 5 3-3 5 5M15 9h.01',
  copy:'M8 8h12v12H8zM4 16V4h12', paste:'M9 3h6v3H9zM7 4H5v17h14V4h-2',
  cut:'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.1 8.1L20 20M8.1 15.9L20 4',
  home:'M3 11l9-8 9 8M5 10v10h14V10', back:'M19 12H5M11 6l-6 6 6 6', link:'M7 17L17 7M8 7h9v9', down:'M12 4v12M6 10l6 6 6-6M5 20h14',
  plus:'M12 5v14M5 12h14', x:'M6 6l12 12M18 6L6 18', more:'M5 12h.01M12 12h.01M19 12h.01', check:'M5 12l5 5 9-10',
  undo:'M9 14l-5-5 5-5M4 9h11a5 5 0 0 1 0 10h-3', redo:'M15 14l5-5-5-5M20 9H9a5 5 0 0 0 0 10h3',
  sliders:'M4 6h9M17 6h3M15 4v4M4 12h3M11 12h9M9 10v4M4 18h11M19 18h1M17 16v4', grip:'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  trash:'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', up:'M6 15l6-6 6 6', chevdown:'M6 9l6 6 6-6', stop:'M6 6h12v12H6z',
  wifi:'M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01',
  wifioff:'M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01M3 3l18 18',
  alert:'M12 3l10 18H2zM12 10v4M12 17.5h.01', info:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 11v5M12 8h.01', sidebar:'M3 4h18v16H3zM9 4v16',
  heart:'M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z',
  music:'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z', video:'M3 6h13v12H3zM16 10l5-3v10l-5-3z',
  record:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', search:'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5',
  sun:'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon:'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z', edit:'M4 20h4L19 9l-4-4L4 16zM14 6l4 4'
};
const MODS = ['Ctrl','Alt','Mayús','Win'];
const TECLAS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', ...Array.from({length:24},(_,i)=>'F'+(i+1)),
  'Intro','Esc','Tab','Espacio','Retroceso','Supr','Insert','Inicio','Fin','RePág','AvPág','↑','↓','←','→','ImprPant','Pausa'];
const TECLAS_MANTENER = [...MODS, ...TECLAS];
// F13 a F24 no están en el teclado físico: sirven para atajos globales de otros programas (Discord).
const LIBRES = Array.from({length:12}, (_, i) => 'F' + (i + 13));
const esLibre = t => LIBRES.includes(t);
const COMUNES = [['Copiar',['Ctrl'],'C'],['Cortar',['Ctrl'],'X'],['Pegar',['Ctrl'],'V'],['Deshacer',['Ctrl'],'Z'],['Guardar',['Ctrl'],'S'],['Buscar',['Ctrl'],'F'],
  ['Recorte de pantalla',['Win','Mayús'],'S'],['Mostrar escritorio',['Win'],'D'],['Explorador de archivos',['Win'],'E'],['Bloquear el PC',['Win'],'L','system','lock'],
  ['Cambiar de ventana',['Alt'],'Tab'],['Cerrar ventana',['Alt'],'F4'],['Administrador de tareas',['Ctrl','Mayús'],'Esc'],['Grabar clip de juego',['Win','Alt'],'G']];
const MAPA_TECLAS = {Enter:'Intro',Escape:'Esc',Tab:'Tab',' ':'Espacio',Backspace:'Retroceso',Delete:'Supr',Insert:'Insert',Home:'Inicio',End:'Fin',PageUp:'RePág',PageDown:'AvPág',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',PrintScreen:'ImprPant',Pause:'Pausa'};
const N_RATON = {left:'Clic izquierdo',right:'Clic derecho',middle:'Clic central',double:'Doble clic',wheelUp:'Rueda arriba',wheelDown:'Rueda abajo',move:'Mover a una posición'};
const N_MEDIA = {playpause:'Reproducir o pausar',prev:'Anterior',next:'Siguiente',stop:'Detener'};
const N_VOL = {up:'Subir',down:'Bajar',set:'Fijar',mute:'Silenciar',unmute:'Activar',toggle:'Alternar silencio de'};
const UNIDAD = {ms:1, s:1000, min:60000};
const N_MODO = {normal:'Normal', window:'Ventana nueva', private:'Privada'};
// Apps del menú Inicio y navegadores del PC (GET /api/apps). Se piden al abrir un paso que las usa.
const APPS = { datos:null, error:null, cargando:null, t:null };
const N_SISTEMA = {lock:'Bloquear el PC', screenoff:'Apagar la pantalla', sleep:'Suspender', restart:'Reiniciar', shutdown:'Apagar'};
// Suspender, reiniciar y apagar solo van en la pulsación larga o en una tecla con confirmación.
const PELIGROSAS = new Set(['sleep','restart','shutdown']);
const PROGRAMAS_COMUNES = ['chrome.exe', 'brave.exe', 'opera.exe', 'msedge.exe', 'firefox.exe', 'Spotify.exe', 'Discord.exe', 'claude.exe'];
const PASOS = {
  shortcut:{name:'Atajo', icon:'keyboard', def:()=>({mods:[], key:''})},
  hold:{name:'Mantener o soltar tecla', icon:'down', def:()=>({action:'down', key:'Mayús'})},
  text:{name:'Escribir texto', icon:'type', def:()=>({text:'', speed:'fast'})},
  mouse:{name:'Ratón', icon:'mouse', def:()=>({action:'left', x:0, y:0, amount:3})},
  media:{name:'Multimedia', icon:'playpause', def:()=>({action:'playpause'})},
  volume:{name:'Volumen y micrófono', icon:'volume', def:()=>({target:'vol', action:'up', value:5})},
  web:{name:'Abrir web', icon:'globe', def:()=>({url:'https://'})},
  wait:{name:'Esperar tiempo', icon:'clock', def:()=>({amount:500, unit:'ms'})},
  waitwin:{name:'Esperar ventana', icon:'window', def:()=>({program:'', timeout:10})},
  window:{name:'Enfocar o cerrar ventana', icon:'window', def:()=>({action:'focus', program:''})},
  repeat:{name:'Repetir', icon:'repeat', def:()=>({times:2, count:1})},
  system:{name:'Windows', icon:'power', def:()=>({action:'lock'})},
  app:{name:'Abrir app', icon:'app', def:()=>({app:'', name:''})},
  appkey:{name:'Atajo en una app', icon:'keyboard', def:()=>({program:'', mods:['Ctrl'], key:'', open:''})},
  program:{name:'Abrir programa, archivo o carpeta', icon:'folder', pcOnly:true, def:()=>({path:'', args:''})},
  script:{name:'Ejecutar script', icon:'terminal', pcOnly:true, def:()=>({lang:'PowerShell', path:''})}
};

// ================= utilidades =================
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = p => p + '_' + Math.random().toString(36).slice(2, 8);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clon = o => JSON.parse(JSON.stringify(o));
const recorta = (t, n) => t.length > n ? t.slice(0, n - 1) + '…' : t;
const num = n => (n == null || Number.isNaN(n)) ? '—' : String(n).replace('.', ',');
const menosMov = matchMedia('(prefers-reduced-motion: reduce)');
const svg = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${ICON[n] || ''}"/></svg>`;
function lum(hex){
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return 0;
  const n = parseInt(m[1], 16);
  const c = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
}
function textoSobre(hex){ const L = lum(hex); return (1.05 / (L + .05)) >= ((L + .05) / .05) ? '#FFFFFF' : '#000000'; }
const vertical = () => innerHeight > innerWidth;
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// ================= iconos de las teclas =================
// Lucide («lucide:mic») y logos de Simple Icons («marca:spotify»), servidos por el PC. Se pintan con
// una máscara del color del texto de la tecla, así el contraste automático sigue valiendo.
// ICON (arriba) queda solo para la propia interfaz. Los nombres antiguos (0.5) se traducen.
const RECIENTES = 'compas-iconos-recientes';
const ICO = { base:null, legado:{}, indice:null, lucide:[], marcas:[], porNombre:new Map(), cargando:null };
const sinTildes = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const iconoActual = n => (n && ICO.legado[n]) || n;
function urlIcono(n){
  n = iconoActual(n); if (!n || !ICO.base) return '';
  const [tipo, nom] = n.split(':');
  return tipo === 'lucide' ? `${ICO.base}/lucide/${nom}.svg` : tipo === 'marca' ? `${ICO.base}/marcas/${nom}.svg` : '';
}
const icoTecla = (n, cls = 'ico') => { const u = urlIcono(n); return u ? `<span class="${cls}" style="--icono:url('${u}')" aria-hidden="true"></span>` : ''; };
function tituloIcono(n){
  n = iconoActual(n); if (!n) return '';
  const i = ICO.porNombre.get(n); if (i) return i.titulo;
  return n.split(':')[1]?.replace(/[-_]/g, ' ') || '';
}
async function cargarIconos(base){
  if (ICO.base === base && ICO.cargando) return ICO.cargando;
  ICO.base = base;
  ICO.cargando = (async () => {
    try { ICO.legado = await fetch('/iconos-legado.json').then(r => r.json()); } catch { /* las teclas antiguas se ven sin icono */ }
    render();
    try {
      const [ind, es] = await Promise.all([fetch(`${base}/indice.json`).then(r => r.json()), fetch('/iconos-es.json').then(r => r.json())]);
      prepararIndice(ind, es);
      if (ui.editor) renderEditor();
    } catch { ICO.cargando = null; }
  })();
  return ICO.cargando;
}
// Busca en el nombre, las etiquetas en inglés de Lucide y un diccionario español propio.
function prepararIndice(ind, es){
  const porTermino = new Map();
  // término inglés → [[palabra española, posición del término en su lista]]
  for (const [pal, terminos] of Object.entries(es)) terminos.forEach((t, pos) => {
    const k = sinTildes(t); if (!porTermino.has(k)) porTermino.set(k, []); porTermino.get(k).push([pal, pos]);
  });
  ICO.porNombre.clear();
  ICO.lucide = ind.lucide.map(([n, et]) => {
    const tags = et ? et.split('|').map(sinTildes) : [], trozos = n.split('-');
    // Palabras españolas que llevan a este icono por su nombre (más fuerte) o por sus etiquetas.
    const porNombre = new Map(), porEtiqueta = new Set(), exacto = porTermino.get(n);
    for (const t of [n, ...trozos]) for (const [p, pos] of porTermino.get(t) || []) {
      const k = sinTildes(p), v = pos * 2 + (t === n ? 0 : 1);
      if (!porNombre.has(k) || porNombre.get(k) > v) porNombre.set(k, v);
    }
    for (const t of tags) for (const [p] of porTermino.get(t) || []) porEtiqueta.add(sinTildes(p));
    const titulo = exacto ? exacto[0][0][0].toUpperCase() + exacto[0][0].slice(1) : n.replace(/-/g, ' ');
    const i = { k:'lucide:' + n, n, nom:sinTildes(n.replace(/-/g, ' ')), tags, esN:porNombre, es:[...porEtiqueta], titulo };
    ICO.porNombre.set(i.k, i); return i;
  });
  ICO.marcas = ind.marcas.map(([slug, titulo, hex, aka]) => {
    const i = { k:'marca:' + slug, n:slug, nom:sinTildes(titulo), tags:aka ? aka.split('|').map(sinTildes) : [], esN:new Map(), es:[], titulo, hex:'#' + hex };
    ICO.porNombre.set(i.k, i); return i;
  });
  ICO.indice = ind;
}
function puntuar(i, q){
  let s = 0, v;
  if (i.n === q || i.nom === q) s = 100;
  else if ((v = i.esN.get(q)) !== undefined) s = 95 - Math.min(v, 20) / 2;   // en el orden del diccionario
  else if ([...i.esN.keys()].some(p => p.startsWith(q))) s = 75;
  else if (i.es.includes(q)) s = 55;
  else if (i.es.some(p => p.startsWith(q))) s = 45;
  else if (i.nom.split(' ').includes(q)) s = 65;   // una palabra entera del nombre («obs» → OBS Studio)
  else if (i.n.startsWith(q) || i.nom.startsWith(q)) s = 60;
  else if (i.tags.includes(q)) s = 50;
  else if (i.tags.some(t => t.startsWith(q))) s = 40;
  else if (i.nom.includes(q) || i.es.some(p => p.includes(q)) || [...i.esN.keys()].some(p => p.includes(q))) s = 20;
  else if (i.tags.some(t => t.includes(q))) s = 10;
  return s;
}
function buscarIconos(lista, texto){
  const q = sinTildes(texto); if (!q) return lista;
  const palabras = q.split(/\s+/);
  const res = [];
  for (const i of lista) {
    // Primero la frase entera («hoja de cálculo»); si no, cada palabra tiene que encajar.
    let s = puntuar(i, q);
    if (!s && palabras.length > 1) { s = 0; for (const p of palabras) { const x = puntuar(i, p); if (!x) { s = 0; break; } s += x; } }
    if (s) res.push([s, i]);
  }
  return res.sort((a, b) => b[0] - a[0] || a[1].n.length - b[1].n.length || a[1].n.localeCompare(b[1].n)).map(x => x[1]);
}
function recientes(){ try { return JSON.parse(localStorage.getItem(RECIENTES)) || []; } catch { return []; } }
function anotarReciente(n){
  if (!n) return;
  try { localStorage.setItem(RECIENTES, JSON.stringify([n, ...recientes().filter(x => x !== n)].slice(0, 24))); } catch { /* sin almacenamiento */ }
}
const TANDA = 120;
function botonIcono(i, elegido){
  const marca = i.k.startsWith('marca:');
  return `<button class="icono-op${marca ? ' marca' : ''}" ${marca ? `style="--kc:${i.hex};--kt:${textoSobre(i.hex)}"` : ''} aria-pressed="${elegido === i.k}" data-act="icono" data-v="${i.k}" aria-label="${esc(i.titulo)}" title="${esc(i.titulo)}">${icoTecla(i.k)}</button>`;
}
// Rellena la rejilla del selector por tandas, sin rehacer el resto del editor.
let observador = null;
function pintarSelector(){
  const caja = $('#ic-rejilla'), e = ui.editor; if (!caja || !e) return;
  observador?.disconnect();
  if (!ICO.indice) { caja.innerHTML = `<p class="nota">${svg('info')}<span>Cargando iconos…</span></p>`; cargarIconos(ICO.base); return; }
  const a = aspecto(e.d), marcas = e.img === 'logos', todos = marcas ? ICO.marcas : ICO.lucide;
  const res = buscarIconos(todos, e.busca || ''), lim = e.limite || TANDA;
  let html = '';
  if (!e.busca) {
    // El icono elegido va siempre delante, aunque esté lejos en el orden alfabético.
    const elegido = iconoActual(a.icon);
    const rec = [...new Set([elegido, ...recientes()])].filter(n => n?.startsWith(marcas ? 'marca:' : 'lucide:')).map(n => ICO.porNombre.get(n)).filter(Boolean);
    if (rec.length) html += `<h4 class="grupo">Recientes</h4><div class="iconos">${rec.map(i => botonIcono(i, elegido)).join('')}</div><h4 class="grupo">Todos</h4>`;
  }
  html += res.length ? `<div class="iconos">${res.slice(0, lim).map(i => botonIcono(i, iconoActual(a.icon))).join('')}</div>`
    : `<p class="nota">${svg('info')}<span>No hay ${marcas ? 'logos' : 'iconos'} con «${esc(e.busca)}». Prueba con otra palabra, en español o en inglés.</span></p>`;
  if (res.length > lim) html += `<button class="btn fantasma" id="ic-mas" data-act="ic-mas">Ver más (${res.length - lim})</button>`;
  caja.innerHTML = html;
  const mas = $('#ic-mas');
  if (mas && 'IntersectionObserver' in window) {
    observador = new IntersectionObserver(en => { if (en.some(x => x.isIntersecting)) { e.limite = lim + TANDA; pintarSelector(); } });
    observador.observe(mas);
  }
}

// ================= estado =================
// Hasta que llega el perfil del PC se muestra una rejilla vacía en gris (ui.cargando).
function fabrica(){
  return { v:1, lists:[{ id:'l_cargando', name:'Compás', color:'#262626', cols:5, rows:3, pages:[{}] }],
    settings:{ awake:true, dim:5, vibra:true, sonido:false, ultima:true, nombres:true, gifs:false, pin:null },
    conn:'retry', last:null };
}
function cargar(){
  const f = fabrica();
  try {
    const t = localStorage.getItem(CLAVE); if (!t) return f;
    const s = JSON.parse(t);
    f.settings = {...f.settings, ...s.settings}; f.last = s.last ?? null;
  } catch { /* sin almacenamiento: valen los ajustes de fábrica */ }
  return f;
}
let S = cargar();
let avisadoEspacio = false;
function guardar(){
  programarSync();
  try { localStorage.setItem(CLAVE, JSON.stringify({ settings:S.settings, last:S.last })); avisadoEspacio = false; }
  catch (e) {
    if (avisadoEspacio) return;
    avisadoEspacio = true;
    const lleno = e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22);
    aviso('error', lleno
      ? 'No queda espacio en este navegador para guardar los ajustes del panel.'
      : 'Este navegador no deja guardar los ajustes del panel. Las listas y teclas sí se guardan en el PC.');
  }
}
// Los nombres ocultos van en <html>: una clase y CSS, sin repintar cada tecla.
const aplicarNombres = () => document.documentElement.classList.toggle('sin-nombres', !S.settings.nombres);
const ui = { gifs:0, nav:{ listId:null, path:[], page:{} }, editando:false, plegada:false, editor:null, pantalla:null, emp:null,
  portapapeles:null, deshacer:[], rehacer:[], cargando:true, anim:'', flash:{}, ignorarClick:0, wakeFallo:false, reintento:{espera:1, quedan:1} };
ui.nav.listId = (S.settings.ultima && S.last && S.lists.some(l => l.id === S.last)) ? S.last : S.lists[0].id;
const capas = [];

function teclaNueva(){
  return { id:uid('k'), type:'macro', label:'', textPos:'bottom', color:'#262626', icon:null, image:null, confirm:'none',
    macros:{ tap:{ onError:'stop', steps:[] }, longPress:null }, alt:null, state:0, source:'last', target:null, pages:null, revision:1 };
}
const altNueva = () => ({ label:'', color:'#B91C1C', icon:null, image:null, onError:'stop', steps:[] });
// Plantillas (ficha 11): teclas listas para retocar, por grupos. Cada grupo cabe en una página (6 como mucho).
const pasoAtajo = (key, mods = []) => ({ id:uid('s'), type:'shortcut', enabled:true, data:{ mods:[...mods], key } });
const interruptor = (key, [l1, i1], [l2, i2]) => ({ ...teclaNueva(), type:'toggle', label:l1, icon:i1,
  macros:{ tap:{ onError:'stop', steps:[pasoAtajo(key)] }, longPress:null },
  alt:{ ...altNueva(), label:l2, icon:i2, steps:[pasoAtajo(key)] } });
const paso = (type, data) => ({ id:uid('s'), type, enabled:true, data });
const teclaCon = (label, icon, steps) => ({ ...teclaNueva(), label, icon, macros:{ tap:{ onError:'stop', steps }, longPress:null } });
const pl = (grupo, id, nombre, icon, pasos) => ({ grupo, id, nombre, icon, tecla:() => teclaCon(nombre, icon, pasos()) });
const plApp = (id, nombre, icon, busca) => ({ grupo:'Apps', id, nombre:`Abrir ${nombre}`, icon, app:busca, nombreApp:nombre });
const PLANTILLAS = [
  plApp('app-spotify', 'Spotify', 'marca:spotify', /spotify/i),
  plApp('app-claude', 'Claude', 'marca:claude', /^claude$/i),
  plApp('app-discord', 'Discord', 'marca:discord', /^discord$/i),
  plApp('app-steam', 'Steam', 'marca:steam', /^steam$/i),
  plApp('app-explorador', 'Explorador', 'lucide:folder-open', /explorador de archivos|file explorer/i),
  pl('Multimedia', 'media-play', 'Reproducir o pausar', 'lucide:play', () => [paso('media', { action:'playpause' })]),
  pl('Multimedia', 'media-prev', 'Anterior', 'lucide:skip-back', () => [paso('media', { action:'prev' })]),
  pl('Multimedia', 'media-next', 'Siguiente', 'lucide:skip-forward', () => [paso('media', { action:'next' })]),
  pl('Multimedia', 'vol-down', 'Bajar volumen', 'lucide:volume-1', () => [paso('volume', { target:'vol', action:'down', value:5 })]),
  pl('Multimedia', 'vol-up', 'Subir volumen', 'lucide:volume-2', () => [paso('volume', { target:'vol', action:'up', value:5 })]),
  pl('Multimedia', 'vol-mute', 'Silenciar el PC', 'lucide:volume-x', () => [paso('volume', { target:'vol', action:'toggle', value:5 })]),
  { grupo:'Discord', id:'discord-silenciar', nombre:'Silenciar en Discord', icon:'lucide:mic', discord:true, tecla:() => interruptor('F13', ['Silenciar', 'lucide:mic'], ['Activar micro', 'lucide:mic-off']) },
  { grupo:'Discord', id:'discord-ensordecer', nombre:'Ensordecer en Discord', icon:'lucide:headphones', discord:true, tecla:() => interruptor('F14', ['Ensordecer', 'lucide:headphones'], ['Activar sonido', 'lucide:headphone-off']) },
  pl('Windows', 'win-bloquear', 'Bloquear', 'lucide:lock', () => [paso('system', { action:'lock' })]),
  pl('Windows', 'win-escritorio', 'Escritorio', 'lucide:monitor', () => [pasoAtajo('D', ['Win'])]),
  pl('Windows', 'win-captura', 'Captura', 'lucide:scissors', () => [pasoAtajo('S', ['Mayús', 'Win'])]),
  pl('Windows', 'win-suspender', 'Suspender', 'lucide:moon', () => [paso('system', { action:'sleep' })]),
  pl('Navegador', 'nav-nueva', 'Nueva pestaña', 'lucide:square-plus', () => [pasoAtajo('T', ['Ctrl'])]),
  pl('Navegador', 'nav-cerrar', 'Cerrar pestaña', 'lucide:x', () => [pasoAtajo('W', ['Ctrl'])]),
  pl('Navegador', 'nav-reabrir', 'Reabrir pestaña', 'lucide:rotate-ccw', () => [pasoAtajo('T', ['Ctrl', 'Mayús'])]),
  pl('Navegador', 'nav-web', 'Abrir una web', 'lucide:globe', () => [paso('web', { url:'https://' })]),
  pl('Productividad', 'pro-copiar', 'Copiar', 'lucide:copy', () => [pasoAtajo('C', ['Ctrl'])]),
  pl('Productividad', 'pro-pegar', 'Pegar', 'lucide:clipboard-paste', () => [pasoAtajo('V', ['Ctrl'])]),
  pl('Productividad', 'pro-deshacer', 'Deshacer', 'lucide:undo-2', () => [pasoAtajo('Z', ['Ctrl'])]),
  pl('Productividad', 'pro-ventana', 'Cambiar de ventana', 'lucide:arrow-left-right', () => [pasoAtajo('Tab', ['Alt'])]),
];
const GRUPOS_PL = [...new Set(PLANTILLAS.map(p => p.grupo))];
const ICO_GRUPO = { Apps:'app', Multimedia:'playpause', Discord:'mic', Windows:'window', Navegador:'globe', Productividad:'copy' };
// Las de apps se resuelven con la lista de apps del PC: si la app no está instalada, no hay tecla.
async function teclaDePlantilla(p){
  if (!p.app) return p.tecla();
  if (!APPS.datos) await cargarApps();
  const a = APPS.datos?.apps?.find(x => p.app.test(x.nombre));
  return a ? teclaCon(p.nombreApp, p.icon, [paso('app', { app:a.id, name:a.nombre })]) : null;
}
const look = k => (k.type === 'toggle' && k.state === 1 && k.alt) ? k.alt : k;
const nombre = k => look(k).label || (k.type === 'folder' ? 'Carpeta' : 'Tecla sin nombre');

function lista(id = ui.nav.listId){ return S.lists.find(l => l.id === id) || S.lists[0]; }
function buscarEn(c, id){ for (const p of c.pages) for (const rc in p) if (p[rc].id === id) return p[rc]; return null; }
function contenedor(){
  let c = lista();
  for (const id of ui.nav.path) { const k = buscarEn(c, id); if (!k || k.type !== 'folder' || !k.pages) { ui.nav.path = []; return lista(); } c = k; }
  return c;
}
function buscarProf(c, id){
  for (const p of c.pages) for (const k of Object.values(p)) {
    if (k.id === id) return k;
    if (k.type === 'folder' && k.pages) { const r = buscarProf(k, id); if (r) return r; }
  }
  return null;
}
function contenedorPorId(id){ for (const l of S.lists) { if (l.id === id) return l; const r = buscarProf(l, id); if (r) return r; } return null; }
function paginaActual(c = contenedor()){ const i = ui.nav.page[c.id] ?? 0; return Math.max(0, Math.min(i, c.pages.length - 1)); }
const posARc = (i, l) => `${Math.floor(i / l.cols)}-${i % l.cols}`;
function dims(l = lista()){ return vertical() ? { dc:l.rows, dr:l.cols } : { dc:l.cols, dr:l.rows }; }
const esCarpeta = c => c.type === 'folder';
const vacia = c => c.pages.every(p => !Object.keys(p).length);
function primerLibre(c, desde = 0, l = lista()){
  const n = l.cols * l.rows, orden = [];
  for (let pi = desde; pi < c.pages.length; pi++) orden.push(pi);
  for (let pi = 0; pi < desde && pi < c.pages.length; pi++) orden.push(pi);
  for (const pi of orden) for (let i = 0; i < n; i++) {
    const rc = posARc(i, l); if (esCarpeta(c) && rc === '0-0') continue;
    if (!c.pages[pi][rc]) return { pi, rc };
  }
  c.pages.push({});
  return { pi:c.pages.length - 1, rc:posARc(esCarpeta(c) ? 1 : 0, l) };
}
function profundidad(k){ if (k.type !== 'folder' || !k.pages) return 0; let m = 0; k.pages.forEach(p => Object.values(p).forEach(x => { m = Math.max(m, profundidad(x)); })); return 1 + m; }
function reId(k){
  k.id = uid('k'); const f = m => m?.steps?.forEach(s => s.id = uid('s'));
  f(k.macros?.tap); f(k.macros?.longPress); f(k.alt); k.pages?.forEach(p => Object.values(p).forEach(reId)); return k;
}
// En la tablet, los pasos de programas y scripts se ven pero no se crean ni se cambian. En el PC, sí.
const bloqueadoPC = t => !!PASOS[t]?.pcOnly && !servidor.pc;
const nombreArchivo = r => String(r || '').split(/[\\/]/).pop();
function limpiarPC(k){
  if (servidor.pc) return 0;
  let n = 0;
  const f = m => { if (!m) return; const a = m.steps.length; m.steps = m.steps.filter(s => !PASOS[s.type].pcOnly); n += a - m.steps.length; };
  f(k.macros?.tap); f(k.macros?.longPress); f(k.alt); k.pages?.forEach(p => Object.values(p).forEach(x => { n += limpiarPC(x); }));
  return n;
}
function reajustar(l, cols, rows){
  l.cols = cols; l.rows = rows;
  const fix = c => {
    const sobran = [];
    c.pages = c.pages.map(p => {
      const np = {};
      Object.keys(p).sort((a, b) => { const [ra, ca] = a.split('-').map(Number), [rb, cb] = b.split('-').map(Number); return ra - rb || ca - cb; })
        .forEach(rc => { const [r, cc] = rc.split('-').map(Number); if (r < rows && cc < cols) np[rc] = p[rc]; else sobran.push(p[rc]); });
      return np;
    });
    c.pages.forEach(p => Object.values(p).forEach(k => { if (k.type === 'folder' && k.pages) fix(k); }));
    sobran.forEach(k => { if (k.type === 'folder' && k.pages) fix(k); });
    if (sobran.length) {
      let pag = {}; let i = 0; const n = cols * rows;
      for (const k of sobran) {
        let rc;
        do { if (i >= n) { c.pages.push(pag); pag = {}; i = 0; } rc = posARc(i++, l); } while (esCarpeta(c) && rc === '0-0');
        pag[rc] = k;
      }
      c.pages.push(pag);
    }
  };
  fix(l);
}

// historial (últimos 50 cambios)
function pushHistorial(){ ui.deshacer.push(JSON.stringify(S.lists)); if (ui.deshacer.length > 50) ui.deshacer.shift(); ui.rehacer = []; }
function tras(){ if (!S.lists.some(l => l.id === ui.nav.listId)) { ui.nav.listId = S.lists[0].id; ui.nav.path = []; } contenedor(); guardar(); render(); }
function deshacer(){ if (!ui.deshacer.length) return; ui.rehacer.push(JSON.stringify(S.lists)); S.lists = JSON.parse(ui.deshacer.pop()); tras(); }
function rehacer(){ if (!ui.rehacer.length) return; ui.deshacer.push(JSON.stringify(S.lists)); S.lists = JSON.parse(ui.rehacer.pop()); tras(); }

// ================= pasos =================
function resumen(s){
  const d = s.data;
  switch (s.type) {
    case 'shortcut': return d.key ? [...d.mods, d.key].join(' + ') : 'Sin tecla elegida';
    case 'hold': return d.key ? `${d.action === 'down' ? 'Mantener' : 'Soltar'} ${d.key}` : 'Sin tecla elegida';
    case 'text': return d.text ? `«${recorta(d.text.replace(/\n/g, ' ⏎ '), 44)}»` : 'Sin texto';
    case 'mouse': return d.action === 'move' ? `Mover a ${num(d.x)}, ${num(d.y)} px` : d.action.startsWith('wheel') ? `${N_RATON[d.action]} · ${num(d.amount)} pasos` : N_RATON[d.action];
    case 'media': return N_MEDIA[d.action];
    case 'system': return N_SISTEMA[d.action] + (d.action === 'restart' || d.action === 'shutdown' ? ' · tras 10 s' : '');
    case 'volume': {
      const t = d.target === 'mic' ? 'micrófono' : 'volumen';
      if (d.action === 'set') return `Fijar ${t} en ${num(d.value)} %`;
      if (d.action === 'up' || d.action === 'down') return `${N_VOL[d.action]} ${t} ${num(d.value)} %`;
      return `${N_VOL[d.action]} ${t}`;
    }
    case 'web': {
      if (!d.browser) return d.url || 'Sin dirección';
      const n = APPS.datos?.navegadores.find(x => x.clave === d.browser)?.nombre || d.browser;
      return `${d.url || 'Sin dirección'} · ${n}${d.mode && d.mode !== 'normal' ? ' · ' + N_MODO[d.mode].toLowerCase() : ''}`;
    }
    case 'app': return d.app ? (d.name || d.app) : 'Sin app elegida';
    case 'appkey': return d.program && d.key ? `${[...d.mods, d.key].join(' + ')} en ${d.program}` : 'Sin programa o sin tecla';
    case 'wait': return `${num(d.amount)} ${d.unit}`;
    case 'waitwin': return d.program ? `Hasta que aparezca ${d.program} · máx. ${num(d.timeout)} s` : 'Sin programa';
    case 'window': return d.program ? `${d.action === 'focus' ? 'Enfocar' : 'Cerrar'} ${d.program}` : 'Sin programa';
    case 'repeat': return `${d.count === 1 ? 'El paso siguiente' : `Los ${num(d.count)} pasos siguientes`}, ${num(d.times)} ${d.times === 1 ? 'vez' : 'veces'}`;
    case 'program': return d.path ? d.path + (d.args ? ' ' + d.args : '') : 'Sin programa elegido';
    case 'script': return d.path ? `${d.lang} · ${nombreArchivo(d.path)}` : 'Sin script elegido';
  }
  return '';
}
function validar(s, pasos, i){
  const d = s.data;
  switch (s.type) {
    case 'shortcut':
      if (!d.key) return 'Elige la tecla del atajo.';
      return d.key === 'Supr' && d.mods.includes('Ctrl') && d.mods.includes('Alt') && d.mods.length === 2 ? 'Windows no deja simular Ctrl+Alt+Supr. Para bloquear el PC usa el paso «Windows».' : null;
    case 'hold': return d.key ? null : 'Elige qué tecla mantener o soltar.';
    case 'text': return d.text ? null : 'Escribe el texto que quieres enviar.';
    case 'web': return /^https?:\/\/[^\s/$.?#][^\s]*$/i.test(d.url || '') ? null : 'La dirección debe empezar por http:// o https://.';
    case 'wait': { const ms = d.amount * (UNIDAD[d.unit] || 1); return (ms >= 10 && ms <= 600000) ? null : 'La espera tiene que estar entre 10 ms y 10 min.'; }
    case 'waitwin': if (!d.program?.trim()) return 'Escribe el programa, por ejemplo notepad.exe.'; return (d.timeout >= 1 && d.timeout <= 600) ? null : 'El tiempo máximo va de 1 a 600 s.';
    case 'window': return d.program?.trim() ? null : 'Escribe el programa, por ejemplo notepad.exe.';
    case 'app': return d.app ? null : 'Elige una app de la lista.';
    case 'appkey': return !d.program?.trim() ? 'Escribe el programa, por ejemplo chrome.exe.' : !d.key ? 'Elige la tecla del atajo.' : null;
    case 'program':
      // Con un documento o acceso directo, Windows no pasa los argumentos.
      if (/^([A-Za-z]:\\|\\\\)/.test(d.path || '') && d.args?.trim() && !/\.(exe|com)$/i.test(d.path.trim())) return 'Los argumentos solo funcionan con un programa .exe. Quítalos o elige el .exe del programa.';
      return /^([A-Za-z]:\\|\\\\)/.test(d.path || '') ? null : 'Elige el programa con «Examinar…» o escribe la ruta completa, por ejemplo C:\\Windows\\notepad.exe.';
    case 'script':
      if (!/^([A-Za-z]:\\|\\\\)/.test(d.path || '')) return 'Elige el script con «Examinar…» o escribe su ruta completa.';
      return (d.lang === 'PowerShell' ? /\.ps1$/i : /\.ahk$/i).test(d.path) ? null : `Un script de ${d.lang} termina en ${d.lang === 'PowerShell' ? '.ps1' : '.ahk'}.`;
    case 'mouse':
      if (d.action === 'move' && !(d.x >= 0 && d.y >= 0)) return 'Indica la posición en píxeles, con números de 0 en adelante.';
      if (d.action.startsWith('wheel') && !(d.amount >= 1 && d.amount <= 50)) return 'La rueda va de 1 a 50 pasos.';
      return null;
    case 'volume': return (['set','up','down'].includes(d.action) && !(d.value >= 0 && d.value <= 100)) ? 'El valor va de 0 a 100.' : null;
    case 'repeat': {
      const max = pasos.length - i - 1;
      if (!(d.times >= 1 && d.times <= 100)) return 'Se puede repetir de 1 a 100 veces.';
      if (max < 1) return 'Añade debajo los pasos que quieres repetir.';
      if (!(d.count >= 1 && d.count <= max)) return `Elige entre 1 y ${max} pasos.`;
      if (pasos.slice(i + 1, i + 1 + d.count).some(x => x.type === 'repeat')) return 'No se puede repetir dentro de otra repetición.';
      return null;
    }
  }
  return null;
}
function duracion(s){
  const d = s.data || {};
  switch (s.type) {
    case 'wait': return Math.max(10, (d.amount || 0) * (UNIDAD[d.unit] || 1));
    case 'text': return Math.min(3000, 80 + (d.text || '').length * ({instant:0, fast:15, human:70}[d.speed] ?? 15));
    case 'waitwin': return 700;
    case 'web': case 'program': case 'script': return 400;
  }
  return 180;
}
function aplanar(pasos){
  const out = [];
  for (let i = 0; i < pasos.length; i++) {
    const s = pasos[i]; if (!s.enabled) continue;
    if (s.type === 'repeat') {
      const bloque = pasos.slice(i + 1, i + 1 + s.data.count).filter(x => x.enabled && x.type !== 'repeat');
      for (let t = 0; t < s.data.times; t++) out.push(...bloque);
      i += s.data.count;
    } else out.push(s);
  }
  return out;
}

// ================= motor (se ejecuta en el PC) =================
// El panel envía press/probar/cancel y refleja lo que el PC cuenta con run.status.
const motor = { actual:null, cola:[] };
const trabajos = new Map();   // req → trabajo
const estaCorriendo = k => motor.actual?.k.id === k.id || motor.cola.some(t => t.k.id === k.id);
const trabajoDe = k => motor.actual?.k.id === k.id ? motor.actual : motor.cola.find(t => t.k.id === k.id);
function encolar(t){
  if (S.conn !== 'ok' || !servidor.ws || servidor.ws.readyState !== WebSocket.OPEN) {
    aviso('error', S.conn === 'retry' ? 'Reconectando con el PC. Espera unos segundos y vuelve a tocar.' : 'Sin conexión con el PC. Comprueba que está encendido y en la misma WiFi.');
    flash(t.k, 'fallo'); return false;
  }
  const plano = aplanar(t.pasos);
  if (!plano.length) { aviso('info', t.prueba ? 'No hay pasos activos que probar.' : `«${t.nombre}» aún no tiene pasos. Toca Editar para añadirlos.`); return false; }
  t.plano = plano; t.req = uid('r'); t.i = -1; t.total = plano.length;
  trabajos.set(t.req, t);
  motor.cola.push(t);
  servidor.ws.send(JSON.stringify(t.prueba
    ? { type:'probar', req:t.req, pasos:t.pasos, onError:t.onError || 'stop' }
    : { type:'press', req:t.req, key:t.k.id, gesto:t.gesto || 'tap' }));
  refrescar(t); return true;
}
function refrescar(t){ render(); if (t?.prueba && ui.editor) renderEditor(); }
function alEstado(m){
  const t = trabajos.get(m.req); if (!t) return;
  t.id = m.run;
  if (t.pararAlSaberId && m.estado !== 'rechazada') { t.pararAlSaberId = false; parar(t); }
  if (m.estado === 'cola') return;
  if (m.estado === 'ejecutando') {
    const nuevo = motor.actual !== t;
    if (nuevo) { motor.cola = motor.cola.filter(x => x !== t); motor.actual = t; }
    t.i = m.paso; t.total = m.total || t.total;
    t.onPaso?.({ id:m.pasoId }, m.paso);
    if (m.cuentaAtras) aviso('aviso', `${t.plano?.[m.paso]?.data?.action === 'restart' ? 'Reiniciando' : 'Apagando'} el PC en ${Math.round(m.cuentaAtras / 1000)} s.`, { accion:'Parar', ms:m.cuentaAtras, fn:() => parar(t) });
    if (nuevo) refrescar(t); else progreso(t);
    return;
  }
  trabajos.delete(m.req);
  if (m.estado === 'rechazada') {
    if (motor.actual === t) motor.actual = null;
    motor.cola = motor.cola.filter(x => x !== t);
    flash(t.k, 'fallo'); aviso('error', m.error || 'El PC no aceptó la macro.');
    t.alTerminar?.('fallo', m); refrescar(t); return;
  }
  terminar(t, m.estado, m);
}
function progreso(t){
  const el = $(`#ventana .tecla[data-k="${t.k.id}"] .prog`);
  if (el) el.style.width = Math.min(100, 100 * (t.i + 1) / t.total) + '%';
}
function terminar(t, res, info = {}){
  if (motor.actual === t) motor.actual = null;
  motor.cola = motor.cola.filter(x => x !== t);
  if (res === 'ok') flash(t.k, 'ok');
  else if (res === 'fallo') { flash(t.k, 'fallo'); aviso('error', `«${t.nombre}» se detuvo en el paso ${info.error || 'actual'}`); }
  else if (res === 'parcial') { flash(t.k, 'ok'); aviso('aviso', `«${t.nombre}» terminó, pero falló algún paso. ${info.error || ''}`); }
  else if (res === 'parada' && !t.silencio) aviso('info', `«${t.nombre}» detenida. Se soltaron todas las teclas y botones.`);
  t.alTerminar?.(res, info);
  refrescar(t);
}
function parar(t){
  const ws = servidor.ws;
  if (!ws || ws.readyState !== WebSocket.OPEN) return aviso('error', 'Sin conexión con el PC: no se puede parar desde aquí.');
  if (!t) {
    ws.send(JSON.stringify({ type:'cancel', run:'todas' }));
    const n = motor.cola.length + (motor.actual ? 1 : 0);
    aviso('info', `${n === 1 ? 'Parando la macro' : 'Parando las macros'}. Se soltarán todas las teclas y botones.`);
    return;
  }
  if (t.id) ws.send(JSON.stringify({ type:'cancel', run:t.id }));
  else t.pararAlSaberId = true;
}
function flash(k, cls){
  ui.flash[k.id] = cls;
  $(`#ventana .tecla[data-k="${k.id}"]`)?.classList.add(cls);
  setTimeout(() => { if (ui.flash[k.id] === cls) delete ui.flash[k.id]; $(`#ventana .tecla[data-k="${k.id}"]`)?.classList.remove(cls); }, cls === 'ok' ? 400 : 900);
}
function lanzar(k, gesto = 'tap'){
  const m = k.type === 'toggle' ? (k.state === 1 ? k.alt : k.macros.tap) : (gesto === 'long' ? k.macros.longPress : k.macros.tap);
  if (!m) return;
  encolar({ k, gesto, pasos:m.steps, onError:m.onError, nombre:nombre(k), alTerminar:(res, info) => {
    if ((res === 'ok' || res === 'parcial') && k.type === 'toggle') {
      // Micrófono y volumen: el estado real de Windows («nivel,silenciado»). Si no, se alterna.
      const audio = k.source !== 'last' && info?.audio ? info.audio.split(',') : null;
      k.state = audio ? Number(audio[1]) : (k.state ? 0 : 1);
      guardar(); render();
    }
  }});
}
function activar(k, teclado){
  if (k.type === 'folder') { ui.nav.path.push(k.id); ui.anim = 'entra'; render(); return; }
  if (k.type === 'list') {
    const d = S.lists.find(x => x.id === k.target);
    if (!d) return aviso('error', 'La lista de destino ya no existe. Edita la tecla para elegir otra.');
    irALista(d.id); return;
  }
  if (k.pendiente) { flash(k, 'fallo'); return aviso('info', 'Esta tecla viene de una lista importada. Apruébala en Compás del PC (Pendientes de aprobar) antes de usarla.'); }
  const t = trabajoDe(k);
  if (t) return aviso('info', t === motor.actual ? `«${nombre(k)}» se está ejecutando.` : `«${nombre(k)}» está en la cola.`, { accion:'Parar', fn:() => parar(trabajoDe(k)) });
  if (k.confirm === 'dialog' || (k.confirm === 'hold' && teclado)) return confirmar(`¿Ejecutar «${esc(nombre(k))}»?`, 'Pedir confirmación evita pulsarla por accidente.', 'Ejecutar', () => lanzar(k));
  lanzar(k);
}
function pulsacionLarga(k){
  if (k.type === 'toggle') {
    if (k.source !== 'last') return aviso('info', 'Este interruptor lee su estado de Windows, así que no hace falta corregirlo.');
    k.state = k.state ? 0 : 1; guardar(); render();
    aviso('ok', `Estado corregido a «${nombre(k)}». No se ha enviado nada al PC.`);
    return;
  }
  lanzar(k, 'long');
}

// ================= conexión, pantalla, sonido =================
let tReconexion = null, tCuenta = null;
function ponerConexion(c){
  S.conn = c; clearTimeout(tReconexion); clearInterval(tCuenta);
  if (c !== 'ok') {
    const n = motor.cola.length; motor.cola = []; motor.actual = null; trabajos.clear();
    if (n) aviso('aviso', `Se perdió la conexión. ${n === 1 ? 'Se descartó 1 macro pendiente' : `Se descartaron ${n} macros pendientes`}; ninguna se enviará sola al volver.`);
  }
  if (c === 'off') cuentaReintento();
  renderTodo();
}
function cuentaReintento(){
  clearInterval(tCuenta);
  tCuenta = setInterval(() => {
    if (S.conn !== 'off') return clearInterval(tCuenta);
    const r = ui.reintento; r.quedan--;
    if (r.quedan < 0) r.quedan = 0;
    const el = $('#seg-reintento'); if (el) el.textContent = r.quedan;
  }, 1000);
}
let candado = null;
async function pedirPantalla(){
  if (!S.settings.awake) { try { await candado?.release(); } catch {} candado = null; return; }
  try { candado = await navigator.wakeLock.request('screen'); ui.wakeFallo = false; } catch { ui.wakeFallo = true; }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pedirPantalla(); });
let actx = null;
function sonar(){
  if (!S.settings.sonido) return;
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
    o.frequency.value = 1400; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.0001, t + .05);
    o.connect(g).connect(actx.destination); o.start(); o.stop(t + .06);
  } catch {}
}
function vibrar(){ if (!S.settings.vibra) return; try { navigator.vibrate?.(12); } catch {} }
let tAtenuar = null;
function reiniciarAtenuar(){ clearTimeout(tAtenuar); const m = S.settings.dim; if (m > 0) tAtenuar = setTimeout(atenuar, m * 60000); }
function atenuar(){
  if ($('.atenuado')) return;
  const d = document.createElement('div'); d.className = 'atenuado'; d.innerHTML = '<p>Toca para despertar el panel</p>';
  d.addEventListener('pointerdown', e => e.stopPropagation());
  d.addEventListener('pointerup', e => { e.preventDefault(); e.stopPropagation(); d.remove(); ui.ignorarClick = performance.now(); reiniciarAtenuar(); });
  document.body.append(d);
}

// ================= avisos, diálogos y menús =================
function aviso(tipo, texto, op = {}){
  const caja = $('#avisos'); const el = document.createElement('div');
  el.className = 'aviso-t ' + tipo; el.setAttribute('role', tipo === 'error' ? 'alert' : 'status');
  const ic = { ok:'check', error:'alert', aviso:'alert', info:'info' }[tipo];
  el.innerHTML = `<span class="ic">${svg(ic)}</span><span class="txt">${esc(texto)}</span>${op.accion ? `<button class="btn">${esc(op.accion)}</button>` : ''}<button class="iconbtn" aria-label="Cerrar aviso">${svg('x')}</button>`;
  while (caja.children.length >= 3) caja.firstChild.remove();
  caja.append(el);
  const t = setTimeout(() => el.remove(), op.ms || (op.accion || tipo === 'error' ? 7000 : 3800));
  el.querySelector('.iconbtn').onclick = () => { clearTimeout(t); el.remove(); };
  if (op.accion) el.querySelector('.btn').onclick = () => { clearTimeout(t); el.remove(); op.fn(); };
}
function dialogo({ titulo, cuerpo = '', botones = [], alClic }){
  const v = document.createElement('div'); v.className = 'velo';
  const foco = document.activeElement;
  v.innerHTML = `<div class="dialogo" role="dialog" aria-modal="true" aria-label="${esc(titulo)}"><h2>${titulo}</h2><div class="dl-cuerpo">${cuerpo}</div>${botones.length ? `<div class="botones">${botones.map((b, i) => `<button class="btn ${b.cls || ''}" data-b="${i}">${b.txt}</button>`).join('')}</div>` : ''}</div>`;
  const capa = { cerrar(){ v.remove(); const i = capas.indexOf(capa); if (i >= 0) capas.splice(i, 1); try { foco?.focus?.({ preventScroll:true }); } catch {} } };
  capas.push(capa);
  v.addEventListener('click', e => {
    if (e.target === v) return capa.cerrar();
    const b = e.target.closest('[data-b]');
    if (b) { const r = botones[+b.dataset.b].fn?.(v); if (r !== false) capa.cerrar(); return; }
    alClic?.(e, v);
  });
  v.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); v.querySelector('.botones .btn:last-child')?.click(); } });
  $('#capa').append(v);
  (v.querySelector('input') || v.querySelector('.botones .btn:last-child'))?.focus({ preventScroll:true });
  return capa;
}
function confirmar(titulo, texto, ok, fn, peligro){
  dialogo({ titulo, cuerpo:texto ? `<p>${texto}</p>` : '', botones:[{ txt:'Cancelar' }, { txt:ok, cls:peligro ? 'peligro' : 'primario', fn }] });
}
function menu(ancla, items){
  const v = document.createElement('div'); v.className = 'velo transparente';
  v.innerHTML = `<div class="menu" role="menu">${items.map((it, i) => `<button role="menuitem" data-m="${i}" class="${it.peligro ? 'peligro' : ''}" ${it.disabled ? 'disabled' : ''}>${svg(it.icon)}<span>${it.txt}</span></button>`).join('')}</div>`;
  const capa = { cerrar(){ v.remove(); const i = capas.indexOf(capa); if (i >= 0) capas.splice(i, 1); } };
  capas.push(capa);
  $('#capa').append(v);
  const m = v.firstChild, r = ancla.getBoundingClientRect(), mw = m.offsetWidth, mh = m.offsetHeight;
  let left = Math.min(Math.max(8, r.right - mw), innerWidth - mw - 8), top = r.bottom + 4;
  if (top + mh > innerHeight - 8) top = Math.max(8, r.top - mh - 4);
  m.style.left = left + 'px'; m.style.top = top + 'px';
  v.addEventListener('click', e => {
    const b = e.target.closest('[data-m]');
    if (b) { capa.cerrar(); items[+b.dataset.m].fn(); return; }
    if (e.target === v) capa.cerrar();
  });
  m.querySelector('button:not([disabled])')?.focus({ preventScroll:true });
}

// ================= widgets: datos en vivo (ficha 14) =================
// El PC manda «sensores» cada 2 s con lo que esta pestaña pidió en «widgets». Al llegar solo se reescribe
// el interior de las teclas widget ([data-widget]); nunca render(), que cortaría arrastres y animaciones.
const N_WIDGET = { hora:'Hora', cpu:'CPU', ram:'Memoria', gpu:'Gráfica', musica:'Música' };
const vivo = { portada:null };   // última lectura por tipo; undefined = aún no ha llegado
const EJEMPLO = { cpu:{ uso:37 }, ram:{ uso:52, usadaGB:8.2, totalGB:16 }, gpu:{ uso:12, temp:43 },
  musica:{ app:'Spotify', titulo:'Canción de ejemplo', artista:'Artista', estado:'sonando' } };
const decimal = n => Number(n).toLocaleString('es-ES', { maximumFractionDigits:1 });
const esWidget = k => k.type === 'macro' && !!N_WIDGET[k.widget?.tipo];
function datoWidget(tipo, ej){
  if (tipo === 'hora') {
    const d = new Date(), g = d.toLocaleTimeString('es-ES', { hour:'2-digit', minute:'2-digit' });
    return { g, p:d.toLocaleDateString('es-ES', { weekday:'short', day:'numeric', month:'short' }).replace(/[.,]/g, ''), texto:`Hora, ${g}` };
  }
  const v = ej ? EJEMPLO[tipo] : vivo[tipo];
  if (v === undefined) return tipo === 'musica' ? { titulo:'—', p:'', texto:'Música, sin datos todavía' } : { g:'—', p:N_WIDGET[tipo], texto:`${N_WIDGET[tipo]}, sin datos todavía` };
  switch (tipo) {
    case 'cpu': return { g:`${v.uso}\u00a0%`, p:'CPU', barra:v.uso, texto:`CPU, ${v.uso} %` };
    case 'ram': return { g:`${v.uso}\u00a0%`, p:`${decimal(v.usadaGB)} de ${decimal(v.totalGB)} GB`, barra:v.uso, texto:`Memoria, ${v.uso} %, ${decimal(v.usadaGB)} de ${decimal(v.totalGB)} GB` };
    case 'gpu': return v ? { g:`${v.temp}\u00a0°C`, p:`GPU ${v.uso}\u00a0%`, texto:`Gráfica, ${v.temp} grados, ${v.uso} % de uso` } : { g:'—', p:'Sin gráfica NVIDIA', texto:'Sin gráfica NVIDIA' };
    case 'musica': return v
      ? { titulo:v.titulo || 'Sin título', p:v.artista || v.app, portada:ej ? null : vivo.portada, pausa:v.estado === 'pausa',
          texto:`${v.estado === 'pausa' ? 'En pausa' : 'Sonando'}: ${v.titulo}${v.artista ? `, de ${v.artista}` : ''}, en ${v.app}` }
      : { titulo:'Nada sonando', p:'', texto:'Nada sonando' };
  }
}
function interiorWidget(tipo, ej){
  const d = datoWidget(tipo, ej);
  if (tipo === 'musica') return `${d.portada ? `<span class="w-portada" style="background-image:url('${d.portada}')"></span>` : ''}<span class="w-musica${d.portada ? ' banda' : ''}"><span class="w-titulo">${d.pausa ? svg('pause', 'w-pausa') : ''}${esc(d.titulo)}</span>${d.p ? `<span class="w-sub">${esc(d.p)}</span>` : ''}</span>`;
  return `<span class="w-grande">${d.g}</span>${d.barra != null ? `<span class="w-barra"><span style="width:${Math.max(0, Math.min(100, d.barra))}%"></span></span>` : ''}<span class="w-sub">${esc(d.p)}</span>`;
}
function caraWidget(k, a, ej){
  const t = k.widget.tipo, rot = (a.label && k.textPos !== 'hidden' && t !== 'musica') ? `<span class="w-rotulo${k.textPos === 'top' ? ' arriba' : ''}">${esc(a.label)}</span>` : '';
  return `<span class="widget w-${t}" data-widget="${t}"${ej ? ' data-ej' : ''}>${interiorWidget(t, ej)}</span>${rot}`;
}
/** Reescribe las teclas widget con lo último que se sabe. Con tipo, solo las de ese tipo (la hora). */
function refrescarWidgets(tipo){
  for (const w of document.querySelectorAll(tipo ? `[data-widget="${tipo}"]:not([data-ej])` : '[data-widget]:not([data-ej])')) {
    const t = w.dataset.widget, html = interiorWidget(t);
    if (w._html === html) continue;
    w.innerHTML = html; w._html = html;
    const b = w.closest('button.tecla');
    if (b?.dataset.acc) b.setAttribute('aria-label', `${b.dataset.acc}, ${datoWidget(t).texto}`);
  }
}
function recibirSensores(datos){
  for (const [t, v] of Object.entries(datos || {})) {
    if (!N_WIDGET[t]) continue;
    // La portada solo viene cuando cambia la canción: si falta la clave, se queda la que había.
    if (t === 'musica') { if (!v) vivo.portada = null; else if ('portada' in v) vivo.portada = v.portada; }
    vivo[t] = v;
  }
  refrescarWidgets();
}
// Qué widgets ve esta pestaña ahora mismo. Se avisa al PC solo si cambia; con la pestaña oculta, ninguno.
let widgetsPedidos = null;
function avisarWidgets(){
  const ws = servidor.ws;
  const tipos = document.visibilityState !== 'visible' ? []
    : [...new Set([...document.querySelectorAll('.hoja.actual [data-widget]')].map(w => w.dataset.widget))].filter(t => t !== 'hora').sort();
  const clave = tipos.join(',');
  if (clave === widgetsPedidos || !ws || ws.readyState !== WebSocket.OPEN) return;
  widgetsPedidos = clave;
  try { ws.send(JSON.stringify({ type:'widgets', tipos })); } catch {}
}
document.addEventListener('visibilitychange', () => { avisarWidgets(); if (document.visibilityState === 'visible') refrescarWidgets(); });
// La hora la pone la tablet: se refresca al cambiar de minuto.
(function tictac(){ refrescarWidgets('hora'); setTimeout(tictac, 60000 - Date.now() % 60000 + 50); })();

// ================= panel =================
function cara(k, a, ej){
  if (esWidget(k)) return caraWidget(k, a, ej);
  const lbl = (a.label && k.textPos !== 'hidden') ? `<span class="lbl${a.image ? ' banda' : ''}${k.textPos === 'top' ? ' arriba' : ''}">${esc(a.label)}</span>` : '';
  const ico = (!a.image && a.icon) ? icoTecla(a.icon) : '';
  const ins = k.pendiente ? `<span class="insignia pendiente">${svg('lock')}</span>`
    : k.type === 'folder' ? `<span class="insignia">${svg('folder')}</span>` : k.type === 'list' ? `<span class="insignia">${svg('link')}</span>` : '';
  return ins + ico + lbl;
}
const MAX_GIFS = 6;
function urlTecla(url, modo){
  if (!url || !url.endsWith('?anim')) return url;
  const animar = S.settings.gifs && modo !== 'quieta' && (modo === 'muestra' || ui.gifs++ < MAX_GIFS);
  return animar ? url : url + '&quieto';
}
function estiloTecla(a, modo){ const c = a.color || '#262626'; return `--kc:${c};--kt:${textoSobre(c)};${a.image ? `background-image:url('${urlTecla(a.image, modo)}')` : ''}`; }
function nombreAcc(k){
  const a = look(k);
  let n = a.label || (esWidget(k) && N_WIDGET[k.widget.tipo]) || (a.icon && tituloIcono(a.icon)) || (k.type === 'folder' ? 'Carpeta' : 'Tecla sin nombre');
  if (k.type === 'folder') n += ', carpeta';
  if (k.pendiente) n += ', importada, pendiente de aprobar en el PC';
  if (k.type === 'list') n += `, ir a la lista ${lista(k.target)?.id === k.target ? lista(k.target).name : 'que ya no existe'}`;
  if (k.type === 'toggle') n += `, interruptor, estado ${k.state + 1} de 2`;
  if (k.confirm === 'hold') n += ', mantén pulsado para confirmar';
  return n;
}
function migas(){
  const l = lista(), nombres = [l.name]; let c = l;
  for (const id of ui.nav.path) { const k = buscarEn(c, id); if (!k) break; nombres.push(look(k).label || 'Carpeta'); c = k; }
  return nombres;
}
function celdaTecla(k, rc, vecina){
  const a = look(k);
  // Las páginas vecinas del carrusel solo se ven: sin botones, sin destinos de arrastre.
  if (vecina) return `<div class="celda"><div class="tecla" style="${estiloTecla(a, 'quieta')}">${cara(k, a)}</div></div>`;
  const corr = motor.actual?.k.id === k.id, cola = motor.cola.some(t => t.k.id === k.id), fl = ui.flash[k.id] || '';
  const acc = `${ui.editando ? 'Editar ' : ''}${nombreAcc(k)}${corr ? ', ejecutándose' : ''}${cola ? ', en cola' : ''}`;
  // En las teclas widget, data-acc guarda el nombre para añadirle el dato cada vez que cambia.
  const accW = esWidget(k) ? ` data-acc="${esc(acc)}" aria-label="${esc(acc)}, ${esc(datoWidget(k.widget.tipo).texto)}"` : ` aria-label="${esc(acc)}"`;
  return `<div class="celda${ui.arrastre?.kid === k.id ? ' origen' : ''}" data-rc="${rc}" ${ui.editando ? 'data-drop="hueco"' : ''}>
    <button class="tecla${corr ? ' corriendo' : ''}${fl ? ' ' + fl : ''}" data-k="${k.id}" style="${estiloTecla(a)}"${accW}>${cara(k, a)}${corr ? '<span class="prog"></span>' : ''}${cola ? '<span class="en-cola">En cola</span>' : ''}</button>
    ${ui.editando ? `<button class="kmenu" data-act="kmenu" data-rc="${rc}" aria-label="Opciones de ${esc(nombre(k))}"><span>${svg('more')}</span></button>` : ''}
  </div>`;
}
// Una página de teclas. Las vecinas del carrusel se pintan igual pero sin nada que pulsar.
function rejillaHTML(c, pi, vecina){
  const l = lista(), d = dims(l), pag = c.pages[pi], n = migas();
  let celdas = '';
  for (let i = 0; i < l.cols * l.rows; i++) {
    const rc = posARc(i, l);
    if (ui.cargando) { celdas += '<div class="celda"><div class="hueco cargando"></div></div>'; continue; }
    if (esCarpeta(c) && rc === '0-0') {
      celdas += vecina ? `<div class="celda"><div class="tecla volver" style="--kc:var(--elevado);--kt:var(--texto)">${svg('back', 'ico')}<span class="lbl">Volver</span></div></div>`
        : `<div class="celda"><button class="tecla volver" style="--kc:var(--elevado);--kt:var(--texto)" aria-label="Volver a ${esc(n[n.length - 2] || '')}">${svg('back', 'ico')}<span class="lbl">Volver</span></button></div>`;
      continue;
    }
    const k = pag[rc];
    if (k) celdas += celdaTecla(k, rc, vecina);
    else celdas += ui.editando && !vecina
      ? `<div class="celda" data-rc="${rc}" data-drop="hueco"><button class="hueco" data-act="hueco" data-rc="${rc}" aria-label="Hueco vacío ${i + 1}. Añadir tecla">${svg('plus')}</button></div>`
      : `<div class="celda"><div class="hueco${ui.editando ? ' discontinuo' : ''}" aria-hidden="true"></div></div>`;
  }
  return `<div class="rejilla${vecina ? '' : ' ' + ui.anim}"${vecina ? '' : ' id="rejilla"'} style="--dc:${d.dc}">${celdas}</div>`;
}
// Pista del carrusel: página anterior, actual y siguiente. En reposo se ve la del centro (−100 %).
function pistaHTML(c, pi){
  const hoja = i => (i < 0 || i >= c.pages.length) ? '<div class="hoja" aria-hidden="true"></div>'
    : `<div class="hoja" aria-hidden="true" inert>${rejillaHTML(c, i, true)}</div>`;
  return `${hoja(pi - 1)}<div class="hoja actual">${rejillaHTML(c, pi, false)}</div>${hoja(pi + 1)}`;
}
function puntosHTML(c, pi){
  const pag = c.pages[pi];
  let puntos = '';
  if (c.pages.length > 1 || ui.editando) {
    puntos = c.pages.map((_, i) => `<button class="punto" data-act="pagina" data-i="${i}" ${ui.editando ? 'data-drop="pagina"' : ''} aria-label="Página ${i + 1} de ${c.pages.length}" aria-current="${i === pi}"><span></span></button>`).join('');
    if (ui.editando) {
      puntos += `<button class="iconbtn" data-act="nueva-pagina" aria-label="Añadir página">${svg('plus')}</button>`;
      if (c.pages.length > 1 && !Object.keys(pag).length) puntos += `<button class="btn fantasma" data-act="quitar-pagina">${svg('trash')}Quitar página vacía</button>`;
    }
  }
  return puntos;
}
// Al cambiar de página solo se rehacen la pista y los puntos, no todo el panel.
function pintarPista(){
  const p = $('#pista'), pts = $('.puntos'); if (!p) return render();
  const c = contenedor(), pi = paginaActual(c);
  p.className = 'pista'; p.style.transform = '';
  p.innerHTML = pistaHTML(c, pi);
  if (pts) pts.innerHTML = puntosHTML(c, pi);
  ui.anim = '';
  avisarWidgets();
}
function render(){
  ui.gifs = 0;
  const app = $('#app'), l = lista(), c = contenedor(), pi = paginaActual(c);
  app.className = (ui.plegada ? 'plegada ' : '') + (ui.editando ? 'editando' : '');
  const conn = S.conn;
  const estado = conn === 'ok' ? `<span class="estado ok">${svg('wifi')}Conectado</span>` : conn === 'retry' ? `<span class="estado aviso">${svg('wifi')}Reconectando…</span>` : `<span class="estado error">${svg('wifioff')}Sin conexión</span>`;
  const n = migas(), ruta = n.slice(0, -1).join(' › ');
  const ocupado = motor.actual || motor.cola.length;

  const pestanas = S.lists.map(x => `<div class="pestana-fila"><button class="pestana" data-act="lista" data-id="${x.id}" data-drop="lista" aria-current="${x.id === l.id}"><span class="muestra" style="background:${x.color}"></span><span class="nom">${esc(x.name)}</span></button>${ui.editando ? `<button class="iconbtn" data-act="menu-lista" data-id="${x.id}" aria-label="Opciones de ${esc(x.name)}">${svg('more')}</button>` : ''}</div>`).join('');

  let vacio = '';
  if (!ui.cargando && !ui.editando && vacia(c)) {
    vacio = esCarpeta(c)
      ? `<div class="vacio"><div class="vacio-caja"><h2>Carpeta vacía</h2><p>Añade teclas para agrupar acciones parecidas.</p><button class="btn primario grande" data-act="primera">${svg('plus')}Añadir tecla</button></div></div>`
      : `<div class="vacio"><div class="vacio-caja">${LOGO}<h2>Esta lista está vacía</h2><p>Las teclas que crees aparecerán aquí. Cada una ejecuta en el PC los pasos que le des.</p><button class="btn primario grande" data-act="primera">${svg('plus')}Crear tu primera tecla</button></div></div>`;
  }
  const puntos = puntosHTML(c, pi);
  const banda = conn === 'off' ? `<div class="banda-conexion" role="status"><span class="ic">${svg('wifioff')}</span><span class="txt">Sin conexión con el PC. Reintentando en <span id="seg-reintento">${ui.reintento.quedan}</span> s.</span><button class="btn" data-act="reintentar">Reintentar ahora</button></div>` : '';

  app.innerHTML = `
  <nav class="lateral" aria-label="Listas">
    <div class="marca">${LOGO}<span>Compás</span></div>
    <div class="listas">${pestanas}</div>
    <button class="btn fantasma" data-act="nueva-lista">${svg('plus')}<span class="txt-lat">Nueva lista</span></button>
    <button class="btn fantasma" data-act="importar-lista">${svg('down')}<span class="txt-lat">Importar lista</span></button>
    <input id="f-zip" class="oculto" type="file" accept=".zip,application/zip" tabindex="-1" aria-hidden="true">
    <button class="btn fantasma pie" data-act="ajustes">${svg('sliders')}<span class="txt-lat">Ajustes</span></button>
  </nav>
  <main class="principal">
    <header class="cabecera">
      ${!vertical() ? `<button class="iconbtn" data-act="plegar" aria-label="${ui.plegada ? 'Mostrar listas' : 'Ocultar listas'}" aria-expanded="${!ui.plegada}">${svg('sidebar')}</button>` : ''}
      <div class="titulo"><h1>${esc(n[n.length - 1])}</h1>${ui.editando ? '<span class="ruta">Modo edición</span>' : ruta ? `<span class="ruta">en ${esc(ruta)}</span>` : ''}</div>
      ${estado}
      <div class="acciones">
        ${ui.editando ? `<button class="iconbtn" data-act="deshacer" aria-label="Deshacer" ${ui.deshacer.length ? '' : 'disabled'}>${svg('undo')}</button><button class="iconbtn" data-act="rehacer" aria-label="Rehacer" ${ui.rehacer.length ? '' : 'disabled'}>${svg('redo')}</button>` : ''}
        ${ocupado ? `<button class="btn parar" data-act="parar">${svg('stop')}Parar${motor.cola.length ? ` (${motor.cola.length + (motor.actual ? 1 : 0)})` : ''}</button>` : ''}
        ${ui.editando ? `<button class="btn primario" data-act="terminar">${svg('check')}Terminar</button>` : `<button class="btn" data-act="editar">${svg('edit')}Editar</button>`}
      </div>
    </header>
    <section class="escenario${conn === 'off' ? ' sin-conexion' : ''}" aria-label="Teclas">
      ${banda}
      <div class="ventana" id="ventana"><div class="pista" id="pista">${pistaHTML(c, pi)}</div>${vacio}</div>
      <div class="puntos">${puntos}</div>
    </section>
  </main>`;
  ui.anim = '';
  maquetar();
  avisarWidgets();
}
// El tamaño de tecla va en #ventana para que lo hereden las tres páginas de la pista.
function maquetar(){
  const v = $('#ventana'); if (!v) return;
  const d = dims(), W = v.clientWidth, H = v.clientHeight;
  const k = Math.floor(Math.min((W - 32 - (d.dc - 1) * 12) / d.dc, (H - 32 - (d.dr - 1) * 12) / d.dr));
  v.style.setProperty('--k', Math.max(96, Math.min(k, 260)) + 'px');
}
function cabe(cols, rows){
  const v = $('#ventana'); const W = v?.clientWidth || innerWidth - 216, H = v?.clientHeight || innerHeight - 136;
  const [dc, dr] = vertical() ? [rows, cols] : [cols, rows];
  return Math.min((W - 32 - (dc - 1) * 12) / dc, (H - 32 - (dr - 1) * 12) / dr) >= 96;
}
function renderTodo(){ render(); renderCapa(); }
function irALista(id){ ui.nav.listId = id; ui.nav.path = []; S.last = id; guardar(); ui.anim = 'entra'; render(); }
// ================= carrusel de páginas =================
// La pista tiene tres páginas; en reposo está en −100 % (se ve la del centro). Durante el gesto
// se desplaza lo mismo que el dedo y al soltar termina de ir a −200 % (siguiente) o 0 % (anterior).
const DURACION_PAGINA = 220;
const carrusel = { anim:null };   // animación en curso: { fin(), t }
function moverPista(dx){
  const p = $('#pista'); if (p) p.style.transform = `translate3d(calc(-100% + ${dx}px),0,0)`;
}
function marcarPunto(i){ $$('.puntos .punto').forEach((b, j) => b.setAttribute('aria-current', j === i)); }
/** Termina ya la animación que esté en marcha (p. ej., si empieza otro gesto). */
function acabarAnimacion(){ carrusel.anim?.fin(); }
/** Lleva la pista a la página vecina (dir = 1 o −1) o la devuelve a su sitio (dir = 0). */
function animarPagina(dir, luego){
  acabarAnimacion();
  const c = contenedor(), cur = paginaActual(c), dest = cur + dir, p = $('#pista');
  if (dest < 0 || dest >= c.pages.length) dir = 0;
  const cambiar = () => { if (dir) ui.nav.page[c.id] = cur + dir; };
  if (!p || menosMov.matches) { cambiar(); if (dir) pintarPista(); else moverPista(0); luego?.(); return; }
  p.classList.add('animando');
  p.style.transform = `translate3d(${-100 - dir * 100}%,0,0)`;
  if (dir) marcarPunto(cur + dir);
  const a = { fin(){
    if (carrusel.anim !== a) return;
    carrusel.anim = null; clearTimeout(a.t); p.removeEventListener('transitionend', alFinal);
    cambiar();
    if (dir) pintarPista(); else { p.classList.remove('animando', 'siguiendo'); p.style.transform = ''; }
    luego?.();
  } };
  const alFinal = e => { if (e.target === p) a.fin(); };
  p.addEventListener('transitionend', alFinal);
  a.t = setTimeout(() => a.fin(), DURACION_PAGINA + 120);   // por si el navegador no avisa (p. ej., la pista se rehízo)
  carrusel.anim = a;
}
function irAPagina(i){
  const c = contenedor(), cur = paginaActual(c);
  if (i < 0 || i >= c.pages.length || i === cur) return;
  if (Math.abs(i - cur) === 1) return animarPagina(i - cur);
  acabarAnimacion(); ui.nav.page[c.id] = i; pintarPista();
}
const teclaDe = t => t.dataset.k ? buscarEn(contenedor(), t.dataset.k) : null;
function tocarTecla(t, teclado){
  if (t.classList.contains('volver')) { ui.nav.path.pop(); ui.anim = 'entra'; render(); return; }
  const k = teclaDe(t); if (!k) return;
  if (ui.editando) { abrirEditor(t.closest('.celda').dataset.rc, paginaActual()); return; }
  if (k.confirm === 'hold' && k.type === 'macro' && !teclado && !estaCorriendo(k)) { aviso('info', `Mantén pulsada «${nombre(k)}» 1 segundo para ejecutarla.`); return; }
  activar(k, teclado);
}
function pedirEditar(luego){
  if (ui.cargando || servidor.revision === null) return aviso('info', 'Espera a que el panel termine de cargar desde el PC.');
  if (servidor.soloEdicionPC) {
    dialogo({ titulo:'No se puede editar desde la tablet', cuerpo:`<div class="sin-permiso">${svg('lock')}<p>Esto solo se puede editar desde el PC. Está activado «Toda edición solo desde el PC». Puedes seguir usando las teclas con normalidad.</p></div>`, botones:[{ txt:'Entendido', cls:'primario' }] });
    return;
  }
  const entrar = () => {
    ui.editando = true; render(); luego?.();
    // Solo un aviso: no da permisos. Programas y scripts se editan en la ventana del PC.
    if (servidor.enEstePC && !servidor.pc && servidor.ventanaPC) aviso('info', 'Estás en el propio PC. Para abrir programas y scripts, edita desde la ventana del PC.', { accion:'Abrir', ms:12000, fn:() => { location.href = servidor.ventanaPC; } });
  };
  if (S.settings.pin) {
    dialogo({ titulo:'Escribe el PIN para editar', cuerpo:`<div class="campo"><label for="pin-in">PIN de edición</label><input id="pin-in" type="password" inputmode="numeric" autocomplete="off" maxlength="8"></div><p class="err" id="pin-err" hidden></p>`,
      botones:[{ txt:'Cancelar' }, { txt:'Editar', cls:'primario', fn:v => {
        if ($('#pin-in', v).value === S.settings.pin) { entrar(); return; }
        const e = $('#pin-err', v); e.hidden = false; e.innerHTML = svg('alert') + 'Ese PIN no es correcto. Vuelve a intentarlo.'; $('#pin-in', v).select(); return false;
      } }] });
    return;
  }
  entrar();
}
function nuevaPagina(teclas = []){
  // En una carpeta, el primer hueco es «Volver».
  const c = contenedor(), l = lista(), p = {}, desde = esCarpeta(c) ? 1 : 0;
  teclas.forEach((k, i) => { p[posARc(i + desde, l)] = k; });
  pushHistorial(); c.pages.push(p); guardar(); pintarPista(); irAPagina(c.pages.length - 1);
}
// Galería (ficha 11): un grupo de plantillas se añade como página nueva. Editar › + › Página desde plantilla › grupo.
function dialogoGaleria(){
  const capa = dialogo({ titulo:'Página desde plantilla',
    cuerpo:`<div class="tipos">${GRUPOS_PL.map(g => { const ps = PLANTILLAS.filter(p => p.grupo === g);
      return `<button class="tipo-paso" data-g="${g}">${svg(ICO_GRUPO[g] || 'star')}<span>${g} · ${ps.length} teclas</span></button>`; }).join('')}</div>
      <p class="nota">${svg('info')}<span>Se añade una página nueva con esas teclas, listas para retocar.</span></p>`,
    botones:[{ txt:'Cancelar' }],
    alClic:async e => {
      const b = e.target.closest('[data-g]'); if (!b) return;
      const g = b.dataset.g, ps = PLANTILLAS.filter(p => p.grupo === g); capa.cerrar();
      const l = lista(), teclas = (await Promise.all(ps.map(teclaDePlantilla))).filter(Boolean).slice(0, l.cols * l.rows - (esCarpeta(contenedor()) ? 1 : 0));
      if (!teclas.length) return aviso('error', 'No encuentro ninguna de esas apps en el menú Inicio del PC.');
      nuevaPagina(teclas);
      const faltan = ps.length - teclas.length;
      aviso('ok', `Página «${g}» añadida.${faltan ? ` ${faltan === 1 ? 'Falta 1 app' : `Faltan ${faltan} apps`} que no están en este PC.` : ''}${ps.some(p => p.discord) ? ' Enlaza cada tecla con Discord desde su paso antes de usarla.' : ''}`, { accion:'Deshacer', fn:deshacer, ms:9000 });
    } });
}
function tocarHueco(rc, el){
  const pi = paginaActual();
  if (ui.portapapeles) menu(el, [{ txt:'Nueva tecla', icon:'plus', fn:() => abrirEditor(rc, pi) }, { txt:`Pegar «${esc(recorta(nombre(ui.portapapeles), 20))}»`, icon:'paste', fn:() => pegar(rc) }]);
  else abrirEditor(rc, pi);
}
function pegar(rc){
  const clip = ui.portapapeles; if (!clip) return;
  if (ui.nav.path.length + profundidad(clip) > 3) return aviso('error', 'No caben más de 3 niveles de carpetas. Pégala en un nivel superior.');
  const c = contenedor(), pi = paginaActual(c), k = reId(clon(clip)), n = limpiarPC(k);
  pushHistorial(); c.pages[pi][rc] = k; guardar(); render();
  aviso('ok', n ? `Tecla pegada. ${n === 1 ? 'Se quitó 1 paso' : `Se quitaron ${n} pasos`} de abrir programas o scripts: esos solo se crean en el PC.` : 'Tecla pegada.');
}
function menuTecla(rc, el){
  const c = contenedor(), pi = paginaActual(c), k = c.pages[pi][rc]; if (!k) return;
  menu(el, [
    { txt:'Editar', icon:'edit', fn:() => abrirEditor(rc, pi) },
    ...(k.type === 'folder' ? [{ txt:'Abrir carpeta', icon:'folder', fn:() => { ui.nav.path.push(k.id); ui.anim = 'entra'; render(); } }] : []),
    { txt:'Copiar', icon:'copy', fn:() => { ui.portapapeles = clon(k); aviso('ok', 'Tecla copiada. Toca un hueco vacío para pegarla.'); } },
    { txt:'Duplicar', icon:'plus', fn:() => {
      const copia = reId(clon(k)), n = limpiarPC(copia), pos = primerLibre(c, pi);
      pushHistorial(); c.pages[pos.pi][pos.rc] = copia; guardar(); render();
      aviso('ok', (pos.pi !== pi ? `Duplicada en la página ${pos.pi + 1}.` : 'Tecla duplicada.') + (n ? ' Los pasos de programas y scripts no se copian desde la tablet.' : ''));
    } },
    { txt:'Borrar', icon:'trash', peligro:true, fn:() => { pushHistorial(); delete c.pages[pi][rc]; guardar(); render(); aviso('info', `Tecla «${nombre(k)}» borrada.`, { accion:'Deshacer', fn:deshacer }); } }
  ]);
}
function menuLista(id, el){
  const i = S.lists.findIndex(l => l.id === id), l = S.lists[i];
  menu(el, [
    { txt:'Ajustes de la lista', icon:'sliders', fn:() => dialogoLista(l) },
    { txt:'Exportar (.zip)', icon:'down', fn:() => exportarLista(l) },
    { txt:'Duplicar', icon:'copy', fn:() => {
      const c = clon(l); c.id = uid('l'); c.name = recorta(l.name + ' (copia)', 32); let n = 0;
      c.pages.forEach(p => Object.values(p).forEach(k => { reId(k); n += limpiarPC(k); }));
      pushHistorial(); S.lists.splice(i + 1, 0, c); guardar(); irALista(c.id);
      aviso('ok', 'Lista duplicada.' + (n ? ' Los pasos de programas y scripts no se copian desde la tablet.' : ''));
    } },
    { txt:'Subir', icon:'up', disabled:i === 0, fn:() => { pushHistorial(); [S.lists[i - 1], S.lists[i]] = [S.lists[i], S.lists[i - 1]]; guardar(); render(); } },
    { txt:'Bajar', icon:'chevdown', disabled:i === S.lists.length - 1, fn:() => { pushHistorial(); [S.lists[i + 1], S.lists[i]] = [S.lists[i], S.lists[i + 1]]; guardar(); render(); } },
    { txt:S.lists.length < 2 ? 'Borrar (debe quedar una lista)' : 'Borrar', icon:'trash', peligro:true, disabled:S.lists.length < 2, fn:() => {
      pushHistorial(); S.lists.splice(i, 1);
      if (ui.nav.listId === id) { ui.nav.listId = S.lists[Math.max(0, i - 1)].id; ui.nav.path = []; }
      guardar(); render(); aviso('info', `Lista «${l.name}» borrada.`, { accion:'Deshacer', fn:deshacer });
    } }
  ]);
}
function dialogoLista(l){
  const nueva = !l; let color = l?.color || COLORES[1][1], cols = l?.cols || 5, rows = l?.rows || 3;
  let todas = null;   // color para pintar todas las teclas de la lista de golpe (null: no cambiarlas)
  const TODAS = [['Negro','#000000'], ...COLORES];
  const muestraTodas = (n, v) => `<button type="button" class="muestra-color" style="background:${v};color:${textoSobre(v)}" data-d="todas" data-v="${v}" aria-label="${n}" aria-pressed="false"></button>`;
  const ops = []; for (let r = 2; r <= 4; r++) for (let c = 3; c <= 8; c++) if (cabe(c, r)) ops.push([c, r]);
  if (!ops.length) ops.push([3, 2]);
  if (!ops.some(([c, r]) => c === cols && r === rows)) { const p = ops.find(([c, r]) => c === 5 && r === 3) || ops[ops.length - 1]; if (nueva) [cols, rows] = p; }
  dialogo({ titulo:nueva ? 'Nueva lista' : 'Ajustes de la lista',
    cuerpo:`<div class="campo"><label for="lista-nombre">Nombre</label><input id="lista-nombre" maxlength="32" value="${esc(l?.name || '')}" placeholder="Por ejemplo, Edición de vídeo" autocomplete="off"></div>
      <p class="err" id="lista-err" hidden></p>
      <div class="campo"><span class="etq">Color</span><div class="muestras">${COLORES.map(([n, v]) => `<button type="button" class="muestra-color" style="background:${v};color:#FFFFFF" data-d="color" data-v="${v}" aria-label="${n}" aria-pressed="${color === v}">${color === v ? svg('check') : ''}</button>`).join('')}</div></div>
      ${nueva ? '' : `<div class="campo"><span class="etq" id="et-todas">Pintar todas las teclas</span><div class="muestras" role="group" aria-labelledby="et-todas">${TODAS.map(([n, v]) => muestraTodas(n, v)).join('')}
        <label class="muestra-color libre" id="todas-libre-et"><input type="color" id="todas-libre" value="#000000" aria-label="Otro color para todas las teclas">Otro</label></div>
        <p class="nota" id="todas-nota">${svg('info')}<span>Elige un color y guarda: se pone de fondo en todas las teclas de la lista, también dentro de las carpetas y en el segundo estado de los interruptores. Toca otra vez el color para no cambiar nada.</span></p></div>`}
      <div class="campo"><span class="etq">Rejilla (columnas × filas)</span><div class="chips">${ops.map(([c, r]) => `<button type="button" class="chip" data-d="rej" data-v="${c}x${r}" aria-pressed="${c === cols && r === rows}">${c} × ${r}</button>`).join('')}</div>
      <p class="nota">${svg('info')}<span>Solo aparecen las rejillas que caben en esta pantalla con teclas de 96 px o más.${nueva ? '' : ' Si la reduces, las teclas que no quepan pasan a páginas nuevas. No se borra ninguna.'}</span></p></div>`,
    alClic:(e, v) => {
      const b = e.target.closest('[data-d]'); if (!b) return;
      if (b.dataset.d === 'todas') { todas = todas === b.dataset.v ? null : b.dataset.v; pintarTodas(v); return; }
      if (b.dataset.d === 'color') color = b.dataset.v; else [cols, rows] = b.dataset.v.split('x').map(Number);
      $$('[data-d="color"]', v).forEach(x => { const on = x.dataset.v === color; x.setAttribute('aria-pressed', on); x.innerHTML = on ? svg('check') : ''; });
      $$('[data-d="rej"]', v).forEach(x => x.setAttribute('aria-pressed', x.dataset.v === `${cols}x${rows}`));
    },
    botones:[{ txt:'Cancelar' }, { txt:nueva ? 'Crear lista' : 'Guardar', cls:'primario', fn:v => {
      const nom = $('#lista-nombre', v).value.trim();
      if (!nom) { const er = $('#lista-err', v); er.hidden = false; er.innerHTML = svg('alert') + 'Ponle un nombre a la lista.'; $('#lista-nombre', v).focus(); return false; }
      pushHistorial();
      if (nueva) { const nl = { id:uid('l'), name:nom, color, cols, rows, pages:[{}] }; S.lists.push(nl); guardar(); irALista(nl.id); aviso('ok', `Lista «${nom}» creada.`); return; }
      const antes = l.pages.length; l.name = nom; l.color = color;
      if (l.cols !== cols || l.rows !== rows) reajustar(l, cols, rows);
      const pintadas = todas ? colorearTeclas(l.pages, todas) : 0;
      guardar(); render();
      const extra = l.pages.length - antes;
      const txt = (extra > 0 ? `Lista guardada. ${extra === 1 ? 'Se creó 1 página nueva' : `Se crearon ${extra} páginas nuevas`} con las teclas que no cabían.` : 'Lista guardada.')
        + (pintadas ? ` ${pintadas === 1 ? '1 tecla cambiada' : `${pintadas} teclas cambiadas`} de color.` : '');
      aviso('ok', txt, pintadas ? { accion:'Deshacer', fn:deshacer } : undefined);
    } }] });
  // El selector «Otro» avisa con «input», no con un clic.
  const velo = $('#capa').lastElementChild;
  function pintarTodas(v){
    const libre = !!todas && !TODAS.some(([, c]) => c === todas);
    $$('[data-d="todas"]', v).forEach(x => { const on = x.dataset.v === todas; x.setAttribute('aria-pressed', on); x.innerHTML = on ? svg('check') : ''; });
    const et = $('#todas-libre-et', v);
    if (et) { et.classList.toggle('activo', libre); et.style.cssText = libre ? `background:${todas};color:${textoSobre(todas)};border-style:solid` : ''; }
  }
  $('#todas-libre', velo)?.addEventListener('input', ev => { todas = ev.target.value.toUpperCase(); pintarTodas(velo); });
}
/** Pone el mismo color de fondo a todas las teclas (carpetas por dentro y segundo estado incluidos). */
function colorearTeclas(paginas, color){
  let n = 0;
  for (const p of paginas) for (const k of Object.values(p)) {
    if (k.color !== color || (k.alt && k.alt.color !== color)) n++;
    k.color = color; if (k.alt) k.alt.color = color;
    if (k.pages) n += colorearTeclas(k.pages, color);
  }
  return n;
}

// ================= arrastrar en modo edición =================
const ESPERA_ARRASTRE = 300;   // ms quieto (menos de 8 px) sobre una tecla para levantarla
const ESPERA_BORDE = 600;      // ms con la tecla junto al borde de la rejilla para pasar de página
const BORDE = 28;              // px desde el borde de la rejilla (su margen interior y un poco más)
let g = null;
function limpiarTimers(G){ clearTimeout(G.tArr); clearTimeout(G.tHold); clearTimeout(G.tLp); clearTimeout(G.tBorde); }
function capturar(G){ try { $('#ventana')?.setPointerCapture(G.id); } catch { /* el puntero ya no existe */ } }
function iniciarArrastre(G){
  if (!G || G.arr || !G.t?.dataset.k || !G.t.isConnected) return;
  const t = G.t, celda = t.closest('.celda'), r = t.getBoundingClientRect(), c = contenedor();
  const f = t.cloneNode(true); f.classList.remove('abajo'); f.classList.add('fantasma-arrastre');
  f.removeAttribute('data-k'); f.setAttribute('aria-hidden', 'true');
  f.style.width = r.width + 'px'; f.style.height = r.height + 'px'; document.body.append(f);
  G.arr = { rc:celda.dataset.rc, pi:paginaActual(c), cid:c.id, fant:f, ox:G.x - r.left, oy:G.y - r.top, obj:null, borde:0, movido:false };
  G.decidido = 'arrastre'; ui.arrastre = { kid:t.dataset.k };
  celda.classList.add('origen'); t.classList.remove('abajo'); vibrar();
  capturar(G);
  f.style.transform = `translate3d(${G.cx - G.arr.ox}px,${G.cy - G.arr.oy}px,0) scale(1.05)`;
}
function cuadroArrastre(G){
  const a = G.arr;
  a.fant.style.transform = `translate3d(${G.cx - a.ox}px,${G.cy - a.oy}px,0) scale(1.05)`;
  const obj = document.elementFromPoint(G.cx, G.cy)?.closest('[data-drop]') || null;
  if (obj !== a.obj) { a.obj?.classList.remove('objetivo'); obj?.classList.add('objetivo'); a.obj = obj; }
  // Con la tecla junto al borde izquierdo o derecho de la rejilla, se pasa a la página vecina.
  const v = $('#ventana'), r = $('#rejilla')?.getBoundingClientRect(), rv = v?.getBoundingClientRect();
  const c = contenedor(), pi = paginaActual(c);
  let lado = 0;
  if (r && rv && G.cy >= rv.top && G.cy <= rv.bottom && G.cx >= rv.left && G.cx <= rv.right) {
    if (G.cx < r.left + BORDE) lado = -1; else if (G.cx > r.right - BORDE) lado = 1;
  }
  if (pi + lado < 0 || pi + lado >= c.pages.length) lado = 0;
  if (lado !== a.borde) {
    a.borde = lado; clearTimeout(G.tBorde);
    v?.classList.toggle('borde-izq', lado === -1); v?.classList.toggle('borde-der', lado === 1);
    if (lado) G.tBorde = setTimeout(() => pasarConTecla(G), ESPERA_BORDE);
  }
}
function pasarConTecla(G){
  const a = G.arr; if (G !== g || !a || !a.borde) return;
  a.movido = true; a.obj?.classList.remove('objetivo'); a.obj = null;
  animarPagina(a.borde, () => { if (G !== g || !G.arr) return; G.arr.borde = 0; vibrar(); pedirCuadro(); });
}
function limpiarArrastre(a){
  a.fant.remove(); a.obj?.classList.remove('objetivo'); $$('.origen').forEach(x => x.classList.remove('origen'));
  $('#ventana')?.classList.remove('borde-izq', 'borde-der'); ui.arrastre = null;
}
function soltarArrastre(G){
  const a = G.arr, obj = a.obj; limpiarArrastre(a);
  const c = contenedor(), pi = paginaActual(c);
  if (c.id !== a.cid) return render();
  const origen = c.pages[a.pi], k = origen?.[a.rc];
  if (!obj || !k) return render();
  const tipo = obj.dataset.drop;
  if (tipo === 'hueco') {
    const dest = obj.dataset.rc, page = c.pages[pi];
    if (dest === a.rc && pi === a.pi) return render();
    pushHistorial(); const otra = page[dest]; page[dest] = k; if (otra) origen[a.rc] = otra; else delete origen[a.rc];
    guardar(); render();
    if (pi !== a.pi) aviso('ok', `«${nombre(k)}» movida a la página ${pi + 1}.`, { accion:'Deshacer', fn:deshacer });
    return;
  }
  if (tipo === 'lista') {
    const l = S.lists.find(x => x.id === obj.dataset.id);
    if (!l || (l.id === ui.nav.listId && !ui.nav.path.length)) return render();
    pushHistorial(); delete origen[a.rc]; const pos = primerLibre(l, 0, l); l.pages[pos.pi][pos.rc] = k; guardar(); render();
    return aviso('ok', `«${nombre(k)}» movida a «${l.name}».`, { accion:'Deshacer', fn:deshacer });
  }
  if (tipo === 'pagina') {
    const i = +obj.dataset.i; if (i === a.pi) return render();
    pushHistorial(); delete origen[a.rc]; const pos = primerLibre(c, i); c.pages[pos.pi][pos.rc] = k; guardar();
    ui.nav.page[c.id] = pos.pi; render();
    return aviso('ok', `«${nombre(k)}» movida a la página ${pos.pi + 1}.`, { accion:'Deshacer', fn:deshacer });
  }
  render();
}

// ================= gestos =================
// pointermove solo guarda la posición; lo que se pinta (pista, fantasma, destino) va en un único
// requestAnimationFrame por fotograma, aunque la tablet mande eventos a 120 Hz.
function pedirCuadro(){
  const G = g; if (!G || G.raf) return;
  G.raf = requestAnimationFrame(() => { G.raf = 0; if (G !== g) return; if (G.arr) cuadroArrastre(G); else if (G.decidido === 'pagina') cuadroPagina(G); });
}
function cuadroPagina(G){
  if (menosMov.matches) return;
  const c = contenedor(), pi = paginaActual(c), W = $('#ventana')?.clientWidth || innerWidth;
  let dx = G.cx - G.x;
  if ((dx > 0 && pi === 0) || (dx < 0 && pi === c.pages.length - 1)) dx *= .35;   // resistencia en los extremos
  moverPista(dx);
  const dest = dx < -W / 2 ? pi + 1 : dx > W / 2 ? pi - 1 : pi;
  if (dest !== G.punto) { G.punto = dest; marcarPunto(dest); }
}
// Velocidad en px/ms con las muestras de los últimos 100 ms.
function velocidad(G){
  const m = G.muestras, u = m[m.length - 1]; if (!u) return 0;
  const p = m.find(s => u.t - s.t <= 100) || u;
  return u.t === p.t ? 0 : (u.x - p.x) / (u.t - p.t);
}
function soltarPagina(G){
  const c = contenedor(), pi = paginaActual(c), W = $('#ventana')?.clientWidth || innerWidth, dx = G.cx - G.x, v = velocidad(G);
  let dir = 0;
  if (dx < 0 && (-dx > W * .25 || v < -.5)) dir = 1;
  else if (dx > 0 && (dx > W * .25 || v > .5)) dir = -1;
  if (pi + dir < 0 || pi + dir >= c.pages.length) dir = 0;
  if (!dir) marcarPunto(pi);
  animarPagina(dir);
}
function empezarPagina(G){
  G.decidido = 'pagina'; G.punto = paginaActual(); capturar(G);
  if (!menosMov.matches) $('#pista')?.classList.add('siguiendo');
}
// Decide qué es el gesto en cuanto el dedo se mueve lo bastante.
function decidir(G){
  const dx = G.cx - G.x, dy = G.cy - G.y, dist = Math.hypot(dx, dy);
  if (ui.editando && G.t?.dataset.k) {
    if (dist > 8) clearTimeout(G.tArr);   // ya no es «mantener quieto»: no se levantará
    if (dist <= 12) return;
  } else if (dist <= 10) return;
  limpiarTimers(G); G.t?.classList.remove('abajo', 'sosteniendo');
  if (Math.abs(dx) > Math.abs(dy)) empezarPagina(G); else G.decidido = 'nada';
}
function cancelarGesto(G){
  limpiarTimers(G); cancelAnimationFrame(G.raf); G.raf = 0;
  G.t?.classList.remove('abajo', 'sosteniendo');
  if (G.arr) { limpiarArrastre(G.arr); render(); }
  else if (G.decidido === 'pagina') animarPagina(0);
}
document.addEventListener('pointerdown', e => {
  ui.ignorarClick = 0; reiniciarAtenuar();
  if (e.button > 0 || !e.target.closest('#ventana')) return;
  if (g) { const G = g; g = null; cancelarGesto(G); }
  let objetivo = e.target;
  // Si aún se estaba animando un cambio de página, se termina ya y se mira qué hay bajo el dedo.
  if (carrusel.anim) { acabarAnimacion(); objetivo = document.elementFromPoint(e.clientX, e.clientY) || objetivo; }
  const t = objetivo.closest('.hoja.actual .tecla');
  g = { x:e.clientX, y:e.clientY, cx:e.clientX, cy:e.clientY, id:e.pointerId,
    t:objetivo.closest('.kmenu') ? null : t, muestras:[{ t:e.timeStamp, x:e.clientX }], decidido:null, raf:0 };
  if (!g.t) return;
  t.classList.add('abajo');
  if (ui.editando) {
    if (t.dataset.k) { const G = g; G.tArr = setTimeout(() => { if (G === g && !G.decidido) iniciarArrastre(G); }, ESPERA_ARRASTRE); }
    return;
  }
  vibrar(); sonar();
  const k = teclaDe(t); if (!k) return;
  const G = g;
  if (k.confirm === 'hold' && k.type === 'macro' && !estaCorriendo(k)) {
    t.classList.add('sosteniendo');
    G.tHold = setTimeout(() => { G.holdOk = true; t.classList.remove('sosteniendo', 'abajo'); vibrar(); lanzar(k); }, 1000);
  } else if ((k.type === 'toggle' || k.macros.longPress?.steps.length) && !estaCorriendo(k)) {
    G.tLp = setTimeout(() => { G.largo = true; t.classList.remove('abajo'); vibrar(); pulsacionLarga(k); }, 600);
  }
});
document.addEventListener('pointermove', e => {
  const G = g; if (!G || e.pointerId !== G.id) return;
  G.cx = e.clientX; G.cy = e.clientY;
  G.muestras.push({ t:e.timeStamp, x:e.clientX });
  while (G.muestras.length > 2 && e.timeStamp - G.muestras[0].t > 150) G.muestras.shift();
  if (G.arr) { if (!G.arr.movido && Math.hypot(G.cx - G.x, G.cy - G.y) > 10) G.arr.movido = true; }
  else if (!G.decidido) decidir(G);
  if (G.arr || G.decidido === 'pagina') pedirCuadro();
});
document.addEventListener('pointerup', e => {
  const G = g; if (!G || e.pointerId !== G.id) return;
  G.cx = e.clientX; G.cy = e.clientY; G.muestras.push({ t:e.timeStamp, x:e.clientX });
  g = null; limpiarTimers(G); cancelAnimationFrame(G.raf); G.raf = 0;
  if (G.arr) {
    ui.ignorarClick = performance.now();
    if (G.arr.movido) soltarArrastre(G); else { limpiarArrastre(G.arr); tocarTecla(G.t); }
    return;
  }
  if (G.decidido === 'pagina') { ui.ignorarClick = performance.now(); soltarPagina(G); return; }
  if (G.decidido) { ui.ignorarClick = performance.now(); return; }
  if (!G.t) return;
  G.t.classList.remove('abajo', 'sosteniendo');
  ui.ignorarClick = performance.now();
  if (G.largo || G.holdOk) return;
  tocarTecla(G.t);
});
document.addEventListener('pointercancel', e => {
  const G = g; if (!G || e.pointerId !== G.id) return;
  g = null; cancelarGesto(G);
});


// ================= editor de tecla =================
const aspecto = d => (d.type === 'toggle' && ui.editor.aspecto === 1) ? d.alt : d;
function macroActual(d){
  const p = ui.editor.pest;
  if (d.type === 'toggle') return p === 's2' ? d.alt : d.macros.tap;
  return p === 'long' ? d.macros.longPress : d.macros.tap;
}
function pasoPorId(id){
  const d = ui.editor?.d; if (!d) return null;
  for (const m of [d.macros.tap, d.macros.longPress, d.alt]) { const s = m?.steps.find(x => x.id === id); if (s) return s; }
  return null;
}
function abrirEditor(rc, pi){
  const c = contenedor(), k = c.pages[pi][rc], d = k ? clon(k) : teclaNueva();
  if (d.icon) d.icon = iconoActual(d.icon);
  if (d.alt?.icon) d.alt.icon = iconoActual(d.alt.icon);
  ui.editor = { rc, pi, cid:c.id, nueva:!k, d, orig:JSON.stringify(d), pest:'tap', aspecto:0, img:d.image ? 'subir' : 'iconos',
    abierto:null, errores:{}, recorte:null, grabando:null, nivel:ui.nav.path.length, busca:'', limite:0, progRuta:'' };
  if (d.icon?.startsWith('marca:')) ui.editor.img = 'logos';
  renderEditor(); $('#ed-t')?.focus({ preventScroll:true });
}
function renderCapa(){
  if (ui.editor) return renderEditor();
  const capa = $('#capa-pantalla'), sc = $('.ajustes-cuerpo', capa)?.scrollTop || 0;
  capa.innerHTML = ui.pantalla === 'ajustes' ? ajustesHTML() : '';
  const b = $('.ajustes-cuerpo', capa); if (b) b.scrollTop = sc;
}
function renderEditor(){
  const capa = $('#capa-pantalla');
  if (!ui.editor) { capa.innerHTML = ''; return; }
  const sc = $$('.col', capa).map(x => x.scrollTop), scB = $('.editor-cuerpo', capa)?.scrollTop || 0;
  capa.innerHTML = editorHTML();
  pintarSelector();
  $$('.col', capa).forEach((x, i) => x.scrollTop = sc[i] || 0);
  const b = $('.editor-cuerpo', capa); if (b) b.scrollTop = scB;
  if (ui.editor.recorte) dibujarRecorte();
}
function teclaMuestra(d){
  const a = aspecto(d);
  return `<div class="tecla muestra" style="${estiloTecla(a, 'muestra')}" role="img" aria-label="Vista previa: ${esc(a.label || (esWidget(d) && N_WIDGET[d.widget.tipo]) || 'sin nombre')}">${cara(d, a, true)}</div>`;
}
function vista(){ const v = $('#vista'); if (v) v.innerHTML = teclaMuestra(ui.editor.d); }
function editorHTML(){
  const e = ui.editor, d = e.d, a = aspecto(d);
  const probando = motor.actual?.prueba || motor.cola.some(t => t.prueba);
  const esMacro = d.type === 'macro' || d.type === 'toggle';
  const llena = d.type === 'folder' && d.pages?.some(p => Object.keys(p).length);
  const motivo = t => {
    if (llena && t !== 'folder') return 'Vacía la carpeta para cambiar su tipo.';
    if (t === 'folder' && e.nivel >= 3 && d.type !== 'folder') return 'Aquí no cabe otra carpeta: el máximo son 3 niveles.';
    if (t === 'list' && S.lists.length < 2) return 'Para usar «Ir a lista» crea antes otra lista.';
    return null;
  };
  const tipos = [['macro','Macro'],['toggle','Interruptor'],['folder','Carpeta'],['list','Ir a lista']];
  const razones = [...new Set(tipos.map(([t]) => t !== d.type && motivo(t)).filter(Boolean))];
  const esPersonal = !COLORES.some(([, v]) => v === (a.color || '').toUpperCase());

  // ---- columna izquierda: apariencia
  let img = '';
  // Iconos y logos: buscador, recientes y rejilla (la rellena pintarSelector por tandas).
  const buscador = marcas => `<div class="campo"><label for="ic-buscar">Buscar ${marcas ? 'un logo' : 'un icono'}</label><input id="ic-buscar" type="search" autocomplete="off" spellcheck="false" value="${esc(e.busca)}" placeholder="${marcas ? 'Por ejemplo, Spotify, Discord, OBS' : 'Por ejemplo, micrófono, volumen, captura'}"></div>`;
  if (e.img === 'iconos' || e.img === 'logos') {
    const marcas = e.img === 'logos', actual = ICO.porNombre.get(iconoActual(a.icon));
    img = buscador(marcas) + `<div class="fila-botones">${a.icon ? `<button class="btn fantasma" data-act="icono" data-v="">${svg('x')}Quitar el icono</button>` : ''}${marcas && actual?.hex && (a.color || '').toUpperCase() !== actual.hex ? `<button class="btn" data-act="color-marca"><span class="muestra-mini" style="background:${actual.hex}"></span>Usar el color de la marca</button>` : ''}</div>`
      + '<div id="ic-rejilla" class="sel-iconos"></div>'
      + (marcas ? `<p class="nota">${svg('info')}<span>Logos de Simple Icons. Cada logo pertenece a su marca.</span></p>` : '')
      + (a.image ? `<p class="nota">${svg('info')}<span>Al elegir ${marcas ? 'un logo' : 'un icono'} se quita la imagen.</span></p>` : '');
  } else if (e.img === 'subir') {
    const r = e.recorte;
    if (r) img = `<div class="recorte"><canvas id="lienzo" width="480" height="480" aria-label="Arrastra para encuadrar la imagen" style="background:${a.color}"></canvas>
        <div class="campo"><label for="zoom">Zoom</label><input id="zoom" type="range" min="1" max="4" step="0.01" value="${r.zoom}"></div>
        <div class="seg" role="group" aria-label="Ajuste">${[['cover','Rellenar'],['contain','Contener']].map(([v, t]) => `<button aria-pressed="${r.ajuste === v}" data-act="rec-ajuste" data-v="${v}">${t}</button>`).join('')}</div>
        ${r.gif ? `<p class="nota">${svg('info')}<span>Los GIF se ajustan al centro y se animan si activas «Animar los GIF» en Ajustes. El zoom no se aplica.</span></p>` : ''}
        <div class="fila-botones"><button class="btn" data-act="rec-cancelar">Cancelar</button><button class="btn primario" data-act="rec-usar">${svg('check')}Usar imagen</button></div></div>`;
    else if (a.image) img = `<div class="miniatura"><img src="${a.image}" alt="Imagen actual de la tecla"><div class="fila-botones"><button class="btn" data-act="img-elegir">${svg('image')}Cambiar</button><button class="btn peligro" data-act="img-quitar">${svg('trash')}Quitar</button></div></div>`;
    else img = `<div><button class="btn" data-act="img-elegir">${svg('image')}Elegir imagen</button></div><p class="nota">${svg('info')}<span>PNG, JPG, WebP, SVG o GIF de hasta 5 MB. Después podrás recortarla.</span></p>`;
    img += '<input id="f-img" class="oculto" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif" tabindex="-1" aria-hidden="true">';
  } else if (!servidor.pc) {
    img = `<div class="sin-permiso">${svg('lock')}<p>Esto solo se puede editar desde el PC. Allí podrás sacar el icono de cualquier programa (.exe).</p></div>`;
  } else {
    img = `<div class="con-boton"><div class="campo"><label for="f-prog">Programa, acceso directo o archivo</label><input id="f-prog" autocomplete="off" spellcheck="false" value="${esc(e.progRuta)}" placeholder="C:\\Windows\\notepad.exe"></div><button class="btn" data-act="prog-examinar">${svg('folder')}Examinar…</button></div>
      <div><button class="btn primario" data-act="prog-icono" ${e.progRuta ? '' : 'disabled'}>${svg('image')}Usar su icono</button></div>
      <p class="nota">${svg('info')}<span>Se guarda como imagen de la tecla, a 512 px.</span></p>`;
  }
  const izq = `
    <div class="bloque vista"><div id="vista">${teclaMuestra(d)}</div>
      ${d.type === 'toggle' ? `<div class="seg" role="group" aria-label="Apariencia que estás editando">${[0, 1].map(i => `<button aria-pressed="${e.aspecto === i}" data-act="aspecto" data-v="${i}">Estado ${i + 1}</button>`).join('')}</div>` : '<p class="nota">Vista previa</p>'}
    </div>
    <div class="bloque">
      <h3 id="h-tipo">Tipo</h3>
      <div class="seg" role="group" aria-labelledby="h-tipo">${tipos.map(([v, t]) => `<button aria-pressed="${d.type === v}" data-act="tipo" data-v="${v}" ${v !== d.type && motivo(v) ? 'disabled' : ''}>${t}</button>`).join('')}</div>
      ${razones.length ? `<p class="nota">${svg('info')}<span>${razones.join(' ')}</span></p>` : ''}
      <div class="campo"><label for="f-nombre">Nombre${d.type === 'toggle' ? ` del estado ${e.aspecto + 1}` : ''} (opcional)</label>
        <input id="f-nombre" data-f="label" maxlength="32" value="${esc(a.label)}" autocomplete="off" placeholder="${d.type === 'folder' ? 'Por ejemplo, Ventanas' : 'Por ejemplo, Silenciar micro'}">
        <span class="cuenta-car" id="cuenta-nombre">${a.label.length}/32</span></div>
      <div class="campo"><span class="etq" id="et-texto">Texto en la tecla</span>
        <div class="seg" role="group" aria-labelledby="et-texto">${[['top','Arriba'],['bottom','Abajo'],['hidden','Oculto']].map(([v, t]) => `<button aria-pressed="${d.textPos === v}" data-act="textpos" data-v="${v}">${t}</button>`).join('')}</div>
        ${d.textPos === 'hidden' ? '<p class="nota">El nombre no se ve, pero los lectores de pantalla lo siguen leyendo.</p>' : ''}</div>
    </div>
    ${d.type === 'macro' ? `<div class="bloque">
      <h3 id="h-widget">Datos en vivo</h3>
      <div class="seg" role="group" aria-labelledby="h-widget">${[['', 'Ninguno'], ...Object.entries(N_WIDGET)].map(([v, t]) => `<button aria-pressed="${(d.widget?.tipo || '') === v}" data-act="widget" data-v="${v}">${t}</button>`).join('')}</div>
      <p class="nota">${d.widget ? 'La tecla enseña el dato en lugar del icono y se actualiza sola. Al tocarla hace sus pasos, como siempre.' : 'Enseña en la tecla la hora, el uso de la CPU, la memoria, la gráfica o lo que suena en el PC.'}</p>
    </div>` : ''}
    <div class="bloque">
      <h3 id="h-color">Color${d.type === 'toggle' ? ` del estado ${e.aspecto + 1}` : ''}</h3>
      <div class="muestras" role="group" aria-labelledby="h-color">${COLORES.map(([n, v]) => { const on = (a.color || '').toUpperCase() === v; return `<button class="muestra-color" style="background:${v};color:${textoSobre(v)}" aria-pressed="${on}" aria-label="${n}" data-act="color" data-v="${v}">${on ? svg('check') : ''}</button>`; }).join('')}
        <label class="muestra-color libre${esPersonal ? ' activo' : ''}" ${esPersonal ? `style="background:${a.color};color:${textoSobre(a.color)};border-style:solid"` : ''}><input type="color" id="f-color-libre" value="${(a.color || '#262626').toLowerCase()}" aria-label="Color personalizado">${esPersonal ? svg('check') : 'Otro'}</label></div>
      ${esPersonal ? `<p class="nota">Color personalizado ${esc(a.color)}. El texto se pone en ${textoSobre(a.color) === '#FFFFFF' ? 'blanco' : 'negro'} para que se lea bien.</p>` : ''}
    </div>
    <div class="bloque">
      <h3>Imagen o icono${d.type === 'toggle' ? ` del estado ${e.aspecto + 1}` : ''}</h3>
      <div class="tabs" role="tablist">${[['iconos','Iconos'],['subir','Subir imagen'],['logos','Logos'],['programa','De un programa']].map(([v, t]) => `<button role="tab" aria-selected="${e.img === v}" data-act="img-tab" data-v="${v}">${t}</button>`).join('')}</div>
      ${img}
    </div>`;

  // ---- columna derecha: comportamiento
  let der = '';
  const sinTocar = !d.label && !d.alt?.label && ![d.macros.tap, d.macros.longPress, d.alt].some(m => m?.steps.length);
  if (e.nueva && sinTocar && (d.type === 'macro' || d.type === 'toggle')) der += `<div class="bloque"><h3 id="h-plantilla">Empezar con una plantilla</h3>
    ${GRUPOS_PL.map(g => `<h4 class="grupo">${g}</h4><div class="fila-botones plantillas" role="group" aria-label="${g}">${PLANTILLAS.filter(p => p.grupo === g).map(p => `<button class="btn" data-act="plantilla" data-v="${p.id}">${icoTecla(p.icon)}${esc(p.nombre)}</button>`).join('')}</div>`).join('')}
    <p class="nota">Rellena la tecla; no se guarda nada hasta tocar «Guardar».</p></div>`;
  if (esMacro) {
    const tabs = d.type === 'toggle' ? [['tap','Estado 1'],['s2','Estado 2']] : [['tap','Al tocar'],['long','Pulsación larga']];
    const m = macroActual(d);
    der += `<div class="bloque"><h3>Pasos</h3>
      <div class="tabs" role="tablist">${tabs.map(([v, t]) => `<button role="tab" aria-selected="${e.pest === v}" data-act="pest" data-v="${v}">${t}${v === 'long' && d.macros.longPress ? ` · ${d.macros.longPress.steps.length}` : ''}</button>`).join('')}</div>`;
    if (e.pest === 'long' && !m) {
      der += d.confirm === 'hold'
        ? `<p class="nota">${svg('info')}<span>No hay pulsación larga si la confirmación es «Mantener 1 s».</span></p>`
        : `<p class="nota">Una segunda macro que se ejecuta al mantener la tecla 600 ms.</p><div><button class="btn" data-act="add-long">${svg('plus')}Añadir pulsación larga</button></div>`;
    } else {
      if (d.type === 'toggle') der += `<p class="nota">${e.pest === 'tap' ? 'Se ejecuta al tocar mientras la tecla muestra el estado 1. Después pasa al estado 2.' : 'Se ejecuta al tocar mientras la tecla muestra el estado 2. Después vuelve al estado 1.'}</p>`;
      der += listaPasos(m);
      der += `<div class="fila-botones"><button class="btn" data-act="anadir-paso">${svg('plus')}Añadir paso</button>${e.pest === 'long' ? `<button class="btn fantasma peligro" data-act="quitar-long">${svg('trash')}Quitar pulsación larga</button>` : ''}</div>`;
      der += `<div class="campo"><span class="etq" id="et-onerror">Si falla un paso</span><div class="seg" role="group" aria-labelledby="et-onerror">${[['stop','Detener la macro'],['continue','Seguir con el siguiente']].map(([v, t]) => `<button aria-pressed="${m.onError === v}" data-act="onerror" data-v="${v}">${t}</button>`).join('')}</div></div>`;
    }
    der += '</div>';
    const lp = d.type === 'macro' && d.macros.longPress;
    der += `<div class="bloque"><h3 id="h-conf">Confirmación</h3>
      <div class="seg" role="group" aria-labelledby="h-conf">${[['none','Ninguna'],['hold','Mantener 1 s'],['dialog','Preguntar']].map(([v, t]) => `<button aria-pressed="${d.confirm === v}" data-act="confirm" data-v="${v}" ${v === 'hold' && (lp || d.type === 'toggle') ? 'disabled' : ''}>${t}</button>`).join('')}</div>
      <p class="nota">${d.confirm === 'hold' ? 'Hay que mantener la tecla 1 segundo; un toque corto no hace nada.' : d.confirm === 'dialog' ? 'Al tocar, el panel pregunta antes de ejecutar.' : 'Úsala en teclas como «Bloquear PC» o «Cerrar ventana».'}${lp ? ' «Mantener 1 s» no está disponible mientras haya pulsación larga.' : ''}${d.type === 'toggle' ? ' En los interruptores, mantener pulsado corrige el estado.' : ''}</p></div>`;
    if (d.type === 'toggle') der += `<div class="bloque"><h3 id="h-origen">Estado del interruptor</h3>
      <div class="seg" role="group" aria-labelledby="h-origen">${[['last','Último enviado'],['mic','Micrófono de Windows'],['vol','Volumen de Windows']].map(([v, t]) => `<button aria-pressed="${d.source === v}" data-act="origen" data-v="${v}">${t}</button>`).join('')}</div>
      <p class="nota">${d.source === 'last' ? 'Compás recuerda el último estado enviado. Si no coincide con el PC, mantén pulsada la tecla para corregirlo.' : 'El estado se lee de Windows, así que siempre coincide con el PC.'}</p></div>`;
  } else if (d.type === 'folder') {
    der += `<div class="bloque"><h3>Carpeta</h3><p>Al tocarla se abre otra rejilla dentro de «${esc(lista().name)}», con una tecla <strong>Volver</strong> fija arriba a la izquierda.</p>
      <p class="nota">Nivel ${e.nivel + 1} de 3. Para añadir teclas dentro, guarda y elige «Abrir carpeta» en el menú de la tecla.</p></div>`;
  } else {
    der += `<div class="bloque"><h3>Lista de destino</h3><div class="destinos">${S.lists.filter(l => l.id !== ui.nav.listId).map(l => `<button class="destino" aria-pressed="${d.target === l.id}" data-act="destino" data-v="${l.id}"><span class="muestra" style="background:${l.color}"></span>${esc(l.name)}${d.target === l.id ? svg('check') : ''}</button>`).join('') || '<p class="nota">No hay otras listas.</p>'}</div></div>`;
  }

  return `<div class="pantalla" role="dialog" aria-modal="true" aria-labelledby="ed-t">
    <header class="pantalla-cab">
      <button class="btn fantasma" data-act="ed-cancelar">${svg('x')}Cancelar</button>
      <h2 id="ed-t" tabindex="-1">${e.nueva ? 'Nueva tecla' : 'Editar tecla'}</h2>
      ${esMacro ? (probando ? `<button class="btn parar" data-act="parar">${svg('stop')}Parar</button>` : `<button class="btn" data-act="ed-probar">${svg('play')}Probar</button>`) : ''}
      <button class="btn primario" data-act="ed-guardar">${svg('check')}Guardar</button>
    </header>
    <div class="editor-cuerpo"><div class="col">${izq}</div><div class="col">${der}</div></div>
  </div>`;
}
function listaPasos(m){
  if (!m.steps.length) return '<p class="vacio-pasos">Todavía no hay pasos. Añade el primero: un atajo, un texto o abrir una web.</p>';
  const dentro = new Set();
  m.steps.forEach((s, i) => { if (s.type === 'repeat') for (let j = 1; j <= (s.data.count || 0); j++) dentro.add(i + j); });
  return `<ol class="pasos">${m.steps.map((s, i) => pasoHTML(s, i, dentro.has(i))).join('')}</ol>`;
}
function pasoHTML(s, i, dentro){
  const P = PASOS[s.type], e = ui.editor, err = e.errores[s.id], ab = e.abierto === s.id;
  return `<li class="paso${s.enabled ? '' : ' off'}${err ? ' err' : ''}${dentro ? ' dentro' : ''}" data-sid="${s.id}">
    <div class="paso-fila">
      <button type="button" class="asa" data-grip="${s.id}" aria-label="Arrastra para mover el paso ${i + 1}">${svg('grip')}</button>
      <button type="button" class="paso-txt" data-act="paso-abrir" data-sid="${s.id}" aria-expanded="${ab}">${svg(P.icon, 'pi')}<span class="pt"><span class="t">${i + 1}. ${P.name}${s.enabled ? '' : ' · desactivado'}</span><span class="s" data-sum="${s.id}">${esc(resumen(s))}</span></span>${svg(ab ? 'up' : 'chevdown', 'pc')}</button>
      ${bloqueadoPC(s.type) ? `<span class="solo-pc">${svg('lock')}Solo PC</span>` : `<button type="button" class="sw" role="switch" aria-checked="${s.enabled}" aria-label="Paso ${i + 1} activo" data-act="paso-activo" data-sid="${s.id}"><span class="pista"></span></button>`}
      <button type="button" class="iconbtn" data-act="paso-menu" data-sid="${s.id}" aria-label="Opciones del paso ${i + 1}">${svg('more')}</button>
    </div>
    ${err ? `<p class="err paso-err">${svg('alert')}${esc(err)}</p>` : ''}
    ${ab ? `<div class="paso-form">${formPaso(s)}</div>` : ''}
  </li>`;
}
function formPaso(s){
  const d = s.data, id = s.id;
  const inp = (f, lab, attrs = '') => `<div class="campo"><label for="p-${id}-${f}">${lab}</label><input id="p-${id}-${f}" data-sid="${id}" data-sf="${f}" value="${esc(Number.isNaN(d[f]) || d[f] == null ? '' : d[f])}" ${attrs}></div>`;
  const numero = (f, lab, min, max) => inp(f, lab, `type="number" inputmode="numeric" min="${min}" max="${max}"`);
  const seg = (f, ops, lab) => `<div class="campo"><span class="etq" id="e-${id}-${f}">${lab}</span><div class="seg" role="group" aria-labelledby="e-${id}-${f}">${ops.map(([v, t]) => `<button type="button" aria-pressed="${d[f] === v}" data-act="set" data-sid="${id}" data-sf="${f}" data-v="${v}">${t}</button>`).join('')}</div></div>`;
  const sel = (f, ops, lab) => `<div class="campo"><label for="p-${id}-${f}">${lab}</label><select id="p-${id}-${f}" data-sid="${id}" data-sf="${f}">${ops.map(([v, t]) => `<option value="${esc(v)}" ${d[f] === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`;
  // Selector de tecla: F13 a F24 van en un grupo aparte, al final.
  const selTecla = lista => {
    const op = t => `<option value="${esc(t)}" ${d.key === t ? 'selected' : ''}>${esc(t)}</option>`;
    return `<div class="campo"><label for="p-${id}-key">Tecla</label><select id="p-${id}-key" data-sid="${id}" data-sf="key"><option value="" ${d.key ? '' : 'selected'}>Elige una tecla</option>${d.key && !lista.includes(d.key) ? op(d.key) : ''}${lista.filter(t => !esLibre(t)).map(op).join('')}<optgroup label="Teclas libres para atajos globales">${LIBRES.map(op).join('')}</optgroup></select></div>`;
  };
  switch (s.type) {
    case 'shortcut': return `<div class="campo"><span class="etq">Modificadores</span><div class="chips">${MODS.map(x => `<button type="button" class="chip" aria-pressed="${d.mods.includes(x)}" data-act="mod" data-sid="${id}" data-v="${x}">${x}</button>`).join('')}</div></div>
      ${selTecla(TECLAS)}
      ${enlazable(d) ? `<div><button type="button" class="btn" data-act="discord" data-sid="${id}">${svg('link')}Enlazar con Discord…</button></div>` : ''}
      <div class="fila-botones"><button type="button" class="btn" data-act="grabar" data-sid="${id}">${svg('keyboard')}${ui.editor.grabando === id ? 'Pulsa el atajo en el teclado…' : 'Grabar con teclado'}</button>
        <select class="sel-comun" data-comun="${id}" aria-label="Elegir un atajo común" style="flex:1 1 220px"><option value="">Atajos comunes…</option>${COMUNES.map((c, i) => `<option value="${i}">${c[0]} · ${c[3] ? 'paso «Windows»' : [...c[1], c[2]].join(' + ')}</option>`).join('')}</select></div>
      <p class="nota">Android se reserva algunos atajos. Si uno no se graba, márcalo con los botones.</p>`;
    case 'hold': return `${seg('action', [['down','Mantener'],['up','Soltar']], 'Acción')}${selTecla(TECLAS_MANTENER)}<p class="nota">Al terminar, fallar o parar la macro se sueltan solas todas las teclas mantenidas.</p>`;
    case 'text': return `<div class="campo"><label for="p-${id}-text">Texto</label><textarea id="p-${id}-text" data-sid="${id}" data-sf="text" rows="3">${esc(d.text)}</textarea></div>
      ${seg('speed', [['instant','Instantánea'],['fast','Rápida'],['human','Como una persona']], 'Velocidad')}
      <p class="nota">${svg('lock')}<span>Se envía como caracteres, así que funciona con cualquier distribución de teclado. No guardes contraseñas en macros.</span></p>`;
    case 'mouse': return `${sel('action', Object.entries(N_RATON), 'Acción')}
      ${d.action === 'move' ? `<div class="dos">${numero('x', 'X (px)', 0, 10000)}${numero('y', 'Y (px)', 0, 10000)}</div>` : ''}
      ${d.action.startsWith('wheel') ? numero('amount', 'Pasos de rueda', 1, 50) : ''}`;
    case 'media': return seg('action', Object.entries(N_MEDIA), 'Acción');
    case 'system': return `${sel('action', Object.entries(N_SISTEMA), 'Acción')}
      <p class="nota">${svg('info')}<span>${d.action === 'lock' || d.action === 'screenoff' ? 'Se hace al momento.' : d.action === 'sleep' ? 'Necesita confirmación o pulsación larga.' : 'Necesita confirmación o pulsación larga. Espera 10 s antes de hacerlo y puedes cancelarlo con Parar. Si un programa tiene algo sin guardar, Windows te lo preguntará.'}</span></p>`;
    case 'volume': return `${seg('target', [['vol','Volumen'],['mic','Micrófono']], 'Qué controla')}
      ${sel('action', [['up','Subir'],['down','Bajar'],['set','Fijar un nivel'],['mute','Silenciar'],['unmute','Activar'],['toggle','Alternar silencio']], 'Acción')}
      ${d.action === 'set' ? numero('value', 'Nivel (%)', 0, 100) : (d.action === 'up' || d.action === 'down') ? numero('value', 'Cantidad (%)', 1, 100) : ''}`;
    case 'web': {
      if (!APPS.datos && !APPS.cargando) cargarApps();
      const navs = APPS.datos?.navegadores || [], nav = navs.find(n => n.clave === d.browser);
      const ops = [['', 'Predeterminado'], ...navs.map(n => [n.clave, n.nombre])];
      if (d.browser && !nav) ops.push([d.browser, `${d.browser} (ya no está en este PC)`]);
      const modos = nav?.opciones || ['normal'];
      return `${inp('url', 'Dirección', 'type="url" inputmode="url" autocomplete="off" placeholder="https://"')}
        ${sel('browser', ops, 'Abrir con')}
        ${d.browser && modos.length > 1 ? seg('mode', modos.map(m => [m, N_MODO[m]]), 'Cómo') : ''}`;
    }
    case 'app': return `<div class="campo"><label for="p-${id}-buscar">Buscar app</label><input id="p-${id}-buscar" data-apps="${id}" type="search" autocomplete="off" spellcheck="false" placeholder="Spotify, Claude, Discord…" value="${esc(ui.editor.buscaApp || '')}"></div>
      <div class="sel-apps" data-rejilla="${id}" role="listbox" aria-label="Apps del PC">${rejillaApps(s)}</div>
      <p class="nota">Apps del menú Inicio del PC, también las de la Microsoft Store. Se abren como desde Inicio, sin argumentos.</p>`;
    case 'appkey': {
      if (!APPS.datos && !APPS.cargando) cargarApps();
      const apps = [...(APPS.datos?.apps || [])].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
      const ops = [['', 'No: si no está abierta, el paso falla'], ...apps.map(a => [a.id, a.nombre])];
      if (d.open && !apps.some(a => a.id === d.open) && APPS.datos) ops.push([d.open, 'Esa app ya no está en este PC']);
      return `${inp('program', 'Programa de la ventana', 'autocomplete="off" spellcheck="false" placeholder="chrome.exe"')}
        <div class="chips">${PROGRAMAS_COMUNES.map(p => `<button type="button" class="chip" aria-pressed="${d.program === p}" data-act="set" data-sid="${id}" data-sf="program" data-v="${p}">${p}</button>`).join('')}</div>
        <div class="campo"><span class="etq">Modificadores</span><div class="chips">${MODS.map(x => `<button type="button" class="chip" aria-pressed="${d.mods.includes(x)}" data-act="mod" data-sid="${id}" data-v="${x}">${x}</button>`).join('')}</div></div>
        ${selTecla(TECLAS)}
        ${sel('open', ops, 'Si no está abierta, abrir')}
        <p class="nota">${svg('info')}<span>Pone delante la ventana, pulsa el atajo y vuelve a la ventana donde estabas.</span></p>`;
    }
    case 'wait': return `<div class="dos">${numero('amount', 'Cantidad', 0, 600000)}${seg('unit', [['ms','ms'],['s','s'],['min','min']], 'Unidad')}</div><p class="nota">De 10 ms a 10 min.</p>`;
    case 'waitwin': return `${inp('program', 'Programa', 'autocomplete="off" placeholder="notepad.exe"')}${numero('timeout', 'Tiempo máximo (s)', 1, 600)}<p class="nota">Si la ventana no aparece a tiempo, el paso falla.</p>`;
    case 'window': return `${seg('action', [['focus','Enfocar'],['close','Cerrar']], 'Acción')}${inp('program', 'Programa', 'autocomplete="off" placeholder="notepad.exe"')}`;
    case 'repeat': return `<div class="dos">${numero('times', 'Veces', 1, 100)}${numero('count', 'Pasos que repite', 1, 50)}</div><p class="nota">Repite los pasos que hay justo debajo. Se ven con sangría.</p>`;
    case 'program':
      if (!servidor.pc) return `<div class="sin-permiso">${svg('lock')}<p>Esto solo se puede editar desde el PC.</p></div><dl class="datos"><dt>Ruta</dt><dd>${esc(d.path)}</dd><dt>Argumentos</dt><dd>${esc(d.args || 'Ninguno')}</dd></dl>`;
      return `<div class="con-boton">${inp('path', 'Programa, archivo o carpeta', 'autocomplete="off" spellcheck="false" placeholder="C:\\Windows\\notepad.exe"')}<button type="button" class="btn" data-act="elegir-archivo" data-sid="${id}" data-tipo="programa">${svg('folder')}Examinar…</button></div>
        ${inp('args', 'Argumentos (opcional)', 'autocomplete="off" spellcheck="false" placeholder="Por ejemplo: --nueva-ventana"')}
        <p class="nota">Un programa (.exe) se abre con sus argumentos. Un documento, acceso directo o carpeta se abre con su programa de siempre.</p>`;
    case 'script':
      if (!servidor.pc) return `<div class="sin-permiso">${svg('lock')}<p>Esto solo se puede editar desde el PC.</p></div><dl class="datos"><dt>Tipo</dt><dd>${esc(d.lang)}</dd><dt>Script</dt><dd>${esc(d.path || d.name || '')}</dd></dl>`;
      return `${seg('lang', [['PowerShell','PowerShell (.ps1)'],['AutoHotkey','AutoHotkey (.ahk)']], 'Tipo de script')}
        <div class="con-boton">${inp('path', 'Archivo del script', 'autocomplete="off" spellcheck="false" placeholder="C:\\Scripts\\copia.ps1"')}<button type="button" class="btn" data-act="elegir-archivo" data-sid="${id}" data-tipo="script">${svg('folder')}Examinar…</button></div>
        <p class="nota">La macro espera a que el script termine. «Parar» lo corta.</p>`;
  }
  return '';
}
function revisar(pasos){
  const errs = {};
  pasos?.forEach((s, i) => { const er = validar(s, pasos, i); if (er) errs[s.id] = er; });
  return errs;
}
function guardarEditor(){
  const e = ui.editor, d = e.d;
  if (e.recorte) return aviso('aviso', 'Termina de recortar la imagen: toca «Usar imagen» o «Cancelar».');
  const grupos = d.type === 'macro' ? [['tap', d.macros.tap], ['long', d.macros.longPress]] : d.type === 'toggle' ? [['tap', d.macros.tap], ['s2', d.alt]] : [];
  let errs = {}, primera = null;
  for (const [p, m] of grupos) { const r = revisar(m?.steps); if (!primera && Object.keys(r).length) primera = { p, id:Object.keys(r)[0] }; errs = {...errs, ...r}; }
  if (d.type === 'list' && !S.lists.some(l => l.id === d.target)) return aviso('error', 'Elige a qué lista lleva esta tecla.');
  if (primera) {
    e.errores = errs; e.pest = primera.p; e.abierto = primera.id; renderEditor();
    const n = Object.keys(errs).length;
    $(`.paso[data-sid="${primera.id}"]`)?.scrollIntoView({ block:'center' });
    return aviso('error', n === 1 ? 'Hay un paso por completar. Está marcado en rojo.' : `Hay ${n} pasos por completar. Están marcados en rojo.`);
  }
  if (d.type !== 'toggle') d.alt = null; else { d.macros.longPress = null; if (d.confirm === 'hold') d.confirm = 'none'; }
  if (d.type === 'folder') d.pages ||= [{}]; else if (d.pages && vacia(d)) d.pages = null;
  d.revision = (d.revision || 0) + 1;
  const c = contenedorPorId(e.cid);
  if (!c) { aviso('error', 'La lista o carpeta de esta tecla ya no existe. No se ha guardado nada.'); return; }
  pushHistorial();
  if (!c.pages[e.pi]) c.pages[e.pi] = {};
  c.pages[e.pi][e.rc] = d; guardar();
  const nueva = e.nueva; cerrarEditor();
  aviso('ok', nueva ? 'Tecla creada.' : 'Tecla guardada.');
}
function cancelarEditor(){
  const e = ui.editor;
  if (JSON.stringify(e.d) !== e.orig || e.recorte) {
    dialogo({ titulo:'Tienes cambios sin guardar', cuerpo:'<p>Si sales ahora, se pierden.</p>',
      botones:[{ txt:'Seguir editando' }, { txt:'Descartar', cls:'peligro', fn:cerrarEditor }, { txt:'Guardar', cls:'primario', fn:() => { setTimeout(guardarEditor); } }] });
  } else cerrarEditor();
}
function cerrarEditor(){
  // Al cerrar el editor se paran las pruebas que sigan en marcha o en cola.
  [motor.actual, ...motor.cola].filter(t => t?.prueba).forEach(t => { t.silencio = true; parar(t); });
  ui.editor = null; renderEditor(); render();
}
// Asistente «Enlazar con Discord»: Compás pulsa la tecla libre mientras Discord graba el atajo.
// Ctrl+Mayús+F13 es el plan B por si Discord no graba la tecla sola.
const PLAN_B = ['Ctrl', 'Mayús'];
const enlazable = d => esLibre(d.key) && (!d.mods.length || d.mods.join() === PLAN_B.join());
function asistenteDiscord(sid){
  const s = pasoPorId(sid); if (!s || !enlazable(s.data)) return;
  const combo = [...s.data.mods, s.data.key].join('+');
  const botones = [{ txt:'Cerrar' }];
  if (!s.data.mods.length) botones.push({ txt:`Usar ${PLAN_B.join('+')}+${s.data.key}`, fn:() => {
    // Todos los pasos de la tecla con esa tecla libre cambian a la vez: Discord tiene un único atajo.
    const d = ui.editor?.d; if (!d) return;
    for (const m of [d.macros.tap, d.macros.longPress, d.alt]) m?.steps.forEach(x => { if (x.type === 'shortcut' && x.data.key === s.data.key && !x.data.mods.length) x.data.mods = [...PLAN_B]; });
    renderEditor(); setTimeout(() => asistenteDiscord(sid));
  } });
  botones.push({ txt:`${svg('play')}Enviar ${combo} ahora`, cls:'primario', fn:() => {
    probar([{ id:uid('s'), type:'shortcut', enabled:true, data:{ mods:[...s.data.mods], key:s.data.key } }], 'Discord tiene que estar grabando el atajo. No toques el ratón del PC.');
    return false;
  } });
  dialogo({ titulo:'Enlazar con Discord', botones, cuerpo:`<ol class="asistente">
    <li>En el PC, abre Discord y ve a los ajustes de usuario, apartado de atajos de teclado. Añade un atajo nuevo.</li>
    <li>Como acción, elige activar o desactivar el silencio (o el ensordecimiento) y pulsa el botón para grabar el atajo.</li>
    <li>Toca <strong>Enviar ${esc(combo)} ahora</strong>. Compás cuenta 3 s y pulsa ${esc(combo)} en el PC. No toques el ratón del PC: Discord tiene que seguir delante.</li>
    <li>Comprueba que Discord muestra el atajo y deja de grabar.</li>
    <li>Prueba la tecla con Discord minimizado.</li></ol>
    ${s.data.mods.length ? '' : `<p class="nota">${svg('info')}<span>Si Discord no graba ${esc(s.data.key)}, toca «Usar ${PLAN_B.join('+')}+${esc(s.data.key)}» y repite el punto 3.</span></p>`}` });
}
function probar(pasos, texto){
  const d = ui.editor.d, m = macroActual(d);
  if (!m) return;
  pasos ||= m.steps;
  const errs = revisar(pasos.length === 1 ? [] : pasos);
  if (Object.keys(errs).length) { ui.editor.errores = errs; renderEditor(); return aviso('error', 'Completa los pasos marcados en rojo antes de probar.'); }
  if (pasos.length === 1) { const er = validar(pasos[0], pasos, 0); if (er && pasos[0].type !== 'repeat') { ui.editor.errores[pasos[0].id] = er; renderEditor(); return aviso('error', er); } }
  if (S.conn !== 'ok') return aviso('error', 'Sin conexión con el PC. No se puede probar ahora.');
  const n = aplanar(pasos).length;
  if (!n) return aviso('info', 'No hay pasos activos que probar.');
  cuentaAtras(() => encolar({ k:d, pasos, onError:m.onError, nombre:'Prueba', prueba:true,
    onPaso:p => { $$('.paso.corriendo').forEach(x => x.classList.remove('corriendo')); $(`.paso[data-sid="${p.id}"]`)?.classList.add('corriendo'); },
    alTerminar:res => { $$('.paso.corriendo').forEach(x => x.classList.remove('corriendo')); if (res === 'ok') aviso('ok', `Prueba completada: ${n} ${n === 1 ? 'paso enviado' : 'pasos enviados'} al PC.`); } }), texto);
}
function cuentaAtras(fn, texto = 'Pon delante la ventana donde quieres probar la macro.'){
  let n = 3; const el = document.createElement('div'); el.className = 'cuenta';
  el.innerHTML = `<div role="status"><div class="num">3</div><p>${esc(texto)}</p><button class="btn grande">Cancelar</button></div>`;
  const capa = { cerrar(){ clearInterval(t); el.remove(); const i = capas.indexOf(capa); if (i >= 0) capas.splice(i, 1); } };
  capas.push(capa);
  const t = setInterval(() => { n--; if (n <= 0) { capa.cerrar(); fn(); } else el.querySelector('.num').textContent = n; }, 1000);
  el.querySelector('button').onclick = () => capa.cerrar();
  document.body.append(el); el.querySelector('button').focus();
}
function dialogoAnadirPaso(){
  const grupos = [['Teclado', ['shortcut','hold','text']], ['Ratón, sonido y multimedia', ['mouse','media','volume']], ['Apps, ventanas y web', ['app','appkey','web','waitwin','window']], ['Tiempo y repetición', ['wait','repeat']], ['Windows', ['system']], ['Solo desde el PC', ['program','script']]];
  const capa = dialogo({ titulo:'Añadir paso',
    cuerpo:grupos.map(([n, ts]) => `<h3 class="grupo">${n}</h3><div class="tipos">${ts.map(t => { const P = PASOS[t]; return `<button class="tipo-paso" data-d="${t}" ${bloqueadoPC(t) ? 'disabled' : ''}>${svg(P.icon)}<span>${P.name}</span>${P.pcOnly ? svg('lock', 'candado') : ''}</button>`; }).join('')}</div>`).join('') +
      (servidor.pc ? '' : `<p class="nota">${svg('lock')}<span>Esto solo se puede editar desde el PC. Así, quien tenga la tablet no puede crear órdenes nuevas que abran programas en tu ordenador.</span></p>`),
    botones:[{ txt:'Cancelar' }],
    alClic:e => {
      const b = e.target.closest('[data-d]'); if (!b || b.disabled) return;
      const m = macroActual(ui.editor.d), t = b.dataset.d, s = { id:uid('s'), type:t, enabled:true, data:PASOS[t].def() };
      if (t === 'repeat') s.data.count = 1;
      m.steps.push(s); ui.editor.abierto = s.id; capa.cerrar(); asegurarConfirmacion(); renderEditor();
      $(`.paso[data-sid="${s.id}"]`)?.scrollIntoView({ block:'nearest' });
    } });
}
async function cargarApps(){
  if (APPS.cargando) return APPS.cargando;
  APPS.cargando = (async () => {
    try {
      const r = await fetch('/api/apps', { cache:'no-store' }); const j = await r.json().catch(() => ({}));
      if (r.ok) { APPS.datos = j; APPS.ordenadas = null; APPS.error = null; } else APPS.error = j.error || 'No se pudo leer la lista de apps del PC.';
    } catch { APPS.error = 'No se pudo hablar con Compás del PC.'; }
    finally { APPS.cargando = null; }
    pintarApps();
  })();
  return APPS.cargando;
}
// Repinta las rejillas abiertas y, mientras falten iconos (o la lista), vuelve a pedirla cada 5 s.
function pintarApps(){
  clearTimeout(APPS.t);
  const rejillas = $$('[data-rejilla]');
  for (const g of rejillas) { const s = pasoPorId(g.dataset.rejilla); if (s) g.innerHTML = rejillaApps(s); }
  for (const el of $$('.paso[data-sid]')) { const s = pasoPorId(el.dataset.sid); const sum = $(`[data-sum="${el.dataset.sid}"]`); if (s && sum) sum.textContent = resumen(s); }
  if (ui.editor && $('select[data-sf="browser"]') && APPS.datos && !$('select[data-sf="browser"]').options[1]) renderEditor();
  if (rejillas.length && (!APPS.datos || APPS.datos.apps.some(a => !a.icono))) APPS.t = setTimeout(cargarApps, 5000);
}
function rejillaApps(s){
  if (!APPS.datos) { if (!APPS.cargando) cargarApps(); return `<p class="nota">${esc(APPS.error || 'Cargando apps…')}</p>`; }
  const q = sinTildes(ui.editor?.buscaApp || '');
  let lista = APPS.ordenadas ||= [...APPS.datos.apps].sort((x, y) => x.nombre.localeCompare(y.nombre, 'es'));
  if (q) {
    const empieza = [], contiene = [];
    for (const a of lista) { const n = sinTildes(a.nombre); if (n.startsWith(q)) empieza.push(a); else if (n.includes(q)) contiene.push(a); }
    lista = [...empieza, ...contiene];
  }
  if (!lista.length) return '<p class="nota">Ninguna app coincide con la búsqueda.</p>';
  return lista.slice(0, 60).map(a => `<button type="button" class="app-op" role="option" aria-selected="${s.data.app === a.id}" data-act="app-elegir" data-sid="${s.id}" data-id="${esc(a.id)}">${a.icono ? `<img src="${a.icono}" alt="" width="32" height="32" loading="lazy">` : svg('app')}<span>${esc(a.nombre)}</span></button>`).join('');
}
// Si la pulsación corta suspende, reinicia o apaga sin confirmación, se la pone (y se avisa).
function asegurarConfirmacion(){
  const d = ui.editor?.d; if (!d || d.confirm !== 'none' || (d.type !== 'macro' && d.type !== 'toggle')) return;
  const corta = [...d.macros.tap.steps, ...(d.type === 'toggle' && d.alt ? d.alt.steps : [])];
  if (!corta.some(s => s.enabled && s.type === 'system' && PELIGROSAS.has(s.data.action))) return;
  d.confirm = d.type === 'toggle' || d.macros.longPress ? 'dialog' : 'hold';
  aviso('info', `Le he puesto la confirmación «${d.confirm === 'hold' ? 'Mantener 1 s' : 'Preguntar'}» a la tecla, para que no se apague el PC por un toque sin querer.`);
}
function menuPaso(sid, el){
  const m = macroActual(ui.editor.d), i = m.steps.findIndex(s => s.id === sid), s = m.steps[i];
  menu(el, [
    { txt:'Probar este paso', icon:'play', disabled:s.type === 'repeat' || !s.enabled, fn:() => probar([s]) },
    { txt:'Subir', icon:'up', disabled:i === 0, fn:() => { [m.steps[i - 1], m.steps[i]] = [m.steps[i], m.steps[i - 1]]; renderEditor(); } },
    { txt:'Bajar', icon:'chevdown', disabled:i === m.steps.length - 1, fn:() => { [m.steps[i + 1], m.steps[i]] = [m.steps[i], m.steps[i + 1]]; renderEditor(); } },
    { txt:bloqueadoPC(s.type) ? 'Duplicar (solo en el PC)' : 'Duplicar', icon:'copy', disabled:bloqueadoPC(s.type), fn:() => { m.steps.splice(i + 1, 0, {...clon(s), id:uid('s')}); renderEditor(); } },
    { txt:'Borrar', icon:'trash', peligro:true, fn:() => {
      m.steps.splice(i, 1); delete ui.editor.errores[sid]; if (ui.editor.abierto === sid) ui.editor.abierto = null; renderEditor();
      aviso('info', 'Paso borrado.', { accion:'Deshacer', fn:() => { if (!ui.editor) return; m.steps.splice(i, 0, s); renderEditor(); } });
    } }
  ]);
}
// imágenes
function cargarImagen(file){
  if (!file) return;
  if (!['image/png','image/jpeg','image/webp','image/svg+xml','image/gif'].includes(file.type)) return aviso('error', 'Ese formato no vale. Usa PNG, JPG, WebP, SVG o GIF.');
  if (file.size > 5 * 1024 * 1024) return aviso('error', 'La imagen pesa más de 5 MB. Elige una más ligera.');
  const fr = new FileReader();
  fr.onerror = () => aviso('error', 'No se pudo leer el archivo. Prueba con otro.');
  fr.onload = () => {
    const img = new Image();
    img.onload = () => { if (!ui.editor) return; ui.editor.recorte = { img, w:img.naturalWidth || 512, h:img.naturalHeight || 512, zoom:1, ajuste:'cover', ox:0, oy:0, gif:file.type === 'image/gif', src:fr.result, jpeg:file.type === 'image/jpeg' }; renderEditor(); };
    img.onerror = () => aviso('error', 'No se pudo leer la imagen. Prueba con otro archivo.');
    img.src = fr.result;
  };
  fr.readAsDataURL(file);
}
function pintar(ctx, L, r){
  ctx.clearRect(0, 0, L, L);
  const base = r.ajuste === 'cover' ? Math.max(L / r.w, L / r.h) : Math.min(L / r.w, L / r.h), s = base * r.zoom, dw = r.w * s, dh = r.h * s;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(r.img, (L - dw) / 2 + r.ox * L, (L - dh) / 2 + r.oy * L, dw, dh);
}
function dibujarRecorte(){ const c = $('#lienzo'); if (c && ui.editor?.recorte) pintar(c.getContext('2d'), c.width, ui.editor.recorte); }

// pasos: arrastrar para reordenar
document.addEventListener('pointerdown', e => {
  const asa = e.target.closest('[data-grip]'); if (!asa || !ui.editor) return;
  e.preventDefault();
  const li = asa.closest('.paso'), ol = li.parentElement; li.classList.add('moviendo');
  try { asa.setPointerCapture(e.pointerId); } catch {}
  const mover = ev => {
    let antes = null;
    for (const h of [...ol.children].filter(x => x !== li)) { const r = h.getBoundingClientRect(); if (ev.clientY < r.top + r.height / 2) { antes = h; break; } }
    if (li.nextElementSibling !== antes) ol.insertBefore(li, antes);
  };
  const fin = () => {
    asa.removeEventListener('pointermove', mover); asa.removeEventListener('pointerup', fin); asa.removeEventListener('pointercancel', fin);
    const orden = [...ol.children].map(x => x.dataset.sid), m = macroActual(ui.editor.d);
    m.steps.sort((a, b) => orden.indexOf(a.id) - orden.indexOf(b.id)); renderEditor();
  };
  asa.addEventListener('pointermove', mover); asa.addEventListener('pointerup', fin); asa.addEventListener('pointercancel', fin);
});
// recorte: arrastrar para encuadrar
document.addEventListener('pointerdown', e => {
  const c = e.target.closest('#lienzo'); if (!c || !ui.editor?.recorte) return;
  const r = ui.editor.recorte, w = c.getBoundingClientRect().width; let x = e.clientX, y = e.clientY;
  try { c.setPointerCapture(e.pointerId); } catch {}
  const mover = ev => { r.ox += (ev.clientX - x) / w; r.oy += (ev.clientY - y) / w; x = ev.clientX; y = ev.clientY; dibujarRecorte(); };
  const fin = () => { c.removeEventListener('pointermove', mover); c.removeEventListener('pointerup', fin); c.removeEventListener('pointercancel', fin); };
  c.addEventListener('pointermove', mover); c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin);
});

// ================= ajustes y emparejar =================
// Instalada como app ya va a pantalla completa; en una pestaña normal se ofrece activarla.
const pantallaCompletaPosible = () => document.fullscreenEnabled && !matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
document.addEventListener('fullscreenchange', () => { const b = $('#b-completa'); if (b) b.textContent = document.fullscreenElement ? 'Salir' : 'Activar'; });
// Mantener pulsado abre el menú del navegador (guardar imagen, copiar…) y choca con la pulsación larga de las teclas.
document.addEventListener('contextmenu', e => { if (!e.target.closest('input, textarea, [contenteditable]')) e.preventDefault(); });
function ajustesHTML(){
  const st = S.settings;
  const sw = (id, on, act = 'ajuste') => `<button type="button" class="sw" role="switch" aria-checked="${on}" aria-labelledby="aj-${id}" data-act="${act}" data-k="${id}"><span class="pista"></span></button>`;
  const fila = (id, t, s, ctrl) => `<div class="fila-ajuste"><div class="fa-txt"><span class="t" id="aj-${id}">${t}</span>${s ? `<span class="s">${s}</span>` : ''}</div>${ctrl}</div>`;
  const segm = (id, act, ops, val) => `<div class="seg compacto" role="group" aria-labelledby="aj-${id}">${ops.map(([v, t]) => `<button aria-pressed="${val === v}" data-act="${act}" data-v="${v}">${t}</button>`).join('')}</div>`;
  return `<div class="pantalla" role="dialog" aria-modal="true" aria-labelledby="aj-titulo">
    <header class="pantalla-cab"><button class="btn fantasma" data-act="cerrar-pantalla">${svg('back')}Panel</button><h2 id="aj-titulo">Ajustes del panel</h2></header>
    <div class="ajustes-cuerpo"><div>
      <section class="bloque ajustes"><h3>Pantalla</h3>
        ${fila('awake', 'Mantener la pantalla encendida', ui.wakeFallo && st.awake ? 'Este navegador no deja mantenerla encendida. En Android, sube el tiempo en Ajustes › Pantalla › Tiempo de espera de la pantalla.' : 'Mientras Compás está abierto.', sw('awake', st.awake))}
        ${pantallaCompletaPosible() ? fila('completa', 'Pantalla completa', 'Oculta la barra de Brave. Para que sea siempre así, usa menú › Añadir a la pantalla de inicio.', `<button class="btn" data-act="pantalla-completa" id="b-completa">${document.fullscreenElement ? 'Salir' : 'Activar'}</button>`) : ''}
        ${fila('dim', 'Atenuar tras un rato sin usar', 'Al atenuar, el primer toque solo despierta el panel.', segm('dim', 'atenuar', [[0, 'Nunca'], [1, '1 min'], [5, '5 min'], [10, '10 min']], st.dim))}
        ${fila('ultima', 'Abrir la última lista usada', '', sw('ultima', st.ultima))}
      </section>
      <section class="bloque ajustes"><h3>Aspecto</h3>
        ${fila('nombres', 'Mostrar los nombres de las teclas', 'Al apagarlo, las teclas con icono o imagen se quedan solo con el icono.', sw('nombres', st.nombres))}
        ${fila('gifs', 'Animar los GIF', `Como mucho ${MAX_GIFS} a la vez en la página. El resto se queda quieto para no gastar batería.`, sw('gifs', st.gifs))}
      </section>
      <section class="bloque ajustes"><h3>Al tocar</h3>
        ${fila('vibra', 'Vibración', 'vibrate' in navigator ? '' : 'Esta tablet o este navegador no admite vibración.', sw('vibra', st.vibra))}
        ${fila('sonido', 'Sonido', '', sw('sonido', st.sonido))}
      </section>
      <section class="bloque ajustes"><h3>Edición</h3>
        ${fila('pin', 'Pedir PIN para editar', st.pin ? 'Activado. Se pide al tocar Editar.' : 'Evita cambios por accidente si alguien más usa la tablet.', sw('pin', !!st.pin))}
        <p class="nota" style="padding-top:8px">${svg('info')}<span>Dispositivos emparejados, aprobación de macros importadas, copias, registro y arranque se gestionan en Compás del PC.</span></p>
      </section>
      ${servidor.pc ? `<section class="bloque ajustes"><h3>Este PC</h3>
        ${fila('pc', 'Editando desde el PC', 'Los cambios llegan al momento a todas las tablets. Aquí también puedes crear pasos que abren programas y scripts.', `<a class="btn" href="/">Ventana del PC</a>`)}
      </section>` : `<section class="bloque ajustes"><h3>Conexión</h3>
        ${fila('conn', { ok:'Conectado', retry:'Reconectando…', off:'Sin conexión' }[S.conn] || 'Sin conexión', [servidor.nombrePC, location.host].filter(Boolean).map(esc).join(' · '))}
        ${fila('tablet', esc(servidor.dispositivo?.nombre || 'Tablet'), 'Emparejada con este PC. Si la olvidas, tendrás que emparejarla de nuevo con un código.', `<button class="btn peligro" data-act="olvidar-tablet">Olvidar</button>`)}
      </section>`}
      <section class="bloque ajustes"><h3>Acerca de</h3>
        ${fila('acerca', servidor.version ? `Compás ${esc(servidor.version)}` : 'Compás', 'Licencia MIT')}
      </section>
    </div></div></div>`;
}
let tEmp = null;
function cambiarPin(){
  if (S.settings.pin) {
    dialogo({ titulo:'Quitar el PIN', cuerpo:`<div class="campo"><label for="pin-act">PIN actual</label><input id="pin-act" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></div><p class="err" id="pin-err" hidden></p>`,
      botones:[{ txt:'Cancelar' }, { txt:'Quitar PIN', cls:'primario', fn:v => {
        if ($('#pin-act', v).value !== S.settings.pin) { const e = $('#pin-err', v); e.hidden = false; e.innerHTML = svg('alert') + 'Ese PIN no es correcto.'; return false; }
        S.settings.pin = null; guardar(); renderCapa(); aviso('ok', 'PIN quitado. Ya se puede editar sin él.');
      } }] });
    return;
  }
  dialogo({ titulo:'Elegir un PIN de edición', cuerpo:`<div class="dos"><div class="campo"><label for="pin-1">PIN (4 a 8 cifras)</label><input id="pin-1" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></div><div class="campo"><label for="pin-2">Repite el PIN</label><input id="pin-2" type="password" inputmode="numeric" maxlength="8" autocomplete="off"></div></div><p class="err" id="pin-err" hidden></p>`,
    botones:[{ txt:'Cancelar' }, { txt:'Guardar PIN', cls:'primario', fn:v => {
      const a = $('#pin-1', v).value, b = $('#pin-2', v).value, e = $('#pin-err', v);
      if (!/^\d{4,8}$/.test(a)) { e.hidden = false; e.innerHTML = svg('alert') + 'El PIN tiene que tener de 4 a 8 cifras.'; return false; }
      if (a !== b) { e.hidden = false; e.innerHTML = svg('alert') + 'Los dos PIN no coinciden.'; return false; }
      S.settings.pin = a; guardar(); renderCapa(); aviso('ok', 'PIN guardado. Se pedirá al tocar Editar.');
    } }] });
}

// ================= acciones =================
const A = {
  lista:el => irALista(el.dataset.id),
  'menu-lista':el => menuLista(el.dataset.id, el),
  'nueva-lista':() => dialogoLista(null),
  'elegir-archivo':async el => {
    const s = pasoPorId(el.dataset.sid); if (!s) return;
    el.disabled = true;
    try {
      const res = await fetch('/api/pc/elegir', { method:'POST', headers:CABECERAS, body:JSON.stringify({ tipo:el.dataset.tipo }) });
      const r = await res.json().catch(() => ({}));
      if (!res.ok) return aviso('error', r.error || 'No se pudo abrir el cuadro de Windows.');
      if (!r.ruta) return;
      s.data.path = r.ruta;
      if (s.type === 'script') s.data.lang = /\.ahk$/i.test(r.ruta) ? 'AutoHotkey' : 'PowerShell';
      delete ui.editor.errores[s.id];
      renderEditor();
    } finally { el.disabled = false; }
  },
  'importar-lista':() => {
    if (ui.cargando || servidor.revision === null) return aviso('info', 'Espera a que el panel termine de cargar desde el PC.');
    $('#f-zip')?.click();
  },
  ajustes:() => { ui.pantalla = 'ajustes'; renderCapa(); },
  plegar:() => { ui.plegada = !ui.plegada; render(); },
  editar:() => pedirEditar(),
  terminar:() => { ui.editando = false; render(); },
  deshacer, rehacer,
  parar:() => parar(),
  hueco:el => tocarHueco(el.dataset.rc, el),
  kmenu:el => menuTecla(el.dataset.rc, el),
  pagina:el => irAPagina(+el.dataset.i),
  'nueva-pagina':el => menu(el, [
    { txt:'Página vacía', icon:'plus', fn:() => nuevaPagina() },
    { txt:'Página desde plantilla…', icon:'star', fn:dialogoGaleria },
  ]),
  'quitar-pagina':() => { const c = contenedor(), pi = paginaActual(c); if (c.pages.length < 2 || Object.keys(c.pages[pi]).length) return; pushHistorial(); c.pages.splice(pi, 1); ui.nav.page[c.id] = Math.max(0, pi - 1); guardar(); pintarPista(); },
  primera:() => pedirEditar(() => { const c = contenedor(), pos = primerLibre(c, paginaActual(c)); ui.nav.page[c.id] = pos.pi; render(); abrirEditor(pos.rc, pos.pi); }),
  reintentar:() => { if (servidor.ws) return; servidor.espera = 1; conectar(); },
  'ed-cancelar':() => cancelarEditor(),
  'ed-guardar':() => guardarEditor(),
  'ed-probar':() => probar(),
  tipo:el => {
    const d = ui.editor.d, t = el.dataset.v; d.type = t;
    if (t !== 'macro') d.widget = null;
    if (t === 'toggle') { d.alt ||= altNueva(); if (d.confirm === 'hold') d.confirm = 'none'; ui.editor.pest = 'tap'; }
    else { ui.editor.aspecto = 0; if (ui.editor.pest === 's2') ui.editor.pest = 'tap'; }
    if (t === 'folder') { d.pages ||= [{}]; if (!d.icon && !d.image) d.icon = 'lucide:folder'; }
    if (t === 'list') { if (!d.target) d.target = S.lists.find(l => l.id !== ui.nav.listId)?.id || null; if (!d.icon && !d.image) d.icon = 'lucide:link'; }
    renderEditor();
  },
  aspecto:el => { ui.editor.aspecto = +el.dataset.v; renderEditor(); },
  textpos:el => { ui.editor.d.textPos = el.dataset.v; renderEditor(); },
  widget:el => {
    const d = ui.editor.d, v = el.dataset.v;
    d.widget = v ? { tipo:v } : null;
    // Una tecla de música sin pasos pausa al tocarla.
    if (v === 'musica' && !d.macros.tap.steps.length) {
      d.macros.tap.steps.push({ id:uid('s'), type:'media', enabled:true, data:{ action:'playpause' } });
      aviso('ok', 'Añadido el paso «Reproducir o pausar» al tocar.');
    }
    renderEditor();
  },
  color:el => { aspecto(ui.editor.d).color = el.dataset.v; renderEditor(); },
  icono:el => { const a = aspecto(ui.editor.d); a.icon = el.dataset.v || null; if (a.icon) { a.image = null; anotarReciente(a.icon); } renderEditor(); },
  'img-tab':el => { ui.editor.img = el.dataset.v; ui.editor.busca = ''; ui.editor.limite = 0; renderEditor(); },
  'ic-mas':() => { ui.editor.limite = (ui.editor.limite || TANDA) + TANDA; pintarSelector(); },
  'color-marca':() => { const a = aspecto(ui.editor.d), m = ICO.porNombre.get(a.icon); if (m?.hex) { a.color = m.hex; renderEditor(); } },
  'prog-examinar':async el => {
    el.disabled = true;
    try {
      const res = await fetch('/api/pc/elegir', { method:'POST', headers:CABECERAS, body:JSON.stringify({ tipo:'programa' }) });
      const r = await res.json().catch(() => ({}));
      if (!res.ok) return aviso('error', r.error || 'No se pudo abrir el cuadro de Windows.');
      if (!r.ruta || !ui.editor) return;
      ui.editor.progRuta = r.ruta; renderEditor(); await A['prog-icono']();
    } finally { el.disabled = false; }
  },
  'prog-icono':async () => {
    const e = ui.editor; if (!e?.progRuta) return;
    const b = $('[data-act="prog-icono"]'); if (b) { b.disabled = true; b.lastChild.textContent = 'Sacando el icono…'; }
    try {
      const res = await fetch('/api/pc/icono-programa', { method:'POST', headers:CABECERAS, body:JSON.stringify({ ruta:e.progRuta }) });
      const r = await res.json().catch(() => ({}));
      if (ui.editor !== e) return;
      if (!res.ok) { aviso('error', r.error || 'No se pudo sacar el icono de ese programa.'); return renderEditor(); }
      const a = aspecto(e.d); a.image = r.url; a.icon = null; renderEditor();
      aviso(r.pequeno ? 'aviso' : 'ok', r.pequeno ? 'Ese programa solo trae un icono pequeño (32 px): en la tecla puede verse borroso.' : 'Icono del programa puesto en la tecla.');
    } catch { aviso('error', 'No se pudo hablar con Compás del PC.'); if (ui.editor === e) renderEditor(); }
  },
  'app-elegir':async el => {
    const e = ui.editor, s = pasoPorId(el.dataset.sid), a = APPS.datos?.apps.find(x => x.id === el.dataset.id);
    if (!e || !s || !a) return;
    s.data.app = a.id; s.data.name = a.nombre.slice(0, 60); delete e.errores[s.id];
    const asp = aspecto(e.d), ponerImagen = !asp.image && !asp.icon;
    if (!asp.label) asp.label = a.nombre.slice(0, 32);
    renderEditor();
    if (!ponerImagen) return;
    // Sin imagen ni icono, la tecla toma el icono grande de la app.
    try {
      const res = await fetch('/api/apps/imagen', { method:'POST', headers:CABECERAS, body:JSON.stringify({ app:a.id }) });
      const r = await res.json().catch(() => ({}));
      if (ui.editor !== e || !res.ok) return;
      const asp2 = aspecto(e.d); if (!asp2.image && !asp2.icon) { asp2.image = r.url; renderEditor(); }
    } catch { /* la tecla se queda sin imagen */ }
  },
  'img-elegir':() => $('#f-img')?.click(),
  'img-quitar':() => { aspecto(ui.editor.d).image = null; renderEditor(); },
  'rec-ajuste':el => { const r = ui.editor.recorte; r.ajuste = el.dataset.v; r.ox = 0; r.oy = 0; r.zoom = 1; renderEditor(); },
  'rec-cancelar':() => { ui.editor.recorte = null; renderEditor(); },
  'rec-usar':() => {
    const r = ui.editor.recorte;
    if (r.gif) { aspecto(ui.editor.d).image = r.src; ui.editor.recorte = null; renderEditor(); return; }
    const cv = document.createElement('canvas'); cv.width = cv.height = 512; pintar(cv.getContext('2d'), 512, r);
    let url; try { url = cv.toDataURL(r.jpeg && r.ajuste === 'cover' ? 'image/jpeg' : 'image/png', .86); } catch { return aviso('error', 'No se pudo preparar la imagen. Prueba con otro archivo.'); }
    aspecto(ui.editor.d).image = url; ui.editor.recorte = null; renderEditor();
  },
  pest:el => { ui.editor.pest = el.dataset.v; ui.editor.abierto = null; renderEditor(); },
  'add-long':() => { ui.editor.d.macros.longPress = { onError:'stop', steps:[] }; renderEditor(); },
  'quitar-long':() => {
    const d = ui.editor.d, prev = d.macros.longPress; d.macros.longPress = null; renderEditor();
    aviso('info', 'Pulsación larga quitada.', { accion:'Deshacer', fn:() => { if (ui.editor) { ui.editor.d.macros.longPress = prev; renderEditor(); } } });
  },
  onerror:el => { macroActual(ui.editor.d).onError = el.dataset.v; renderEditor(); },
  confirm:el => { ui.editor.d.confirm = el.dataset.v; renderEditor(); },
  origen:el => { ui.editor.d.source = el.dataset.v; renderEditor(); },
  destino:el => { ui.editor.d.target = el.dataset.v; renderEditor(); },
  'paso-abrir':el => { const id = el.dataset.sid; ui.editor.abierto = ui.editor.abierto === id ? null : id; renderEditor(); },
  'paso-activo':el => { const s = pasoPorId(el.dataset.sid); s.enabled = !s.enabled; renderEditor(); },
  'paso-menu':el => menuPaso(el.dataset.sid, el),
  'anadir-paso':() => dialogoAnadirPaso(),
  plantilla:async el => {
    const p = PLANTILLAS.find(x => x.id === el.dataset.v), e = ui.editor; if (!p || !e) return;
    const t = await teclaDePlantilla(p); if (ui.editor !== e) return;
    if (!t) return aviso('error', `No encuentro ${p.nombreApp} en el menú Inicio del PC. Instálala o elige otra app con el paso «Abrir app».`);
    e.d = t; e.aspecto = 0; e.pest = 'tap'; e.errores = {}; e.abierto = e.d.macros.tap.steps[0]?.id || null; e.img = 'iconos';
    renderEditor();
    if (p.discord) aviso('info', 'Antes de usarla, enlaza la tecla en Discord: toca «Enlazar con Discord…» en el paso.');
  },
  discord:el => asistenteDiscord(el.dataset.sid),
  mod:el => {
    const s = pasoPorId(el.dataset.sid), v = el.dataset.v, i = s.data.mods.indexOf(v);
    if (i >= 0) s.data.mods.splice(i, 1); else { s.data.mods.push(v); s.data.mods.sort((a, b) => MODS.indexOf(a) - MODS.indexOf(b)); }
    renderEditor();
  },
  grabar:el => {
    const e = ui.editor; e.grabando = e.grabando === el.dataset.sid ? null : el.dataset.sid; renderEditor();
    clearTimeout(e.tGrab);
    if (e.grabando) e.tGrab = setTimeout(() => { if (ui.editor?.grabando) { ui.editor.grabando = null; renderEditor(); aviso('aviso', 'No llegó ningún atajo. Si Android se lo queda, márcalo con los botones.'); } }, 8000);
  },
  set:el => { const s = pasoPorId(el.dataset.sid); s.data[el.dataset.sf] = el.dataset.v; delete ui.editor.errores[s.id]; asegurarConfirmacion(); renderEditor(); },
  'cerrar-pantalla':() => { ui.pantalla = null; clearInterval(tEmp); renderCapa(); render(); },
  ajuste:el => {
    const k = el.dataset.k; if (k === 'pin') return cambiarPin();
    S.settings[k] = !S.settings[k]; guardar();
    if (k === 'nombres') aplicarNombres();
    if (k === 'gifs') render();
    renderCapa();
    if (k === 'awake') pedirPantalla().then(renderCapa);
  },
  atenuar:el => { S.settings.dim = +el.dataset.v; guardar(); reiniciarAtenuar(); renderCapa(); },
  'olvidar-tablet':() => confirmar('¿Olvidar esta tablet?', 'Dejará de poder usar Compás hasta que la vuelvas a emparejar con un código del PC.', 'Olvidar', async () => {
    try { await fetch('/api/salir', { method:'POST', headers:CABECERAS, body:'{}' }); } catch {}
    location.replace('/');
  }),
  'pantalla-completa':() => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => aviso('error', 'Este navegador no deja usar la pantalla completa. Usa menú › Añadir a la pantalla de inicio.'));
  }
};
document.addEventListener('click', e => {
  // Tras un toque que ya se ha atendido, el navegador manda un clic. Si en ese momento hay
  // una pantalla nueva encima (editor, diálogo), ese clic la activaría por accidente.
  if (ui.ignorarClick) { const t = performance.now() - ui.ignorarClick; ui.ignorarClick = 0; if (t < 700) { e.preventDefault(); e.stopPropagation(); } }
}, true);
document.addEventListener('click', e => {
  if (e.target.closest('.velo, .cuenta')) return;
  const tk = e.target.closest('#ventana .tecla');
  if (tk && e.detail === 0) { tocarTecla(tk, true); return; }
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  A[el.dataset.act]?.(el, e);
});
document.addEventListener('input', e => {
  const t = e.target, ed = ui.editor; if (!ed) return;
  if (t.dataset.f === 'label') { aspecto(ed.d).label = t.value; const c = $('#cuenta-nombre'); if (c) c.textContent = `${t.value.length}/32`; vista(); return; }
  if (t.id === 'f-color-libre') { aspecto(ed.d).color = t.value.toUpperCase(); vista(); return; }
  if (t.id === 'zoom') { ed.recorte.zoom = +t.value; dibujarRecorte(); return; }
  if (t.id === 'ic-buscar') { ed.busca = t.value; ed.limite = 0; pintarSelector(); return; }
  if (t.dataset.apps) { ed.buscaApp = t.value; const g = $(`[data-rejilla="${t.dataset.apps}"]`), s = pasoPorId(t.dataset.apps); if (g && s) g.innerHTML = rejillaApps(s); return; }
  if (t.id === 'f-prog') { ed.progRuta = t.value.trim(); const b = $('[data-act="prog-icono"]'); if (b) b.disabled = !ed.progRuta; return; }
  if (t.dataset.sf && t.tagName !== 'SELECT') {
    const s = pasoPorId(t.dataset.sid); if (!s) return;
    s.data[t.dataset.sf] = t.type === 'number' ? (t.value === '' ? NaN : Number(t.value)) : t.value;
    if (ed.errores[s.id]) { delete ed.errores[s.id]; const li = t.closest('.paso'); li?.classList.remove('err'); li?.querySelector('.paso-err')?.remove(); }
    const sum = $(`[data-sum="${s.id}"]`); if (sum) sum.textContent = resumen(s);
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'f-img') { cargarImagen(t.files[0]); t.value = ''; return; }
  if (t.id === 'f-zip') { const f = t.files[0]; t.value = ''; importarLista(f); return; }
  const ed = ui.editor; if (!ed) return;
  if (t.id === 'f-color-libre') { renderEditor(); return; }
  if (t.dataset.comun) {
    const s = pasoPorId(t.dataset.comun), c = COMUNES[+t.value];
    // Win+L no se puede simular bien: «Bloquear el PC» pasa a ser el paso «Windows».
    if (s && c && c[3]) { s.type = c[3]; s.data = { action:c[4] }; delete ed.errores[s.id]; }
    else if (s && c) { s.data.mods = [...c[1]]; s.data.key = c[2]; delete ed.errores[s.id]; }
    renderEditor(); return;
  }
  if (t.tagName === 'SELECT' && t.dataset.sf) { const s = pasoPorId(t.dataset.sid); if (s) { s.data[t.dataset.sf] = t.value; delete ed.errores[s.id]; if (s.type === 'web' && t.dataset.sf === 'browser') { if (t.value) s.data.mode = 'normal'; else { delete s.data.browser; delete s.data.mode; } } } asegurarConfirmacion(); renderEditor(); }
});
document.addEventListener('keydown', e => {
  reiniciarAtenuar();
  const ed = ui.editor;
  if (ed?.grabando) {
    if (['Control','Alt','Shift','Meta','AltGraph','OS'].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    const s = pasoPorId(ed.grabando), mods = [];
    if (e.ctrlKey) mods.push('Ctrl'); if (e.altKey) mods.push('Alt'); if (e.shiftKey) mods.push('Mayús'); if (e.metaKey) mods.push('Win');
    let k = MAPA_TECLAS[e.key] || (/^F([1-9]|1\d|2[0-4])$/.test(e.key) ? e.key : null);
    if (!k) { const m = /^(Key|Digit)(.)$/.exec(e.code || ''); k = m ? m[2] : (e.key.length === 1 ? e.key.toUpperCase() : null); }
    if (!k) aviso('aviso', 'Esa tecla no se puede grabar. Elígela en la lista.');
    else if (s) { s.data.mods = mods; s.data.key = k; delete ed.errores[s.id]; }
    ed.grabando = null; clearTimeout(ed.tGrab); renderEditor(); return;
  }
  if (e.key === 'Escape') {
    if (capas.length) { e.preventDefault(); capas[capas.length - 1].cerrar(); return; }
    if (ed) { cancelarEditor(); return; }
    if (ui.pantalla) { A['cerrar-pantalla'](); return; }
    if (ui.editando) { ui.editando = false; render(); }
    return;
  }
  if (capas.length || ed || ui.pantalla || e.target.matches('input,textarea,select')) return;
  const c = contenedor(), pi = paginaActual(c);
  if (e.key === 'PageDown' || (e.key === 'ArrowRight' && e.altKey)) { e.preventDefault(); irAPagina(pi + 1); }
  if (e.key === 'PageUp' || (e.key === 'ArrowLeft' && e.altKey)) { e.preventDefault(); irAPagina(pi - 1); }
  if (ui.editando && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? rehacer() : deshacer(); }
}, true);
let tRes = null;
addEventListener('resize', () => { clearTimeout(tRes); tRes = setTimeout(render, 120); });


// ================= PC: perfil, sincronización y tiempo real =================
const CABECERAS = { 'Content-Type':'application/json', 'X-Compas':'1' };
// revision: la última que confirmó el PC. sincronizado: el JSON de S.lists que tiene el PC.
const servidor = { revision:null, sincronizado:null, enCurso:false, otraVez:false, t:null, ws:null, espera:1, tRec:null, tPong:null, dispositivo:null, nombrePC:null };

function irAEmparejar(){ location.replace('/'); }

function exportarLista(l){
  if (hayCambiosLocales()) { programarSync(); return aviso('info', 'Guardando los últimos cambios en el PC. Vuelve a tocar Exportar en un momento.'); }
  const a = document.createElement('a');
  a.href = `/api/listas/${encodeURIComponent(l.id)}/exportar`;
  a.download = `Compás - ${l.name}.zip`;
  document.body.append(a); a.click(); a.remove();
  aviso('ok', `Exportando «${l.name}». El archivo se guarda en Descargas.`);
}

async function importarLista(f){
  if (!f) return;
  if (!/\.zip$/i.test(f.name)) return aviso('error', 'Elige un archivo .zip exportado desde Compás.');
  if (f.size > 30 * 1024 * 1024) return aviso('error', 'El archivo pesa más de 30 MB.');
  aviso('info', 'Importando la lista…', { ms:2500 });
  try {
    const res = await fetch('/api/importar', { method:'POST', headers:{ 'Content-Type':'application/zip', 'X-Compas':'1' }, body:f });
    const r = await res.json().catch(() => ({}));
    if (res.status === 401) return irAEmparejar();
    if (!res.ok) return aviso('error', r.error || 'No se pudo importar la lista.');
    const p = await fetch('/api/perfil', { cache:'no-store' }).then(x => x.json());
    if (!hayCambiosLocales()) aplicarRemoto(p.revision, p.listas);
    irALista(r.lista);
    aviso('ok', r.pendientes
      ? `Lista «${r.nombre}» importada. ${r.pendientes === 1 ? '1 tecla queda bloqueada' : `${r.pendientes} teclas quedan bloqueadas`} hasta que la apruebes en Compás del PC.`
      : `Lista «${r.nombre}» importada.`, { ms:9000 });
  } catch { aviso('error', 'No se pudo enviar el archivo al PC. Comprueba la conexión.'); }
}

function aplicarRemoto(revision, listas){
  servidor.revision = revision;
  servidor.sincronizado = JSON.stringify(listas);
  S.lists = listas;
  ui.deshacer = []; ui.rehacer = [];
  if (!S.lists.some(l => l.id === ui.nav.listId)) {
    ui.nav.listId = (S.settings.ultima && S.last && S.lists.some(l => l.id === S.last)) ? S.last : S.lists[0].id;
    ui.nav.path = [];
  }
  contenedor();
  ui.cargando = false;
  render(); if (ui.editor) renderEditor();
}

const hayCambiosLocales = () => servidor.sincronizado !== null && JSON.stringify(S.lists) !== servidor.sincronizado;

function programarSync(){
  if (servidor.revision === null) return;
  clearTimeout(servidor.t);
  servidor.t = setTimeout(sincronizar, 250);
}

// Las imágenes nuevas llegan como data: desde el recorte. Se suben antes y se cambian por su dirección.
async function subirImagenes(){
  const pendientes = [];
  const mirar = o => { if (o && typeof o.image === 'string' && o.image.startsWith('data:')) pendientes.push(o); };
  const recorrer = paginas => paginas.forEach(p => Object.values(p).forEach(k => { mirar(k); mirar(k.alt); if (k.pages) recorrer(k.pages); }));
  S.lists.forEach(l => { mirar(l); recorrer(l.pages); });
  for (const o of pendientes) {
    const dataUrl = o.image;
    const res = await fetch('/api/imagenes', { method:'POST', headers:CABECERAS, body:JSON.stringify({ dataUrl }) });
    const r = await res.json().catch(() => ({}));
    if (res.status === 401) { irAEmparejar(); throw new Error('sin emparejar'); }
    if (!res.ok) { o.image = null; aviso('error', r.error || 'No se pudo guardar la imagen en el PC.'); continue; }
    if (o.image === dataUrl) o.image = r.url;
  }
}

async function sincronizar(){
  if (servidor.revision === null) return;
  if (servidor.enCurso) { servidor.otraVez = true; return; }
  if (!hayCambiosLocales() && servidor.sincronizado !== null) return;
  servidor.enCurso = true;
  try {
    await subirImagenes();
    const enviadas = JSON.stringify(S.lists);
    const res = await fetch('/api/perfil', { method:'PUT', headers:CABECERAS, body:`{"revision":${servidor.revision},"listas":${enviadas}}` });
    const r = await res.json().catch(() => ({}));
    if (res.status === 401) return irAEmparejar();
    if (res.status === 409) {
      aplicarRemoto(r.revision, r.listas);
      aviso('aviso', 'Las listas se cambiaron desde otro dispositivo. Se ha cargado la versión más reciente; repite tu último cambio si hace falta.', { ms:9000 });
      return;
    }
    if (res.status === 403) {
      // Edición bloqueada en el PC: se descartan los cambios locales y se vuelve a lo guardado.
      const p = await fetch('/api/perfil', { cache:'no-store' }).then(x => x.json()).catch(() => null);
      if (p) aplicarRemoto(p.revision, p.listas);
      ponerSoloEdicion(true);
      aviso('error', r.error || 'Está activado «Toda edición solo desde el PC».', { ms:9000 });
      return;
    }
    if (!res.ok) { aviso('error', r.error || 'El PC no pudo guardar los cambios.', { accion:'Reintentar', fn:sincronizar }); return; }
    servidor.revision = r.revision;
    servidor.sincronizado = enviadas;
  } catch {
    if (S.conn === 'ok') aviso('error', 'No se pudieron guardar los cambios en el PC. Se guardarán al reconectar.');
  } finally {
    servidor.enCurso = false;
    if (servidor.otraVez) { servidor.otraVez = false; programarSync(); }
  }
}

// «Toda edición solo desde el PC» lo decide el PC. Si se activa mientras se edita, se sale de editar.
function ponerSoloEdicion(activo){
  const antes = servidor.soloEdicionPC; servidor.soloEdicionPC = activo && !servidor.pc;
  if (servidor.soloEdicionPC && !antes && ui.editando) {
    ui.editor = null; ui.editando = false; renderEditor(); render();
    aviso('info', 'El PC activó «Toda edición solo desde el PC». Ya no se puede editar desde la tablet.');
  }
}
async function conectar(){
  clearTimeout(servidor.tRec);
  try {
    const e = await fetch('/api/estado', { cache:'no-store' }).then(x => x.json());
    if (!e.emparejado) return irAEmparejar();
    servidor.dispositivo = e.dispositivo;
    servidor.pc = !!e.pc; servidor.version = e.version || null;
    servidor.nombrePC = e.nombrePC || null;
    ponerSoloEdicion(!!e.soloEdicionPC);
    servidor.enEstePC = !!e.enEstePC; servidor.ventanaPC = e.ventanaPC || null;
    if (e.iconos) cargarIconos(e.iconos);
    document.documentElement.classList.toggle('en-pc', servidor.pc);
  } catch { return reconectarLuego(); }
  // Dos intentos a la vez (p. ej., al despertar llegan «online» y «visible»): basta con un socket.
  if (servidor.ws) return;
  const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  servidor.ws = ws;
  clearTimeout(servidor.tPong); servidor.tPong = null;
  ws.onopen = () => ws.send(JSON.stringify({ type:'hello', version:'0.7.1' }));
  ws.onmessage = ev => {
    if (servidor.ws !== ws) return;   // un socket que ya se dio por muerto
    let m; try { m = JSON.parse(ev.data); } catch { return; }
    if (m.type === 'ajustes') { ponerSoloEdicion(!!m.soloEdicionPC); return; }
    if (m.type === 'pong') { clearTimeout(servidor.tPong); servidor.tPong = null; return; }
    if (m.type === 'snapshot') {
      const habiaPerdido = S.conn !== 'ok' && servidor.revision !== null;
      servidor.espera = 1;
      // Si había cambios sin guardar y el PC sigue en la misma revisión, se envían; si no, manda el PC.
      if (hayCambiosLocales() && m.revision === servidor.revision) { ui.cargando = false; programarSync(); }
      else {
        if (hayCambiosLocales()) aviso('aviso', 'Mientras no había conexión las listas cambiaron en otro dispositivo. Se ha cargado la versión del PC.', { ms:9000 });
        aplicarRemoto(m.revision, m.listas);
      }
      ponerConexion('ok');
      widgetsPedidos = null; avisarWidgets();   // socket nuevo: hay que volver a pedir
      if (habiaPerdido) aviso('ok', 'Conectado de nuevo con el PC.');
    }
    // Se decide por la revisión, no por quién lo cambió: así también se entera otra pestaña de la misma tablet.
    if (m.type === 'sensores') { recibirSensores(m.datos); return; }
    if (m.type === 'run.status') { alEstado(m); return; }
    if (m.type === 'changed' && m.revision > servidor.revision) {
      fetch('/api/perfil', { cache:'no-store' }).then(x => x.json()).then(p => {
        if (p.revision <= servidor.revision) return;
        if (hayCambiosLocales()) { programarSync(); return; }   // el PUT dará conflicto y se resolverá ahí
        aplicarRemoto(p.revision, p.listas);
      }).catch(() => {});
    }
  };
  ws.onclose = ev => {
    if (servidor.ws !== ws) return;
    servidor.ws = null;
    if (ev.code === 4401) return irAEmparejar();
    reconectarLuego();
  };
}

function reconectarLuego(){
  const espera = servidor.espera;
  ui.reintento = { espera, quedan:espera };
  ponerConexion(espera >= 4 ? 'off' : 'retry');
  clearTimeout(servidor.tRec);
  servidor.tRec = setTimeout(conectar, espera * 1000);
  servidor.espera = Math.min(15, espera * 2);
}
// Latido: un socket muerto no avisa solo (PC suspendido o apagado de golpe, WiFi caída, tablet que
// despierta). Cada 20 s y al volver a la pantalla se manda ping; si en 5 s no hay pong, se reconecta.
function latir(){
  const ws = servidor.ws;
  // Con la pantalla apagada no: el navegador congela la página y el pong llegaría «tarde».
  if (!ws || ws.readyState !== WebSocket.OPEN || servidor.tPong || document.visibilityState !== 'visible') return;
  try { ws.send('{"type":"ping"}'); } catch { return; }
  servidor.tPong = setTimeout(() => {
    servidor.tPong = null;
    if (servidor.ws !== ws) return;
    servidor.ws = null;
    try { ws.close(); } catch {}
    reconectarLuego();
  }, 5000);
}
setInterval(latir, 20000);
addEventListener('online', () => { if (!servidor.ws) { servidor.espera = 1; conectar(); } });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (!servidor.ws) { servidor.espera = 1; conectar(); } else latir();
});

// ================= arranque =================
// Sin zoom en la tablet: Brave puede saltarse user-scalable=no y touch-action, así que se cortan
// los gestos de dos dedos aquí. El arrastre y el deslizamiento de un dedo no se tocan.
if (!servidor.pc) {
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  for (const g of ['gesturestart', 'gesturechange']) document.addEventListener(g, e => e.preventDefault(), { passive: false });
}
aplicarNombres();
render();
conectar();
pedirPantalla(); reiniciarAtenuar();
})();
