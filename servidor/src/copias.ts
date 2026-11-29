// Copias de seguridad de la base de datos (especificación §13): una diaria (se guardan 7),
// manuales y una automática antes de restaurar. Restaurar recupera listas e imágenes, no los emparejamientos.
import { existsSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { asegurarCarpeta } from './config.ts';
import type { Datos } from './datos.ts';

export type Motivo = 'diaria' | 'manual' | 'antes-de-restaurar' | 'antes-de-actualizar';
const CONSERVAR: Record<Motivo, number> = { diaria: 7, manual: 10, 'antes-de-restaurar': 5, 'antes-de-actualizar': 5 };
// «.1», «.2»… si se hacen dos copias del mismo tipo en el mismo segundo.
const RE_NOMBRE = /^compas-(\d{4}-\d{2}-\d{2})_(\d{6})-(diaria|manual|antes-de-restaurar|antes-de-actualizar)(?:\.\d{1,3})?\.db$/;

export interface Copia { nombre: string; fecha: string; motivo: Motivo; bytes: number }

const dos = (n: number) => String(n).padStart(2, '0');
function sello(d = new Date()) {
  return { dia: `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`, hora: `${dos(d.getHours())}${dos(d.getMinutes())}${dos(d.getSeconds())}` };
}

export class Copias {
  readonly carpeta: string;
  private readonly datos: Datos;

  constructor(datos: Datos, carpetaDatos: string) {
    this.datos = datos;
    this.carpeta = asegurarCarpeta(join(carpetaDatos, 'copias'));
  }

  lista(): Copia[] {
    return readdirSync(this.carpeta)
      .map(nombre => ({ nombre, m: RE_NOMBRE.exec(nombre) }))
      .filter((x): x is { nombre: string; m: RegExpExecArray } => !!x.m)
      .map(({ nombre, m }) => ({
        nombre,
        fecha: `${m[1]}T${m[2]!.slice(0, 2)}:${m[2]!.slice(2, 4)}:${m[2]!.slice(4, 6)}`,
        motivo: m[3] as Motivo,
        bytes: statSync(join(this.carpeta, nombre)).size,
      }))
      .sort((a, b) => b.nombre.localeCompare(a.nombre));
  }

  /** Copia coherente aunque Compás esté en uso (VACUUM INTO). */
  hacer(motivo: Motivo, ahora = new Date()): Copia {
    const { dia, hora } = sello(ahora);
    let nombre = `compas-${dia}_${hora}-${motivo}.db`;
    for (let i = 1; existsSync(join(this.carpeta, nombre)); i++) nombre = `compas-${dia}_${hora}-${motivo}.db`.replace('.db', `.${i}.db`);
    const ruta = join(this.carpeta, nombre);
    // La ruta la construye Compás (fecha y motivo fijos): no lleva texto del usuario.
    this.datos.db.exec(`VACUUM INTO '${ruta.replace(/'/g, "''")}'`);
    this.podar(motivo);
    return this.lista().find(c => c.nombre === nombre) ?? { nombre, fecha: ahora.toISOString(), motivo, bytes: statSync(ruta).size };
  }

  /** Hace la copia diaria si hoy aún no hay. Devuelve la copia hecha, o null. */
  diariaSiFalta(ahora = new Date()): Copia | null {
    const { dia } = sello(ahora);
    if (this.lista().some(c => c.motivo === 'diaria' && c.nombre.startsWith(`compas-${dia}_`))) return null;
    return this.hacer('diaria', ahora);
  }

  private podar(motivo: Motivo) {
    const deEse = this.lista().filter(c => c.motivo === motivo);
    for (const c of deEse.slice(CONSERVAR[motivo])) unlinkSync(join(this.carpeta, c.nombre));
  }

  /**
   * Recupera listas e imágenes de una copia. Antes guarda el estado actual como «antes-de-restaurar».
   * La revisión sube para que todas las tablets carguen lo restaurado.
   */
  restaurar(nombre: string): { revision: number } {
    if (!RE_NOMBRE.test(nombre)) throw new Error('nombre-no-valido');
    const ruta = join(this.carpeta, nombre);
    if (!existsSync(ruta)) throw new Error('no-existe');

    const copia = new DatabaseSync(ruta, { readOnly: true });
    let perfil: { listas: string } | undefined;
    let imagenes: { id: string; tipo: string; datos: Uint8Array; creado: string }[];
    try {
      const ok = copia.prepare('PRAGMA quick_check').get() as { quick_check: string };
      if (ok.quick_check !== 'ok') throw new Error('copia-danada');
      perfil = copia.prepare('SELECT listas FROM perfil WHERE id = 1').get() as { listas: string } | undefined;
      imagenes = copia.prepare('SELECT id, tipo, datos, creado FROM imagenes').all() as typeof imagenes;
    } finally {
      copia.close();
    }
    if (!perfil) throw new Error('copia-vacia');

    this.hacer('antes-de-restaurar');
    const db = this.datos.db;
    db.exec('BEGIN IMMEDIATE');
    try {
      const actual = this.datos.leerPerfil().revision;
      const revision = actual + 1;
      db.prepare(`INSERT INTO perfil (id, revision, listas, cambiado) VALUES (1, ?, ?, ?)
                  ON CONFLICT(id) DO UPDATE SET revision = excluded.revision, listas = excluded.listas, cambiado = excluded.cambiado`)
        .run(revision, perfil.listas, new Date().toISOString());
      const ins = db.prepare('INSERT OR IGNORE INTO imagenes (id, tipo, datos, creado) VALUES (?, ?, ?, ?)');
      for (const i of imagenes) ins.run(i.id, i.tipo, i.datos, i.creado);
      db.exec('COMMIT');
      return { revision };
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }
}
