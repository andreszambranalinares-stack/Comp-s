// Ventana de Compás en el PC (fase 1): código de emparejamiento y tablets emparejadas.
const $ = id => document.getElementById(id);
async function api(ruta, opciones = {}) {
  const headers = { 'X-Compas': '1', ...(opciones.body ? { 'Content-Type': 'application/json' } : {}) };
  const res = await fetch(ruta, { cache: 'no-store', ...opciones, headers });
  const cuerpo = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(cuerpo.error ?? `Error ${res.status}`);
  return cuerpo;
}

function fallo(e) {
  $('error').textContent = e ? `${e.message}. Comprueba que Compás sigue abierto.` : '';
  $('error').hidden = !e;
}

const fecha = iso => iso ? new Date(iso).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' }) : 'nunca';
let caduca = 0;

function pintar(e) {
  $('version').textContent = `Versión ${e.version}`;
  $('direcciones').textContent = e.direcciones.join('  o  ') || 'no se detecta ninguna red local';
  $('huella').textContent = `Huella SHA-256: ${e.huella}`;
  $('solo-edicion').checked = !!e.soloEdicionPC;

  caduca = e.codigo.activo ? e.codigo.caduca : 0;
  $('caja-codigo').hidden = !e.codigo.activo;
  $('anular').hidden = !e.codigo.activo;
  $('mostrar').textContent = e.codigo.activo ? 'Otro código' : 'Mostrar código';
  if (e.codigo.activo) {
    $('cuenta').dataset.intentos = e.codigo.intentos;
    $('codigo').textContent = `${e.codigo.codigo.slice(0, 3)} ${e.codigo.codigo.slice(3)}`;
  }

  const ul = $('dispositivos');
  ul.replaceChildren();
  $('sin-dispositivos').hidden = e.dispositivos.length > 0;
  for (const d of e.dispositivos) {
    const li = document.createElement('li');
    const info = document.createElement('div');
    const nombre = document.createElement('strong');
    nombre.textContent = d.nombre;
    const meta = document.createElement('p');
    meta.className = 'suave';
    meta.textContent = `${d.conectado ? 'Conectada ahora' : 'Desconectada'} · emparejada ${fecha(d.creado)} · último uso ${fecha(d.ultimoUso)}`;
    info.append(nombre, meta);
    const quitar = document.createElement('button');
    quitar.className = 'peligro';
    quitar.type = 'button';
    quitar.textContent = 'Revocar';
    quitar.setAttribute('aria-label', `Revocar ${d.nombre}`);
    quitar.addEventListener('click', async () => {
      if (!confirm(`¿Revocar «${d.nombre}»? Dejará de poder usar Compás hasta que la vuelvas a emparejar.`)) return;
      try { await api(`/api/pc/dispositivos/${encodeURIComponent(d.id)}`, { method: 'DELETE' }); refrescar(); } catch (err) { fallo(err); }
    });
    li.append(info, quitar);
    ul.append(li);
  }
}

function cuenta() {
  if (!caduca) return;
  const s = Math.max(0, Math.round((caduca - Date.now()) / 1000));
  const intentos = $('cuenta').dataset.intentos;
  $('cuenta').textContent = `Caduca en ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} · ${intentos} intentos`;
  if (s === 0) refrescar();
}

async function refrescar() {
  try { pintar(await api('/api/pc/estado')); fallo(null); } catch (e) { fallo(e); }
}

$('solo-edicion').addEventListener('change', async e => {
  const caja = e.target; caja.disabled = true;
  try { await api('/api/pc/solo-edicion', { method: 'POST', body: JSON.stringify({ activo: caja.checked }) }); fallo(null); }
  catch (err) { caja.checked = !caja.checked; fallo(err); }
  finally { caja.disabled = false; }
});

$('mostrar').addEventListener('click', async () => {
  try {
    await api('/api/pc/codigo', { method: 'POST', body: '{}' });
    await refrescar();
    cuenta();
  } catch (e) { fallo(e); }
});
$('anular').addEventListener('click', async () => {
  try { await api('/api/pc/codigo', { method: 'DELETE' }); refrescar(); } catch (e) { fallo(e); }
});

// ---------- teclas importadas pendientes de aprobar ----------
const NOMBRE = { shortcut:'Atajo', hold:'Mantener o soltar', text:'Escribir texto', mouse:'Ratón', media:'Multimedia', volume:'Volumen o micrófono',
  web:'Abrir web', wait:'Esperar', waitwin:'Esperar ventana', window:'Ventana', repeat:'Repetir', program:'Abrir programa', script:'Ejecutar script', system:'Windows', app:'Abrir app' };
const corto = (t, n = 60) => { t = String(t ?? ''); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
function describir(p){
  const d = p.datos || {};
  switch (p.tipo) {
    case 'shortcut': return [...(d.mods || []), d.key].join(' + ');
    case 'hold': return `${d.action === 'down' ? 'Mantener' : 'Soltar'} ${d.key}`;
    case 'text': return `«${corto(d.text)}»`;
    case 'web': return corto(d.url, 90);
    case 'program': return `${d.path} ${d.args || ''}`.trim();
    case 'script': return `${d.lang || ''} ${d.path || d.name || ''}`.trim();
    case 'waitwin': case 'window': return d.program;
    case 'wait': return `${d.amount} ${d.unit}`;
    default: return corto(JSON.stringify(d), 60);
  }
}
// Se agrupan por lista. La selección y lo plegado se conservan entre refrescos,
// y no se repinta si nada ha cambiado (así no salta la página cada 4 s).
const RIESGO = new Set(['program', 'script']);
const elegidas = new Set();
const plegadas = new Set();
let firma = '';
let actuales = [];

function nodo(tag, clase, texto) {
  const n = document.createElement(tag);
  if (clase) n.className = clase;
  if (texto != null) n.textContent = texto;
  return n;
}

async function aprobarIds(ids, n) {
  if (!ids.length) return;
  try {
    const r = await api('/api/pc/aprobar', { method:'POST', body:JSON.stringify({ ids }) });
    for (const id of ids) elegidas.delete(id);
    if (r.aprobadas < n) fallo(new Error(`Solo se aprobaron ${r.aprobadas} de ${n}; alguien cambió las listas a la vez`));
  } catch (e) { fallo(e); }
  firma = '';
  pintarPendientes();
}

function actualizarSeleccion() {
  const ids = new Set(actuales.map(k => k.id));
  for (const id of [...elegidas]) if (!ids.has(id)) elegidas.delete(id);
  const n = elegidas.size;
  $('aprobar-sel').disabled = n === 0;
  $('aprobar-sel').textContent = n ? `Aprobar seleccionadas (${n})` : 'Aprobar seleccionadas';
  const todas = $('sel-todas');
  todas.checked = n > 0 && n === actuales.length;
  todas.indeterminate = n > 0 && n < actuales.length;
  for (const li of $('pendientes').querySelectorAll('.tecla')) {
    const si = elegidas.has(li.dataset.id);
    li.classList.toggle('elegida', si);
    li.querySelector('input').checked = si;
  }
  for (const g of $('pendientes').querySelectorAll('.grupo')) {
    const ids = [...g.querySelectorAll('.tecla')].map(li => li.dataset.id);
    const m = ids.filter(id => elegidas.has(id)).length;
    const c = g.querySelector('summary input');
    c.checked = m > 0 && m === ids.length;
    c.indeterminate = m > 0 && m < ids.length;
  }
}

function pintarTecla(k) {
  const li = nodo('li', 'tecla');
  li.dataset.id = k.id;
  const riesgo = k.pasos.some(p => RIESGO.has(p.tipo));
  if (riesgo) li.classList.add('riesgo');
  const caja = nodo('input');
  caja.type = 'checkbox';
  caja.setAttribute('aria-label', `Seleccionar ${k.nombre}`);
  const info = nodo('div');
  const pasos = nodo('ol', 'pasos suave');
  for (const p of k.pasos) pasos.append(nodo('li', RIESGO.has(p.tipo) ? 'peligroso' : '', `${NOMBRE[p.tipo] || p.tipo}: ${describir(p)}`));
  if (!k.pasos.length) pasos.append(nodo('li', '', 'Sin pasos'));
  info.append(nodo('strong', '', k.nombre), pasos);
  const b = nodo('button', 'mini', 'Aprobar');
  b.type = 'button';
  b.setAttribute('aria-label', `Aprobar ${k.nombre}`);
  b.addEventListener('click', e => { e.stopPropagation(); aprobarIds([k.id], 1); });
  li.addEventListener('click', e => {
    if (e.target === b) return;
    if (e.target !== caja) caja.checked = !caja.checked;
    caja.checked ? elegidas.add(k.id) : elegidas.delete(k.id);
    actualizarSeleccion();
  });
  li.append(caja, info, b);
  return li;
}

async function pintarPendientes(){
  let lista;
  try { lista = await api('/api/pc/pendientes'); } catch { return; }
  const nueva = JSON.stringify(lista);
  if (nueva === firma) return;
  firma = nueva;
  actuales = lista;
  $('caja-pendientes').hidden = lista.length === 0;
  $('n-pendientes').textContent = lista.length;
  document.title = lista.length ? `(${lista.length}) Compás en el PC` : 'Compás en el PC';

  const grupos = new Map();
  for (const k of lista) {
    if (!grupos.has(k.lista)) grupos.set(k.lista, []);
    grupos.get(k.lista).push(k);
  }
  const cont = $('pendientes');
  cont.replaceChildren();
  for (const [nombre, teclas] of grupos) {
    const det = nodo('details', 'grupo');
    det.open = !plegadas.has(nombre);
    det.addEventListener('toggle', () => { det.open ? plegadas.delete(nombre) : plegadas.add(nombre); });
    const sum = nodo('summary');
    const caja = nodo('input');
    caja.type = 'checkbox';
    caja.setAttribute('aria-label', `Seleccionar todas las de ${nombre}`);
    caja.addEventListener('click', e => {
      e.stopPropagation();
      for (const k of teclas) caja.checked ? elegidas.add(k.id) : elegidas.delete(k.id);
      actualizarSeleccion();
    });
    const riesgo = teclas.filter(k => k.pasos.some(p => RIESGO.has(p.tipo))).length;
    const ap = nodo('button', 'mini principal', `Aprobar lista (${teclas.length})`);
    ap.type = 'button';
    ap.addEventListener('click', e => {
      e.preventDefault();
      const aviso = riesgo ? `\n\n${riesgo} de ellas abren programas o scripts.` : '';
      if (!confirm(`¿Aprobar las ${teclas.length} teclas de «${nombre}»?${aviso}`)) return;
      aprobarIds(teclas.map(k => k.id), teclas.length);
    });
    sum.append(caja, nodo('span', 'nombre', nombre), nodo('span', 'suave', `${teclas.length} ${teclas.length === 1 ? 'tecla' : 'teclas'}`));
    if (riesgo) sum.append(nodo('span', 'etiqueta aviso', `${riesgo} con programas o scripts`));
    sum.append(ap);
    const ul = nodo('ul', 'teclas');
    for (const k of teclas) ul.append(pintarTecla(k));
    det.append(sum, ul);
    cont.append(det);
  }
  $('plegar').textContent = plegadas.size >= grupos.size ? 'Desplegar todo' : 'Plegar todo';
  actualizarSeleccion();
}

$('sel-todas').addEventListener('change', e => {
  for (const k of actuales) e.target.checked ? elegidas.add(k.id) : elegidas.delete(k.id);
  actualizarSeleccion();
});
$('aprobar-sel').addEventListener('click', () => {
  const ids = [...elegidas];
  const riesgo = actuales.filter(k => elegidas.has(k.id) && k.pasos.some(p => RIESGO.has(p.tipo))).length;
  if (riesgo && !confirm(`${riesgo} de las ${ids.length} teclas seleccionadas abren programas o scripts. ¿Aprobarlas?`)) return;
  aprobarIds(ids, ids.length);
});
$('plegar').addEventListener('click', () => {
  const grupos = [...$('pendientes').querySelectorAll('.grupo')];
  const abrir = grupos.every(g => !g.open);
  for (const g of grupos) g.open = abrir;
  $('plegar').textContent = abrir ? 'Plegar todo' : 'Desplegar todo';
});
$('aprobar-todas').addEventListener('click', async () => {
  if (!confirm(`¿Aprobar las ${actuales.length} teclas pendientes de todas las listas? Revisa antes lo que hace cada una.`)) return;
  try { await api('/api/pc/aprobar', { method:'POST', body:JSON.stringify({ ids:'todas' }) }); elegidas.clear(); firma = ''; pintarPendientes(); } catch (e) { fallo(e); }
});
// ---------- copias de seguridad ----------
const MOTIVO = { diaria:'Diaria', manual:'Manual', 'antes-de-restaurar':'Antes de restaurar', 'antes-de-actualizar':'Antes de actualizar' };
async function pintarCopias(){
  let r;
  try { r = await api('/api/pc/copias'); } catch { return; }
  $('carpeta-copias').textContent = r.carpeta ? `Carpeta: ${r.carpeta}` : '';
  const ul = $('copias');
  ul.replaceChildren();
  if (!r.copias.length) { const li = document.createElement('li'); li.textContent = 'Todavía no hay copias.'; ul.append(li); }
  for (const c of r.copias) {
    const li = document.createElement('li');
    const info = document.createElement('div');
    const t = document.createElement('strong');
    t.textContent = new Date(c.fecha).toLocaleString('es-ES', { dateStyle:'medium', timeStyle:'short' });
    const s = document.createElement('p');
    s.className = 'suave';
    s.textContent = `${MOTIVO[c.motivo] || c.motivo} · ${(c.bytes / 1024).toFixed(0)} KB`;
    info.append(t, s);
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = 'Restaurar';
    b.addEventListener('click', async () => {
      if (!confirm(`¿Restaurar la copia del ${t.textContent}? Las listas actuales se guardan antes en otra copia, por si acaso.`)) return;
      try { await api('/api/pc/copias/restaurar', { method:'POST', body:JSON.stringify({ nombre:c.nombre }) }); pintarCopias(); alert('Copia restaurada. Las tablets se actualizan solas.'); } catch (e) { fallo(e); }
    });
    li.append(info, b);
    ul.append(li);
  }
}
$('copia-ahora').addEventListener('click', async () => {
  try { await api('/api/pc/copias', { method:'POST', body:'{}' }); pintarCopias(); } catch (e) { fallo(e); }
});
pintarCopias();
setInterval(pintarCopias, 30000);

setInterval(pintarPendientes, 4000);
pintarPendientes();

setInterval(cuenta, 1000);
setInterval(refrescar, 3000);
refrescar();
