// Comunicación con el ayudante de AutoHotkey: un proceso que vive mientras Compás está abierto.
// Las órdenes son estructuradas (nombre + argumentos en hexadecimal); nunca se genera código AHK.
import { execFile, spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface Ayudante {
  /** Ejecuta una orden y devuelve su valor (o '' si no devuelve nada). Lanza ErrorAyudante si falla. */
  orden(nombre: string, args?: (string | number)[], esperaMs?: number): Promise<string>;
  cerrar(): void;
}

export class ErrorAyudante extends Error {
  readonly codigo: string;
  constructor(codigo: string) { super(codigo); this.codigo = codigo; }
}

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const RUTA_AHK = join(raiz, 'herramientas', 'autohotkey', 'AutoHotkey64.exe');
export const RUTA_SCRIPT = join(raiz, 'servidor', 'ayudante', 'compas.ahk');
export const RUTA_ELEGIR = join(raiz, 'servidor', 'ayudante', 'elegir.ahk');

export type TipoElegir = 'programa' | 'script';

/**
 * Abre el cuadro «Abrir» de Windows en su propio proceso (elegir.ahk) y devuelve la ruta ('' si se cancela).
 * Así el ayudante de las macros sigue atendiendo órdenes mientras el cuadro está abierto.
 */
export function elegirArchivo(tipo: TipoElegir, exe = RUTA_AHK, script = RUTA_ELEGIR): Promise<string> {
  if (tipo !== 'programa' && tipo !== 'script') return Promise.reject(new ErrorAyudante('tipo-no-valido'));
  if (!AyudanteAHK.disponible(exe)) return Promise.reject(new ErrorAyudante('sin-autohotkey'));
  return new Promise((ok, mal) => {
    execFile(exe, ['/ErrorStdOut', '/CP65001', script, tipo], { windowsHide: true, timeout: 10 * 60 * 1000, encoding: 'utf8' },
      (e, salida) => e ? mal(new ErrorAyudante('elegir-fallo')) : ok(salida.trim()));
  });
}

const hex = (v: string | number) => Buffer.from(String(v), 'utf8').toString('hex');

export class AyudanteAHK implements Ayudante {
  private proceso: ChildProcessWithoutNullStreams | null = null;
  private siguiente = 1;
  private resto = '';
  private readonly pendientes = new Map<string, { ok: (v: string) => void; mal: (e: Error) => void; t: NodeJS.Timeout }>();
  private readonly exe: string;
  private readonly script: string;

  constructor(exe = RUTA_AHK, script = RUTA_SCRIPT) { this.exe = exe; this.script = script; }

  static disponible(exe = RUTA_AHK): boolean { return process.platform === 'win32' && existsSync(exe); }

  private arrancar(): ChildProcessWithoutNullStreams {
    if (this.proceso) return this.proceso;
    if (!AyudanteAHK.disponible(this.exe)) throw new ErrorAyudante('sin-autohotkey');
    const p = spawn(this.exe, ['/ErrorStdOut', '/CP65001', this.script], { windowsHide: true, stdio: 'pipe' });
    p.stdout.setEncoding('utf8');
    p.stdout.on('data', (trozo: string) => this.leer(trozo));
    p.stderr.setEncoding('utf8');
    p.stderr.on('data', () => { /* errores de sintaxis del script: se notan porque las órdenes fallan */ });
    p.on('exit', () => {
      this.proceso = null;
      this.resto = '';
      for (const [, e] of this.pendientes) { clearTimeout(e.t); e.mal(new ErrorAyudante('ayudante-cerrado')); }
      this.pendientes.clear();
    });
    p.on('error', () => { /* se trata en exit */ });
    this.proceso = p;
    return p;
  }

  private leer(trozo: string) {
    this.resto += trozo;
    let i: number;
    while ((i = this.resto.indexOf('\n')) >= 0) {
      const linea = this.resto.slice(0, i).replace(/\r$/, '');
      this.resto = this.resto.slice(i + 1);
      const [id, estado, valor = ''] = linea.split('\t');
      const e = id ? this.pendientes.get(id) : undefined;
      if (!e) continue;
      this.pendientes.delete(id!);
      clearTimeout(e.t);
      if (estado === 'ok') e.ok(valor); else e.mal(new ErrorAyudante(valor || 'desconocido'));
    }
  }

  orden(nombre: string, args: (string | number)[] = [], esperaMs = 5000): Promise<string> {
    return new Promise((ok, mal) => {
      let p: ChildProcessWithoutNullStreams;
      try { p = this.arrancar(); } catch (e) { mal(e as Error); return; }
      const id = String(this.siguiente++);
      const t = setTimeout(() => { this.pendientes.delete(id); mal(new ErrorAyudante('sin-respuesta')); }, esperaMs);
      this.pendientes.set(id, { ok, mal, t });
      // La hora límite viaja con la orden: si llega tarde, el ayudante no la ejecuta (p. ej., un «Apagar» ya dado por fallido).
      p.stdin.write([id, Date.now() + esperaMs, nombre, ...args.map(hex)].join('\t') + '\n');
    });
  }

  cerrar(): void {
    this.proceso?.stdin.end();
    this.proceso?.kill();
    this.proceso = null;
  }
}
