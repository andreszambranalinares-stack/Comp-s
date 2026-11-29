// Ayudante falso para las pruebas: apunta las órdenes en vez de pulsar teclas de verdad.
import { ErrorAyudante, type Ayudante } from '../src/ayudante.ts';

export class AyudanteFalso implements Ayudante {
  readonly ordenes: { nombre: string; args: string[]; t: number }[] = [];
  /** Retraso de cada orden, para simular Windows. */
  retraso = 0;
  bloqueado = false;
  /** Órdenes que fallan con ese código. */
  readonly fallos = new Map<string, string>();
  ventanas = new Set<string>();

  async orden(nombre: string, args: (string | number)[] = []): Promise<string> {
    this.ordenes.push({ nombre, args: args.map(String), t: performance.now() });
    if (this.retraso) await new Promise(r => setTimeout(r, this.retraso));
    const f = this.fallos.get(nombre);
    if (f) throw new ErrorAyudante(f);
    if (nombre === 'bloqueado') return this.bloqueado ? '1' : '0';
    if (nombre === 'existe') return this.ventanas.has(String(args[0])) ? '1' : '0';
    if (nombre === 'volumen') return '50,0';
    if (nombre === 'elegir') return args[0] === 'script' ? 'C:\\Scripts\\copia.ps1' : 'C:\\Windows\\notepad.exe';
    return '';
  }

  /** Órdenes que llegarían a Windows (sin las consultas de estado). */
  acciones(): string[] {
    return this.ordenes.filter(o => o.nombre !== 'bloqueado' && o.nombre !== 'existe').map(o => [o.nombre, ...o.args].join(' '));
  }

  limpiar(): void { this.ordenes.length = 0; this.fallos.clear(); this.bloqueado = false; this.retraso = 0; }
  cerrar(): void { /* nada */ }
}
