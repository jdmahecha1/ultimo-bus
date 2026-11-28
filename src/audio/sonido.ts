/**
 * Todo el sonido se genera en el navegador con Web Audio: lluvia (ruido
 * filtrado), motor (onda grave), puerta neumática y una guitarra sintetizada
 * con el algoritmo de cuerda pulsada (Karplus-Strong). No hay archivos.
 */

const NOTA: Record<string, number> = {};
const NOMBRES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
for (let o = 1; o <= 6; o++) NOMBRES.forEach((n, i) => (NOTA[`${n}${o}`] = 440 * 2 ** (((o - 4) * 12 + i - 9) / 12)));

type Pieza = 'radio' | 'guitarra' | 'cierre';

/**
 * La voz de cada quien: un murmullo con melodía, una nota corta por sílaba.
 * base: tono en Hz; onda: timbre; brillo: frecuencia del filtro.
 */
const VOCES: Record<string, { base: number; onda: OscillatorType; brillo: number; radio?: boolean }> = {
  efrain: { base: 118, onda: 'triangle', brillo: 900 },
  rubiela: { base: 250, onda: 'triangle', brillo: 1500 },
  aurelio: { base: 140, onda: 'sine', brillo: 900 },
  kevin: { base: 190, onda: 'triangle', brillo: 1300 },
  valentina: { base: 290, onda: 'sine', brillo: 1800 },
  johan: { base: 176, onda: 'triangle', brillo: 1200 },
  ramiro: { base: 132, onda: 'triangle', brillo: 1000 },
  sara: { base: 320, onda: 'sine', brillo: 1900 },
  radio: { base: 165, onda: 'square', brillo: 1400, radio: true },
  lucho: { base: 165, onda: 'triangle', brillo: 1200 },
};

/** Cada vocal mueve un poco el tono, así la frase suena como una frase. */
const VOCAL: Record<string, number> = { a: 0, e: 2, i: 4, o: -2, u: -4, á: 3, é: 4, í: 5, ó: 1, ú: -1 };

/** Acordes como [bajo, ...notas del arpegio]. */
const PIEZAS: Record<Pieza, { bpm: number; compas: number; acordes: string[][]; patron: number[][]; filtro: boolean }> = {
  // Para el final: el mismo pasillo, más lento y en mayor, como quien se despide tranquilo.
  cierre: {
    bpm: 66,
    compas: 3,
    acordes: [
      ['A2', 'A3', 'C#4', 'E4'],
      ['F#2', 'A3', 'C#4', 'F#4'],
      ['D3', 'A3', 'D4', 'F#4'],
      ['E2', 'G#3', 'B3', 'E4'],
      ['A2', 'A3', 'C#4', 'E4'],
      ['D3', 'F#3', 'A3', 'D4'],
      ['E2', 'B3', 'D4', 'G#4'],
      ['A2', 'E3', 'A3', 'C#4'],
    ],
    patron: [
      [0, 0],
      [2, 1],
      [3, 2],
      [4, 3],
      [5, 2],
    ],
    filtro: false,
  },
  // Pasillo lento en la menor, en 3/4: bajo en el uno, acorde en el dos y el tres.
  guitarra: {
    bpm: 96,
    compas: 3,
    acordes: [
      ['A2', 'A3', 'C4', 'E4'],
      ['D3', 'A3', 'D4', 'F4'],
      ['G2', 'G3', 'B3', 'D4'],
      ['C3', 'G3', 'C4', 'E4'],
      ['F2', 'A3', 'C4', 'F4'],
      ['D3', 'A3', 'D4', 'F4'],
      ['E2', 'G#3', 'B3', 'E4'],
      ['A2', 'A3', 'C4', 'E4'],
    ],
    // [tiempo en corcheas, índice de nota]
    patron: [
      [0, 0],
      [2, 1],
      [2, 2],
      [3, 3],
      [4, 1],
      [4, 2],
      [5, 3],
    ],
    filtro: false,
  },
  // Bolero viejo sonando por el radio del bus.
  radio: {
    bpm: 70,
    compas: 4,
    acordes: [
      ['D3', 'F3', 'A3', 'C4'],
      ['G2', 'F3', 'B3', 'D4'],
      ['C3', 'E3', 'G3', 'B3'],
      ['A2', 'E3', 'G3', 'C#4'],
    ],
    patron: [
      [0, 0],
      [1, 1],
      [2, 2],
      [3, 3],
      [4, 0],
      [5, 2],
      [6, 3],
      [7, 1],
    ],
    filtro: true,
  },
};

export class Sonido {
  private ctx?: AudioContext;
  private maestro?: GainNode;
  private motorOsc?: OscillatorNode;
  private motorGan?: GainNode;
  private musicaGan?: GainNode;
  private musicaSalida?: AudioNode;
  private cuerdas = new Map<number, AudioBuffer>();
  private reloj?: number;
  private pieza?: Pieza;
  private _activo = true;

  constructor() {
    try {
      this._activo = localStorage.getItem('ultimo-bus:sonido') !== 'no';
    } catch {
      // sin almacenamiento
    }
  }

  get activo(): boolean {
    return this._activo;
  }

  /** Se llama en el primer clic (los navegadores no dejan sonar antes). */
  iniciar(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    this.maestro = ctx.createGain();
    this.maestro.gain.value = this._activo ? 0.9 : 0;
    this.maestro.connect(ctx.destination);
    this.crearLluvia();
    this.crearMotor();
    this.musicaGan = ctx.createGain();
    this.musicaGan.gain.value = 0;
    this.musicaGan.connect(this.maestro);
  }

  alternar(): boolean {
    this._activo = !this._activo;
    try {
      localStorage.setItem('ultimo-bus:sonido', this._activo ? 'si' : 'no');
    } catch {
      // sin almacenamiento
    }
    if (this.ctx && this.maestro) this.maestro.gain.setTargetAtTime(this._activo ? 0.9 : 0, this.ctx.currentTime, 0.1);
    return this._activo;
  }

  private ruido(segundos: number, marron: boolean): AudioBuffer {
    const ctx = this.ctx!;
    const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * segundos), ctx.sampleRate);
    const d = b.getChannelData(0);
    let ultimo = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      if (marron) {
        ultimo = (ultimo + 0.02 * w) / 1.02;
        d[i] = ultimo * 3.5;
      } else d[i] = w;
    }
    return b;
  }

  private crearLluvia(): void {
    const ctx = this.ctx!;
    const capa = (marron: boolean, tipo: BiquadFilterType, f: number, g: number) => {
      const src = ctx.createBufferSource();
      src.buffer = this.ruido(4, marron);
      src.loop = true;
      const fil = ctx.createBiquadFilter();
      fil.type = tipo;
      fil.frequency.value = f;
      const gan = ctx.createGain();
      gan.gain.value = g;
      src.connect(fil).connect(gan).connect(this.maestro!);
      src.start();
    };
    capa(true, 'lowpass', 900, 0.35); // aguacero de fondo
    capa(false, 'highpass', 5000, 0.025); // gotas finas en el vidrio
  }

  private crearMotor(): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 34;
    const fil = ctx.createBiquadFilter();
    fil.type = 'lowpass';
    fil.frequency.value = 140;
    const gan = ctx.createGain();
    gan.gain.value = 0.05;
    osc.connect(fil).connect(gan).connect(this.maestro!);
    osc.start();
    this.motorOsc = osc;
    this.motorGan = gan;
  }

  /** 'quieto' en ralentí, 'andando' más fuerte, 'apagado' en silencio. */
  motor(estado: 'quieto' | 'andando' | 'apagado'): void {
    if (!this.ctx || !this.motorOsc || !this.motorGan) return;
    const t = this.ctx.currentTime;
    this.motorOsc.frequency.setTargetAtTime(estado === 'andando' ? 52 : 34, t, 0.8);
    this.motorGan.gain.setTargetAtTime(estado === 'apagado' ? 0 : estado === 'andando' ? 0.08 : 0.045, t, estado === 'apagado' ? 0.6 : 0.5);
  }

  /** El resoplido de la puerta neumática. */
  puerta(): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.ruido(0.8, false);
    const fil = ctx.createBiquadFilter();
    fil.type = 'bandpass';
    fil.frequency.value = 1800;
    fil.Q.value = 0.7;
    const gan = ctx.createGain();
    const t = ctx.currentTime;
    gan.gain.setValueAtTime(0.0001, t);
    gan.gain.exponentialRampToValueAtTime(0.12, t + 0.04);
    gan.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    src.connect(fil).connect(gan).connect(this.maestro!);
    src.start();
  }

  private ultimaVoz = 0;
  private silaba = 0;

  /**
   * Suena al escribir cada letra. No cada letra suena: una nota por sílaba más
   * o menos, para que se sienta como alguien hablando y no como una alarma.
   */
  voz(quien: string, letra: string): void {
    if (!this.ctx || !this.maestro || !this._activo) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const l = letra.toLowerCase();
    if (!/[a-záéíóúñü0-9]/.test(l)) return;
    if (t - this.ultimaVoz < 0.07) return;
    this.silaba++;

    if (quien === 'narrador') {
      // El narrador: un clic suave de máquina de escribir, cada tanto.
      if (this.silaba % 2) return;
      this.ultimaVoz = t;
      const src = ctx.createBufferSource();
      src.buffer = this.clic ??= this.ruido(0.03, false);
      const fil = ctx.createBiquadFilter();
      fil.type = 'bandpass';
      fil.frequency.value = 2600 + Math.random() * 900;
      fil.Q.value = 3;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.05, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
      src.connect(fil).connect(g).connect(this.maestro);
      src.start(t);
      return;
    }

    const v = VOCES[quien];
    if (!v) return;
    // Solo las vocales marcan sílaba; las consonantes casi no suenan.
    const vocal = VOCAL[l];
    if (vocal === undefined && this.silaba % 3) return;
    this.ultimaVoz = t;
    const semitonos = (vocal ?? 0) + (Math.random() - 0.5) * 1.5;
    const f = v.base * 2 ** (semitonos / 12);
    const osc = ctx.createOscillator();
    osc.type = v.onda;
    osc.frequency.setValueAtTime(f * 1.04, t);
    osc.frequency.exponentialRampToValueAtTime(f, t + 0.04);
    const fil = ctx.createBiquadFilter();
    fil.type = v.radio ? 'bandpass' : 'lowpass';
    fil.frequency.value = v.brillo;
    if (v.radio) fil.Q.value = 2.5;
    const g = ctx.createGain();
    const vol = v.radio ? 0.05 : v.onda === 'sine' ? 0.11 : 0.08;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
    osc.connect(fil).connect(g).connect(this.maestro);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  private clic?: AudioBuffer;

  /** Un golpecito suave cuando aparece una decisión. */
  decision(): void {
    if (!this.ctx || !this.maestro) return;
    const t = this.ctx.currentTime;
    for (const [i, f] of [659.25, 987.77].entries()) {
      const o = this.ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.045, t + i * 0.07 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.07 + 0.5);
      o.connect(g).connect(this.maestro);
      o.start(t + i * 0.07);
      o.stop(t + i * 0.07 + 0.55);
    }
  }

  /** Cuerda pulsada: ruido en una línea de retardo que se va suavizando. */
  private cuerda(freq: number): AudioBuffer {
    const clave = Math.round(freq * 10);
    const hecho = this.cuerdas.get(clave);
    if (hecho) return hecho;
    const ctx = this.ctx!;
    const sr = ctx.sampleRate;
    const n = Math.floor(sr * 2.4);
    const b = ctx.createBuffer(1, n, sr);
    const d = b.getChannelData(0);
    const periodo = Math.max(2, Math.round(sr / freq));
    const linea = new Float32Array(periodo);
    for (let i = 0; i < periodo; i++) linea[i] = Math.random() * 2 - 1;
    let ant = 0;
    for (let i = 0; i < n; i++) {
      const k = i % periodo;
      const v = linea[k]!;
      const nuevo = 0.996 * 0.5 * (v + ant);
      ant = v;
      linea[k] = nuevo;
      d[i] = v * 0.5;
    }
    this.cuerdas.set(clave, b);
    return b;
  }

  private pulsar(nota: string, cuando: number, vol: number): void {
    const ctx = this.ctx!;
    const f = NOTA[nota];
    if (!f) return;
    const src = ctx.createBufferSource();
    src.buffer = this.cuerda(f);
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(g).connect(this.musicaSalida!);
    src.start(cuando);
  }

  musica(pieza: Pieza | null): void {
    if (!this.ctx || !this.musicaGan) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    if (pieza === this.pieza) return;
    this.musicaGan.gain.setTargetAtTime(0, t, 0.4);
    if (this.reloj) window.clearInterval(this.reloj);
    this.reloj = undefined;
    this.pieza = pieza ?? undefined;
    if (!pieza) return;

    const def = PIEZAS[pieza];
    // Salida: el radio suena por un parlante viejo (pasabanda y un poco de saturación).
    if (def.filtro) {
      const pb = ctx.createBiquadFilter();
      pb.type = 'bandpass';
      pb.frequency.value = 1100;
      pb.Q.value = 0.6;
      pb.connect(this.musicaGan);
      this.musicaSalida = pb;
    } else {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3200;
      lp.connect(this.musicaGan);
      this.musicaSalida = lp;
    }
    this.musicaGan.gain.setTargetAtTime(def.filtro ? 0.5 : 0.65, t + 0.5, 0.8);

    const corchea = 60 / def.bpm / 2;
    const porCompas = def.compas * 2;
    let compas = 0;
    let siguiente = t + 0.6;
    const programar = () => {
      while (siguiente < ctx.currentTime + 1.2) {
        const acorde = def.acordes[compas % def.acordes.length]!;
        for (const [tiempo, idx] of def.patron) {
          if (tiempo >= porCompas) continue;
          const humano = (Math.random() - 0.5) * 0.015;
          this.pulsar(acorde[idx]!, siguiente + tiempo * corchea + humano, idx === 0 ? 0.55 : 0.32);
        }
        siguiente += porCompas * corchea;
        compas++;
      }
    };
    programar();
    this.reloj = window.setInterval(programar, 300);
  }
}
