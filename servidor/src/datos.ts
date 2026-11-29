// Base de datos SQLite. Usa node:sqlite, incluido en Node, así no hay módulos nativos que compilar.
import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes, randomUUID } from 'node:crypto';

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
];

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

  cerrar(): void { this.db.close(); }
}
