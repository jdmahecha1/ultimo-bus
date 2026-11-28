import { lienzo, px, rect, type Ctx } from './lienzo';

/** Cómo se ve cada persona. Todo se dibuja con rectángulos, sin imágenes. */
interface Aspecto {
  piel: string;
  pelo: string;
  peinado: 'corto' | 'canoso' | 'mono' | 'largo' | 'crespo' | 'capucha' | 'rapado';
  camisa: string;
  sombraCamisa: string;
  pantalon: string;
  sombrero?: { color: string; cinta: string; ala: number };
  bigote?: string;
  delantal?: string;
  morral?: string;
  cuello?: string;
  gafas?: boolean;
  carnet?: boolean;
}

export const ASPECTOS: Record<string, Aspecto> = {
  efrain: { piel: '#c68a5e', pelo: '#a9a49b', peinado: 'canoso', camisa: '#8fb4d6', sombraCamisa: '#6f93b5', pantalon: '#2d3342', bigote: '#8a857c', cuello: '#d9e4ee' },
  rubiela: { piel: '#b87a4f', pelo: '#2a2220', peinado: 'mono', camisa: '#d9705a', sombraCamisa: '#b4554a', pantalon: '#3a2f3a', delantal: '#e8e2d4' },
  aurelio: { piel: '#d39a72', pelo: '#e3ded5', peinado: 'corto', camisa: '#6b5038', sombraCamisa: '#53402e', pantalon: '#3b3a36', sombrero: { color: '#e6dfcc', cinta: '#222222', ala: 2 }, bigote: '#d8d2c6', gafas: true },
  kevin: { piel: '#a8714a', pelo: '#191512', peinado: 'rapado', camisa: '#4f86b8', sombraCamisa: '#3d6c98', pantalon: '#4f86b8', carnet: true },
  valentina: { piel: '#e0ad86', pelo: '#3b2618', peinado: 'largo', camisa: '#5876a0', sombraCamisa: '#465f84', pantalon: '#2f3445' },
  johan: { piel: '#b8835a', pelo: '#1f1611', peinado: 'crespo', camisa: '#4f7a4a', sombraCamisa: '#3d613a', pantalon: '#2c2c33' },
  ramiro: { piel: '#9c6440', pelo: '#181818', peinado: 'corto', camisa: '#e8e4d8', sombraCamisa: '#c4beb0', pantalon: '#1e1e24', sombrero: { color: '#26262b', cinta: '#8a2f2a', ala: 2 }, bigote: '#141414' },
  lucho: { piel: '#b8835a', pelo: '#2a2220', peinado: 'corto', camisa: '#2f8c84', sombraCamisa: '#246e68', pantalon: '#2d3342', bigote: '#2a2220', sombrero: { color: '#2f8c84', cinta: '#d9783a', ala: 1 } },
  marleny: { piel: '#d39a72', pelo: '#6b3a2a', peinado: 'mono', camisa: '#b7c4e8', sombraCamisa: '#97a4c8', pantalon: '#3a2f3a', gafas: true },
  turno1: { piel: '#9c6440', pelo: '#191512', peinado: 'rapado', camisa: '#2f8c84', sombraCamisa: '#246e68', pantalon: '#2d3342' },
  turno2: { piel: '#e0ad86', pelo: '#4a2c1c', peinado: 'crespo', camisa: '#2f8c84', sombraCamisa: '#246e68', pantalon: '#2d3342' },
  sara: { piel: '#d8a07a', pelo: '#4a2c1c', peinado: 'capucha', camisa: '#c79a3a', sombraCamisa: '#a37c2c', pantalon: '#3a4256', morral: '#3f5f73' },
};

const OJO = '#16131a';

/** Cabeza de 7x8 con la esquina superior izquierda en (x, y). */
function cabeza(ctx: Ctx, a: Aspecto, x: number, y: number, dormido = false): void {
  rect(ctx, x, y, 7, 8, a.piel);
  // Sombra del mentón y oreja.
  rect(ctx, x + 1, y + 7, 5, 1, sombra(a.piel));
  px(ctx, x, y + 4, sombra(a.piel));
  // Ojos (mirando hacia adelante del bus, a la derecha).
  if (dormido) {
    rect(ctx, x + 3, y + 4, 2, 1, sombra(a.piel, 0.55));
    rect(ctx, x + 6, y + 4, 1, 1, sombra(a.piel, 0.55));
  } else {
    px(ctx, x + 4, y + 4, OJO);
    px(ctx, x + 6, y + 4, OJO);
  }
  if (a.gafas) {
    rect(ctx, x + 3, y + 3, 4, 1, '#3a3a3a');
    px(ctx, x + 5, y + 4, '#3a3a3a');
  }
  if (a.bigote) rect(ctx, x + 4, y + 6, 3, 1, a.bigote);

  const p = a.pelo;
  switch (a.peinado) {
    case 'corto':
      rect(ctx, x, y - 1, 7, 2, p);
      rect(ctx, x, y + 1, 2, 2, p);
      break;
    case 'rapado':
      rect(ctx, x, y - 1, 7, 1, p);
      rect(ctx, x, y, 2, 3, p);
      break;
    case 'canoso':
      rect(ctx, x, y - 1, 7, 2, p);
      rect(ctx, x, y + 1, 1, 4, p);
      px(ctx, x + 2, y - 1, '#c9c4ba');
      px(ctx, x + 5, y, '#c9c4ba');
      break;
    case 'mono':
      rect(ctx, x, y - 1, 7, 2, p);
      rect(ctx, x - 1, y, 2, 4, p);
      rect(ctx, x - 3, y - 1, 3, 3, p); // moño atrás
      px(ctx, x - 2, y - 1, '#6b6460');
      px(ctx, x + 6, y + 5, '#e3b54a'); // arete
      break;
    case 'largo':
      rect(ctx, x, y - 1, 7, 2, p);
      rect(ctx, x - 1, y, 3, 11, p);
      rect(ctx, x + 2, y + 1, 1, 1, p);
      break;
    case 'crespo':
      rect(ctx, x - 1, y - 2, 8, 3, p);
      rect(ctx, x - 1, y + 1, 2, 3, p);
      px(ctx, x + 1, y - 3, p);
      px(ctx, x + 4, y - 3, p);
      break;
    case 'capucha': {
      const c = a.camisa;
      rect(ctx, x - 1, y - 2, 8, 2, c);
      rect(ctx, x - 1, y, 2, 8, c);
      rect(ctx, x + 6, y - 1, 1, 2, c);
      rect(ctx, x + 1, y, 5, 1, p);
      px(ctx, x - 1, y - 2, a.sombraCamisa);
      break;
    }
  }
  if (a.sombrero) {
    const s = a.sombrero;
    rect(ctx, x - s.ala, y - 1, 7 + s.ala * 2, 1, s.color);
    rect(ctx, x + 1, y - 4, 5, 3, s.color);
    rect(ctx, x + 1, y - 2, 5, 1, s.cinta);
  }
}

function sombra(hex: string, f = 0.8): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * f);
  const g = Math.round(((n >> 8) & 255) * f);
  const b = Math.round((n & 255) * f);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

function torso(ctx: Ctx, a: Aspecto, x: number, y: number, w: number, h: number): void {
  rect(ctx, x, y, w, h, a.camisa);
  rect(ctx, x, y, 2, h, a.sombraCamisa); // espalda en sombra
  rect(ctx, x + Math.floor(w / 2) - 1, y, 3, 1, a.cuello ?? sombra(a.piel));
  if (a.delantal) rect(ctx, x + Math.floor(w / 2), y + 3, Math.ceil(w / 2) - 1, h - 3, a.delantal);
  if (a.carnet) {
    rect(ctx, x + Math.floor(w / 2) + 1, y + 1, 1, 4, '#d8d8d8');
    rect(ctx, x + Math.floor(w / 2) + 1, y + 5, 2, 3, '#f2f2f2');
  }
  if (a.morral) {
    rect(ctx, x - 2, y + 1, 3, h - 2, a.morral);
    rect(ctx, x + 3, y, 1, h, sombra(a.morral, 0.7));
  }
}

/** Sentado, visto de lado, 18x22. La parte de abajo la tapa la ventana. */
export function sentado(id: string, dormido = false): HTMLCanvasElement {
  const a = ASPECTOS[id]!;
  const [c, ctx] = lienzo(18, 22);
  rect(ctx, 8, 10, 3, 2, sombra(a.piel)); // cuello
  torso(ctx, a, 4, 11, 11, 11);
  // Brazo apoyado.
  rect(ctx, 9, 14, 3, 6, a.sombraCamisa);
  rect(ctx, 12, 18, 3, 2, a.piel);
  cabeza(ctx, a, 6, 3, dormido);
  return c;
}

/** De pie, dos fotogramas para caminar: 16x30 cada uno, uno al lado del otro. */
export function parado(id: string): HTMLCanvasElement {
  const a = ASPECTOS[id]!;
  const [c, ctx] = lienzo(32, 30);
  for (let f = 0; f < 2; f++) {
    const ox = f * 16;
    // Piernas.
    const paso = f === 0 ? 1 : -1;
    rect(ctx, ox + 5 + paso, 20, 2, 10, a.pantalon);
    rect(ctx, ox + 8 - paso, 20, 2, 10, sombra(a.pantalon));
    rect(ctx, ox + 5 + paso, 29, 3, 1, '#1a1a1e');
    rect(ctx, ox + 8 - paso, 29, 3, 1, '#1a1a1e');
    torso(ctx, a, ox + 4, 10, 7, 10);
    rect(ctx, ox + 7, 12 + (f === 0 ? 0 : 1), 2, 6, a.sombraCamisa);
    rect(ctx, ox + 7, 18 + (f === 0 ? 0 : 1), 2, 1, a.piel);
    cabeza(ctx, a, ox + 4, 2);
  }
  return c;
}

/** Retrato para el cuadro de diálogo: la cabeza y los hombros, 22x22. */
export function retrato(id: string): HTMLCanvasElement {
  const a = ASPECTOS[id]!;
  const [c, ctx] = lienzo(22, 22);
  rect(ctx, 0, 0, 22, 22, '#1b2232');
  rect(ctx, 0, 0, 22, 1, '#26304a');
  rect(ctx, 9, 11, 3, 2, sombra(a.piel));
  torso(ctx, a, 4, 13, 14, 9);
  cabeza(ctx, a, 7, 5);
  return c;
}

/** El radio del bus, para cuando habla Lucho. */
export function retratoRadio(): HTMLCanvasElement {
  const [c, ctx] = lienzo(22, 22);
  rect(ctx, 0, 0, 22, 22, '#1b2232');
  rect(ctx, 3, 8, 16, 10, '#2c2f36');
  rect(ctx, 3, 8, 16, 1, '#4a4f5a');
  rect(ctx, 5, 10, 7, 6, '#181a1f');
  for (let i = 0; i < 3; i++) rect(ctx, 6, 11 + i * 2, 5, 1, '#3a3f49');
  rect(ctx, 14, 10, 3, 2, '#8fd3c7');
  rect(ctx, 14, 14, 3, 2, '#d9783a');
  rect(ctx, 16, 3, 1, 5, '#4a4f5a');
  rect(ctx, 15, 2, 3, 1, '#8a8f99');
  return c;
}
