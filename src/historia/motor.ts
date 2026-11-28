/**
 * Motor de la historia: recorre un grafo de nodos con líneas de diálogo,
 * decisiones y efectos sobre el estado (hora, caja, recuerdos de la noche).
 * No sabe nada de Phaser ni del DOM: la escena y la interfaz lo consultan.
 */

/** Lo que recuerda la noche: banderas y contadores con nombre. */
export type Vars = Record<string, number | boolean>;

export interface Estado {
  /** Minutos desde la medianoche anterior (23:10 = 1390; pasada la medianoche sigue sumando). */
  minutos: number;
  /** Plata recogida en pasajes, en pesos. */
  caja: number;
  vars: Vars;
  /** Pasajeros que van en el bus ahora mismo. */
  aBordo: string[];
  /** Parada en la que está o hacia la que va el bus. */
  parada: string;
}

export type Condicion = (e: Estado) => boolean;
export type Efecto = (e: Estado) => void;

export interface Linea {
  /** Id del personaje que habla, o 'narrador'. */
  quien: string;
  texto: string;
  si?: Condicion;
}

export interface Opcion {
  texto: string;
  ir: string;
  si?: Condicion;
  efecto?: Efecto;
  /** Minutos que cuesta la decisión (esperar, desviarse). */
  minutos?: number;
}

/** Lo que la escena tiene que mostrar al entrar en un nodo. */
export type Accion =
  | { tipo: 'subir'; pasajero: string }
  | { tipo: 'bajar'; pasajero: string }
  | { tipo: 'conducir'; hacia: string; minutos: number }
  | { tipo: 'detener' }
  | { tipo: 'musica'; on: boolean }
  /** Los compañeros esperando en la terminal (cuántos alcanzaron a quedarse). */
  | { tipo: 'fiesta'; gente: number }
  /** Se apaga el motor y las luces de adentro. */
  | { tipo: 'apagar' }
  | { tipo: 'fin' };

export interface Nodo {
  id: string;
  lineas: Linea[];
  /** Se ejecutan al entrar en el nodo, antes de mostrar las líneas. */
  acciones?: Accion[];
  efecto?: Efecto;
  opciones?: Opcion[];
  /** Siguiente nodo cuando no hay opciones (o una función que lo decide según el estado). */
  ir?: string | ((e: Estado) => string);
}

export type Historia = Record<string, Nodo>;

/** El último bus sale de la Terminal del Sur a las 11:10 p. m. */
export const HORA_INICIO = 23 * 60 + 10;

export function estadoInicial(): Estado {
  return { minutos: HORA_INICIO, caja: 0, vars: {}, aBordo: [], parada: 'terminal-sur' };
}

/** "11:05 p. m." a partir de minutos (pasa de la medianoche sin problema). */
export function hora(minutos: number): string {
  const m = ((Math.round(minutos) % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m % 60).padStart(2, '0')} ${h24 < 12 ? 'a. m.' : 'p. m.'}`;
}

export function pesos(n: number): string {
  return `$${Math.round(n).toLocaleString('es-CO').replace(/,/g, '.')}`;
}

/** Sustituye {hora}, {caja} y {var:nombre} en un texto. */
export function interpolar(texto: string, e: Estado): string {
  return texto
    .replace(/\{hora\}/g, hora(e.minutos))
    .replace(/\{caja\}/g, pesos(e.caja))
    .replace(/\{var:([\w-]+)\}/g, (_, k: string) => String(e.vars[k] ?? ''));
}

export function num(e: Estado, k: string): number {
  const v = e.vars[k];
  return typeof v === 'number' ? v : v ? 1 : 0;
}

export function sumar(e: Estado, k: string, n = 1): void {
  e.vars[k] = num(e, k) + n;
}

export class Motor {
  readonly estado: Estado;
  private nodo: Nodo;
  /** Ids de nodos visitados, en orden (para depurar y para las pruebas). */
  readonly recorrido: string[] = [];

  constructor(
    private readonly historia: Historia,
    inicio: string,
    estado: Estado = estadoInicial(),
  ) {
    this.estado = estado;
    this.nodo = this.buscar(inicio);
    this.entrar();
  }

  private buscar(id: string): Nodo {
    const n = this.historia[id];
    if (!n) throw new Error(`Nodo inexistente: ${id}`);
    return n;
  }

  private entrar(): void {
    this.recorrido.push(this.nodo.id);
    this.nodo.efecto?.(this.estado);
    for (const a of this.nodo.acciones ?? []) this.aplicar(a);
  }

  private aplicar(a: Accion): void {
    const e = this.estado;
    if (a.tipo === 'subir' && !e.aBordo.includes(a.pasajero)) e.aBordo.push(a.pasajero);
    if (a.tipo === 'bajar') e.aBordo = e.aBordo.filter((p) => p !== a.pasajero);
    if (a.tipo === 'conducir') {
      e.minutos += a.minutos;
      e.parada = a.hacia;
    }
  }

  get actual(): Nodo {
    return this.nodo;
  }

  get terminado(): boolean {
    return (this.nodo.acciones ?? []).some((a) => a.tipo === 'fin');
  }

  /** Líneas del nodo actual que cumplen su condición, ya interpoladas. */
  lineas(): Linea[] {
    return this.nodo.lineas.filter((l) => !l.si || l.si(this.estado)).map((l) => ({ ...l, texto: interpolar(l.texto, this.estado) }));
  }

  /** Opciones disponibles ahora (las que cumplen su condición). */
  opciones(): Opcion[] {
    return (this.nodo.opciones ?? []).filter((o) => !o.si || o.si(this.estado)).map((o) => ({ ...o, texto: interpolar(o.texto, this.estado) }));
  }

  /** Avanza un nodo sin opciones. */
  continuar(): void {
    if (this.opciones().length > 0) throw new Error(`El nodo ${this.nodo.id} espera una decisión`);
    if (!this.nodo.ir) throw new Error(`El nodo ${this.nodo.id} no tiene salida`);
    const ir = typeof this.nodo.ir === 'function' ? this.nodo.ir(this.estado) : this.nodo.ir;
    this.nodo = this.buscar(ir);
    this.entrar();
  }

  /** Elige la opción i de las disponibles. */
  elegir(i: number): void {
    const o = this.opciones()[i];
    if (!o) throw new Error(`Opción ${i} no disponible en ${this.nodo.id}`);
    // Se busca la original (sin interpolar) para aplicar su efecto.
    const original = (this.nodo.opciones ?? []).filter((x) => !x.si || x.si(this.estado))[i]!;
    original.efecto?.(this.estado);
    if (original.minutos) this.estado.minutos += original.minutos;
    this.nodo = this.buscar(original.ir);
    this.entrar();
  }
}

/** Revisa que todos los enlaces del grafo apunten a nodos que existen. */
export function enlacesRotos(h: Historia): string[] {
  const rotos: string[] = [];
  for (const n of Object.values(h)) {
    if (typeof n.ir === 'string' && !h[n.ir]) rotos.push(`${n.id} -> ${n.ir}`);
    for (const o of n.opciones ?? []) if (!h[o.ir]) rotos.push(`${n.id} -> ${o.ir}`);
    const fin = (n.acciones ?? []).some((a) => a.tipo === 'fin');
    if (!fin && !n.ir && !(n.opciones ?? []).length) rotos.push(`${n.id} no tiene salida`);
  }
  return rotos;
}
