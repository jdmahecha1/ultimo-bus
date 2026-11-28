import Phaser from 'phaser';
import { ALTO, ANCHO, ANDEN, CALLE, CALLE_Y, LUGAR_H, LUGAR_PARADERO_X, LUGAR_W, POSTES, TIRA } from '../arte/ciudad';
import { BUS_H, CONDUCTOR_X, PUERTA_X, RUEDA_Y, RUEDAS, VENTANA_Y, puestoX } from '../arte/bus';
import type { Estado } from '../historia/motor';
import { registrarTexturas } from './texturas';

/** ?veloz en la dirección acelera todo (solo para las pruebas automáticas). */
const ESCALA = new URLSearchParams(location.search).has('veloz') ? 5 : 1;
const BUS_Y = 134;
/** Velocidad de crucero del bus, en píxeles por segundo. */
const CRUCERO = 95;
/** Distancia en la que el bus frena hasta quedar quieto. */
const FRENADO = 170;
/** Distancia en la que la cámara alcanza al bus después de arrancar. */
const SALIDA = 320;
/**
 * Dónde se ve el bus en la pantalla. Andando va más a la izquierda (con calle
 * por delante); al llegar, la cámara frena antes que él y el bus rueda hacia
 * adelante hasta el paradero. Al salir pasa al revés: el bus se aleja y la
 * cámara lo alcanza.
 */
const EN_CRUCERO = 24;
const EN_PARADA = 104;
/** El paradero queda justo delante de la trompa (en coordenadas del bus). */
const PARADERO_DESDE_BUS = 348;
const TROMPA_DESDE_BUS = 298;
const ACERA_PIES = ANDEN + 2;

const suave = (u: number) => {
  const t = Math.min(1, Math.max(0, u));
  return t * t * (3 - 2 * t);
};

interface Pasajero {
  spr: Phaser.GameObjects.Image;
  puesto: string;
}

type Estado_ = 'quieto' | 'andando' | 'llegando';

/** Puesto de cada pasajero según cómo va la noche. */
export function puestoDe(id: string, e: Estado): string {
  const v = (k: string) => Boolean(e.vars[k]);
  switch (id) {
    case 'rubiela':
      return v('rubiela_ofendida') ? '0a' : '5a';
    case 'aurelio':
      return '4a';
    case 'kevin':
      return '3a';
    case 'valentina':
      return v('pareja_bien') ? '1a' : '2a';
    case 'johan':
      return v('pareja_bien') ? '1b' : '0b';
    case 'ramiro':
      return '2b';
    case 'sara':
      return v('sara_rubiela') && !v('rubiela_ofendida') ? '5b' : '4b';
    default:
      return '3b';
  }
}

export class Calle extends Phaser.Scene {
  private capas: { spr: Phaser.GameObjects.TileSprite; factor: number }[] = [];
  private halos: Phaser.GameObjects.Image[] = [];
  private bus!: Phaser.GameObjects.Container;
  private capaPasajeros!: Phaser.GameObjects.Container;
  private interiorImg!: Phaser.GameObjects.Image;
  private efrain!: Phaser.GameObjects.Image;
  private ruedas: Phaser.GameObjects.Image[] = [];
  private faro!: Phaser.GameObjects.Image;
  private reflejo!: Phaser.GameObjects.Image;
  private resplandor!: Phaser.GameObjects.Image;
  private lugar?: Phaser.GameObjects.Image;
  private lugarViejo?: Phaser.GameObjects.Image;
  /** Posición de cada parada en el mundo (la imagen se mueve según la cámara). */
  private lugarX = 0;
  private viejoX = 0;
  private gotas: { img: Phaser.GameObjects.Image; v: number }[] = [];
  private salpicaduras: Phaser.GameObjects.Image[] = [];
  private caminantes = new Set<Phaser.GameObjects.Image>();
  private pasajeros = new Map<string, Pasajero>();
  /** Los compañeros de la terminal y la torta. */
  private fiestaObjs: Phaser.GameObjects.GameObject[] = [];

  /** Velocidad del bus. */
  private velocidad = 0;
  /** Posición del bus y de la cámara en el mundo. */
  private busX = 0;
  private camX = -EN_PARADA;
  private camVel = 0;
  private modo: Estado_ = 'quieto';
  private alLlegar?: () => void;
  /** Dónde arrancó el bus (para la curva de salida) y a dónde tiene que llegar. */
  private salidaDesde: number | null = null;
  private destino = 0;
  private enPantallaAlFrenar: number | null = null;
  private inicioViaje = 0;
  private bache = 0;
  private apagado = false;
  private arranque?: Phaser.Tweens.Tween;

  constructor() {
    super('calle');
  }

  create(): void {
    this.time.timeScale = ESCALA;
    this.tweens.timeScale = ESCALA;
    registrarTexturas(this);
    this.add.image(0, 0, 'cielo').setOrigin(0);
    this.capas = [
      { spr: this.add.tileSprite(0, 46, ANCHO, 120, 'cerros').setOrigin(0), factor: 0.06 },
      { spr: this.add.tileSprite(0, ANDEN - 128, ANCHO, 130, 'edificios').setOrigin(0), factor: 0.28 },
      { spr: this.add.tileSprite(0, CALLE_Y, ANCHO, ALTO - CALLE_Y, 'calle').setOrigin(0), factor: 1 },
    ];
    for (let i = 0; i < POSTES.length * 2; i++) {
      this.halos.push(this.add.image(0, ANDEN - 84, 'halo').setBlendMode(Phaser.BlendModes.ADD).setTint(0xf2b84b).setAlpha(0.85).setScale(1.2).setDepth(3));
    }

    // Reflejo del bus en el asfalto mojado.
    this.reflejo = this.add.image(0, BUS_Y + BUS_H * 2 - 4, 'bus-carroceria').setOrigin(0, 1).setFlipY(true).setAlpha(0.1).setDepth(4);

    this.bus = this.add.container(EN_PARADA, BUS_Y).setDepth(10);
    this.interiorImg = this.add.image(0, 0, 'bus-interior').setOrigin(0);
    this.capaPasajeros = this.add.container(0, 0);
    this.efrain = this.add.image(CONDUCTOR_X + 5, VENTANA_Y + 8, 'sentado-efrain').setOrigin(0);
    const timon = this.add.image(CONDUCTOR_X + 17, VENTANA_Y + 16, 'timon').setOrigin(0);
    const carroceria = this.add.image(0, 0, 'bus-carroceria').setOrigin(0);
    this.ruedas = RUEDAS.map((x) => this.add.image(x, RUEDA_Y, 'rueda'));
    this.bus.add([this.interiorImg, this.capaPasajeros, this.efrain, timon, carroceria, ...this.ruedas]);

    // Luz que sale por las ventanas sobre la lluvia, y las farolas.
    this.resplandor = this.add.image(0, BUS_Y + 30, 'halo').setScale(4.2, 1.3).setBlendMode(Phaser.BlendModes.ADD).setTint(0xf3d58a).setAlpha(0.22).setDepth(11);
    this.faro = this.add.image(0, BUS_Y + 74, 'faro').setOrigin(0, 0.5).setBlendMode(Phaser.BlendModes.ADD).setDepth(11);

    // Lluvia: un grupo fijo de gotas que se reciclan.
    const reducido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const n = reducido ? 90 : 260;
    for (let i = 0; i < n; i++) {
      const cerca = i % 4 === 0;
      const img = this.add
        .image(Math.random() * (ANCHO + 80), Math.random() * ALTO, 'gota')
        .setDepth(cerca ? 30 : 6)
        .setAlpha(cerca ? 0.9 : 0.45)
        .setScale(1, cerca ? 1.4 : 1);
      this.gotas.push({ img, v: cerca ? 430 : 300 + Math.random() * 60 });
    }
    for (let i = 0; i < 24; i++) this.salpicaduras.push(this.add.image(0, 0, 'salpicadura').setDepth(7).setVisible(false));

    this.ponerLugar('terminal-sur', true);
    this.game.events.emit('calle-lista');
  }

  update(_t: number, dtMs: number): void {
    const dt = (Math.min(dtMs, 50) / 1000) * ESCALA;

    // 1. El bus avanza en el mundo.
    if (this.modo === 'llegando') {
      const d = this.destino - this.busX;
      // Si venía acelerando, termina de acelerar; cerca del paradero, frena parejo.
      const frenando = Math.sqrt((CRUCERO * CRUCERO * Math.max(d, 0)) / FRENADO);
      this.velocidad = Math.min(this.velocidad + 55 * dt, CRUCERO, d > FRENADO ? CRUCERO : frenando);
      if (d <= 0.5 || (d < FRENADO && this.velocidad < 2)) {
        this.busX = this.destino;
        this.velocidad = 0;
        this.modo = 'quieto';
        this.salidaDesde = null;
        const cb = this.alLlegar;
        this.alLlegar = undefined;
        cb?.();
      }
    }
    this.busX += this.velocidad * dt;

    // 2. Dónde se ve el bus en la pantalla, y de ahí la cámara.
    let enPantalla = EN_CRUCERO;
    if (this.salidaDesde !== null) {
      const u = (this.busX - this.salidaDesde) / SALIDA;
      if (u >= 1) this.salidaDesde = null;
      // Primero se aleja hacia adelante, luego la cámara lo alcanza.
      else enPantalla = EN_CRUCERO + (EN_PARADA - EN_CRUCERO) * (1 - suave(u)) + 34 * Math.sin(Math.PI * u) ** 2;
    }
    if (this.modo === 'llegando') {
      const d = this.destino - this.busX;
      if (d <= FRENADO) {
        this.enPantallaAlFrenar ??= enPantalla;
        enPantalla = this.enPantallaAlFrenar + (EN_PARADA - this.enPantallaAlFrenar) * suave(1 - d / FRENADO);
      }
    } else if (this.modo === 'quieto') enPantalla = EN_PARADA;
    if (this.modo !== 'llegando') this.enPantallaAlFrenar = null;
    const camAntes = this.camX;
    this.camX = this.busX - enPantalla;
    this.camVel = dt > 0 ? (this.camX - camAntes) / dt : 0;

    // 3. Todo lo demás se dibuja relativo a la cámara.
    const bx = Math.round(enPantalla);
    this.bus.x = bx;
    this.reflejo.x = bx;
    this.resplandor.x = bx + 110;
    this.faro.x = bx + 297;
    for (const c of this.capas) c.spr.tilePositionX = Math.round(this.camX * c.factor);
    if (this.lugar) this.lugar.x = Math.round(this.lugarX - this.camX);
    if (this.lugarViejo) {
      this.lugarViejo.x = Math.round(this.viejoX - this.camX);
      if (this.lugarViejo.x < -LUGAR_W) {
        this.lugarViejo.destroy();
        this.lugarViejo = undefined;
      }
    }

    // Halos de los postes, siguiendo la tira de la calle.
    const off = ((this.camX % TIRA) + TIRA) % TIRA;
    this.halos.forEach((h, i) => {
      const p = POSTES[i % POSTES.length]! + (i >= POSTES.length ? TIRA : 0);
      h.x = Math.round(p + 13 - off);
      if (h.x < -40) h.x += TIRA * 2;
    });

    // Las ruedas giran, el bus brinca en los huecos.
    for (const r of this.ruedas) r.rotation += (this.velocidad * dt) / 11;
    if (this.velocidad > 20) {
      this.bache -= dt;
      if (this.bache <= 0) {
        this.bache = 0.4 + Math.random() * 1.2;
        this.bus.y = BUS_Y - 1;
        this.time.delayedCall(90, () => (this.bus.y = BUS_Y));
      }
    }

    // Lluvia inclinada según la velocidad del bus.
    const viento = -40 - Math.max(0, this.camVel) * 0.9;
    const angulo = Math.atan2(-viento, 380);
    for (const g of this.gotas) {
      g.img.y += g.v * dt;
      g.img.x += viento * dt * (g.v / 380);
      g.img.rotation = angulo;
      if (g.img.y > ALTO || g.img.x < -10) {
        if (g.img.y > ALTO && Math.random() < 0.25) this.salpicar(g.img.x);
        g.img.y = -8 - Math.random() * 40;
        g.img.x = Math.random() * (ANCHO + 120);
      }
    }

    // Quien camina por el andén.
    for (const c of this.caminantes) c.setFrame(String(Math.floor(this.time.now / 170) % 2));
    for (const p of this.pasajeros.values()) if (p.spr.texture.key.startsWith('parado')) p.spr.setFrame(String(Math.floor(this.time.now / 170) % 2));
  }

  private salpicar(x: number): void {
    const s = this.salpicaduras.find((k) => !k.visible);
    if (!s) return;
    s.setPosition(Math.round(x), Math.round(CALLE + 2 + Math.random() * (ALTO - CALLE - 4))).setVisible(true);
    this.time.delayedCall(110, () => s.setVisible(false));
  }

  /** Pone la parada en el mundo. Quieto: ya llegamos; si no, aparece lejos, adelante. */
  private ponerLugar(id: string, quieto: boolean): void {
    if (this.lugar) {
      this.lugarViejo?.destroy();
      this.lugarViejo = this.lugar;
      this.viejoX = this.lugarX;
    }
    if (quieto) {
      this.lugarX = this.busX + PARADERO_DESDE_BUS - LUGAR_PARADERO_X;
    } else {
      // Lejos, para que la parada anterior alcance a salir de la pantalla.
      this.lugarX = this.camX + ANCHO + 260;
      this.destino = this.lugarX + LUGAR_PARADERO_X - PARADERO_DESDE_BUS;
    }
    this.lugar = this.add.image(Math.round(this.lugarX - this.camX), ANDEN - LUGAR_H, `lugar-${id}`).setOrigin(0).setDepth(2);
  }

  /** Centro del paradero y trompa del bus, en la pantalla. */
  private get paraderoX(): number {
    return this.bus.x + PARADERO_DESDE_BUS;
  }

  private get trompaX(): number {
    return this.bus.x + TROMPA_DESDE_BUS;
  }

  // ── API para el controlador ─────────────────────────────

  arrancar(): void {
    if (this.modo !== 'quieto') return;
    this.modo = 'andando';
    this.inicioViaje = this.time.now;
    this.salidaDesde = this.busX;
    this.arranque = this.tweens.addCounter({
      from: 0,
      to: CRUCERO,
      duration: 2000,
      ease: 'Sine.easeIn',
      onUpdate: (tw) => {
        if (this.modo === 'andando') this.velocidad = tw.getValue() ?? CRUCERO;
      },
    });
  }

  /** Frena en el paradero indicado. Si ya está quieto, no hace nada. */
  detener(parada: string): Promise<void> {
    if (this.modo === 'quieto') return Promise.resolve();
    const espera = Math.max(0, 2200 - (this.time.now - this.inicioViaje));
    return new Promise((ok) => {
      this.time.delayedCall(espera, () => {
        this.arranque?.stop();
        this.arranque = undefined;
        this.ponerLugar(parada, false);
        this.modo = 'llegando';
        this.alLlegar = ok;
      });
    });
  }

  get andando(): boolean {
    return this.modo !== 'quieto';
  }

  private esperar(ms: number): Promise<void> {
    return new Promise((ok) => this.time.delayedCall(ms, ok));
  }

  private caminar(obj: Phaser.GameObjects.Image, hastaX: number, ms: number): Promise<void> {
    return new Promise((ok) => this.tweens.add({ targets: obj, x: hastaX, duration: ms, ease: 'Linear', onComplete: () => ok() }));
  }

  /** Alguien sube: camina desde el paradero, entra por la puerta y se sienta. */
  async subir(id: string, e: Estado): Promise<void> {
    if (this.pasajeros.has(id) || !this.textures.exists(`parado-${id}`)) return;
    const afuera = this.add.image(this.paraderoX + 4, ACERA_PIES, `parado-${id}`, '0').setOrigin(0.5, 1).setDepth(5).setFlipX(true);
    this.caminantes.add(afuera);
    await this.caminar(afuera, this.trompaX - 6, 900);
    this.caminantes.delete(afuera);
    afuera.destroy();

    const puesto = puestoDe(id, e);
    const spr = this.add.image(PUERTA_X + 4, VENTANA_Y + 40, `parado-${id}`, '0').setOrigin(0, 1).setFlipX(true);
    this.capaPasajeros.add(spr);
    const p: Pasajero = { spr, puesto };
    this.pasajeros.set(id, p);
    await this.caminar(spr, puestoX(puesto), 500 + (PUERTA_X - puestoX(puesto)) * 4);
    this.sentar(id, p);
  }

  private sentar(id: string, p: Pasajero): void {
    const clave = id === 'kevin' ? 'dormido-kevin' : `sentado-${id}`;
    p.spr.setTexture(clave).setFlipX(false).setOrigin(0).setPosition(puestoX(p.puesto), VENTANA_Y + 8);
  }

  /** Alguien baja: se para, camina a la puerta y se va por el andén. */
  async bajar(id: string): Promise<void> {
    const p = this.pasajeros.get(id);
    if (!p) return;
    p.spr.setTexture(`parado-${id}`, '0').setOrigin(0, 1).setFlipX(false).setPosition(p.spr.x, VENTANA_Y + 40);
    await this.caminar(p.spr, PUERTA_X + 4, 400 + (PUERTA_X - p.spr.x) * 4);
    p.spr.destroy();
    this.pasajeros.delete(id);
    const afuera = this.add.image(this.trompaX - 6, ACERA_PIES, `parado-${id}`, '0').setOrigin(0.5, 1).setDepth(5);
    this.caminantes.add(afuera);
    this.tweens.add({ targets: afuera, alpha: 0, delay: 700, duration: 500 });
    await this.caminar(afuera, ANCHO + 10, 1300);
    this.caminantes.delete(afuera);
    afuera.destroy();
  }

  /** Acomoda a cada quien en su puesto según el estado (cambios de silla, restaurar partida). */
  sincronizar(e: Estado, instantaneo = false): void {
    for (const [id, p] of this.pasajeros) {
      if (!e.aBordo.includes(id)) {
        p.spr.destroy();
        this.pasajeros.delete(id);
      }
    }
    for (const id of e.aBordo) {
      const puesto = puestoDe(id, e);
      let p = this.pasajeros.get(id);
      if (!p) {
        if (!instantaneo) continue;
        const spr = this.add.image(0, 0, `sentado-${id}`).setOrigin(0);
        this.capaPasajeros.add(spr);
        p = { spr, puesto };
        this.pasajeros.set(id, p);
        this.sentar(id, p);
        continue;
      }
      if (p.puesto !== puesto && p.spr.texture.key.startsWith('sentado') || (p.puesto !== puesto && p.spr.texture.key.startsWith('dormido'))) {
        p.puesto = puesto;
        if (instantaneo) this.sentar(id, p);
        else this.tweens.add({ targets: p.spr, x: puestoX(puesto), duration: 700, ease: 'Sine.easeInOut' });
      }
    }
  }

  /** Para restaurar una partida guardada: bus quieto en el lugar actual. */
  restaurar(e: Estado, quieto: boolean): void {
    this.tweens.killAll();
    this.arranque = undefined;
    this.alLlegar = undefined;
    this.salidaDesde = null;
    this.busX = 0;
    this.velocidad = quieto ? 0 : CRUCERO;
    this.modo = quieto ? 'quieto' : 'andando';
    this.camX = this.busX - (quieto ? EN_PARADA : EN_CRUCERO);
    this.ponerLugar(e.parada, true);
    this.lugarViejo?.destroy();
    this.lugarViejo = undefined;
    this.inicioViaje = this.time.now;
    // Andando, la última parada ya quedó atrás.
    if (!quieto) this.lugarX = this.camX - LUGAR_W - 10;
    this.sincronizar(e, true);
  }

  /** Los compañeros esperando con la torta delante del bus. */
  fiesta(gente: number): void {
    const quienes = ['lucho', 'marleny', 'turno1', 'turno2'].slice(0, Math.max(1, gente));
    const x0 = this.trompaX + 14;
    quienes.forEach((id, i) => {
      const spr = this.add
        .image(x0 + i * 18, ACERA_PIES, `parado-${id}`, '0')
        .setOrigin(0.5, 1)
        .setDepth(5)
        .setFlipX(true)
        .setAlpha(0);
      this.tweens.add({ targets: spr, alpha: 1, duration: 500, delay: i * 180 });
      this.fiestaObjs.push(spr);
    });
    const tx = x0 + (quienes.length > 2 ? 26 : quienes.length * 18);
    const t = this.add.image(tx, ACERA_PIES, 'torta').setOrigin(0.5, 1).setDepth(6);
    const luz = this.add.image(tx, ACERA_PIES - 11, 'halo').setScale(0.35).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd98a).setAlpha(0.8).setDepth(7);
    this.tweens.add({ targets: luz, alpha: 0.45, scale: 0.3, duration: 180, yoyo: true, repeat: -1, ease: 'Stepped' });
    this.fiestaObjs.push(t, luz);
  }

  /** Final: se apaga el motor y las luces de adentro. */
  async apagar(): Promise<void> {
    if (this.apagado) return;
    this.apagado = true;
    const objetivos = [this.interiorImg, this.efrain, ...this.capaPasajeros.list];
    this.tweens.add({ targets: this.faro, alpha: 0, duration: 900 });
    this.tweens.addCounter({
      from: 255,
      to: 70,
      duration: 1600,
      onUpdate: (tw) => {
        const v = Math.round(tw.getValue() ?? 70);
        const color = (v << 16) | (v << 8) | Math.round(v * 1.15 > 255 ? 255 : v * 1.15);
        for (const o of objetivos) (o as Phaser.GameObjects.Image).setTint(color);
      },
    });
    await this.esperar(1700);
  }

  reiniciar(): void {
    this.apagado = false;
    for (const o of this.fiestaObjs) o.destroy();
    this.fiestaObjs = [];
    for (const p of this.pasajeros.values()) p.spr.destroy();
    this.pasajeros.clear();
    this.interiorImg.clearTint();
    this.efrain.clearTint();
    this.faro.setAlpha(1);
    this.restaurar({ minutos: 0, caja: 0, vars: {}, aBordo: [], parada: 'terminal-sur' }, true);
  }
}
