import { retrato, retratoRadio } from '../arte/personas';
import type { Linea, Opcion } from '../historia/motor';
import { PERSONAJES } from '../historia/personajes';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** Milisegundos por letra del efecto de máquina de escribir. */
const MS_LETRA = new URLSearchParams(location.search).has('veloz') ? 1 : 24;

/**
 * El cuadro de diálogo: escribe la línea letra por letra, espera un clic
 * (o Espacio/Enter) y muestra las decisiones con atajos 1, 2 y 3.
 */
export class Dialogo {
  private caja = $<HTMLElement>('dialogo');
  private quien = $<HTMLElement>('quien');
  private texto = $<HTMLParagraphElement>('texto');
  private opciones = $<HTMLDivElement>('opciones');
  private lienzo = $<HTMLCanvasElement>('retrato');
  private retratos = new Map<string, HTMLCanvasElement>();
  private avanzar?: () => void;
  private elegir?: (i: number) => void;
  private pausado = false;

  /** Ganchos de sonido: una letra escrita y una decisión que aparece. */
  alEscribir?: (quien: string, letra: string) => void;
  alDecidir?: () => void;

  constructor() {
    this.caja.addEventListener('click', (ev) => {
      if ((ev.target as HTMLElement).closest('#opciones')) return;
      this.avanzar?.();
    });
    window.addEventListener('keydown', (ev) => {
      if (this.pausado || this.caja.hidden) return;
      if (ev.key === ' ' || ev.key === 'Enter') {
        if (this.avanzar) {
          ev.preventDefault();
          this.avanzar();
        }
      }
      const n = Number(ev.key);
      if (this.elegir && n >= 1 && n <= 9) {
        const b = this.opciones.children[n - 1] as HTMLButtonElement | undefined;
        if (b) {
          ev.preventDefault();
          b.click();
        }
      }
    });
  }

  set pausa(v: boolean) {
    this.pausado = v;
  }

  mostrar(v: boolean): void {
    this.caja.hidden = !v;
  }

  private pintarRetrato(quien: string): void {
    const sin = quien === 'narrador' || !PERSONAJES[quien];
    this.caja.classList.toggle('sin-retrato', sin);
    this.caja.classList.toggle('narrador', quien === 'narrador');
    if (sin) return;
    let c = this.retratos.get(quien);
    if (!c) {
      c = quien === 'radio' ? retratoRadio() : retrato(quien);
      this.retratos.set(quien, c);
    }
    const ctx = this.lienzo.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 22, 22);
    ctx.drawImage(c, 0, 0);
  }

  /** Muestra una línea y resuelve cuando el jugador la da por leída. */
  decir(l: Linea): Promise<void> {
    this.mostrar(true);
    this.opciones.replaceChildren();
    this.pintarRetrato(l.quien);
    const p = PERSONAJES[l.quien];
    this.quien.textContent = p?.nombre ?? '';
    this.quien.style.color = p?.color ?? '';
    this.caja.classList.remove('listo');

    return new Promise((ok) => {
      const letras = [...l.texto];
      let i = 0;
      this.texto.textContent = '';
      const reducido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      let reloj = 0;
      const terminar = () => {
        window.clearInterval(reloj);
        this.texto.textContent = l.texto;
        this.caja.classList.add('listo');
        this.avanzar = () => {
          this.avanzar = undefined;
          this.caja.classList.remove('listo');
          ok();
        };
      };
      if (reducido) return terminar();
      this.avanzar = terminar;
      reloj = window.setInterval(() => {
        if (this.pausado) return;
        i += 1;
        this.alEscribir?.(l.quien, letras[i - 1] ?? '');
        this.texto.textContent = letras.slice(0, i).join('');
        if (i >= letras.length) terminar();
      }, MS_LETRA);
    });
  }

  /** Muestra las decisiones; la última línea dicha queda arriba como contexto. */
  decidir(ops: Opcion[]): Promise<number> {
    this.mostrar(true);
    this.caja.classList.remove('listo');
    if (!this.texto.textContent) {
      this.caja.classList.add('sin-retrato');
      this.quien.textContent = '';
    }
    return new Promise((ok) => {
      const botones = ops.map((o, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        const num = document.createElement('span');
        num.className = 'num';
        num.textContent = String(i + 1);
        const t = document.createElement('span');
        t.textContent = o.texto;
        b.append(num, t);
        b.addEventListener('click', () => {
          this.elegir = undefined;
          this.opciones.replaceChildren();
          ok(i);
        });
        return b;
      });
      this.opciones.replaceChildren(...botones);
      this.alDecidir?.();
      // Sin enfoque automático: si no, Espacio (que pasa el texto) elegiría la primera opción.
      this.elegir = ok;
    });
  }

  limpiar(): void {
    this.texto.textContent = '';
    this.quien.textContent = '';
    this.opciones.replaceChildren();
    this.avanzar = undefined;
    this.elegir = undefined;
  }
}
