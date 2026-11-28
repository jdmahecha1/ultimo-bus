import { anchoTexto, degradado, elegir, entre, escribir, lienzo, px, rect, rng, type Ctx } from './lienzo';

/** Medidas del mundo (resolución interna del juego). */
export const ANCHO = 480;
export const ALTO = 288;
export const ANDEN = 194; // donde empieza el andén
export const CALLE = 208; // donde empieza el asfalto
/** Ancho de las capas que se repiten. Divisible por los periodos de las ondas de los cerros. */
export const TIRA = 960;

export const C = {
  cielo: ['#070b14', '#0b1220', '#101a2c', '#16223a', '#1c2a44'],
  nube: '#1a2539',
  nubeClara: '#222f47',
  cerroLejos: '#111a2a',
  cerro: '#0e1624',
  luzCasa: ['#e8c46a', '#f0d9a0', '#d9a24a', '#cfe0e8'],
  edificio: ['#18212f', '#1b2433', '#1d2738', '#202a3a'],
  ventana: ['#d9b765', '#e6c97c', '#8fb3c9', '#c98f4f'],
  ventanaApagada: '#121925',
  pared: ['#2a3447', '#2e3a4d', '#33384a', '#2b3a44', '#3a3446'],
  cortina: '#4a5262',
  cortinaLinea: '#3a4150',
  anden: '#2a3243',
  andenLinea: '#232a39',
  sardinel: '#4a5468',
  asfalto: '#0f141d',
  asfaltoClaro: '#151b26',
  linea: '#8a8a7a',
  poste: '#2a2f3a',
  sodio: '#f2b84b',
  sodioClaro: '#ffe1a0',
  letrero: ['#3f8f86', '#c8763a', '#a8423a', '#6d8f3f', '#3f6d9a'],
};

export function cielo(): HTMLCanvasElement {
  const [c, ctx] = lienzo(ANCHO, ALTO);
  degradado(ctx, 0, 0, ANCHO, 190, C.cielo);
  rect(ctx, 0, 190, ANCHO, 80, C.cielo[C.cielo.length - 1]!);
  // Nubes bajas, cargadas de lluvia, con el resplandor naranja de la ciudad abajo.
  const r = rng(3);
  for (let i = 0; i < 26; i++) {
    const x = entre(r, -40, ANCHO);
    const y = entre(r, 10, 90);
    const w = entre(r, 50, 140);
    const h = entre(r, 4, 9);
    rect(ctx, x, y, w, h, i % 3 === 0 ? C.nubeClara : C.nube);
    rect(ctx, x + 6, y - 2, w - 18, 2, C.nube);
  }
  for (let y = 120; y < 190; y++) {
    for (let x = 0; x < ANCHO; x++) {
      const t = (y - 120) / 70;
      if (((x * 7 + y * 13) % 11) / 11 < t * 0.35) px(ctx, x, y, '#2a2a3a');
    }
  }
  return c;
}

/** Cerros con barrios encaramados: lucecitas de casas regadas por la ladera. */
export function cerros(): HTMLCanvasElement {
  const h = 120;
  const [c, ctx] = lienzo(TIRA, h);
  const r = rng(11);
  const alto = (x: number, fase: number, a: number) =>
    a * (0.5 + 0.3 * Math.sin((x / TIRA) * Math.PI * 2 * 2 + fase) + 0.15 * Math.sin((x / TIRA) * Math.PI * 2 * 5 + fase * 2) + 0.05 * Math.sin((x / TIRA) * Math.PI * 2 * 12));
  for (let x = 0; x < TIRA; x++) {
    const y1 = Math.round(h - 30 - alto(x, 0.7, 70));
    rect(ctx, x, y1, 1, h - y1, C.cerroLejos);
    const y2 = Math.round(h - 10 - alto(x, 2.1, 55));
    rect(ctx, x, y2, 1, h - y2, C.cerro);
  }
  // Luces: más densas abajo, como los barrios que trepan el cerro.
  for (let i = 0; i < 520; i++) {
    const x = entre(r, 0, TIRA - 1);
    const techo = Math.round(h - 10 - alto(x, 2.1, 55));
    const y = entre(r, techo + 3, h - 1);
    if (r() < (y - techo) / (h - techo) + 0.15) px(ctx, x, y, elegir(r, C.luzCasa));
  }
  // Una antena con luz roja en la cima.
  const xa = 300;
  const ya = Math.round(h - 30 - alto(xa, 0.7, 70));
  rect(ctx, xa, ya - 14, 1, 14, '#1c2433');
  px(ctx, xa, ya - 15, '#c24a3a');
  return c;
}

/** Edificios de la mitad: ladrillo, tanques de agua en las terrazas, ventanas encendidas. */
export function edificios(): HTMLCanvasElement {
  const h = 130;
  const [c, ctx] = lienzo(TIRA, h);
  const r = rng(23);
  let x = 0;
  while (x < TIRA) {
    const w = entre(r, 26, 60);
    const alto = entre(r, 40, 120);
    const ww = Math.min(w, TIRA - x);
    const color = elegir(r, C.edificio);
    rect(ctx, x, h - alto, ww, alto, color);
    rect(ctx, x, h - alto, ww, 1, '#263247');
    // Ventanas en rejilla.
    for (let yy = h - alto + 5; yy < h - 6; yy += 7) {
      for (let xx = x + 3; xx < x + ww - 4; xx += 6) {
        const prendida = r() < 0.22;
        rect(ctx, xx, yy, 3, 3, prendida ? elegir(r, C.ventana) : C.ventanaApagada);
      }
    }
    // Tanque de agua o antena en la terraza.
    if (r() < 0.55 && ww > 20) {
      const tx = x + entre(r, 3, ww - 12);
      rect(ctx, tx, h - alto - 6, 8, 5, '#253046');
      rect(ctx, tx + 1, h - alto - 7, 6, 1, '#2c3850');
      rect(ctx, tx + 1, h - alto - 1, 1, 1, '#253046');
      rect(ctx, tx + 6, h - alto - 1, 1, 1, '#253046');
    } else if (r() < 0.4) {
      rect(ctx, x + ww - 6, h - alto - 9, 1, 9, '#253046');
      rect(ctx, x + ww - 8, h - alto - 7, 5, 1, '#253046');
    }
    x += w + entre(r, 0, 6);
  }
  return c;
}

const NEGOCIOS = ['DROGUERIA', 'PANADERIA', 'TIENDA', 'MISCELANEA', 'CACHARRERIA', 'FERRETERIA', 'PAPELERIA', 'ASADERO', 'MINUTOS', 'SALSAMENTARIA', 'PELUQUERIA'];

/** Posiciones de los postes de luz en la tira de la calle (para los reflejos). */
export const POSTES = [70, 310, 550, 790];

/**
 * La calle de adelante: casas de dos pisos con locales cerrados, postes de luz
 * de sodio, andén y asfalto mojado que refleja todo. Ocupa de y=80 hasta abajo.
 */
export const CALLE_Y = 80;
export function calle(): HTMLCanvasElement {
  const h = ALTO - CALLE_Y;
  const [c, ctx] = lienzo(TIRA, h);
  const r = rng(41);
  const yAnden = ANDEN - CALLE_Y;
  const yCalle = CALLE - CALLE_Y;

  let x = 0;
  while (x < TIRA) {
    const w = Math.min(entre(r, 56, 84), TIRA - x);
    const pisos = entre(r, 1, 2);
    const alto = 26 + pisos * 32;
    const top = yAnden - alto;
    const pared = elegir(r, C.pared);
    rect(ctx, x, top, w, alto, pared);
    rect(ctx, x, top, w, 2, '#3b465a'); // cornisa
    if (r() < 0.5) rect(ctx, x, top - 3, w, 3, '#5a3a32'); // teja de barro
    // Pisos de arriba: ventanas con reja y, a veces, balcón.
    for (let p = 0; p < pisos; p++) {
      const py = top + 8 + p * 32;
      for (let vx = x + 6; vx < x + w - 14; vx += 18) {
        const luz = r() < 0.3;
        rect(ctx, vx, py, 10, 14, luz ? elegir(r, C.ventana) : '#151c28');
        if (luz) rect(ctx, vx, py, 10, 3, '#a5843f'); // cortina
        for (let k = 1; k < 10; k += 3) rect(ctx, vx + k, py, 1, 14, '#20242e');
      }
      if (r() < 0.35) {
        rect(ctx, x + 4, py + 15, w - 8, 1, '#20242e');
        for (let k = x + 4; k < x + w - 4; k += 3) rect(ctx, k, py + 12, 1, 4, '#20242e');
      }
    }
    // Local con cortina metálica bajada y letrero.
    const ly = yAnden - 24;
    rect(ctx, x + 4, ly, w - 8, 24, C.cortina);
    for (let k = ly + 2; k < yAnden; k += 2) rect(ctx, x + 4, k, w - 8, 1, C.cortinaLinea);
    const nombre = elegir(r, NEGOCIOS);
    const anchoL = Math.min(w - 8, anchoTexto(nombre) + 6);
    const lx = x + Math.floor((w - anchoL) / 2);
    const colorL = elegir(r, C.letrero);
    rect(ctx, lx, ly - 9, anchoL, 8, colorL);
    escribir(ctx, nombre.slice(0, Math.floor((anchoL - 2) / 4)), lx + 3, ly - 7, '#e8e2d0');
    x += w;
  }

  // Andén y sardinel.
  rect(ctx, 0, yAnden, TIRA, yCalle - yAnden, C.anden);
  for (let k = 0; k < TIRA; k += 16) rect(ctx, k, yAnden, 1, yCalle - yAnden - 2, C.andenLinea);
  rect(ctx, 0, yCalle - 2, TIRA, 2, C.sardinel);
  // Asfalto con línea discontinua.
  rect(ctx, 0, yCalle, TIRA, h - yCalle, C.asfalto);
  for (let k = 0; k < TIRA; k += 4) for (let yy = yCalle + 3; yy < h; yy += 5) if ((k * 3 + yy * 7) % 13 === 0) px(ctx, k, yy, C.asfaltoClaro);
  for (let k = 10; k < TIRA; k += 48) rect(ctx, k, h - 6, 24, 1, '#3a3d40');

  // Postes de luz de sodio y su reflejo alargado en el asfalto mojado.
  for (const p of POSTES) poste(ctx, p, yAnden, yCalle, h);
  // Reflejos de las ventanas encendidas: rayitas temblorosas.
  for (let k = 0; k < 90; k++) {
    const rx = entre(r, 0, TIRA - 1);
    const ry = entre(r, yCalle + 2, h - 2);
    rect(ctx, rx, ry, entre(r, 2, 5), 1, 'rgba(217,183,101,0.18)');
  }
  return c;
}

function poste(ctx: Ctx, x: number, yAnden: number, yCalle: number, h: number): void {
  rect(ctx, x, yAnden - 86, 2, 88, C.poste);
  rect(ctx, x, yAnden - 86, 14, 2, C.poste);
  rect(ctx, x + 10, yAnden - 85, 6, 2, '#3a3f4a');
  rect(ctx, x + 11, yAnden - 83, 4, 1, C.sodioClaro);
  // Cono de luz tenue (el halo grande lo pone la escena con mezcla aditiva).
  for (let yy = yAnden - 82; yy < yAnden; yy++) {
    const t = (yy - (yAnden - 82)) / 82;
    const half = Math.round(2 + t * 18);
    for (let xx = x + 13 - half; xx <= x + 13 + half; xx++) if ((xx + yy) % 3 === 0) px(ctx, xx, yy, 'rgba(242,184,75,0.07)');
  }
  // Charco de luz en el andén y reflejo en el asfalto.
  rect(ctx, x + 2, yAnden + 1, 22, 3, 'rgba(242,184,75,0.12)');
  for (let yy = yCalle + 1; yy < h; yy++) {
    const t = (yy - yCalle) / (h - yCalle);
    const ancho = 4 - Math.round(t * 2);
    if ((yy % 3) !== 0) rect(ctx, x + 12 - ancho / 2 + Math.round(Math.sin(yy) * 1), yy, ancho, 1, `rgba(242,184,75,${0.35 - t * 0.25})`);
  }
}

// ── Paraderos de cada parada ─────────────────────────────────

export const NOMBRE_PARADA: Record<string, string> = {
  'terminal-sur': 'Terminal del Sur',
  mercado: 'Plaza de Mercado La Concordia',
  hospital: 'Hospital San Rafael',
  'los-pinos': 'Los Pinos',
  universidad: 'Universidad del Cerro',
  esperanza: 'Barrio La Esperanza',
  puente: 'Puente de los Tres Ríos',
  avenida: 'Avenida del Cerro',
  'terminal-norte': 'Terminal Norte',
};

const LETRERO: Record<string, string> = {
  'terminal-sur': 'TERMINAL SUR',
  mercado: 'LA CONCORDIA',
  hospital: 'SAN RAFAEL',
  'los-pinos': 'LOS PINOS',
  universidad: 'U. DEL CERRO',
  esperanza: 'LA ESPERANZA',
  puente: 'TRES RIOS',
  avenida: 'AV. DEL CERRO',
  'terminal-norte': 'TERMINAL NORTE',
};

/** Ancho y alto del dibujo de cada parada. Se apoya sobre el andén. */
export const LUGAR_W = 240;
export const LUGAR_H = ANDEN - 60;
/** Donde queda el paradero dentro del dibujo (para alinear la puerta del bus). */
export const LUGAR_PARADERO_X = 150;

export function lugar(id: string): HTMLCanvasElement {
  const [c, ctx] = lienzo(LUGAR_W, LUGAR_H + 14);
  const base = LUGAR_H; // y del andén dentro del dibujo
  const r = rng(id.length * 97 + id.charCodeAt(0));
  const fondo = DIBUJOS[id];
  if (fondo) fondo(ctx, base, r);
  if (id !== 'los-pinos') paradero(ctx, LUGAR_PARADERO_X, base, id.startsWith('terminal') ? '' : (LETRERO[id] ?? ''));
  // El andén propio del lugar, para tapar la calle de atrás.
  rect(ctx, 0, base, LUGAR_W, 12, C.anden);
  for (let k = 0; k < LUGAR_W; k += 16) rect(ctx, k, base, 1, 10, C.andenLinea);
  rect(ctx, 0, base + 12, LUGAR_W, 2, C.sardinel);
  return c;
}

function paradero(ctx: Ctx, x: number, base: number, nombre: string): void {
  // Techo y estructura.
  rect(ctx, x - 22, base - 44, 48, 4, '#2f8c84');
  rect(ctx, x - 22, base - 40, 48, 1, '#1f5f5a');
  rect(ctx, x - 20, base - 40, 2, 40, '#3a4150');
  rect(ctx, x + 22, base - 40, 2, 40, '#3a4150');
  // Vidrio de atrás con un afiche.
  rect(ctx, x - 18, base - 38, 40, 26, 'rgba(120,160,190,0.18)');
  rect(ctx, x + 6, base - 34, 12, 18, '#c8763a');
  rect(ctx, x + 8, base - 32, 8, 6, '#e8d9b0');
  // Banca.
  rect(ctx, x - 16, base - 10, 30, 2, '#5a4a3a');
  rect(ctx, x - 14, base - 8, 1, 8, '#3a4150');
  rect(ctx, x + 11, base - 8, 1, 8, '#3a4150');
  // Letrero de la parada en su poste (las terminales ya tienen el suyo en el edificio).
  if (!nombre) return;
  const w = Math.max(30, anchoTexto(nombre) + 8);
  const lx = x - 34 - w / 2;
  rect(ctx, x - 34, base - 52, 2, 52, '#3a4150');
  rect(ctx, lx, base - 62, w, 13, '#e9dfc4');
  rect(ctx, lx, base - 62, w, 3, '#2f8c84');
  escribir(ctx, nombre, lx + 4, base - 56, '#1d2430');
  // Luz del paradero.
  rect(ctx, x - 6, base - 40, 12, 1, '#f3e6b0');
}

type Dibujo = (ctx: Ctx, base: number, r: () => number) => void;

const DIBUJOS: Record<string, Dibujo> = {
  'terminal-sur': (ctx, base) => terminal(ctx, base, 'TERMINAL DEL SUR'),
  'terminal-norte': (ctx, base) => terminal(ctx, base, 'TERMINAL NORTE'),
  mercado: (ctx, base, r) => {
    // Plaza de mercado: galpón con arcos y toldos de colores.
    rect(ctx, 10, base - 90, 220, 90, '#3a3446');
    rect(ctx, 6, base - 96, 228, 6, '#5a3a32');
    escribir(ctx, 'PLAZA DE MERCADO', 120 - anchoTexto('PLAZA DE MERCADO') / 2, base - 86, '#e8d9b0');
    for (let i = 0; i < 6; i++) {
      const ax = 18 + i * 36;
      rect(ctx, ax, base - 70, 26, 70, '#1a1f2a');
      rect(ctx, ax, base - 72, 26, 2, '#4a4458');
    }
    const toldos = ['#a8423a', '#3f8f86', '#c8763a', '#6d8f3f'];
    for (let i = 0; i < 4; i++) {
      const tx = 14 + i * 40 + entre(r, 0, 6);
      rect(ctx, tx, base - 28, 34, 5, toldos[i]!);
      for (let k = 0; k < 34; k += 4) rect(ctx, tx + k, base - 23, 2, 2, toldos[i]!);
      rect(ctx, tx + 2, base - 23, 1, 23, '#2a2f3a');
      rect(ctx, tx + 31, base - 23, 1, 23, '#2a2f3a');
      // Huacales de madera vacíos.
      rect(ctx, tx + 6, base - 8, 10, 8, '#6b5038');
      rect(ctx, tx + 6, base - 5, 10, 1, '#53402e');
    }
  },
  hospital: (ctx, base) => {
    rect(ctx, 0, base - 120, 230, 120, '#c9ccd2');
    rect(ctx, 0, base - 120, 230, 3, '#e2e4e8');
    for (let y = base - 110; y < base - 40; y += 16)
      for (let x = 8; x < 220; x += 18) rect(ctx, x, y, 10, 9, (x + y) % 5 === 0 ? '#e6c97c' : '#7d93a8');
    // Urgencias, con su luz roja y su marquesina.
    rect(ctx, 30, base - 34, 90, 34, '#9aa0aa');
    rect(ctx, 26, base - 38, 98, 5, '#e9e9ec');
    rect(ctx, 46, base - 30, 58, 9, '#a8423a');
    escribir(ctx, 'URGENCIAS', 75 - anchoTexto('URGENCIAS') / 2, base - 28, '#ffffff');
    rect(ctx, 50, base - 20, 50, 20, '#d8e4ea');
    rect(ctx, 74, base - 20, 2, 20, '#9aa0aa');
    escribir(ctx, 'HOSPITAL SAN RAFAEL', 160 - anchoTexto('HOSPITAL SAN RAFAEL') / 2 - 20, base - 116, '#2a3447');
  },
  'los-pinos': (ctx, base, r) => {
    // Calle de urapanes y la casa de la puerta verde.
    for (let i = 0; i < 4; i++) {
      const tx = 10 + i * 64 + entre(r, 0, 10);
      rect(ctx, tx + 10, base - 50, 4, 50, '#3a2c22');
      rect(ctx, tx, base - 86, 26, 40, '#1d3324');
      rect(ctx, tx + 4, base - 94, 18, 10, '#21392a');
      rect(ctx, tx + 2, base - 60, 22, 4, '#18291e');
    }
    rect(ctx, 100, base - 52, 90, 52, '#d9cfb4');
    rect(ctx, 96, base - 58, 98, 6, '#7a3b2e');
    rect(ctx, 136, base - 30, 16, 30, '#2f7a4a');
    px(ctx, 148, base - 15, '#e3b54a');
    rect(ctx, 110, base - 40, 16, 14, '#e6c97c');
    rect(ctx, 162, base - 40, 16, 14, '#151c28');
    rect(ctx, 117, base - 40, 1, 14, '#5a4a3a');
  },
  universidad: (ctx, base) => {
    rect(ctx, 0, base - 104, 236, 104, '#7a3b2e');
    for (let y = base - 104; y < base; y += 3) rect(ctx, 0, y, 236, 1, '#6d3428');
    for (let i = 0; i < 7; i++) {
      const ax = 6 + i * 33;
      rect(ctx, ax, base - 80, 20, 30, i % 3 === 1 ? '#e6c97c' : '#1a1f2a');
      rect(ctx, ax + 2, base - 84, 16, 4, i % 3 === 1 ? '#e6c97c' : '#1a1f2a');
      rect(ctx, ax, base - 36, 20, 36, '#1a1f2a');
      rect(ctx, ax + 2, base - 40, 16, 4, '#1a1f2a');
    }
    rect(ctx, 0, base - 104, 236, 4, '#5a2a22');
    escribir(ctx, 'UNIVERSIDAD DEL CERRO', 118 - anchoTexto('UNIVERSIDAD DEL CERRO') / 2, base - 96, '#e8d9b0');
  },
  esperanza: (ctx, base, r) => {
    // Casitas de colores en ladera, la tienda de don Pacho con su techo de zinc.
    const colores = ['#c8763a', '#3f8f86', '#d9b765', '#a8423a', '#6d8f3f', '#3f6d9a'];
    for (let i = 0; i < 6; i++) {
      const hx = i * 40;
      const hh = entre(r, 34, 60);
      rect(ctx, hx, base - hh, 38, hh, colores[i]!);
      rect(ctx, hx, base - hh, 38, 2, '#00000033');
      rect(ctx, hx + 8, base - hh + 8, 8, 8, r() < 0.5 ? '#e6c97c' : '#151c28');
      rect(ctx, hx + 22, base - 18, 9, 18, '#2a2220');
    }
    rect(ctx, 20, base - 40, 70, 4, '#8a8f99');
    for (let k = 20; k < 90; k += 3) rect(ctx, k, base - 36, 1, 1, '#6a6f79');
    rect(ctx, 24, base - 36, 62, 36, '#e9dfc4');
    rect(ctx, 30, base - 30, 50, 20, '#d9b765');
    escribir(ctx, 'DON PACHO', 55 - anchoTexto('DON PACHO') / 2, base - 24, '#2a2220');
    rect(ctx, 30, base - 10, 50, 10, '#4a5262');
  },
  puente: (ctx, base) => {
    // El río crecido abajo y la baranda del puente.
    rect(ctx, 0, base - 80, LUGAR_W, 80, '#0b111b');
    for (let y = base - 70; y < base - 6; y += 4)
      for (let x = (y * 7) % 9; x < LUGAR_W; x += 14) rect(ctx, x, y, 6, 1, '#1e2a36');
    rect(ctx, 0, base - 20, LUGAR_W, 3, '#5a6070');
    for (let x = 2; x < LUGAR_W; x += 10) rect(ctx, x, base - 17, 3, 17, '#4a5060');
    rect(ctx, 0, base - 3, LUGAR_W, 3, '#5a6070');
  },
  avenida: (ctx, base) => {
    rect(ctx, 0, base - 100, LUGAR_W, 100, '#1d2738');
    for (let y = base - 94; y < base - 10; y += 8) for (let x = 6; x < LUGAR_W; x += 8) rect(ctx, x, y, 4, 4, (x * y) % 7 === 0 ? '#d9b765' : '#121925');
    rect(ctx, 40, base - 8, 160, 8, '#2a3243');
  },
};

function terminal(ctx: Ctx, base: number, nombre: string): void {
  rect(ctx, 0, base - 70, LUGAR_W, 70, '#2a3447');
  rect(ctx, 0, base - 78, LUGAR_W, 8, '#3a4458');
  escribir(ctx, nombre, LUGAR_W / 2 - anchoTexto(nombre) / 2, base - 76, '#e8d9b0');
  for (let i = 0; i < 6; i++) {
    const x = 8 + i * 38;
    rect(ctx, x, base - 60, 30, 46, '#e6c97c');
    rect(ctx, x, base - 60, 30, 3, '#c9a85a');
    rect(ctx, x + 4, base - 50, 8, 10, '#3a4458');
  }
  rect(ctx, 0, base - 14, LUGAR_W, 14, '#1d2430');
}
