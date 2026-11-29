// Esquemas compartidos de los mensajes. Todo lo que entra se valida aquí antes de usarlo.
import { z } from 'zod';

export const PeticionEmparejar = z.object({
  codigo: z.string().regex(/^\d{6}$/, 'El código tiene 6 cifras'),
  nombre: z.string().trim().min(1).max(40),
});

// Mensajes de la tablet al PC por WebSocket. En la fase 1 solo existe hello;
// press y cancel llegan con el motor de la fase 3.
export const MensajeTablet = z.discriminatedUnion('type', [
  z.object({ type: z.literal('hello'), version: z.string().max(20) }),
  z.object({ type: z.literal('ping') }),
]);

export type MensajePC =
  | { type: 'snapshot'; revision: number; listas: unknown[]; dispositivo: { id: string; nombre: string } }
  | { type: 'changed'; revision: number; autor: string }
  | { type: 'pong' }
  | { type: 'error'; mensaje: string };
