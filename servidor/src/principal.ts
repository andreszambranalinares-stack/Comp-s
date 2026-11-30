// Punto de entrada: prepara datos y certificados, arranca las dos apps y muestra cómo emparejar.
import { join } from 'node:path';
import type { FastifyInstance } from 'fastify';
import type { WebSocket } from 'ws';
import { AppsWindows } from './apps.ts';
import { asegurarCarpeta, carpetaDatos, leerAjustes, nombresDelPC, PUERTO_INICIAL, VERSION } from './config.ts';
import { prepararCertificados } from './certificado.ts';
import { Datos } from './datos.ts';
import { Emparejamiento } from './emparejamiento.ts';
import { crearApp, type OpcionesApp } from './app.ts';
import { AyudanteAHK } from './ayudante.ts';
import { Copias } from './copias.ts';
import { Motor } from './motor.ts';
import { lanzadorWindows } from './lanzador.ts';
import { SensoresWindows } from './sensores.ts';
import { writeFileSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';

const datosDir = asegurarCarpeta(carpetaDatos());

// «--solo-copia <motivo>»: hace una copia de la base de datos y sale (lo usa el instalador antes de actualizar).
const iCopia = process.argv.indexOf('--solo-copia');
if (iCopia > 0) {
  const { existsSync } = await import('node:fs');
  if (existsSync(join(datosDir, 'compas.db'))) {
    const d = new Datos(join(datosDir, 'compas.db'));
    const c = new Copias(d, datosDir).hacer((process.argv[iCopia + 1] ?? 'manual') as 'antes-de-actualizar');
    d.cerrar();
    console.log(`Copia hecha: ${c.nombre}`);
  } else console.log('No hay datos que copiar.');
  process.exit(0);
}

const ajustes = leerAjustes(datosDir);

// Una sola instancia: si ya hay un Compás respondiendo, no se arranca otro en puertos distintos.
async function yaAbierto(puerto: number): Promise<boolean> {
  try {
    const r = await fetch(`http://127.0.0.1:${puerto}/api/pc/estado`, { signal: AbortSignal.timeout(1500) });
    return r.ok && typeof (await r.json()).version === 'string';
  } catch { return false; }
}
// El puerto es siempre 8443 salvo que se elija otro a mano (ajustes.puertoManual). Si está ocupado se usa
// otro solo durante esta sesión: guardarlo cambiaría la dirección de la tablet para siempre (y su emparejamiento).
const puertoPreferido = ajustes.puertoManual ?? PUERTO_INICIAL;
const puertoGuardado = puertoPreferido;
if (await yaAbierto(puertoGuardado + 1)) {
  console.log(`
  Compás ya está abierto. Ventana del PC: http://localhost:${puertoGuardado + 1}
  Ciérralo antes de abrir otro.
`);
  process.exit(0);
}
const { ips, dns } = nombresDelPC();
const certs = prepararCertificados(datosDir, ips, dns);
const datos = new Datos(join(datosDir, 'compas.db'));
const emparejamiento = new Emparejamiento();
const copias = new Copias(datos, datosDir);

// Base dañada: no se pisa nada; se avisa y se puede restaurar una copia desde la ventana del PC.
const salud = (datos.db.prepare('PRAGMA quick_check').get() as { quick_check: string }).quick_check;
if (salud !== 'ok') console.log('\n  AVISO: la base de datos parece dañada. Abre la ventana del PC y restaura una copia.\n');
else {
  try { copias.diariaSiFalta(); } catch { console.log('  Aviso: no se pudo hacer la copia diaria (¿disco lleno?).'); }
}
setInterval(() => { try { copias.diariaSiFalta(); } catch { /* se reintenta en una hora */ } }, 60 * 60 * 1000).unref();
const sockets = new Map<string, Set<WebSocket>>();
const vistos = new Set<string>();

/** Escucha en el primer puerto libre a partir de `desde`. */
async function escuchar(app: FastifyInstance, host: string, desde: number): Promise<number> {
  for (let p = desde; p < desde + 20; p++) {
    try { await app.listen({ host, port: p }); return p; }
    catch (e) { if ((e as NodeJS.ErrnoException).code !== 'EADDRINUSE') throw e; }
  }
  throw new Error(`No hay ningún puerto libre entre ${desde} y ${desde + 19}`);
}

let puertoTablet = puertoPreferido;
let puertoPC = puertoTablet + 1;

const ayudante = new AyudanteAHK();
// La web se abre con el navegador predeterminado. La dirección va como argumento, sin pasar por una shell.
// Con navegador elegido: su .exe con las opciones y la dirección normalizada, también sin shell.
const abrirWeb = (url: string, con?: { exe: string; args: string[] }) => {
  const p = con ? spawn(con.exe, con.args, { detached: true, stdio: 'ignore' }) : spawn('explorer.exe', [url], { detached: true, stdio: 'ignore', windowsHide: true });
  p.on('error', () => { /* el motor ya dio el paso por bueno; el navegador no arrancó */ });
  p.unref();
};
// Apps del menú Inicio: se leen al arrancar, en segundo plano, y sus iconos después.
const apps = new AppsWindows(datosDir);
void apps.leer().then(() => apps.iconos());

const motor = new Motor({
  ayudante, abrirWeb, apps, lanzar: lanzadorWindows,
  enviar: (dispositivo, m) => {
    const texto = JSON.stringify(m);
    for (const s of sockets.get(dispositivo) ?? []) if (s.readyState === s.OPEN) s.send(texto);
  },
  registro: (msg, datosReg) => console.log(JSON.stringify({ msg, ...datosReg })),
});

// Datos en vivo de los widgets: una sola fuente para las dos apps, como el motor.
const sensores = new SensoresWindows();

const comun: Omit<OpcionesApp, 'hosts'> = {
  datos, emparejamiento, sockets, registro: true, ayudante, abrirWeb, copias, motor, apps, sensores,
  ventanaPC: () => `http://localhost:${puertoPC}`,
  autoridad: { pem: certs.autoridad, huella: certs.huella },
  direcciones: () => nombresDelPC().ips.filter(ip => ip !== '127.0.0.1').map(ip => `https://${ip}:${puertoTablet}`),
};

const tablet = await crearApp({ ...comun, hosts: () => [...ips, ...dns].map(h => `${h}:${puertoTablet}`) },
  { tipo: 'tablet', https: { key: certs.clave, cert: certs.certificado } });
puertoTablet = await escuchar(tablet, '0.0.0.0', puertoTablet);
// Si la tablet llega pero rechaza el certificado, al menos se ve aquí.
tablet.server.on('tlsClientError', (e: Error & { code?: string }, socket: { remoteAddress?: string }) => {
  if (socket.remoteAddress && socket.remoteAddress !== '127.0.0.1') console.log(`  Aviso: ${socket.remoteAddress} llegó pero falló la conexión segura (${e.code ?? e.message}).`);
});
tablet.server.on('secureConnection', (socket: { remoteAddress?: string }) => {
  if (socket.remoteAddress && !socket.remoteAddress.endsWith('127.0.0.1') && !vistos.has(socket.remoteAddress)) {
    vistos.add(socket.remoteAddress);
    console.log(`  Conexión segura desde ${socket.remoteAddress}.`);
  }
});
if (puertoTablet !== puertoPreferido) {
  console.log(`
  Aviso: el puerto ${puertoPreferido} está ocupado. Compás usa el ${puertoTablet} solo por ahora; la tablet no conectará hasta que se libere y reinicies Compás.
`);
}

const pc = await crearApp({ ...comun, hosts: () => [`localhost:${puertoPC}`, `127.0.0.1:${puertoPC}`] }, { tipo: 'pc' });
puertoPC = await escuchar(pc, '127.0.0.1', puertoTablet + 1);

const dias = Math.round((certs.caduca.getTime() - Date.now()) / 86_400_000);
console.log(`
  Compás ${VERSION}

  Ventana del PC:   http://localhost:${puertoPC}   (solo en este PC)
  Desde la tablet:  ${comun.direcciones().filter(d => d.includes('192.168.') || d.includes('://10.')).join('  ') || comun.direcciones().join('  ') || '(no se detecta ninguna red local)'}
                    En la tablet no sirve «localhost»: usa esta dirección.

  Certificado para instalar en la tablet:
    ${certs.rutaAutoridad}
    Huella SHA-256: ${certs.huella}
  ${certs.regenerado ? 'Certificado del servidor renovado. ' : ''}Caduca en ${dias} días.

  Datos en ${datosDir}
  ${AyudanteAHK.disponible() ? 'Motor de macros listo (AutoHotkey).' : 'Aviso: falta AutoHotkey. Ejecuta «npm run preparar» para que las macros funcionen.'}
`);

// El icono de la bandeja lee este archivo para saber dónde está la ventana del PC.
const rutaMarcha = join(datosDir, 'en-marcha.json');
writeFileSync(rutaMarcha, JSON.stringify({ pid: process.pid, puertoPC, puertoTablet, version: VERSION }));

const cerrar = async () => {
  try { rmSync(rutaMarcha, { force: true }); } catch { /* da igual */ }
  ayudante.cerrar(); sensores.parar(); await tablet.close(); await pc.close(); datos.cerrar(); process.exit(0);
};
process.on('SIGINT', cerrar);
process.on('SIGBREAK', cerrar);
process.on('SIGTERM', cerrar);
