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

setInterval(cuenta, 1000);
setInterval(refrescar, 3000);
refrescar();
