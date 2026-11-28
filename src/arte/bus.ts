import { escribir, lienzo, px, rect, rng, anchoTexto } from './lienzo';

/** Medidas del bus (en píxeles del mundo). El frente mira a la derecha. */
export const BUS_W = 300;
export const BUS_H = 100;
export const VENTANA_Y = 18;
export const VENTANA_H = 26;
export const ALFEIZAR = VENTANA_Y + VENTANA_H;
/** x de cada ventana de pasajeros (0 = la de más atrás). */
export const VENTANAS = [0, 1, 2, 3, 4, 5].map((i) => 8 + i * 34);
export const VENTANA_W = 30;
export const PUERTA_X = 256;
export const PUERTA_W = 22;
export const CONDUCTOR_X = 224;
export const RUEDAS = [54, 236];
export const RUEDA_Y = 90;

const CREMA = '#e9dfc4';
const CREMA_SOMBRA = '#c9bc9d';
const VERDE = '#2f8c84';
const NARANJA = '#d9783a';
const OSCURO = '#2b2f38';
const LUZ_ADENTRO = '#f3d58a';

/** Puestos posibles: ventana i, lado a (contra la ventana) o b (pasillo). */
export function puestoX(puesto: string): number {
  const i = Number(puesto[0]);
  return VENTANAS[i]! + (puesto[1] === 'a' ? 2 : 13);
}

/** Lo que se ve por las ventanas: el interior iluminado, sillas y barandas. */
export function interior(): HTMLCanvasElement {
  const [c, ctx] = lienzo(BUS_W, BUS_H);
  rect(ctx, 6, VENTANA_Y - 4, 290, VENTANA_H + 40, '#d8c79a');
  // Pared del fondo un poco más oscura abajo, techo con tubo de luz.
  rect(ctx, 6, VENTANA_Y + 14, 290, VENTANA_H, '#cbb98c');
  rect(ctx, 6, VENTANA_Y - 4, 290, 3, '#b8a678');
  rect(ctx, 10, VENTANA_Y - 1, 270, 1, '#fff4d2');
  // Ventanas del otro lado del bus, al fondo, con la noche detrás.
  for (const x of VENTANAS) {
    rect(ctx, x + 3, VENTANA_Y + 2, VENTANA_W - 6, 10, '#1b2433');
    rect(ctx, x + 3, VENTANA_Y + 12, VENTANA_W - 6, 1, '#a89870');
  }
  // Baranda horizontal y tubos verticales.
  rect(ctx, 6, VENTANA_Y + 1, 250, 1, '#9aa0aa');
  for (let x = 40; x < 250; x += 68) rect(ctx, x, VENTANA_Y + 1, 1, 40, '#9aa0aa');
  // Espaldares de las sillas (cuerina vinotinto), uno detrás de cada puesto.
  for (const x of VENTANAS) {
    for (const off of [0, 12]) {
      rect(ctx, x + off, VENTANA_Y + 12, 4, 20, '#7a3b2e');
      rect(ctx, x + off, VENTANA_Y + 12, 4, 1, '#94503f');
      rect(ctx, x + off + 3, VENTANA_Y + 13, 1, 19, '#5e2d23');
    }
  }
  // Puesto del conductor: silla, timón y tablero.
  rect(ctx, CONDUCTOR_X + 2, VENTANA_Y + 10, 5, 22, '#3a3d46');
  rect(ctx, PUERTA_X - 6, VENTANA_Y + 16, 4, 10, '#2a2c33');
  rect(ctx, PUERTA_X - 10, VENTANA_Y + 26, 30, 6, '#23252b');
  // Escalones de la puerta.
  rect(ctx, PUERTA_X, 70, PUERTA_W, 4, '#3a3d46');
  rect(ctx, PUERTA_X, 80, PUERTA_W, 4, '#3a3d46');
  return c;
}

/** El timón, aparte para dibujarlo delante del conductor. */
export function timon(): HTMLCanvasElement {
  const [c, ctx] = lienzo(12, 14);
  rect(ctx, 4, 0, 3, 14, '#1d1f24');
  rect(ctx, 3, 0, 5, 2, '#1d1f24');
  rect(ctx, 0, 6, 10, 2, '#2a2c33');
  return c;
}

/** La carrocería, con las ventanas vacías (transparentes) para ver el interior. */
export function carroceria(): HTMLCanvasElement {
  const [c, ctx] = lienzo(BUS_W, BUS_H);
  const r = rng(5);
  // Cuerpo con esquinas redondeadas.
  rect(ctx, 4, 6, 292, 82, CREMA);
  rect(ctx, 2, 10, 2, 76, CREMA);
  rect(ctx, 296, 12, 3, 74, CREMA);
  rect(ctx, 6, 4, 286, 2, CREMA);
  rect(ctx, 10, 2, 270, 2, '#d8cdb0');
  // Techo con sombra.
  rect(ctx, 6, 6, 286, 2, CREMA_SOMBRA);
  // Frente inclinado.
  for (let y = 4; y < 20; y++) rect(ctx, 292 + Math.floor((20 - y) / 4), y, 8, 1, 'rgba(0,0,0,0)');

  // Huecos de ventanas.
  const hueco = (x: number, y: number, w: number, h: number) => ctx.clearRect(x, y, w, h);
  for (const x of VENTANAS) hueco(x, VENTANA_Y, VENTANA_W, VENTANA_H);
  hueco(CONDUCTOR_X, VENTANA_Y, 26, VENTANA_H);
  hueco(PUERTA_X, VENTANA_Y, PUERTA_W, 66);
  hueco(282, VENTANA_Y, 14, VENTANA_H + 4);

  // Vidrio: tinte cálido muy leve, reflejo diagonal y gotas de lluvia.
  const vidrio = (x: number, y: number, w: number, h: number) => {
    rect(ctx, x, y, w, h, 'rgba(243,213,138,0.08)');
    for (let k = 0; k < h; k++) if (k + 6 < w) px(ctx, x + k + 6, y + h - 1 - k, 'rgba(255,255,255,0.10)');
    for (let k = 0; k < Math.floor((w * h) / 70); k++) {
      const gx = x + Math.floor(r() * w);
      const gy = y + Math.floor(r() * h);
      px(ctx, gx, gy, 'rgba(200,220,240,0.35)');
      if (r() < 0.4) px(ctx, gx, gy + 1, 'rgba(200,220,240,0.2)');
    }
  };
  for (const x of VENTANAS) vidrio(x, VENTANA_Y, VENTANA_W, VENTANA_H);
  vidrio(CONDUCTOR_X, VENTANA_Y, 26, VENTANA_H);
  vidrio(PUERTA_X, VENTANA_Y, PUERTA_W, 66);
  vidrio(282, VENTANA_Y, 14, VENTANA_H + 4);
  // Marcos y parales.
  for (const x of VENTANAS) {
    rect(ctx, x - 1, VENTANA_Y - 1, VENTANA_W + 2, 1, OSCURO);
    rect(ctx, x - 1, ALFEIZAR, VENTANA_W + 2, 2, OSCURO);
    rect(ctx, x + VENTANA_W / 2, VENTANA_Y, 1, 8, OSCURO); // ventana corrediza
  }
  rect(ctx, CONDUCTOR_X - 1, ALFEIZAR, 28, 2, OSCURO);
  // Puerta plegable en dos hojas.
  rect(ctx, PUERTA_X - 1, VENTANA_Y - 1, PUERTA_W + 2, 1, OSCURO);
  rect(ctx, PUERTA_X + PUERTA_W / 2, VENTANA_Y, 1, 66, OSCURO);
  rect(ctx, PUERTA_X, 52, PUERTA_W, 1, OSCURO);
  rect(ctx, PUERTA_X - 1, VENTANA_Y, 1, 66, OSCURO);
  rect(ctx, PUERTA_X + PUERTA_W, VENTANA_Y, 1, 66, OSCURO);

  // Franjas de la empresa.
  rect(ctx, 2, 50, 254, 6, VERDE);
  rect(ctx, 279, 50, 18, 6, VERDE);
  rect(ctx, 2, 57, 254, 3, NARANJA);
  rect(ctx, 279, 57, 18, 3, NARANJA);
  escribir(ctx, 'TRANSCERROS', 40, 66, '#3a4150');
  escribir(ctx, 'RUTA 14', 212 - anchoTexto('RUTA 14'), 66, VERDE);
  rect(ctx, CONDUCTOR_X - 10, 22, 8, 14, '#d9783a');
  escribir(ctx, '14', CONDUCTOR_X - 9, 26, '#fff4d2');

  // Faldón oscuro y guardabarros.
  rect(ctx, 2, 82, 296, 8, OSCURO);
  for (const rx of RUEDAS) {
    ctx.clearRect(rx - 13, 78, 26, 14);
    rect(ctx, rx - 14, 77, 28, 2, OSCURO);
    rect(ctx, rx - 15, 79, 2, 11, OSCURO);
    rect(ctx, rx + 13, 79, 2, 11, OSCURO);
  }
  // Letrero de destino sobre el parabrisas.
  rect(ctx, 260, 8, 36, 8, '#141619');
  escribir(ctx, 'T.NORTE', 263, 9, '#f2b84b');
  // Farolas y stop.
  rect(ctx, 294, 72, 4, 4, '#fff2c0');
  rect(ctx, 294, 77, 4, 2, '#d9783a');
  rect(ctx, 1, 68, 3, 6, '#c24a3a');
  // Espejo retrovisor.
  rect(ctx, 298, 20, 2, 10, OSCURO);
  return c;
}

export function rueda(): HTMLCanvasElement {
  const [c, ctx] = lienzo(22, 22);
  ctx.fillStyle = '#15161a';
  ctx.beginPath();
  ctx.arc(11, 11, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6a6f79';
  ctx.beginPath();
  ctx.arc(11, 11, 6, 0, Math.PI * 2);
  ctx.fill();
  rect(ctx, 9, 9, 4, 4, '#c9ccd2');
  for (const [x, y] of [
    [11, 6],
    [16, 11],
    [11, 16],
    [6, 11],
  ] as const)
    px(ctx, x, y, '#2a2c33');
  // Quitar el antialias del arco: umbral de alfa.
  const d = ctx.getImageData(0, 0, 22, 22);
  for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i]! > 110 ? 255 : 0;
  ctx.putImageData(d, 0, 0);
  return c;
}

/** Cono de las farolas del bus sobre la lluvia. */
export function faro(): HTMLCanvasElement {
  const w = 140;
  const h = 50;
  const [c, ctx] = lienzo(w, h);
  for (let x = 0; x < w; x++) {
    const t = x / w;
    const half = 2 + t * (h / 2 - 2);
    for (let y = Math.round(h / 2 - half); y < h / 2 + half; y++) {
      const a = (1 - t) * 0.22 * (1 - Math.abs(y - h / 2) / (half + 1));
      if (a > 0.01) px(ctx, x, y, `rgba(255,236,180,${a.toFixed(3)})`);
    }
  }
  return c;
}

/** Halo redondo para luces (se usa con mezcla aditiva). */
export function halo(): HTMLCanvasElement {
  const n = 64;
  const [c, ctx] = lienzo(n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const d = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2);
      const a = d < 1 ? (1 - d) ** 2 * 0.5 : 0;
      const banda = Math.round(a * 8) / 8;
      if (banda > 0) px(ctx, x, y, `rgba(255,255,255,${banda.toFixed(3)})`);
    }
  return c;
}

export function gota(): HTMLCanvasElement {
  const [c, ctx] = lienzo(1, 7);
  for (let y = 0; y < 7; y++) px(ctx, 0, y, `rgba(170,195,225,${(0.15 + (y / 7) * 0.5).toFixed(2)})`);
  return c;
}

/** La torta de despedida, con su velita. */
export function torta(): HTMLCanvasElement {
  const [c, ctx] = lienzo(16, 14);
  rect(ctx, 1, 12, 14, 2, '#8a8f99'); // mesita
  rect(ctx, 3, 7, 10, 5, '#f2ece0');
  rect(ctx, 3, 9, 10, 1, '#e8a3c8');
  rect(ctx, 3, 7, 10, 1, '#ffffff');
  rect(ctx, 7, 4, 1, 3, '#8fd3c7');
  px(ctx, 7, 2, '#ffd98a');
  px(ctx, 7, 3, '#f2b84b');
  return c;
}

export function salpicadura(): HTMLCanvasElement {
  const [c, ctx] = lienzo(3, 2);
  px(ctx, 0, 0, 'rgba(170,195,225,0.6)');
  px(ctx, 2, 0, 'rgba(170,195,225,0.6)');
  px(ctx, 1, 1, 'rgba(170,195,225,0.4)');
  return c;
}

export { LUZ_ADENTRO };
