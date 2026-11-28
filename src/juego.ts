import type { Calle } from './escena/Calle';
import type { Sonido } from './audio/sonido';
import type { Dialogo } from './ui/dialogo';
import { NOMBRE_PARADA } from './arte/ciudad';
import { hora, Motor, pesos, type Accion, type Estado } from './historia/motor';
import { INICIO, NOCHE } from './historia/noche';

const CLAVE = 'ultimo-bus:partida';

/** Orden de las paradas, para mostrar la siguiente en el HUD. */
const RUTA = ['terminal-sur', 'mercado', 'hospital', 'universidad', 'esperanza', 'puente', 'avenida', 'terminal-norte'];

export interface Guardado {
  version: 1;
  decisiones: number[];
}

export function partidaGuardada(): Guardado | null {
  try {
    const t = localStorage.getItem(CLAVE);
    if (!t) return null;
    const g = JSON.parse(t) as Guardado;
    return g?.version === 1 && Array.isArray(g.decisiones) && g.decisiones.length > 0 ? g : null;
  } catch {
    return null;
  }
}

function guardar(decisiones: number[]): void {
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ version: 1, decisiones } satisfies Guardado));
  } catch {
    // Sin almacenamiento: la partida no se recuerda.
  }
}

export function borrarPartida(): void {
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    // nada
  }
}

/** Conecta el motor de la historia con la escena, el diálogo, el HUD y el sonido. */
export class Juego {
  private motor!: Motor;
  private decisiones: number[] = [];
  private horaMostrada = 0;
  private animHora = 0;
  private corriendo = false;
  /** Cambia en cada partida nueva para cortar el bucle de la anterior. */
  private turno = 0;

  constructor(
    private readonly calle: Calle,
    private readonly dialogo: Dialogo,
    private readonly sonido: Sonido,
    private readonly alTerminar: (e: Estado) => void,
  ) {}

  get estado(): Estado {
    return this.motor.estado;
  }

  /** Empieza de cero, o repite en silencio las decisiones guardadas y sigue desde ahí. */
  async empezar(decisiones: number[] = []): Promise<void> {
    const turno = ++this.turno;
    this.motor = new Motor(NOCHE, INICIO);
    this.decisiones = [];
    this.calle.reiniciar();
    this.dialogo.limpiar();
    let andando = false;
    let restaurado = false;
    if (decisiones.length) {
      let k = 0;
      for (let pasos = 0; pasos < 2000 && !this.motor.terminado; pasos++) {
        if (this.motor.opciones().length) {
          if (k >= decisiones.length) break;
          const i = decisiones[k++]!;
          if (i >= this.motor.opciones().length) break;
          this.motor.elegir(i);
          this.decisiones.push(i);
        } else this.motor.continuar();
        for (const a of this.motor.actual.acciones ?? []) {
          if (a.tipo === 'conducir') andando = true;
          if (a.tipo === 'detener') andando = false;
        }
      }
      this.calle.restaurar(this.motor.estado, !andando);
      restaurado = true;
    }
    this.horaMostrada = this.motor.estado.minutos;
    const aqui = this.motor.estado.parada;
    const siguiente = RUTA[RUTA.indexOf(aqui) + 1];
    this.pintarHud(andando || !siguiente ? aqui : siguiente);
    this.sonido.motor(andando ? 'andando' : 'quieto');
    this.sonido.musica(null);
    this.corriendo = true;
    await this.bucle(turno, restaurado);
  }

  detener(): void {
    this.turno++;
    this.corriendo = false;
  }

  private async bucle(turno: number, saltarAcciones: boolean): Promise<void> {
    let saltar = saltarAcciones;
    while (this.corriendo && turno === this.turno) {
      const nodo = this.motor.actual;
      if (!saltar) for (const a of nodo.acciones ?? []) await this.accion(a, nodo.id);
      saltar = false;
      if (turno !== this.turno) return;
      this.calle.sincronizar(this.motor.estado);
      this.pintarCaja();
      if (!this.animHora) this.irAHora(this.motor.estado.minutos, 600);

      for (const l of this.motor.lineas()) {
        await this.dialogo.decir(l);
        if (turno !== this.turno) return;
      }

      if (this.motor.terminado) {
        this.corriendo = false;
        borrarPartida();
        this.dialogo.mostrar(false);
        this.alTerminar(this.motor.estado);
        return;
      }

      const ops = this.motor.opciones();
      if (ops.length) {
        const i = await this.dialogo.decidir(ops);
        if (turno !== this.turno) return;
        this.decisiones.push(i);
        this.motor.elegir(i);
        guardar(this.decisiones);
      } else this.motor.continuar();
    }
  }

  private async accion(a: Accion, nodo: string): Promise<void> {
    const e = this.motor.estado;
    switch (a.tipo) {
      case 'conducir':
        this.calle.arrancar();
        this.sonido.puerta();
        this.sonido.motor('andando');
        this.pintarHud(a.hacia);
        this.irAHora(e.minutos, 5200);
        break;
      case 'detener':
        await this.calle.detener(e.parada);
        this.sonido.motor('quieto');
        this.sonido.puerta();
        if (e.parada === 'terminal-norte') this.sonido.musica(null);
        break;
      case 'subir':
        await this.calle.subir(a.pasajero, e);
        break;
      case 'bajar':
        await this.calle.bajar(a.pasajero);
        break;
      case 'musica':
        if (a.on) this.sonido.musica(nodo === 'cancion' ? 'guitarra' : 'radio');
        else this.sonido.musica(null);
        break;
      case 'fiesta':
        this.calle.fiesta(a.gente);
        break;
      case 'apagar':
        this.sonido.motor('apagado');
        this.sonido.musica('cierre');
        await this.calle.apagar();
        break;
      case 'fin':
        break;
    }
  }

  private pintarHud(hacia: string): void {
    const i = RUTA.indexOf(hacia);
    const proxima = hacia === 'los-pinos' ? 'Los Pinos (desvío)' : NOMBRE_PARADA[i >= 0 ? hacia : 'terminal-norte'];
    document.getElementById('parada')!.textContent = proxima ?? '';
    this.pintarCaja();
    document.getElementById('hora')!.textContent = hora(this.horaMostrada);
  }

  private pintarCaja(): void {
    document.getElementById('caja')!.textContent = pesos(this.motor.estado.caja);
  }

  /** Anima el reloj del HUD hasta la hora del estado, minuto a minuto. */
  private irAHora(destino: number, ms: number): void {
    window.cancelAnimationFrame(this.animHora);
    const desde = this.horaMostrada;
    if (Math.round(desde) === Math.round(destino)) return;
    const t0 = performance.now();
    const paso = (t: number) => {
      const f = Math.min(1, (t - t0) / ms);
      this.horaMostrada = desde + (destino - desde) * f;
      document.getElementById('hora')!.textContent = hora(Math.floor(this.horaMostrada));
      if (f < 1) this.animHora = window.requestAnimationFrame(paso);
      else this.animHora = 0;
    };
    this.animHora = window.requestAnimationFrame(paso);
  }
}
