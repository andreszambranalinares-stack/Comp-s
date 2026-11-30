// Pasos de una macro: validación estricta de sus datos y traducción a órdenes del ayudante.
import { z } from 'zod';
import { ID_APP } from './apps.ts';

// Nombres que usa la tablet → nombres de AutoHotkey.
const MODS: Record<string, string> = { Ctrl: 'Ctrl', Alt: 'Alt', 'Mayús': 'Shift', Win: 'LWin' };
const ESPECIALES: Record<string, string> = {
  Intro: 'Enter', Esc: 'Escape', Tab: 'Tab', Espacio: 'Space', Retroceso: 'Backspace', Supr: 'Delete', Insert: 'Insert',
  Inicio: 'Home', Fin: 'End', 'RePág': 'PgUp', 'AvPág': 'PgDn', '↑': 'Up', '↓': 'Down', '←': 'Left', '→': 'Right',
  ImprPant: 'PrintScreen', Pausa: 'Pause',
};
export function teclaAhk(nombre: string): string | null {
  // Letras en minúscula: «{D}» en AutoHotkey añade Mayús y la D saldría mayúscula.
  if (/^[A-Z0-9]$/.test(nombre)) return nombre.toLowerCase();
  if (/^F([1-9]|1[0-9]|2[0-4])$/.test(nombre)) return nombre;
  return ESPECIALES[nombre] ?? MODS[nombre] ?? null;
}
const tecla = z.string().refine(t => teclaAhk(t) !== null, 'Tecla desconocida');
const programa = z.string().trim().regex(/^[\w.()-]{1,100}\.exe$/i, 'Escribe el programa, por ejemplo notepad.exe.');
const num = (min: number, max: number) => z.number().finite().min(min).max(max);

export const DatosPaso = {
  shortcut: z.object({ mods: z.array(z.enum(['Ctrl', 'Alt', 'Mayús', 'Win'])).max(4), key: tecla }),
  hold: z.object({ action: z.enum(['down', 'up']), key: tecla }),
  text: z.object({ text: z.string().min(1).max(5000), speed: z.enum(['instant', 'fast', 'human']) }),
  mouse: z.object({ action: z.enum(['left', 'right', 'middle', 'double', 'wheelUp', 'wheelDown', 'move']), x: num(-100000, 100000).optional(), y: num(-100000, 100000).optional(), amount: num(1, 50).optional() }),
  media: z.object({ action: z.enum(['playpause', 'prev', 'next', 'stop']) }),
  volume: z.object({ target: z.enum(['vol', 'mic']), action: z.enum(['up', 'down', 'set', 'mute', 'unmute', 'toggle']), value: num(0, 100).optional() }),
  web: z.object({
    url: z.string().max(2000).refine(u => { try { const x = new URL(u); return x.protocol === 'http:' || x.protocol === 'https:'; } catch { return false; } }, 'La dirección debe empezar por http:// o https://.'),
    // Clave del navegador en el registro de Windows («Opera GXStable»). Sin ella, el predeterminado.
    browser: z.string().min(1).max(100).regex(/^[^\x00-\x1f\\/"]+$/).optional(),
    mode: z.enum(['normal', 'window', 'private']).optional(),
  }),
  // App del menú Inicio, elegida de la lista del PC. Sin argumentos.
  app: z.object({ app: z.string().regex(ID_APP, 'Elige una app de la lista.'), name: z.string().max(60) }),
  // Ficha 11: pone delante la ventana del programa (o abre la app si no está), pulsa el atajo y vuelve.
  appkey: z.object({
    program: programa,
    mods: z.array(z.enum(['Ctrl', 'Alt', 'Mayús', 'Win'])).max(4),
    key: tecla,
    open: z.union([z.literal(''), z.string().regex(ID_APP)]).optional(),
  }),
  wait: z.object({ amount: num(0, 600000), unit: z.enum(['ms', 's', 'min']) }),
  waitwin: z.object({ program: programa, timeout: num(1, 600) }),
  window: z.object({ action: z.enum(['focus', 'close']), program: programa }),
  repeat: z.object({ times: num(1, 100), count: num(1, 200) }),
  system: z.object({ action: z.enum(['lock', 'screenoff', 'sleep', 'restart', 'shutdown']) }),
  // Solo se crean en el PC. La ruta tiene que ser completa (C:\... o \\equipo\...).
  program: z.object({ path: z.string().trim().min(3).max(500).regex(/^([A-Za-z]:\\|\\\\)/, 'Escribe la ruta completa, por ejemplo C:\\Windows\\notepad.exe.'), args: z.string().max(1000).optional().default('') }),
  script: z.object({ lang: z.enum(['PowerShell', 'AutoHotkey']), path: z.string().trim().min(3).max(500).regex(/^([A-Za-z]:\\|\\\\)/, 'Escribe la ruta completa del script.') })
    .refine(d => d.lang === 'PowerShell' ? /\.ps1$/i.test(d.path) : /\.ahk$/i.test(d.path), 'El script de PowerShell termina en .ps1 y el de AutoHotkey en .ahk.'),
} as const;

export type TipoPaso = keyof typeof DatosPaso;
export interface Paso { id: string; type: TipoPaso; enabled: boolean; data: Record<string, unknown> }

export const NOMBRE_PASO: Record<TipoPaso, string> = {
  shortcut: 'Atajo', hold: 'Mantener o soltar tecla', text: 'Escribir texto', mouse: 'Ratón', media: 'Multimedia',
  volume: 'Volumen y micrófono', web: 'Abrir web', wait: 'Esperar tiempo', waitwin: 'Esperar ventana',
  window: 'Enfocar o cerrar ventana', repeat: 'Repetir', program: 'Abrir programa', script: 'Ejecutar script',
  system: 'Windows', app: 'Abrir app', appkey: 'Atajo en una app',
};

/** Acciones de Windows que solo pueden ir en la pulsación larga o en una tecla con confirmación. */
export const ACCIONES_PELIGROSAS = new Set(['sleep', 'restart', 'shutdown']);
/** Acciones de Windows con cuenta atrás antes de ejecutarse (Parar la cancela). */
export const ACCIONES_CON_CUENTA = new Set(['restart', 'shutdown']);
export const ORDEN_SISTEMA: Record<string, string> = {
  lock: 'bloquear', screenoff: 'apagar-pantalla', sleep: 'suspender', restart: 'reiniciar', shutdown: 'apagar',
};
export const esPeligroso = (p: { type: string; data: Record<string, unknown> }) =>
  p.type === 'system' && ACCIONES_PELIGROSAS.has(p.data.action as string);

const UNIDAD = { ms: 1, s: 1000, min: 60000 } as const;

/** Comprueba los datos de un paso. Devuelve el mensaje para la tablet o null si vale. */
export function validarPaso(p: Paso): string | null {
  const esquema = DatosPaso[p.type];
  if (!esquema) return 'Paso desconocido.';
  const r = esquema.safeParse(p.data);
  if (!r.success) return r.error.issues[0]?.message.startsWith('Invalid') ? `El paso «${NOMBRE_PASO[p.type]}» no tiene datos válidos.` : r.error.issues[0]!.message;
  if (p.type === 'wait') {
    const d = r.data as z.infer<typeof DatosPaso.wait>;
    const ms = d.amount * UNIDAD[d.unit];
    if (ms < 10 || ms > 600000) return 'La espera tiene que estar entre 10 ms y 10 min.';
  }
  return null;
}

/** Despliega las repeticiones y quita los pasos desactivados. Máximo 2000 pasos. */
export function aplanar(pasos: Paso[]): Paso[] {
  const out: Paso[] = [];
  for (let i = 0; i < pasos.length; i++) {
    const s = pasos[i]!;
    if (!s.enabled) continue;
    if (s.type === 'repeat') {
      const d = s.data as { times: number; count: number };
      const bloque = pasos.slice(i + 1, i + 1 + d.count).filter(x => x.enabled && x.type !== 'repeat');
      for (let t = 0; t < d.times; t++) out.push(...bloque);
      i += d.count;
    } else out.push(s);
    if (out.length > 2000) throw new Error('demasiados-pasos');
  }
  return out;
}

export const msEspera = (d: { amount: number; unit: keyof typeof UNIDAD }) => d.amount * UNIDAD[d.unit];

/** Trozos para escribir texto: así se puede parar a mitad y se respeta la velocidad. */
export function trozosTexto(texto: string, velocidad: 'instant' | 'fast' | 'human'): { trozo: string; pausa: number }[] {
  if (velocidad === 'instant') return [{ trozo: texto, pausa: 0 }];
  const tam = velocidad === 'fast' ? 8 : 1;
  const pausa = velocidad === 'fast' ? 15 : 70;
  const letras = [...texto];
  const out: { trozo: string; pausa: number }[] = [];
  for (let i = 0; i < letras.length; i += tam) out.push({ trozo: letras.slice(i, i + tam).join(''), pausa });
  return out;
}

export const teclaMod = (m: string) => MODS[m]!;
