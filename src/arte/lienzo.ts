/** Utilidades de dibujo en canvas 2D, píxel a píxel. */

export type Ctx = CanvasRenderingContext2D;

export function lienzo(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

export function rect(ctx: Ctx, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function px(ctx: Ctx, x: number, y: number, color: string): void {
  rect(ctx, x, y, 1, 1, color);
}

/** Generador pseudoaleatorio con semilla (mulberry32), para que la ciudad sea siempre la misma. */
export function rng(semilla: number): () => number {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function entre(r: () => number, a: number, b: number): number {
  return Math.floor(a + r() * (b - a + 1));
}

export function elegir<T>(r: () => number, l: readonly T[]): T {
  return l[Math.floor(r() * l.length)]!;
}

/** Degradado vertical escalonado (bandas con tramado), estilo pixel art. */
export function degradado(ctx: Ctx, x: number, y: number, w: number, h: number, colores: string[]): void {
  const bandas = colores.length;
  for (let yy = 0; yy < h; yy++) {
    const t = (yy / h) * (bandas - 1);
    const i = Math.floor(t);
    const f = t - i;
    for (let xx = 0; xx < w; xx++) {
      // Tramado ordenado 2x2 en la transición entre bandas.
      const umbral = [0.2, 0.7, 0.95, 0.45][(xx % 2) + (yy % 2) * 2]!;
      const c = f > umbral ? colores[Math.min(i + 1, bandas - 1)]! : colores[i]!;
      px(ctx, x + xx, y + yy, c);
    }
  }
}

// ── Fuente diminuta de 3x5 para letreros ──────────────────────
const G: Record<string, string> = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110',
  E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101',
  I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100',
  Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111', '0': '111101101101111', '1': '010110010010111',
  '2': '110001010100111', '3': '110001010001110', '4': '101101111001001', '5': '111100110001110',
  '6': '011100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001110',
  '.': '000000000000010', ':': '000010000010000', '-': '000000111000000', ' ': '000000000000000',
  '/': '001001010100100',
};

export function anchoTexto(t: string): number {
  return t.length * 4 - 1;
}

/** Escribe en mayúsculas con la fuente de 3x5. Ignora tildes. */
export function escribir(ctx: Ctx, texto: string, x: number, y: number, color: string): void {
  const limpio = texto
    .toUpperCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
  ctx.fillStyle = color;
  [...limpio].forEach((ch, i) => {
    const g = G[ch] ?? G[' ']!;
    for (let k = 0; k < 15; k++) if (g[k] === '1') ctx.fillRect(x + i * 4 + (k % 3), y + Math.floor(k / 3), 1, 1);
  });
}
