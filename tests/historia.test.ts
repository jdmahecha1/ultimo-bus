import { describe, expect, it } from 'vitest';
import { enlacesRotos, hora, Motor, pesos, num } from '../src/historia/motor';
import { INICIO, NOCHE, SALIDA_INTERMUNICIPAL } from '../src/historia/noche';
import { epilogo, finalDe, FINALES } from '../src/historia/finales';
import { PERSONAJES } from '../src/historia/personajes';

/** Juega hasta el final eligiendo con `elegir(textos)`; devuelve el motor terminado. */
function jugar(elegir: (textos: string[], nodo: string) => number, max = 500): Motor {
  const m = new Motor(NOCHE, INICIO);
  for (let i = 0; i < max && !m.terminado; i++) {
    const ops = m.opciones();
    if (ops.length === 0) m.continuar();
    else m.elegir(elegir(ops.map((o) => o.texto), m.actual.id));
  }
  if (!m.terminado) throw new Error(`No terminó: ${m.recorrido.slice(-5).join(' > ')}`);
  return m;
}

/** Elige la primera opción que contenga alguno de los textos; si no, la primera. */
function guion(preferencias: string[]) {
  return (textos: string[]) => {
    for (const p of preferencias) {
      const i = textos.findIndex((t) => t.includes(p));
      if (i >= 0) return i;
    }
    return 0;
  };
}

function azar(semilla: number) {
  // mulberry32: suficiente para recorrer el grafo de forma variada.
  let a = semilla >>> 0;
  return (textos: string[]) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    return Math.floor(r * textos.length);
  };
}

describe('motor', () => {
  it('formatea la hora pasando la medianoche', () => {
    expect(hora(23 * 60 + 10)).toBe('11:10 p. m.');
    expect(hora(24 * 60 + 5)).toBe('12:05 a. m.');
    expect(hora(12 * 60)).toBe('12:00 p. m.');
  });

  it('formatea pesos colombianos', () => {
    expect(pesos(2800)).toBe('$2.800');
  });
});

describe('la noche', () => {
  it('no tiene enlaces rotos', () => {
    expect(enlacesRotos(NOCHE)).toEqual([]);
  });

  it('solo hablan personajes que existen', () => {
    for (const n of Object.values(NOCHE)) for (const l of n.lineas) expect(PERSONAJES[l.quien], `${n.id}: ${l.quien}`).toBeDefined();
  });

  it('no usa rayas largas en los textos', () => {
    for (const n of Object.values(NOCHE)) {
      for (const l of n.lineas) expect(l.texto, n.id).not.toMatch(/[—–]/);
      for (const o of n.opciones ?? []) expect(o.texto, n.id).not.toMatch(/[—–]/);
    }
  });

  it('cualquier camino al azar llega al final, con el bus vacío', () => {
    const vistos = new Set<string>();
    for (let s = 1; s <= 3000; s++) {
      const m = jugar(azar(s));
      expect(m.estado.aBordo, `semilla ${s}`).toEqual([]);
      for (const id of m.recorrido) vistos.add(id);
      expect(epilogo(m.estado).length).toBe(7);
    }
    // Todos los nodos se pueden alcanzar.
    const sinVisitar = Object.keys(NOCHE).filter((id) => !vistos.has(id));
    expect(sinVisitar).toEqual([]);
  });

  it('los cuatro finales son alcanzables', () => {
    const finales = new Set<string>();
    for (let s = 1; s <= 3000; s++) finales.add(finalDe(jugar(azar(s)).estado).id);
    expect([...finales].sort()).toEqual(FINALES.map((f) => f.id).sort());
  });
});

describe('rutas', () => {
  const frio = guion(['Recibido', 'Son dos mil', 'Mejor póngase', 'me paga cuando', 'esquina', 'No meterse', 'Sin pasaje', 'Cerrar', 'Abrir la puerta', 'Asentir', 'ritmo de siempre', 'Apagar']);

  it('sin ayudar a nadie se llega a tiempo a la fiesta, y es "Puntual hasta el final"', () => {
    const m = jugar(frio);
    expect(m.recorrido).toContain('fiesta-completa');
    expect(m.recorrido).toContain('sara-alcanza');
    expect(finalDe(m.estado).id).toBe('puntual');
  });

  it('ayudando sin desviarse se logra "La vuelta completa"', () => {
    const m = jugar(
      guion(['Recibido', 'Hoy no me debe', 'Recibirla', 'última vuelta', 'Duerma tranquilo', 'no le cobro', 'esquina', '¿Todo bien', 'escuchar sin contestar', 'Y cante', 'Despertar', 'solita', 'No la voy', 'Escríbale', 'ritmo de siempre', 'Apagar']),
    );
    expect(num(m.estado, 'ayuda')).toBeGreaterThanOrEqual(6);
    expect(m.estado.vars['sara_alcanzo']).toBe(true);
    expect(finalDe(m.estado).id).toBe('vuelta-completa');
  });

  it('con todos los desvíos Sara pierde el bus si no se acelera', () => {
    const lento = ['Recibido', 'Hoy no me debe', 'Recibirla', 'Duerma tranquilo', 'no le cobro', 'hasta su puerta', 'No meterse', 'Y cante', 'Despertar', 'solita', 'No la voy', 'espero aquí', 'paradero de la avenida'];
    const m = jugar(guion([...lento, 'ritmo de siempre', 'Apagar']));
    expect(m.estado.minutos).toBeGreaterThan(SALIDA_INTERMUNICIPAL);
    expect(m.recorrido).toContain('sara-pierde');
    expect(m.recorrido).toContain('fiesta-lucho');

    const rapido = jugar(guion([...lento, 'Pisarle', 'Apagar']));
    expect(rapido.recorrido).toContain('sara-pierde');
  });

  it('acelerar rescata a Sara si solo hubo dos desvíos', () => {
    const base = ['Recibido', 'Hoy no me debe', 'Duerma tranquilo', 'no le cobro', 'hasta su puerta', 'No meterse', 'Y cante', 'Despertar', 'solita', 'No la voy', 'espero aquí'];
    const normal = jugar(guion([...base, 'ritmo de siempre', 'Apagar']));
    const rapido = jugar(guion([...base, 'Pisarle', 'Apagar']));
    expect(normal.recorrido).toContain('sara-pierde');
    expect(rapido.recorrido).toContain('sara-alcanza');
  });

  it('si se olvida a Kevin, se despierta en la terminal', () => {
    const m = jugar(guion(['Recibido', 'Duerma tranquilo', 'Cerrar', 'Apagar']));
    expect(m.recorrido).toContain('kevin-olvidado');
    expect(m.estado.vars['kevin_olvidado']).toBe(true);
  });

  it('con alarma, Kevin se baja solo', () => {
    const m = jugar(guion(['Recibido', 'Mejor póngase', 'Cerrar', 'Apagar']));
    expect(m.recorrido).toContain('kevin-alarma');
    expect(m.recorrido).not.toContain('kevin-olvidado');
  });

  it('la caja suma los pasajes cobrados', () => {
    const m = jugar(frio);
    // Rubiela, Kevin, la pareja y Sara pagan; Aurelio queda debiendo.
    expect(m.estado.caja).toBe(2800 * 5);
  });
});
