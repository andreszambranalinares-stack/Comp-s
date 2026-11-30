// Datos en vivo del PC para los widgets (ficha 14): CPU, memoria, gráfica NVIDIA y lo que suena.
// La gráfica y la música vienen de procesos que siguen vivos y escriben una línea cada vez: lanzar
// un proceso cada 2 s gasta demasiada CPU. leer() nunca espera a esos procesos: da lo último que dijeron.
import { spawn, type ChildProcess } from 'node:child_process';
import { cpus, freemem, totalmem, type CpuInfo } from 'node:os';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import type { FuenteSensores, Lecturas, LecturaGpu, LecturaMusica, TipoSensor } from './sensores-tipos.ts';

const aqui = dirname(fileURLToPath(import.meta.url));
const MUSICA = join(aqui, '..', 'ayudante', 'musica.ps1');
const POWERSHELL = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
const CONSULTA_GPU = '--query-gpu=name,utilization.gpu,temperature.gpu,memory.used,memory.total';
const MAX_PORTADA = 60 * 1024;

const entero = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

/** «NVIDIA GeForce RTX 3060 Ti, 0, 43, 1086, 8192» → lectura. null si la línea no se entiende. */
export function parsearNvidiaSmi(texto: string): LecturaGpu {
  const linea = texto.split(/\r?\n/).find(l => l.trim());
  if (!linea) return null;
  const partes = linea.split(',').map(p => p.trim());
  if (partes.length !== 5 || !partes[0]) return null;
  const [uso, temp, memUsadaMB, memTotalMB] = partes.slice(1).map(Number);
  if (![uso, temp, memUsadaMB, memTotalMB].every(Number.isFinite)) return null;
  return { nombre: partes[0].slice(0, 80), uso: entero(uso), temp: Math.round(temp), memUsadaMB: Math.round(memUsadaMB), memTotalMB: Math.round(memTotalMB) };
}

/** Porcentaje de CPU ocupada entre dos lecturas de os.cpus(). 0 si no se puede calcular. */
export function usoCpu(antes: CpuInfo[], despues: CpuInfo[]): number {
  let ocupado = 0, total = 0;
  for (let i = 0; i < Math.min(antes.length, despues.length); i++) {
    const a = antes[i].times, d = despues[i].times;
    const ta = a.user + a.nice + a.sys + a.irq + a.idle, td = d.user + d.nice + d.sys + d.irq + d.idle;
    total += td - ta;
    ocupado += (td - ta) - (d.idle - a.idle);
  }
  return total > 0 ? entero((ocupado / total) * 100) : 0;
}

const NOMBRES: [RegExp, string][] = [
  [/spotify/i, 'Spotify'], [/brave/i, 'Brave'], [/chrome/i, 'Chrome'], [/msedge|microsoftedge/i, 'Edge'],
  [/opera/i, 'Opera'], [/firefox/i, 'Firefox'], [/vlc/i, 'VLC'], [/zunemusic|zunevideo/i, 'Reproductor multimedia'],
];
/** AppUserModelId de Windows → nombre legible: «SpotifyAB.SpotifyMusic_zpdnekdrzrea0!Spotify» → «Spotify». */
export function nombreApp(aumid: string): string {
  for (const [re, nombre] of NOMBRES) if (re.test(aumid)) return nombre;
  const corto = (aumid.split('!')[0].split(/[\\/]/).pop() ?? '').replace(/\.exe$/i, '').trim();
  return (corto || 'Otra app').slice(0, 40);
}

const corto = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 120) : '');
/** Una línea de musica.ps1 → lectura. null si no suena nada; undefined si la línea no vale. */
export function parsearLineaMusica(linea: string): LecturaMusica | undefined {
  let o: unknown;
  try { o = JSON.parse(linea); } catch { return undefined; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return undefined;
  const r = o as Record<string, unknown>;
  if (r.nada === true) return null;
  if ((r.estado !== 'sonando' && r.estado !== 'pausa') || typeof r.app !== 'string' || typeof r.titulo !== 'string') return undefined;
  const m: NonNullable<LecturaMusica> = { app: nombreApp(r.app), titulo: corto(r.titulo), artista: corto(r.artista), estado: r.estado };
  if ('portada' in r) {
    const p = r.portada;
    m.portada = typeof p === 'string' && p.length <= MAX_PORTADA && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(p) ? p : null;
  }
  return m;
}

/** Un proceso que escribe líneas. Se lanza al pedirlo y, si muere, no se relanza hasta pasada la espera. */
class ProcesoVivo {
  private p: ChildProcess | null = null;
  private muerto = 0;
  private readonly exe: string;
  private readonly args: string[];
  private readonly espera: number;
  private readonly alLinea: (l: string) => void;
  private readonly alMorir: () => void;
  constructor(exe: string, args: string[], espera: number, alLinea: (l: string) => void, alMorir: () => void) {
    this.exe = exe; this.args = args; this.espera = espera; this.alLinea = alLinea; this.alMorir = alMorir;
  }
  asegurar() {
    if (this.p || Date.now() - this.muerto < this.espera) return;
    const p = spawn(this.exe, this.args, { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
    this.p = p;
    const fin = () => {
      if (this.p !== p) return;
      this.p = null; this.muerto = Date.now(); this.alMorir();
    };
    p.on('error', fin);
    p.on('exit', fin);
    createInterface({ input: p.stdout! }).on('line', l => { if (this.p === p) this.alLinea(l); });
  }
  parar() {
    const p = this.p;
    if (!p) return;
    this.p = null;
    this.alMorir();
    try { p.kill(); } catch { /* ya no estaba */ }
  }
}

export class SensoresWindows implements FuenteSensores {
  private cpuAntes: CpuInfo[] | null = null;
  private gpu: LecturaGpu = null;
  private musica: LecturaMusica = null;
  private portada: string | null = null;
  private readonly procGpu: ProcesoVivo;
  private readonly procMusica: ProcesoVivo;

  constructor() {
    // nvidia-smi con -lms repite la consulta él solo: un proceso para toda la sesión.
    this.procGpu = new ProcesoVivo('nvidia-smi.exe', [CONSULTA_GPU, '--format=csv,noheader,nounits', '-lms', '2000'], 60_000,
      l => { this.gpu = parsearNvidiaSmi(l); }, () => { this.gpu = null; });
    this.procMusica = new ProcesoVivo(POWERSHELL, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', MUSICA], 10_000,
      l => {
        const m = parsearLineaMusica(l);
        if (m === undefined) return;
        if (m && m.portada !== undefined) { this.portada = m.portada; }
        if (!m) { this.portada = null; }
        this.musica = m;
      },
      () => { this.musica = null; this.portada = null; });
  }

  async leer(tipos: ReadonlySet<TipoSensor>): Promise<Lecturas> {
    const r: Lecturas = {};
    if (tipos.has('cpu')) {
      if (!this.cpuAntes) { this.cpuAntes = cpus(); await new Promise(ok => setTimeout(ok, 250)); }
      const ahora = cpus();
      r.cpu = { uso: usoCpu(this.cpuAntes, ahora) };
      this.cpuAntes = ahora;
    }
    if (tipos.has('ram')) {
      const total = totalmem(), usada = total - freemem(), gb = (n: number) => Math.round(n / 1024 ** 3 * 10) / 10;
      r.ram = { uso: entero(usada / total * 100), usadaGB: gb(usada), totalGB: gb(total) };
    }
    if (tipos.has('gpu')) { this.procGpu.asegurar(); r.gpu = this.gpu; } else this.procGpu.parar();
    if (tipos.has('musica')) {
      this.procMusica.asegurar();
      // La portada siempre va: quien reparte decide si cada tablet ya la tiene.
      r.musica = this.musica ? { ...this.musica, portada: this.portada } : null;
    } else this.procMusica.parar();
    return r;
  }

  parar() { this.procGpu.parar(); this.procMusica.parar(); this.cpuAntes = null; }
}
