// Rutas y ajustes del servidor. Nada aquí lo edita el usuario a mano:
// el puerto elegido se guarda en ajustes.json la primera vez que arranca.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { networkInterfaces, hostname } from 'node:os';
import { join, resolve } from 'node:path';

// La versión sale de package.json (también va en el paquete instalable) para no tener dos copias que se desincronicen.
export const VERSION: string = (JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as { version: string }).version;
export const PUERTO_INICIAL = 8443;

export function carpetaDatos(): string {
  // «--datos <carpeta>» tiene prioridad. npm run inicio usa datos-dev/ dentro del repo: las apps
  // empaquetadas de Windows (como Claude) redirigen en silencio lo que se escribe en AppData.
  const i = process.argv.indexOf('--datos');
  if (i > 0 && process.argv[i + 1]) return resolve(process.argv[i + 1]!);
  const propia = process.env.COMPAS_DATOS;
  if (propia) return propia;
  const base = process.env.LOCALAPPDATA ?? join(process.env.HOME ?? '.', '.local', 'share');
  return join(base, 'Compás');
}

export function asegurarCarpeta(ruta: string): string {
  if (!existsSync(ruta)) mkdirSync(ruta, { recursive: true });
  return ruta;
}

interface Ajustes { puerto?: number; puertoManual?: number }

export function leerAjustes(datos: string): Ajustes {
  const ruta = join(datos, 'ajustes.json');
  if (!existsSync(ruta)) return {};
  try { return JSON.parse(readFileSync(ruta, 'utf8')) as Ajustes; } catch { return {}; }
}

export function guardarAjustes(datos: string, ajustes: Ajustes): void {
  writeFileSync(join(datos, 'ajustes.json'), JSON.stringify(ajustes, null, 2));
}

/** Direcciones IPv4 de la red local (sin la de bucle ni las de enlace local). */
export function ipsLocales(): string[] {
  const ips: string[] = [];
  for (const lista of Object.values(networkInterfaces())) {
    for (const i of lista ?? []) {
      if (i.family === 'IPv4' && !i.internal && !i.address.startsWith('169.254.')) ips.push(i.address);
    }
  }
  return ips;
}

/** Nombres con los que se puede llegar a este PC; sirven para el certificado y para comprobar Host. */
export function nombresDelPC(): { ips: string[]; dns: string[] } {
  return { ips: ['127.0.0.1', ...ipsLocales()], dns: ['localhost', hostname().toLowerCase()] };
}
