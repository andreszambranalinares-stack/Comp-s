// Reparto de los datos en vivo (ficha 14). Cada pestaña de tablet dice qué widgets ve; un solo temporizador
// lee la unión de todo lo pedido y da a cada pestaña solo lo suyo. Nada de esto va al log: los títulos son privados.
import { INTERVALO_SENSORES_MS, type FuenteSensores, type Lecturas, type TipoSensor } from './sensores-tipos.ts';

interface Suscripcion { tipos: Set<TipoSensor>; enviar: (datos: Lecturas) => void; portada?: string | null }

/** Fuente vacía para cuando no hay sensores (pruebas, o un PC sin ellos): todo null. */
export const sinSensores: FuenteSensores = {
  async leer(tipos) { return Object.fromEntries([...tipos].map(t => [t, null])) as Lecturas; },
  parar() { /* nada que parar */ },
};

export class RepartoSensores {
  private readonly subs = new Map<object, Suscripcion>();
  private readonly pendientes = new Set<object>();
  private temporizador: ReturnType<typeof setInterval> | null = null;
  private leyendo = false;
  private readonly fuente: FuenteSensores;
  private readonly intervalo: number;

  constructor(fuente: FuenteSensores, intervalo = INTERVALO_SENSORES_MS) {
    this.fuente = fuente; this.intervalo = intervalo;
  }

  /** Cambia lo que mira una pestaña. Con tipos nuevos responde enseguida, sin esperar al ciclo. */
  suscribir(quien: object, tipos: readonly TipoSensor[], enviar: (datos: Lecturas) => void) {
    if (!tipos.length) return this.quitar(quien);
    const antes = this.subs.get(quien);
    const nuevos = new Set(tipos);
    this.subs.set(quien, { tipos: nuevos, enviar, portada: antes?.portada });
    if (!antes || [...nuevos].some(t => !antes.tipos.has(t))) { this.pendientes.add(quien); void this.ciclo(true); }
    if (!this.temporizador) {
      this.temporizador = setInterval(() => void this.ciclo(false), this.intervalo);
      this.temporizador.unref();
    }
  }

  quitar(quien: object) {
    this.subs.delete(quien);
    this.pendientes.delete(quien);
    if (!this.subs.size && this.temporizador) {
      clearInterval(this.temporizador);
      this.temporizador = null;
      this.fuente.parar();
    }
  }

  /** Cuántas pestañas miran algo (para las pruebas). */
  get suscritos() { return this.subs.size; }
  get activo() { return this.temporizador !== null; }

  /** Una lectura para todos, o solo para las pestañas que acaban de pedir algo. Nunca dos a la vez. */
  private async ciclo(soloPendientes: boolean) {
    if (this.leyendo) return; // si había pendientes, se atienden al terminar esta lectura
    const destinos = soloPendientes ? [...this.pendientes] : [...this.subs.keys()];
    this.pendientes.clear();
    const tipos = new Set<TipoSensor>();
    for (const q of destinos) for (const t of this.subs.get(q)?.tipos ?? []) tipos.add(t);
    if (!tipos.size) return;
    this.leyendo = true;
    let datos: Lecturas = {};
    try { datos = await this.fuente.leer(tipos); } catch { /* la fuente no debería lanzar; si lo hace, todo null */ }
    finally { this.leyendo = false; }
    for (const q of destinos) {
      const s = this.subs.get(q);
      if (s) this.entregar(s, datos);
    }
    if (this.pendientes.size) void this.ciclo(true);
  }

  private entregar(s: Suscripcion, datos: Lecturas) {
    const r: Record<string, unknown> = {};
    for (const t of s.tipos) r[t] = datos[t] ?? null;
    // La portada pesa: a cada pestaña solo se le manda cuando cambia.
    const m = datos.musica;
    if (s.tipos.has('musica') && m) {
      const { portada, ...resto } = m;
      const p = portada ?? null;
      r.musica = p === s.portada ? resto : { ...resto, portada: p };
      s.portada = p;
    } else if (s.tipos.has('musica')) s.portada = undefined;
    try { s.enviar(r as Lecturas); } catch { /* socket cerrándose */ }
  }
}

// Un reparto por fuente: las dos apps (tablet y PC) comparten la fuente y, con ella, el temporizador.
const repartos = new WeakMap<FuenteSensores, RepartoSensores>();
export function repartoPara(fuente: FuenteSensores, intervalo?: number): RepartoSensores {
  let r = repartos.get(fuente);
  if (!r) repartos.set(fuente, (r = new RepartoSensores(fuente, intervalo)));
  return r;
}
