// Panel de la tablet (fase 1): emparejar, mantener la conexión y la pantalla encendida.
const $ = id => document.getElementById(id);
const vistas = ['v-cargando', 'v-emparejar', 'v-listo', 'v-error'];
const CABECERAS = { 'Content-Type': 'application/json', 'X-Compas': '1' };

function mostrar(id) { for (const v of vistas) $(v).hidden = v !== id; }

function estado(tipo, texto) {
  const e = $('estado');
  e.className = `estado pastilla ${tipo}`;
  e.textContent = texto;
}

const vibrar = () => { try { navigator.vibrate?.(10); } catch { /* sin vibración */ } };
document.addEventListener('pointerdown', e => { if (e.target.closest('button')) vibrar(); });

// ---------- conexión ----------
let espera = 1;          // segundos hasta el próximo intento: 1, 2, 4, 8, 15, 15…
let temporizador = null;
let ws = null;
let fallos = 0;

function reintentarLuego(fn) {
  clearTimeout(temporizador);
  estado('aviso', `Sin conexión con el PC. Reintentando en ${espera} s`);
  temporizador = setTimeout(fn, espera * 1000);
  espera = Math.min(espera * 2, 15);
}

async function arrancar() {
  clearTimeout(temporizador);
  estado('aviso', 'Conectando');
  let r;
  try {
    r = await fetch('/api/estado', { cache: 'no-store' }).then(x => x.json());
  } catch {
    fallos++;
    if (fallos >= 3) mostrar('v-error');
    return reintentarLuego(arrancar);
  }
  fallos = 0;
  $('huella').textContent = r.huella;
  if (!r.emparejado) {
    estado('aviso', 'Sin emparejar');
    mostrar('v-emparejar');
    $('codigo').focus({ preventScroll: true });
    return;
  }
  // Emparejada: el panel de verdad está en /panel.html.
  location.replace('/panel.html');
  return;
  $('texto-listo').textContent = `Esta tablet está emparejada como «${r.dispositivo.nombre}».`;
  mostrar('v-listo');
  conectar();
}

function conectar() {
  ws?.close();
  ws = new WebSocket(`wss://${location.host}/ws`);
  ws.onopen = () => ws.send(JSON.stringify({ type: 'hello', version: '0.1.0' }));
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.type === 'snapshot') { espera = 1; estado('ok', 'Conectado'); mostrar('v-listo'); }
  };
  ws.onclose = ev => {
    ws = null;
    if (ev.code === 4401) { estado('error', 'Emparejamiento retirado'); return arrancar(); }
    reintentarLuego(arrancar);
  };
}

$('reintentar').addEventListener('click', () => { espera = 1; mostrar('v-cargando'); arrancar(); });
addEventListener('online', () => { espera = 1; if (!ws) arrancar(); });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') { pedirPantalla(); if (!ws) { espera = 1; arrancar(); } }
});

// ---------- emparejar ----------
const campo = $('codigo');
const casillas = [...$('casillas').children];

function pintarCasillas() {
  const v = campo.value;
  casillas.forEach((c, i) => {
    c.textContent = v[i] ?? '';
    c.classList.toggle('actual', document.activeElement === campo && i === Math.min(v.length, 5));
  });
  $('enviar').disabled = v.length !== 6;
}
campo.addEventListener('input', () => {
  campo.value = campo.value.replace(/\D/g, '').slice(0, 6);
  campo.removeAttribute('aria-invalid');
  $('error').hidden = true;
  pintarCasillas();
  if (campo.value.length === 6) $('v-emparejar').requestSubmit();
});
campo.addEventListener('focus', pintarCasillas);
campo.addEventListener('blur', pintarCasillas);
$('casillas').addEventListener('click', () => campo.focus());

let enviando = false;
$('v-emparejar').addEventListener('submit', async e => {
  e.preventDefault();
  if (enviando || campo.value.length !== 6) return;
  enviando = true;
  $('enviar').disabled = true;
  $('enviar').textContent = 'Emparejando…';
  try {
    const res = await fetch('/api/emparejar', {
      method: 'POST', headers: CABECERAS,
      body: JSON.stringify({ codigo: campo.value, nombre: $('nombre').value.trim() || 'Tablet' }),
    });
    const r = await res.json();
    if (!res.ok) {
      campo.value = '';
      campo.setAttribute('aria-invalid', 'true');
      $('error').textContent = r.error;
      $('error').hidden = false;
      pintarCasillas();
      campo.focus();
      return;
    }
    vibrar();
    arrancar();
  } catch {
    $('error').textContent = 'No se pudo hablar con el PC. Comprueba la WiFi y vuelve a intentarlo.';
    $('error').hidden = false;
  } finally {
    enviando = false;
    $('enviar').textContent = 'Emparejar';
    pintarCasillas();
  }
});

$('olvidar').addEventListener('click', async () => {
  if (!confirm('¿Olvidar esta tablet? Tendrás que volver a emparejarla con un código nuevo.')) return;
  try { await fetch('/api/salir', { method: 'POST', headers: CABECERAS, body: '{}' }); } catch { /* se reintenta al arrancar */ }
  ws?.close();
  arrancar();
});

// ---------- pantalla encendida ----------
let bloqueo = null;
async function pedirPantalla() {
  if (!('wakeLock' in navigator)) { $('aviso-pantalla').hidden = false; return; }
  try {
    bloqueo = await navigator.wakeLock.request('screen');
    bloqueo.addEventListener('release', () => { bloqueo = null; });
    $('aviso-pantalla').hidden = true;
  } catch {
    // Brave y Chrome lo niegan si la pestaña no está visible; se vuelve a pedir al volver.
  }
}

pedirPantalla();
arrancar();
