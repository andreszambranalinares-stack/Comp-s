// Apps del menú Inicio (también las de la Microsoft Store) y navegadores registrados en Windows.
// Las leen dos scripts fijos de PowerShell sin argumentos de la tablet: la lista sale siempre del PC.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface AppInicio { id: string; nombre: string }
export interface Navegador { clave: string; nombre: string; exe: string }
export type ModoWeb = 'normal' | 'window' | 'private';

/** Lo que el resto de Compás necesita de la lista. En las pruebas se cambia por una falsa. */
export interface FuenteApps {
  /** null mientras no se ha leído nunca. */
  lista(): { apps: AppInicio[]; navegadores: Navegador[] } | null;
  /** Vuelve a leer (si la última lectura tiene más de 60 s, o siempre con forzar). */
  leer(forzar?: boolean): Promise<void>;
  /** Carpeta con los iconos de 64 px, o null si no hay. */
  carpetaIconos(): string | null;
  /** Lanza en segundo plano la extracción de los iconos que falten. */
  iconos(): void;
}

/** Opciones de cada navegador para abrir en ventana nueva o en privado. Uno que no esté aquí solo admite «Normal». */
const OPCIONES: Record<string, Partial<Record<ModoWeb, string>>> = {
  'chrome.exe': { window: '--new-window', private: '--incognito' },
  'brave.exe': { window: '--new-window', private: '--incognito' },
  'msedge.exe': { window: '--new-window', private: '--inprivate' },
  'firefox.exe': { window: '-new-window', private: '-private-window' },
  'opera.exe': { window: '--new-window', private: '--private' },
};

export function modosDe(exe: string): ModoWeb[] {
  const o = OPCIONES[basename(exe).toLowerCase()] ?? {};
  return ['normal', ...(Object.keys(o) as ModoWeb[])];
}

/** Argumentos para abrir una dirección en un navegador. La dirección va normalizada y siempre empieza por http. */
export function argumentosWeb(exe: string, modo: ModoWeb, url: string): string[] {
  const href = new URL(url).href;
  if (!/^https?:\/\//.test(href)) throw new Error('url-no-valida');
  const op = modo === 'normal' ? undefined : OPCIONES[basename(exe).toLowerCase()]?.[modo];
  return [...(op ? [op] : []), href];
}

export const hashApp = (id: string) => createHash('sha1').update(id, 'utf8').digest('hex');

/** Texto de un id de app: sin caracteres de control, comas ni comillas, hasta 300. */
export const ID_APP = /^[^\x00-\x1f,"]{1,300}$/;

const aqui = dirname(fileURLToPath(import.meta.url));
const LISTAR = join(aqui, '..', 'ayudante', 'apps-inicio.ps1');
const ICONOS = join(aqui, '..', 'ayudante', 'apps-iconos.ps1');
const POWERSHELL = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');

function ps(script: string, args: string[], ms: number): Promise<string> {
  return new Promise((ok, mal) => {
    execFile(POWERSHELL, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', script, ...args],
      { timeout: ms, windowsHide: true, encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 }, (e, salida) => (e ? mal(e) : ok(salida)));
  });
}

export class AppsWindows implements FuenteApps {
  private datos: { apps: AppInicio[]; navegadores: Navegador[] } | null = null;
  private hora = 0;
  private leyendo: Promise<void> | null = null;
  private extrayendo = false;
  private readonly carpeta: string;

  constructor(carpetaDatos: string) { this.carpeta = join(carpetaDatos, 'apps'); }

  lista() { return this.datos; }

  leer(forzar = false): Promise<void> {
    if (process.platform !== 'win32') return Promise.resolve();
    if (!forzar && this.datos && Date.now() - this.hora < 60_000) return Promise.resolve();
    this.leyendo ??= ps(LISTAR, [], 15_000).then(salida => {
      const j = JSON.parse(salida.replace(/^\uFEFF/, '')) as { apps?: AppInicio[] | AppInicio; navegadores?: Navegador[] | Navegador };
      // ConvertTo-Json convierte una lista de un solo elemento en un objeto.
      const lista = <T>(v: T[] | T | undefined): T[] => (v == null ? [] : Array.isArray(v) ? v : [v]);
      this.datos = {
        apps: lista(j.apps).filter(a => typeof a.id === 'string' && ID_APP.test(a.id) && typeof a.nombre === 'string'),
        navegadores: lista(j.navegadores).filter(n => typeof n.clave === 'string' && typeof n.exe === 'string'),
      };
      this.hora = Date.now();
    }).catch(() => { /* se reintenta en la siguiente petición */ }).finally(() => { this.leyendo = null; });
    return this.leyendo;
  }

  carpetaIconos() { return existsSync(this.carpeta) ? this.carpeta : null; }

  iconos(): void {
    if (this.extrayendo || process.platform !== 'win32') return;
    this.extrayendo = true;
    try { mkdirSync(this.carpeta, { recursive: true }); } catch { /* el script la crea */ }
    ps(ICONOS, ['-Carpeta', this.carpeta], 120_000).catch(() => {}).finally(() => { this.extrayendo = false; });
  }
}
