// Abrir programas, archivos o carpetas y ejecutar scripts (pasos que solo se crean en el PC).
// Nunca se pasa nada por una shell: la ruta y los argumentos van como lista a spawn.
import { spawn } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { dirname, extname } from 'node:path';
import { RUTA_AHK } from './ayudante.ts';

export interface Lanzador {
  /** Abre un programa con argumentos, o un archivo o carpeta con su programa predeterminado. No espera. */
  programa(ruta: string, args: string): Promise<void>;
  /** Ejecuta un script y espera a que termine. Devuelve su código de salida. Se corta con la señal. */
  script(lenguaje: 'PowerShell' | 'AutoHotkey', ruta: string, senal: AbortSignal): Promise<number>;
}

export class ErrorLanzador extends Error {
  readonly codigo: string;
  constructor(codigo: string) { super(codigo); this.codigo = codigo; }
}

/** Separa argumentos como Windows: espacios, y comillas para agrupar ("C:\Mis cosas" -n). */
export function separarArgumentos(texto: string): string[] {
  const out: string[] = [];
  let actual = '', entre = false, hay = false;
  for (const c of texto) {
    if (c === '"') { entre = !entre; hay = true; continue; }
    if (!entre && /\s/.test(c)) { if (hay || actual) out.push(actual); actual = ''; hay = false; continue; }
    actual += c; hay = true;
  }
  if (hay || actual) out.push(actual);
  return out;
}

const EJECUTABLES = new Set(['.exe', '.com']);

export const lanzadorWindows: Lanzador = {
  async programa(ruta, args) {
    if (!existsSync(ruta)) throw new ErrorLanzador('no-existe');
    const esCarpeta = statSync(ruta).isDirectory();
    const hijo = !esCarpeta && EJECUTABLES.has(extname(ruta).toLowerCase())
      ? spawn(ruta, separarArgumentos(args), { cwd: dirname(ruta), detached: true, stdio: 'ignore' })
      // Documentos, accesos directos, .bat y carpetas: los abre Windows con su programa predeterminado.
      : spawn('explorer.exe', [ruta], { detached: true, stdio: 'ignore' });
    await new Promise<void>((ok, mal) => {
      hijo.once('spawn', () => ok());
      hijo.once('error', () => mal(new ErrorLanzador('no-arranca')));
    });
    hijo.unref();
  },

  script(lenguaje, ruta, senal) {
    if (!existsSync(ruta)) return Promise.reject(new ErrorLanzador('no-existe'));
    const [exe, args] = lenguaje === 'PowerShell'
      ? ['powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ruta]]
      : [RUTA_AHK, [ruta]];
    return new Promise((ok, mal) => {
      const hijo = spawn(exe, args as string[], { cwd: dirname(ruta), windowsHide: true, stdio: 'ignore', signal: senal });
      hijo.once('error', e => mal(new ErrorLanzador((e as NodeJS.ErrnoException).name === 'AbortError' ? 'parado' : 'no-arranca')));
      hijo.once('exit', codigo => ok(codigo ?? 1));
    });
  },
};
