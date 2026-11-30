// Contrato de los widgets (ficha 14). Lo comparten sensores.ts (quien lee), app.ts (quien reparte) y las pruebas.
// No cambies estos tipos sin cambiar la ficha: los tres programadores trabajan contra ellos.

/** Lo que puede mostrar una tecla widget. «hora» la calcula la tablet y nunca se pide al PC. */
export const TIPOS_WIDGET = ['hora', 'cpu', 'ram', 'gpu', 'musica'] as const;
export type TipoWidget = typeof TIPOS_WIDGET[number];
/** Lo que sí se pide al PC. */
export type TipoSensor = Exclude<TipoWidget, 'hora'>;
export const TIPOS_SENSOR: readonly TipoSensor[] = ['cpu', 'ram', 'gpu', 'musica'];

export interface LecturaCpu { uso: number }                                   // 0-100, entero
export interface LecturaRam { uso: number; usadaGB: number; totalGB: number } // uso 0-100 entero; GB con 1 decimal
/** null si el PC no tiene gráfica NVIDIA o nvidia-smi falla. */
export type LecturaGpu = { nombre: string; uso: number; temp: number; memUsadaMB: number; memTotalMB: number } | null;
/**
 * null si no hay nada reproduciéndose ni en pausa.
 * portada: data URL JPEG/PNG de 60 KB como mucho, o null. Solo se envía cuando cambia la canción; si no, se omite la clave.
 */
export type LecturaMusica = {
  app: string;          // nombre legible: «Spotify», «Brave», «Chrome»… (no el AppUserModelId entero)
  titulo: string;       // como mucho 120 caracteres
  artista: string;      // puede ser '' (Netflix suele no darlo); como mucho 120 caracteres
  estado: 'sonando' | 'pausa';
  portada?: string | null;
} | null;

export interface Lecturas { cpu?: LecturaCpu; ram?: LecturaRam; gpu?: LecturaGpu; musica?: LecturaMusica }

/**
 * Quien lee los datos del PC. La real (SensoresWindows en sensores.ts) usa os, nvidia-smi y un PowerShell para la música.
 * En pruebas se usa una falsa. Nunca lanza: si algo falla, devuelve null en ese tipo.
 */
export interface FuenteSensores {
  /** Lee solo los tipos pedidos. Debe tardar menos de 1,5 s. */
  leer(tipos: ReadonlySet<TipoSensor>): Promise<Lecturas>;
  /** Libera procesos (el PowerShell de música) cuando nadie mira ningún widget. */
  parar(): void;
}

/** Cada cuánto se reparten datos mientras alguna tablet tiene un widget visible. */
export const INTERVALO_SENSORES_MS = 2000;
