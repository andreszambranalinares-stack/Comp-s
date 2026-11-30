// Motor de macros: cola, ejecución paso a paso, Parar y liberación de teclas.
// Reglas (especificación §7): solo una macro a la vez, hasta 5 en cola, al terminar se suelta todo,
// si se corta la conexión la macro en curso termina y las pendientes de esa tablet se descartan.
import { randomUUID } from 'node:crypto';
import { ErrorAyudante, type Ayudante } from './ayudante.ts';
import { ErrorLanzador, type Lanzador } from './lanzador.ts';
import { argumentosWeb, type FuenteApps, type ModoWeb } from './apps.ts';
import { ACCIONES_CON_CUENTA, aplanar, msEspera, NOMBRE_PASO, ORDEN_SISTEMA, teclaAhk, teclaMod, trozosTexto, validarPaso, type Paso } from './pasos.ts';

export const MAX_COLA = 5;

export type EstadoTrabajo = 'cola' | 'ejecutando' | 'ok' | 'parcial' | 'fallo' | 'parada' | 'rechazada';

export interface Estado {
  type: 'run.status';
  run: string;
  req: string;
  key: string | null;
  estado: EstadoTrabajo;
  paso?: number;
  total?: number;
  pasoId?: string;
  error?: string;
  /** Nivel y silencio tras un paso de volumen o micrófono: «44,0». */
  audio?: string;
  /** Reiniciar o apagar: milisegundos de cuenta atrás antes de mandarlo a Windows. Parar la cancela. */
  cuentaAtras?: number;
}

interface Trabajo {
  id: string;
  req: string;
  dispositivo: string;
  tecla: string | null;
  pasos: Paso[];
  continuar: boolean;
  cancelado: boolean;
  despertar: (() => void) | null;
  mantenidas: Set<string>;
  recibido: number;
  /** Paso en curso, para los estados que manda el propio paso. */
  indice: number;
  audio?: string;
}

export interface OpcionesMotor {
  ayudante: Ayudante;
  enviar: (dispositivo: string, estado: Estado) => void;
  /** Abre una web: con el predeterminado o, si se indica, con ese navegador y sus argumentos. */
  abrirWeb: (url: string, con?: { exe: string; args: string[] }) => void;
  /** Apps del menú Inicio y navegadores del PC. Sin ella, «Abrir app» y los navegadores fallan con aviso. */
  apps?: FuenteApps;
  /** Abre programas y ejecuta scripts. Si falta, esos pasos fallan con un aviso. */
  lanzar?: Lanzador;
  /** Registro sin datos de las macros (CA-14): solo tipos, cantidades y resultado. */
  registro?: (mensaje: string, datos: Record<string, unknown>) => void;
  /** Cuenta atrás de reiniciar y apagar. 10 s por defecto; las pruebas la acortan. */
  cuentaAtrasMs?: number;
}

const MSG: Record<string, string> = {
  'sin-autohotkey': 'No encuentro AutoHotkey en el PC. Ejecuta «npm run preparar» y vuelve a abrir Compás.',
  'ayudante-cerrado': 'El ayudante de Windows se cerró. Vuelve a intentarlo.',
  'sin-respuesta': 'Windows tardó demasiado en responder. Vuelve a intentarlo.',
  'sin-dispositivo-vol': 'No hay ninguna salida de sonido activa en Windows.',
  'sin-dispositivo-mic': 'No hay ningún micrófono activo en Windows.',
  'sin-lanzador': 'Este PC no puede abrir programas desde Compás.',
  'no-existe': 'No encuentro el archivo. Elige la ruta de nuevo en la ventana del PC.',
  'no-arranca': 'Windows no pudo abrirlo. Comprueba que el programa funciona fuera de Compás.',
  'script-error': 'El script terminó con un error.',
  bloqueado: 'El PC está bloqueado. Desbloquea el PC y vuelve a intentarlo.',
  'ventana-elevada': 'La ventana de delante está abierta como administrador y Windows no deja mandarle teclas. Pon otra ventana delante o abre ese programa sin administrador.',
  'atajo-reservado': 'Windows no deja simular Ctrl+Alt+Supr. Para bloquear el PC usa el paso «Windows».',
  'windows-rechazo': 'Windows no lo permitió. Puede que una directiva del PC lo impida.',
  'sin-apps': 'Este PC no puede abrir apps desde Compás.',
  'app-no-existe': 'Esa app ya no está instalada. Elige otra en el editor.',
  'app-no-valida': 'Esa app no es válida. Elige otra en el editor.',
  caducada: 'Windows tardó demasiado en responder. Vuelve a intentarlo.',
};

export class Motor {
  private actual: Trabajo | null = null;
  private cola: Trabajo[] = [];
  private readonly vistos = new Map<string, string[]>();
  private readonly o: OpcionesMotor;
  /** Milisegundos desde que llega el toque hasta que sale la primera orden (CA-05). */
  readonly latencias: number[] = [];

  constructor(o: OpcionesMotor) { this.o = o; }

  get ocupado(): boolean { return !!this.actual; }

  /** En pausa (desde el icono de la bandeja) no se acepta ninguna macro nueva. */
  pausado = false;

  /** Pide ejecutar una lista de pasos. Devuelve false si se descarta (petición repetida). */
  pedir(dispositivo: string, req: string, tecla: string | null, pasosBrutos: Paso[], onError: 'stop' | 'continue'): boolean {
    // El mismo número de petición nunca se ejecuta dos veces (p. ej., un reintento tras reconectar).
    const vistos = this.vistos.get(dispositivo) ?? [];
    if (vistos.includes(req)) return false;
    vistos.push(req);
    if (vistos.length > 200) vistos.shift();
    this.vistos.set(dispositivo, vistos);

    const base = { type: 'run.status' as const, run: randomUUID(), req, key: tecla };
    const rechazar = (error: string) => { this.o.enviar(dispositivo, { ...base, estado: 'rechazada', error }); return true; };

    if (this.pausado) return rechazar('Compás está en pausa en el PC. Reanúdalo desde el icono de la bandeja.');
    for (const p of pasosBrutos) {
      const e = validarPaso(p);
      if (e) return rechazar(e);
    }
    let pasos: Paso[];
    try { pasos = aplanar(pasosBrutos); } catch { return rechazar('La macro tiene demasiados pasos al repetirse. Reduce las repeticiones.'); }
    if (!pasos.length) return rechazar('No hay pasos activos que ejecutar.');
    if (this.actual && this.cola.length >= MAX_COLA) return rechazar(`Ya hay ${MAX_COLA} macros esperando. Espera a que terminen o toca Parar.`);

    const t: Trabajo = {
      id: base.run, req, dispositivo, tecla, pasos, continuar: onError === 'continue',
      cancelado: false, despertar: null, mantenidas: new Set(), recibido: performance.now(), indice: 0,
    };
    if (this.actual) {
      this.cola.push(t);
      this.o.enviar(dispositivo, { ...base, estado: 'cola', total: pasos.length });
    } else {
      void this.correr(t);
    }
    return true;
  }

  /** Para una ejecución concreta o todas. Solo se pueden parar las propias, salvo «todas». */
  cancelar(dispositivo: string, run: string | 'todas'): void {
    const afectados = run === 'todas' ? [...this.cola, ...(this.actual ? [this.actual] : [])] :
      [...this.cola, ...(this.actual ? [this.actual] : [])].filter(t => t.id === run && t.dispositivo === dispositivo);
    for (const t of afectados) {
      if (t === this.actual) { t.cancelado = true; t.despertar?.(); continue; }
      this.cola = this.cola.filter(x => x !== t);
      this.o.enviar(t.dispositivo, { type: 'run.status', run: t.id, req: t.req, key: t.tecla, estado: 'parada' });
    }
  }

  /** Se cortó la conexión de una tablet: lo pendiente suyo se descarta y no se reenvía al volver. */
  desconectado(dispositivo: string): void {
    this.cola = this.cola.filter(t => t.dispositivo !== dispositivo);
  }

  private esperar(t: Trabajo, ms: number): Promise<void> {
    if (ms <= 0 || t.cancelado) return Promise.resolve();
    return new Promise(ok => {
      const fin = () => { clearTimeout(tm); t.despertar = null; ok(); };
      const tm = setTimeout(fin, ms);
      t.despertar = fin;
    });
  }

  private async correr(t: Trabajo): Promise<void> {
    this.actual = t;
    const base = { type: 'run.status' as const, run: t.id, req: t.req, key: t.tecla };
    let resultado: EstadoTrabajo = 'ok';
    let error: string | undefined;
    let fallos = 0;
    try {
      if (await this.o.ayudante.orden('bloqueado') === '1') throw new ErrorAyudante('bloqueado');
      this.latencias.push(performance.now() - t.recibido);
      if (this.latencias.length > 1000) this.latencias.shift();
      for (let i = 0; i < t.pasos.length; i++) {
        if (t.cancelado) { resultado = 'parada'; break; }
        const p = t.pasos[i]!;
        t.indice = i;
        this.o.enviar(t.dispositivo, { ...base, estado: 'ejecutando', paso: i, total: t.pasos.length, pasoId: p.id });
        try {
          await this.paso(t, p);
        } catch (e) {
          const msg = `«${NOMBRE_PASO[p.type]}»: ${this.mensaje(e, p)}`;
          if (t.continuar) { fallos++; error = msg; continue; }
          resultado = 'fallo'; error = msg; break;
        }
      }
      if (resultado === 'ok' && t.cancelado) resultado = 'parada';
      if (resultado === 'ok' && fallos) resultado = 'parcial';
    } catch (e) {
      resultado = 'fallo';
      error = this.mensaje(e, null);
    } finally {
      // Pase lo que pase, nada se queda pulsado.
      try { await this.o.ayudante.orden('soltar', [...t.mantenidas]); } catch { /* el ayudante puede no estar */ }
    }
    this.o.registro?.('macro terminada', { estado: resultado, pasos: t.pasos.length, tipos: [...new Set(t.pasos.map(p => p.type))], fallos });
    this.o.enviar(t.dispositivo, { ...base, estado: resultado, total: t.pasos.length, ...(error ? { error } : {}), ...(t.audio ? { audio: t.audio } : {}) });
    this.actual = null;
    const siguiente = this.cola.shift();
    if (siguiente) void this.correr(siguiente);
  }

  private orden(_t: Trabajo, nombre: string, args: (string | number)[] = []): Promise<string> {
    return this.o.ayudante.orden(nombre, args);
  }

  private async paso(t: Trabajo, p: Paso): Promise<void> {
    const d = p.data as Record<string, never>;
    switch (p.type) {
      case 'shortcut': {
        const mods = [...(d.mods as string[])].sort().join('+');
        // Windows se reserva Win+L y Ctrl+Alt+Supr: no hace caso a pulsaciones simuladas.
        if (mods === 'Win' && d.key === 'L') { await this.orden(t, 'bloquear'); return; }
        if (mods === 'Alt+Ctrl' && d.key === 'Supr') throw new ErrorAyudante('atajo-reservado');
        await this.orden(t, 'pulsar', [(d.mods as string[]).map(teclaMod).join(','), teclaAhk(d.key)!]);
        return;
      }
      case 'system': {
        const accion = d.action as string;
        if (ACCIONES_CON_CUENTA.has(accion)) {
          const ms = this.o.cuentaAtrasMs ?? 10000;
          this.o.enviar(t.dispositivo, { type: 'run.status', run: t.id, req: t.req, key: t.tecla, estado: 'ejecutando', paso: t.indice, total: t.pasos.length, pasoId: p.id, cuentaAtras: ms });
          await this.esperar(t, ms);
          if (t.cancelado) return;
        }
        await this.orden(t, ORDEN_SISTEMA[accion]!);
        return;
      }
      case 'hold': {
        const k = teclaAhk(d.key)!;
        await this.orden(t, d.action === 'down' ? 'abajo' : 'arriba', [k]);
        if (d.action === 'down') t.mantenidas.add(k); else t.mantenidas.delete(k);
        return;
      }
      case 'text':
        for (const { trozo, pausa } of trozosTexto(d.text, d.speed)) {
          if (t.cancelado) return;
          await this.orden(t, 'texto', [trozo]);
          await this.esperar(t, pausa);
        }
        return;
      case 'mouse': {
        const a = d.action as string;
        if (a === 'move') await this.orden(t, 'mover', [Math.round(d.x ?? 0), Math.round(d.y ?? 0)]);
        else if (a === 'wheelUp' || a === 'wheelDown') await this.orden(t, 'rueda', [a === 'wheelUp' ? 'up' : 'down', Math.round(d.amount ?? 3)]);
        else await this.orden(t, 'clic', [a]);
        return;
      }
      case 'media': {
        const k = { playpause: 'Media_Play_Pause', prev: 'Media_Prev', next: 'Media_Next', stop: 'Media_Stop' }[d.action as string]!;
        await this.orden(t, 'pulsar', ['', k]);
        return;
      }
      case 'volume':
        try {
          t.audio = await this.orden(t, 'volumen', [d.target, d.action, Math.round(d.value ?? 0)]);
        } catch (e) {
          if (e instanceof ErrorAyudante && e.codigo === 'sin-dispositivo') throw new ErrorAyudante(`sin-dispositivo-${d.target}`);
          throw e;
        }
        return;
      case 'web': {
        if (!d.browser) { this.o.abrirWeb(d.url); return; }
        const nav = await this.buscar(l => l.navegadores.find(n => n.clave === d.browser));
        if (!nav) throw new ErrorAyudante('navegador-no-existe');
        // Nunca se abre en otro navegador sin avisar.
        this.o.abrirWeb(d.url, { exe: nav.exe, args: argumentosWeb(nav.exe, (d.mode ?? 'normal') as ModoWeb, d.url) });
        return;
      }
      case 'app':
        if (!await this.buscar(l => l.apps.find(a => a.id === d.app))) throw new ErrorAyudante('app-no-existe');
        await this.orden(t, 'abrir-app', [d.app]);
        return;
      case 'appkey': {
        if (await this.orden(t, 'existe', [d.program]) !== '1') {
          if (!d.open) throw new ErrorAyudante('sin-ventana');
          if (!await this.buscar(l => l.apps.find(a => a.id === d.open))) throw new ErrorAyudante('app-no-existe');
          await this.orden(t, 'abrir-app', [d.open]);
          const fin = Date.now() + 15_000;
          while (await this.orden(t, 'existe', [d.program]) !== '1') {
            if (t.cancelado) return;
            if (Date.now() >= fin) throw new ErrorAyudante('ventana-no-aparece');
            await this.esperar(t, 200);
          }
          await this.esperar(t, 800);   // recién abierta, la ventana tarda en aceptar teclas
        }
        await this.orden(t, 'atajo-en', [d.program, (d.mods as string[]).map(teclaMod).join(','), teclaAhk(d.key)!]);
        return;
      }
      case 'wait':
        await this.esperar(t, msEspera(d as unknown as Parameters<typeof msEspera>[0]));
        return;
      case 'waitwin': {
        const fin = Date.now() + (d.timeout as number) * 1000;
        while (!t.cancelado) {
          if (await this.orden(t, 'existe', [d.program]) === '1') return;
          if (Date.now() >= fin) throw new ErrorAyudante('ventana-no-aparece');
          await this.esperar(t, 100);
        }
        return;
      }
      case 'window':
        await this.orden(t, d.action === 'focus' ? 'enfocar' : 'cerrar', [d.program]);
        return;
      case 'program':
        if (!this.o.lanzar) throw new ErrorAyudante('sin-lanzador');
        await this.o.lanzar.programa(d.path, d.args ?? '');
        return;
      case 'script': {
        if (!this.o.lanzar) throw new ErrorAyudante('sin-lanzador');
        const parar = new AbortController();
        t.despertar = () => parar.abort();
        try {
          const codigo = await this.o.lanzar.script(d.lang, d.path, parar.signal);
          if (codigo !== 0 && !t.cancelado) throw new ErrorAyudante('script-error');
        } catch (e) {
          if (t.cancelado) return;
          throw e;
        } finally {
          t.despertar = null;
        }
        return;
      }
      case 'repeat':
        return; // ya desplegado por aplanar
    }
  }

/** Busca en la lista de apps del PC y, si no está, la vuelve a leer una vez. */
  private async buscar<T>(f: (l: NonNullable<ReturnType<FuenteApps['lista']>>) => T | undefined): Promise<T | undefined> {
    if (!this.o.apps) throw new ErrorAyudante('sin-apps');
    const l = this.o.apps.lista();
    const r = l ? f(l) : undefined;
    if (r) return r;
    await this.o.apps.leer(true);
    const l2 = this.o.apps.lista();
    return l2 ? f(l2) : undefined;
  }

  private mensaje(e: unknown, p: Paso | null): string {
    const codigo = e instanceof ErrorAyudante || e instanceof ErrorLanzador ? e.codigo : 'desconocido';
    const prog = (p?.data as { program?: string } | undefined)?.program ?? 'el programa';
    switch (codigo) {
      case 'sin-ventana': return `No hay ninguna ventana de ${prog} abierta.`;
      case 'no-se-pudo-enfocar': return `Windows no dejó poner delante ${prog}. Suele pasar si está abierto como administrador.`;
      case 'ventana-no-aparece': return `${prog} no apareció a tiempo.`;
      case 'navegador-no-existe': return `${(p?.data as { browser?: string } | undefined)?.browser ?? 'Ese navegador'} ya no está en este PC. Elige otro navegador en el paso.`;
    }
    return MSG[codigo] ?? 'Windows no aceptó el paso. Vuelve a intentarlo.';
  }
}
