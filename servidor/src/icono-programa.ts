// Icono de un programa del PC (.exe, acceso directo, documento…) con servidor/ayudante/icono-programa.ps1.
// La ruta va como argumento de PowerShell: nunca se junta con código. Máximo 10 s.
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Una ruta de archivo o una app del menú Inicio (por su id). */
export type IconoPrograma = (origen: string | { app: string }) => Promise<{ png: Buffer; pequeno: boolean }>;

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), '..', 'ayudante', 'icono-programa.ps1');
const POWERSHELL = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');

export const iconoDePrograma: IconoPrograma = async origen => {
  if (process.platform !== 'win32') throw new Error('solo-windows');
  const carpeta = await mkdtemp(join(tmpdir(), 'compas-icono-'));
  const salida = join(carpeta, 'icono.png');
  try {
    const lado = await new Promise<string>((ok, mal) => {
      execFile(POWERSHELL, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', SCRIPT, ...(typeof origen === 'string' ? ['-Ruta', origen] : ['-App', origen.app]), '-Salida', salida],
        { timeout: 10_000, windowsHide: true }, (e, stdout) => (e ? mal(e) : ok(String(stdout).trim())));
    });
    return { png: await readFile(salida), pequeno: lado !== '256' };
  } finally {
    await rm(carpeta, { recursive: true, force: true });
  }
};
