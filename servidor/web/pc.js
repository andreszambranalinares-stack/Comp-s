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
  web:'Abrir web', wait:'Esperar', waitwin:'Esperar ventana', window:'Ventana', repeat:'Repetir', program:'Abrir programa', script:'Ejecutar script' };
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
async function pintarPendientes(){
  let lista;
  try { lista = await api('/api/pc/pendientes'); } catch { return; }
  $('caja-pendientes').hidden = lista.length === 0;
  const ul = $('pendientes');
  ul.replaceChildren();
  for (const k of lista) {
    const li = document.createElement('li');
    const info = document.createElement('div');
    const t = document.createElement('strong');
    t.textContent = `${k.lista} › ${k.nombre}`;
    const pasos = document.createElement('ol');
    pasos.className = 'pasos suave';
    for (const p of k.pasos) {
      const x = document.createElement('li');
      x.textContent = `${NOMBRE[p.tipo] || p.tipo}: ${describir(p)}`;
      if (p.tipo === 'program' || p.tipo === 'script') x.className = 'peligroso';
      pasos.append(x);
    }
    info.append(t, pasos);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'principal'; b.textContent = 'Aprobar';
    b.setAttribute('aria-label', `Aprobar ${k.nombre}`);
    b.addEventListener('click', async () => { try { await api('/api/pc/aprobar', { method:'POST', body:JSON.stringify({ ids:[k.id] }) }); pintarPendientes(); } catch (e) { fallo(e); } });
    li.append(info, b);
    ul.append(li);
  }
}
$('aprobar-todas').addEventListener('click', async () => {
  if (!confirm('¿Aprobar todas las teclas importadas? Revisa antes lo que hace cada una.')) return;
  try { await api('/api/pc/aprobar', { method:'POST', body:JSON.stringify({ ids:'todas' }) }); pintarPendientes(); } catch (e) { fallo(e); }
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
