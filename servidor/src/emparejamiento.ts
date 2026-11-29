// Código de emparejamiento: 6 cifras, caduca a los 2 minutos y admite 5 intentos.
// Solo hay un código activo; pedir otro anula el anterior.
import { randomInt, timingSafeEqual } from 'node:crypto';

export const DURACION_MS = 2 * 60 * 1000;
export const INTENTOS = 5;

export type ResultadoCodigo =
  | { ok: true }
  | { ok: false; motivo: 'sin-codigo' | 'caducado' | 'agotado' | 'incorrecto'; quedan: number };

export class Emparejamiento {
  private codigo: string | null = null;
  private caduca = 0;
  private quedan = 0;
  private readonly ahora: () => number;

  constructor(ahora: () => number = Date.now) { this.ahora = ahora; }

  nuevo(): { codigo: string; caduca: number; intentos: number } {
    this.codigo = String(randomInt(0, 1_000_000)).padStart(6, '0');
    this.caduca = this.ahora() + DURACION_MS;
    this.quedan = INTENTOS;
    return { codigo: this.codigo, caduca: this.caduca, intentos: this.quedan };
  }

  /** Solo para la ventana del PC, que es la que muestra el código. */
  estado(): { activo: boolean; codigo: string | null; caduca: number; intentos: number } {
    const activo = this.codigo !== null && this.ahora() < this.caduca && this.quedan > 0;
    return { activo, codigo: activo ? this.codigo : null, caduca: activo ? this.caduca : 0, intentos: activo ? this.quedan : 0 };
  }

  anular(): void { this.codigo = null; }

  /** Comprueba un código. Si es correcto, se consume y no vale para una segunda tablet. */
  comprobar(intento: string): ResultadoCodigo {
    if (this.codigo === null) return { ok: false, motivo: 'sin-codigo', quedan: 0 };
    if (this.ahora() >= this.caduca) { this.codigo = null; return { ok: false, motivo: 'caducado', quedan: 0 }; }
    const a = Buffer.from(intento.padEnd(6).slice(0, 6));
    const b = Buffer.from(this.codigo);
    if (intento.length === 6 && timingSafeEqual(a, b)) { this.codigo = null; return { ok: true }; }
    this.quedan--;
    if (this.quedan <= 0) { this.codigo = null; return { ok: false, motivo: 'agotado', quedan: 0 }; }
    return { ok: false, motivo: 'incorrecto', quedan: this.quedan };
  }
}
