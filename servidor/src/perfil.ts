// Perfil: todas las listas con sus páginas, carpetas y teclas. Es el mismo modelo que usa el panel
// (ver servidor/web/panel.js) y se guarda como un único documento con número de revisión.
import { z } from 'zod';
import { existeIcono } from './iconos.ts';
import { TIPOS_WIDGET } from './sensores-tipos.ts';
import { esPeligroso } from './pasos.ts';
import type { FuenteApps } from './apps.ts';

export const MAX_PROFUNDIDAD = 3;       // carpetas dentro de carpetas
export const REJILLA = { colsMin: 3, colsMax: 8, filasMin: 2, filasMax: 4 } as const;

// Pasos que la tablet nunca puede crear ni cambiar (CA-10). Solo se editan en el PC.
export const PASOS_SOLO_PC = new Set(['program', 'script']);
const TIPOS_PASO = ['shortcut', 'hold', 'text', 'mouse', 'media', 'volume', 'web', 'wait', 'waitwin', 'window', 'repeat', 'program', 'script', 'system', 'app', 'appkey'] as const;

const id = z.string().min(1).max(40).regex(/^[\w-]+$/);
const color = z.string().regex(/^#[0-9A-Fa-f]{6}$/);
// Las imágenes se suben aparte (POST /api/imagenes) y aquí solo va su dirección.
const imagen = z.string().regex(/^\/api\/imagenes\/[0-9a-f]{64}(\?anim)?$/).nullable();
// «lucide:<nombre>», «marca:<slug>» o un nombre antiguo (0.5). Tiene que existir en los paquetes incluidos.
const icono = z.string().max(80).refine(existeIcono, 'Ese icono no existe').nullable();
const nombre = z.string().max(32);

const Paso = z.looseObject({
  id,
  type: z.enum(TIPOS_PASO),
  enabled: z.boolean(),
  data: z.record(z.string(), z.unknown()),
});
const Macro = z.looseObject({ onError: z.enum(['stop', 'continue']), steps: z.array(Paso).max(200) });
const Alt = z.looseObject({ label: nombre, color, icon: icono, image: imagen, onError: z.enum(['stop', 'continue']), steps: z.array(Paso).max(200) });

export interface Tecla {
  id: string;
  type: 'macro' | 'toggle' | 'folder' | 'list';
  image?: string | null;
  pendiente?: true;
  pages?: Pagina[] | null;
  macros: { tap: z.infer<typeof Macro>; longPress: z.infer<typeof Macro> | null };
  alt?: z.infer<typeof Alt> | null;
  [k: string]: unknown;
}
export type Pagina = Record<string, Tecla>;

const posicion = z.string().regex(/^[0-7]-[0-7]$/);
const Tecla: z.ZodType<Tecla> = z.lazy(() => z.looseObject({
  id,
  type: z.enum(['macro', 'toggle', 'folder', 'list']),
  label: nombre,
  textPos: z.enum(['top', 'bottom', 'hidden']),
  color,
  icon: icono,
  image: imagen,
  confirm: z.enum(['none', 'hold', 'dialog']),
  macros: z.looseObject({ tap: Macro, longPress: Macro.nullable() }),
  alt: Alt.nullable().optional(),
  state: z.union([z.literal(0), z.literal(1)]).optional(),
  target: id.nullable().optional(),
  pages: z.array(Pagina).max(100).nullable().optional(),
  // Datos en vivo en lugar del icono (ficha 14). Solo en teclas macro.
  widget: z.strictObject({ tipo: z.enum(TIPOS_WIDGET) }).nullable().optional(),
  // Importada y aún sin aprobar en el PC: no se ejecuta (CA-11).
  pendiente: z.literal(true).optional(),
})) as unknown as z.ZodType<Tecla>;
const Pagina: z.ZodType<Pagina> = z.lazy(() => z.record(posicion, Tecla)) as unknown as z.ZodType<Pagina>;

export const Lista = z.looseObject({
  id,
  name: z.string().trim().min(1).max(32),
  color,
  cols: z.number().int().min(REJILLA.colsMin).max(REJILLA.colsMax),
  rows: z.number().int().min(REJILLA.filasMin).max(REJILLA.filasMax),
  pages: z.array(Pagina).min(1).max(100),
});
export type Lista = z.infer<typeof Lista>;

export const PeticionGuardar = z.object({
  revision: z.number().int().min(0),
  listas: z.array(Lista).min(1).max(50),
});

/** Estado de fábrica (CA-01): una lista vacía, sin teclas ni macros. */
export function perfilDeFabrica(): Lista[] {
  return [{ id: 'l_inicio', name: 'Mi lista', color: '#1D4ED8', cols: 5, rows: 3, pages: [{}] }];
}

function* teclas(paginas: Pagina[]): Generator<Tecla> {
  for (const p of paginas) for (const k of Object.values(p)) {
    yield k;
    if (k.pages) yield* teclas(k.pages);
  }
}

/** Pasos de todas las teclas, con la tecla a la que pertenecen (para saber si está pendiente de aprobar). */
function* pasos(listas: Lista[]): Generator<[z.infer<typeof Paso>, Tecla]> {
  for (const l of listas) for (const k of teclas(l.pages as Pagina[])) {
    for (const s of k.macros.tap.steps) yield [s, k];
    if (k.macros.longPress) for (const s of k.macros.longPress.steps) yield [s, k];
    if (k.alt) for (const s of k.alt.steps) yield [s, k];
  }
}

/**
 * Pasos de programas y scripts que ya existen, por id. Los de teclas importadas sin aprobar no los creó
 * el PC: solo cuentan para seguir en su tecla pendiente, nunca para pasar a otra ni para probarse (CA-10, CA-11).
 */
function pasosSoloPC(listas: Lista[]): { aprobados: Map<string, string>; todos: Map<string, string> } {
  const aprobados = new Map<string, string>(), todos = new Map<string, string>();
  for (const [s, k] of pasos(listas)) {
    if (!PASOS_SOLO_PC.has(s.type)) continue;
    const firma = JSON.stringify([s.type, s.data]);
    todos.set(s.id, firma);
    if (!k.pendiente) aprobados.set(s.id, firma);
  }
  return { aprobados, todos };
}

function profundidad(paginas: Pagina[]): number {
  let m = 0;
  for (const p of paginas) for (const k of Object.values(p)) if (k.pages) m = Math.max(m, 1 + profundidad(k.pages));
  return m;
}

export type Problema = { codigo: 400 | 403 | 503; error: string } | null;

/** Reglas que el esquema no puede expresar: rejilla, carpetas, ids y pasos solo del PC. */
export function revisar(nuevas: Lista[], actuales: Lista[], esPC = false, apps?: FuenteApps): Problema {
  const ids = new Set<string>();
  for (const l of nuevas) {
    if (ids.has(l.id)) return { codigo: 400, error: 'Hay dos listas con el mismo identificador.' };
    ids.add(l.id);
    if (profundidad(l.pages as Pagina[]) > MAX_PROFUNDIDAD) return { codigo: 400, error: `Las carpetas admiten como mucho ${MAX_PROFUNDIDAD} niveles.` };
    for (const k of teclas(l.pages as Pagina[])) {
      if (ids.has(k.id)) return { codigo: 400, error: 'Hay dos teclas con el mismo identificador.' };
      ids.add(k.id);
    }
    for (const p of l.pages as Pagina[]) for (const rc of Object.keys(p)) {
      const [f, c] = rc.split('-').map(Number) as [number, number];
      if (f >= l.rows || c >= l.cols) return { codigo: 400, error: `Hay una tecla fuera de la rejilla de «${l.name}».` };
    }
  }
  // Suspender, reiniciar y apagar necesitan confirmación o pulsación larga, también desde el PC.
  for (const l of nuevas) for (const k of teclas(l.pages as Pagina[])) {
    if (faltaConfirmacion(k)) return { codigo: 400, error: MENSAJE_CONFIRMACION };
  }
  // Apps y navegadores nuevos o cambiados tienen que estar en las listas del PC (CA-29, CA-32).
  // Los que ya estaban tal cual no se miran: desinstalar una app no impide guardar el resto.
  if (apps) {
    const antes = new Map<string, string>();
    for (const [s] of pasos(actuales)) antes.set(s.id, JSON.stringify([s.type, s.data]));
    for (const [s] of pasos(nuevas)) {
      const browser = s.type === 'web' ? s.data.browser as string | undefined : undefined;
      if ((s.type !== 'app' && !browser) || antes.get(s.id) === JSON.stringify([s.type, s.data])) continue;
      const l = apps.lista();
      if (!l) return { codigo: 503, error: 'Aún estoy leyendo las apps del PC. Vuelve a intentarlo en unos segundos.' };
      if (s.type === 'app' && !l.apps.some(a => a.id === s.data.app)) return { codigo: 400, error: 'Esa app no está en el menú Inicio del PC. Elige otra de la lista.' };
      if (browser && !l.navegadores.some(n => n.clave === browser)) return { codigo: 400, error: 'Ese navegador no está en el PC. Elige otro de la lista.' };
    }
  }
  // El PC puede crear pasos de programas y scripts y aprobar teclas importadas.
  if (esPC) return null;
  // Una tecla pendiente de aprobar solo deja de estarlo desde el PC.
  const pendientesAntes = new Set<string>();
  for (const l of actuales) for (const k of teclas(l.pages as Pagina[])) if (k.pendiente) pendientesAntes.add(k.id);
  for (const l of nuevas) for (const k of teclas(l.pages as Pagina[])) {
    if (pendientesAntes.has(k.id) && !k.pendiente) return { codigo: 403, error: 'Las teclas importadas solo se aprueban desde Compás del PC.' };
  }
  // Un paso solo del PC puede seguir ahí (la tablet lo conserva), pero no aparecer ni cambiar.
  // El de una tecla importada sin aprobar solo puede seguir en una tecla pendiente.
  const previos = pasosSoloPC(actuales);
  for (const [s, k] of pasos(nuevas)) {
    if (PASOS_SOLO_PC.has(s.type) && (k.pendiente ? previos.todos : previos.aprobados).get(s.id) !== JSON.stringify([s.type, s.data])) {
      return { codigo: 403, error: 'Abrir programas y ejecutar scripts solo se puede editar desde el PC.' };
    }
  }
  return null;
}

export const MENSAJE_CONFIRMACION = 'Suspender, reiniciar o apagar el PC necesita confirmación. Ponle «Mantener 1 s» o «Preguntar» a la tecla, o pásalo a la pulsación larga.';

/** ¿La pulsación corta de esta tecla suspende, reinicia o apaga sin pedir confirmación? */
export function faltaConfirmacion(k: Tecla): boolean {
  if ((k.type !== 'macro' && k.type !== 'toggle') || (k.confirm ?? 'none') !== 'none') return false;
  const corta = [...k.macros.tap.steps, ...(k.type === 'toggle' && k.alt ? k.alt.steps : [])];
  return corta.some(s => s.enabled && esPeligroso(s));
}

/** Busca una tecla por id en todas las listas y carpetas. */
export function buscarTecla(listas: Lista[], idTecla: string): Tecla | null {
  for (const l of listas) for (const k of teclas(l.pages as Pagina[])) if (k.id === idTecla) return k;
  return null;
}

/** ¿Todos los pasos de programas o scripts de esta lista ya existen tal cual en una tecla aprobada? */
export function pasosSoloPCConocidos(lista: { id: string; type: string; data: Record<string, unknown> }[], listas: Lista[]): boolean {
  const conocidos = pasosSoloPC(listas).aprobados;
  return lista.every(s => !PASOS_SOLO_PC.has(s.type) || conocidos.get(s.id) === JSON.stringify([s.type, s.data]));
}
