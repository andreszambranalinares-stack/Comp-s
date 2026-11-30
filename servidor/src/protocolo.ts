// Esquemas compartidos de los mensajes. Todo lo que entra se valida aquí antes de usarlo.
import { z } from 'zod';
import { TIPOS_WIDGET, type Lecturas } from './sensores-tipos.ts';

export const PeticionEmparejar = z.object({
  codigo: z.string().regex(/^\d{6}$/, 'El código tiene 6 cifras'),
  nombre: z.string().trim().min(1).max(40),
});

const idCorto = z.string().min(1).max(64).regex(/^[\w-]+$/);
const PasoBruto = z.object({
  id: idCorto,
  type: z.enum(['shortcut', 'hold', 'text', 'mouse', 'media', 'volume', 'web', 'wait', 'waitwin', 'window', 'repeat', 'program', 'script', 'system', 'app', 'appkey']),
  enabled: z.boolean(),
  data: z.record(z.string(), z.unknown()),
});

// Mensajes de la tablet al PC por WebSocket.
export const MensajeTablet = z.discriminatedUnion('type', [
  z.object({ type: z.literal('hello'), version: z.string().max(20) }),
  z.object({ type: z.literal('ping') }),
  // Tocar una tecla. req identifica el toque: el PC nunca ejecuta dos veces el mismo.
  z.object({ type: z.literal('press'), req: idCorto, key: idCorto, gesto: z.enum(['tap', 'long']) }),
  // Probar en el editor los pasos aún sin guardar.
  z.object({ type: z.literal('probar'), req: idCorto, pasos: z.array(PasoBruto).min(1).max(200), onError: z.enum(['stop', 'continue']) }),
  z.object({ type: z.literal('cancel'), run: z.union([idCorto, z.literal('todas')]) }),
  // Widgets visibles ahora en esta pestaña (ficha 14). Lista vacía: no mira ninguno.
  z.object({ type: z.literal('widgets'), tipos: z.array(z.enum(TIPOS_WIDGET).exclude(['hora'])).max(4) }),
]);

export type MensajePC =
  | { type: 'snapshot'; revision: number; listas: unknown[]; dispositivo: { id: string; nombre: string } }
  | { type: 'changed'; revision: number; autor: string }
  | { type: 'pong' }
  | { type: 'ajustes'; soloEdicionPC: boolean }
  | import('./motor.ts').Estado
  | { type: 'sensores'; datos: Lecturas }
  | { type: 'error'; mensaje: string };
