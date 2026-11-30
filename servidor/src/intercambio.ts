// Exportar e importar listas en .zip (CA-09). Lo importado queda pendiente de aprobar en el PC (CA-11).
import { strFromU8, strToU8, unzipSync, zipSync, type Unzipped } from 'fflate';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { VERSION } from './config.ts';
import type { Datos } from './datos.ts';
import { procesarBuffer, urlImagen, RE_URL_IMAGEN } from './imagenes.ts';
import { Lista, revisar, type Pagina, type Tecla } from './perfil.ts';

export const FORMATO = 1;
export const MAX_ZIP = 30 * 1024 * 1024;   // lo que se acepta subir
const MAX_DESCOMPRIMIDO = 60 * 1024 * 1024;
const MAX_ARCHIVOS = 600;
const RE_IMG = RE_URL_IMAGEN;

const Archivo = z.object({ formato: z.literal(FORMATO), version: z.string().max(20), lista: Lista });

const nuevoId = (p: string) => `${p}_${randomBytes(5).toString('hex')}`;

function* teclas(paginas: Pagina[]): Generator<Tecla> {
  for (const p of paginas) for (const k of Object.values(p)) { yield k; if (k.pages) yield* teclas(k.pages); }
}

export function exportarLista(datos: Datos, idLista: string): { nombre: string; zip: Uint8Array } | null {
  const lista = datos.leerPerfil().listas.find(l => l.id === idLista);
  if (!lista) return null;
  const archivos: Record<string, Uint8Array> = {
    'compas-lista.json': strToU8(JSON.stringify({ formato: FORMATO, version: VERSION, lista }, null, 2)),
  };
  const usar = (v: unknown) => {
    const m = typeof v === 'string' ? RE_IMG.exec(v) : null;
    if (!m || archivos[`imagenes/${m[1]}.webp`]) return;
    const img = datos.imagen(m[1]!);
    if (img) archivos[`imagenes/${m[1]}.webp`] = new Uint8Array(img.datos);
  };
  usar((lista as Record<string, unknown>).image);
  for (const k of teclas(lista.pages as Pagina[])) { usar(k.image); usar(k.alt?.image); }
  return { nombre: lista.name, zip: zipSync(archivos, { level: 6 }) };
}

export type ResultadoImportar = { ok: true; lista: Lista; pendientes: number } | { ok: false; error: string };

/** Lee un .zip exportado por Compás y devuelve la lista con ids nuevos, lista para añadir. */
export async function leerImportacion(datos: Datos, zip: Buffer): Promise<ResultadoImportar> {
  if (zip.length > MAX_ZIP) return { ok: false, error: 'El archivo pesa más de 30 MB.' };
  let archivos: Unzipped;
  try {
    let total = 0, n = 0;
    archivos = unzipSync(new Uint8Array(zip), {
      filter: f => {
        n++; total += f.originalSize;
        if (n > MAX_ARCHIVOS || total > MAX_DESCOMPRIMIDO) throw new Error('demasiado');
        return f.name === 'compas-lista.json' || /^imagenes\/[0-9a-f]{64}\.webp$/.test(f.name);
      },
    });
  } catch {
    return { ok: false, error: 'No es un archivo .zip de Compás válido.' };
  }
  const json = archivos['compas-lista.json'];
  if (!json) return { ok: false, error: 'Este .zip no contiene una lista de Compás.' };
  let crudo: unknown;
  try { crudo = JSON.parse(strFromU8(json)); } catch { return { ok: false, error: 'La lista del archivo está dañada.' }; }
  const p = Archivo.safeParse(crudo);
  // Las mismas reglas que al guardar (rejilla, carpetas, ids): si no, la lista entraría y luego
  // ningún cambio de la tablet se podría guardar.
  if (!p.success || revisar([p.data.lista], [], true)) return { ok: false, error: 'La lista del archivo no tiene un formato válido o es de otra versión de Compás.' };
  const lista = p.data.lista;

  // Las imágenes se vuelven a normalizar (no se confía en el archivo) y se guardan con su id nuevo.
  const mapa = new Map<string, string | null>();
  const traducir = async (v: unknown): Promise<string | null> => {
    const m = typeof v === 'string' ? RE_IMG.exec(v) : null;
    if (!m) return null;
    if (mapa.has(m[1]!)) return mapa.get(m[1]!)!;
    let url: string | null = null;
    const bin = archivos[`imagenes/${m[1]}.webp`];
    if (bin) {
      const img = await procesarBuffer(Buffer.from(bin));
      if (img.ok) url = urlImagen(datos.guardarImagen(img.datos, img.tipo), img.animada);
    } else if (datos.imagen(m[1]!)) {
      url = urlImagen(m[1]!, !!m[2]);   // ya estaba en este PC
    }
    mapa.set(m[1]!, url);
    return url;
  };

  // Ids nuevos para todo; cada tecla con pasos queda pendiente de aprobar en el PC.
  let pendientes = 0;
  const rehacer = async (k: Tecla) => {
    k.id = nuevoId('k');
    k.image = await traducir(k.image);
    if (k.alt) k.alt.image = await traducir(k.alt.image);
    const pasos = [...k.macros.tap.steps, ...(k.macros.longPress?.steps ?? []), ...(k.alt?.steps ?? [])];
    for (const s of pasos) s.id = nuevoId('s');
    if (pasos.length && (k.type === 'macro' || k.type === 'toggle')) { k.pendiente = true; pendientes++; }
    if (k.type === 'list') k.target = null;   // apuntaría a una lista de otro PC
    for (const pg of k.pages ?? []) for (const h of Object.values(pg)) await rehacer(h);
  };
  lista.id = nuevoId('l');
  (lista as Record<string, unknown>).image = await traducir((lista as Record<string, unknown>).image);
  for (const pg of lista.pages as Pagina[]) for (const k of Object.values(pg)) await rehacer(k);
  return { ok: true, lista, pendientes };
}

export interface Pendiente { id: string; lista: string; nombre: string; pasos: { tipo: string; datos: unknown }[] }

/** Teclas importadas que esperan aprobación, con lo que harían. Solo para la ventana del PC. */
export function pendientes(listas: Lista[]): Pendiente[] {
  const out: Pendiente[] = [];
  for (const l of listas) for (const k of teclas(l.pages as Pagina[])) {
    if (!k.pendiente) continue;
    const pasos = [...k.macros.tap.steps, ...(k.macros.longPress?.steps ?? []), ...(k.alt?.steps ?? [])];
    out.push({ id: k.id, lista: l.name, nombre: String(k.label || 'Tecla sin nombre'), pasos: pasos.map(s => ({ tipo: s.type, datos: s.data })) });
  }
  return out;
}

/** Quita la marca de pendiente a esas teclas (o a todas). Devuelve cuántas se aprobaron. */
export function aprobar(listas: Lista[], ids: Set<string> | 'todas'): number {
  let n = 0;
  for (const l of listas) for (const k of teclas(l.pages as Pagina[])) {
    if (k.pendiente && (ids === 'todas' || ids.has(k.id))) { delete k.pendiente; n++; }
  }
  return n;
}
