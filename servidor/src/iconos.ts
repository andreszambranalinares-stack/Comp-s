// Iconos de las teclas: Lucide (iconos generales) y Simple Icons (logos de marcas), servidos desde
// node_modules sin internet. La ruta lleva las versiones de los paquetes para poder guardarlos en caché
// para siempre. Una tecla guarda «lucide:<nombre>», «marca:<slug>» o uno de los nombres antiguos
// (hasta la 0.5), que se traducen con servidor/web/iconos-legado.json.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const paquete = (p: string) => join(raiz, 'node_modules', p);

export const NOMBRE_ICONO = /^(lucide|marca):[a-z0-9_-]{1,60}$/;
const ARCHIVO = /^[a-z0-9_-]{1,60}\.svg$/;

export interface IndiceIconos {
  /** Prefijo de las rutas: /iconos/v<lucide>-<simple-icons> */
  base: string;
  /** [nombre, etiquetas separadas por «|»] */
  lucide: [string, string][];
  /** [slug, título, color sin #, otros nombres separados por «|»] */
  marcas: [string, string, string, string][];
}

interface Catalogo {
  base: string;
  lucide: Set<string>;
  marcas: Set<string>;
  legado: Record<string, string>;
  indice: IndiceIconos;
  json: Buffer;
  gzip: Buffer;
}

let catalogo: Catalogo | null = null;

const version = (p: string) => (JSON.parse(readFileSync(join(paquete(p), 'package.json'), 'utf8')) as { version: string }).version;
const svgs = (carpeta: string) => readdirSync(carpeta).filter(f => ARCHIVO.test(f)).map(f => f.slice(0, -4));

/** Lee los paquetes una vez (unos 6000 nombres) y prepara el índice comprimido. */
export function iconos(): Catalogo {
  if (catalogo) return catalogo;
  const base = `/iconos/v${version('lucide-static')}-${version('simple-icons')}`;
  const lucide = svgs(join(paquete('lucide-static'), 'icons')).sort();
  const etiquetas = JSON.parse(readFileSync(join(paquete('lucide-static'), 'tags.json'), 'utf8')) as Record<string, string[]>;
  const marcasArchivo = new Set(svgs(join(paquete('simple-icons'), 'icons')));
  type Marca = { title: string; slug?: string; hex: string; aliases?: { aka?: string[] } };
  const datos = JSON.parse(readFileSync(join(paquete('simple-icons'), 'data', 'simple-icons.json'), 'utf8')) as Marca[];
  const marcas = datos.filter(m => m.slug && marcasArchivo.has(m.slug))
    .map(m => [m.slug!, m.title, m.hex.toUpperCase(), (m.aliases?.aka ?? []).join('|')] as [string, string, string, string])
    .sort((a, b) => a[1].localeCompare(b[1], 'es'));
  const indice: IndiceIconos = { base, lucide: lucide.map(n => [n, (etiquetas[n] ?? []).join('|')]), marcas };
  const json = Buffer.from(JSON.stringify(indice));
  const legado = JSON.parse(readFileSync(join(raiz, 'servidor', 'web', 'iconos-legado.json'), 'utf8')) as Record<string, string>;
  catalogo = { base, lucide: new Set(lucide), marcas: new Set(marcas.map(m => m[0])), legado, indice, json, gzip: gzipSync(json, { level: 9 }) };
  return catalogo;
}

/** ¿Este nombre de icono existe? Admite los nombres antiguos de la 0.5. */
export function existeIcono(nombre: string): boolean {
  const c = iconos();
  if (Object.hasOwn(c.legado, nombre)) return true;
  if (!NOMBRE_ICONO.test(nombre)) return false;
  const [tipo, n] = nombre.split(':') as [string, string];
  return tipo === 'lucide' ? c.lucide.has(n) : c.marcas.has(n);
}

/** Ruta del SVG en disco, o null si no existe (el nombre ya viene validado). */
export function archivoIcono(tipo: 'lucide' | 'marcas', archivo: string): string | null {
  if (!ARCHIVO.test(archivo)) return null;
  const n = archivo.slice(0, -4), c = iconos();
  if (!(tipo === 'lucide' ? c.lucide : c.marcas).has(n)) return null;
  const ruta = join(paquete(tipo === 'lucide' ? 'lucide-static' : 'simple-icons'), 'icons', archivo);
  return existsSync(ruta) ? ruta : null;
}
