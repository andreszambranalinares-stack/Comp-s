// Base de datos SQLite. Usa node:sqlite, incluido en Node, así no hay módulos nativos que compilar.
import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { perfilDeFabrica, type Lista } from './perfil.ts';

export interface Dispositivo {
  id: string;
  nombre: string;
  creado: string;
  ultimoUso: string | null;
}

// Cada migración se aplica una vez, en orden. Nunca se edita una ya publicada: se añade otra.
const MIGRACIONES: string[] = [
  `CREATE TABLE dispositivos (
     id TEXT PRIMARY KEY,
     nombre TEXT NOT NULL,
     token_hash TEXT NOT NULL UNIQUE,
     creado TEXT NOT NULL,
     ultimo_uso TEXT
   );`,
  `CREATE TABLE perfil (
     id INTEGER PRIMARY KEY CHECK (id = 1),
     revision INTEGER NOT NULL,
     listas TEXT NOT NULL,
     cambiado TEXT NOT NULL
   );
   CREATE TABLE imagenes (
     id TEXT PRIMARY KEY,
     tipo TEXT NOT NULL,
     datos BLOB NOT NULL,
     creado TEXT NOT NULL
   );`,
  // Ficha 12: ajustes que solo cambia el PC, como «Toda edición solo desde el PC».
  `CREATE TABLE ajustes (
     clave TEXT PRIMARY KEY,
     valor TEXT NOT NULL
   );`,
];

export type ResultadoGuardar = { ok: true; revision: number } | { ok: false; revision: number; listas: Lista[] };

export const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');

export class Datos {
  readonly db: DatabaseSync;

  constructor(ruta: string) {
    this.db = new DatabaseSync(ruta);
    this.db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    this.migrar();
  }

  private migrar(): void {
    const fila = this.db.prepare('PRAGMA user_version').get() as { user_version: number };
    for (let v = fila.user_version; v < MIGRACIONES.length; v++) {
      this.db.exec('BEGIN');
      try {
        this.db.exec(MIGRACIONES[v]!);
        this.db.exec(`PRAGMA user_version = ${v + 1}`);
        this.db.exec('COMMIT');
      } catch (e) {
        this.db.exec('ROLLBACK');
        throw e;
      }
    }
  }

  /** «Toda edición solo desde el PC»: la tablet usa teclas, pero no cambia listas ni imágenes. */
  soloEdicionPC(): boolean {
    const f = this.db.prepare("SELECT valor FROM ajustes WHERE clave = 'soloEdicionPC'").get() as { valor: string } | undefined;
    return f?.valor === '1';
  }

  ponerSoloEdicionPC(activo: boolean): void {
    this.db.prepare("INSERT INTO ajustes (clave, valor) VALUES ('soloEdicionPC', ?) ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor").run(activo ? '1' : '0');
  }

  /** Registra una tablet y devuelve su token. El token solo se guarda como hash. */
  crearDispositivo(nombre: string): { dispositivo: Dispositivo; token: string } {
    const token = randomBytes(32).toString('base64url');
    const dispositivo: Dispositivo = { id: randomUUID(), nombre, creado: new Date().toISOString(), ultimoUso: null };
    this.db.prepare('INSERT INTO dispositivos (id, nombre, token_hash, creado) VALUES (?, ?, ?, ?)')
      .run(dispositivo.id, nombre, hashToken(token), dispositivo.creado);
    return { dispositivo, token };
  }

  dispositivoPorToken(token: string): Dispositivo | null {
    const f = this.db.prepare('SELECT id, nombre, creado, ultimo_uso FROM dispositivos WHERE token_hash = ?')
      .get(hashToken(token)) as { id: string; nombre: string; creado: string; ultimo_uso: string | null } | undefined;
    return f ? { id: f.id, nombre: f.nombre, creado: f.creado, ultimoUso: f.ultimo_uso } : null;
  }

  marcarUso(id: string): void {
    this.db.prepare('UPDATE dispositivos SET ultimo_uso = ? WHERE id = ?').run(new Date().toISOString(), id);
  }

  dispositivos(): Dispositivo[] {
    const filas = this.db.prepare('SELECT id, nombre, creado, ultimo_uso FROM dispositivos ORDER BY creado').all() as
      { id: string; nombre: string; creado: string; ultimo_uso: string | null }[];
    return filas.map(f => ({ id: f.id, nombre: f.nombre, creado: f.creado, ultimoUso: f.ultimo_uso }));
  }

  revocar(id: string): boolean {
    return this.db.prepare('DELETE FROM dispositivos WHERE id = ?').run(id).changes > 0;
  }

  // ---------- perfil ----------
  leerPerfil(): { revision: number; listas: Lista[] } {
    const f = this.db.prepare('SELECT revision, listas FROM perfil WHERE id = 1').get() as { revision: number; listas: string } | undefined;
    if (f) return { revision: f.revision, listas: JSON.parse(f.listas) as Lista[] };
    return { revision: 0, listas: perfilDeFabrica() };
  }

  /** Guarda solo si nadie lo ha cambiado desde la revisión que conocía quien edita. */
  guardarPerfil(revisionConocida: number, listas: Lista[]): ResultadoGuardar {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const actual = this.leerPerfil();
      if (actual.revision !== revisionConocida) { this.db.exec('ROLLBACK'); return { ok: false, ...actual }; }
      const revision = actual.revision + 1;
      this.db.prepare(`INSERT INTO perfil (id, revision, listas, cambiado) VALUES (1, ?, ?, ?)
                       ON CONFLICT(id) DO UPDATE SET revision = excluded.revision, listas = excluded.listas, cambiado = excluded.cambiado`)
        .run(revision, JSON.stringify(listas), new Date().toISOString());
      this.db.exec('COMMIT');
      return { ok: true, revision };
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    }
  }

  // ---------- imágenes ----------
  /** El id es el SHA-256 del archivo ya convertido: la misma imagen se guarda una sola vez. */
  guardarImagen(datos: Buffer, tipo: string): string {
    const idImg = createHash('sha256').update(datos).digest('hex');
    this.db.prepare('INSERT OR IGNORE INTO imagenes (id, tipo, datos, creado) VALUES (?, ?, ?, ?)')
      .run(idImg, tipo, datos, new Date().toISOString());
    return idImg;
  }

  imagen(idImg: string): { tipo: string; datos: Buffer } | null {
    const f = this.db.prepare('SELECT tipo, datos FROM imagenes WHERE id = ?').get(idImg) as { tipo: string; datos: Uint8Array } | undefined;
    return f ? { tipo: f.tipo, datos: Buffer.from(f.datos) } : null;
  }

  cerrar(): void { this.db.close(); }
}
