import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/700.css';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/400-italic.css';
import './ui/estilos.css';
import Phaser from 'phaser';
import { ALTO, ANCHO } from './arte/ciudad';
import { Sonido } from './audio/sonido';
import { Calle } from './escena/Calle';
import { epilogo, finalDe, FINALES, finalesVistos, guardarFinal } from './historia/finales';
import { hora, type Estado } from './historia/motor';
import { borrarPartida, Juego, partidaGuardada } from './juego';
import { Dialogo } from './ui/dialogo';
import { retrato } from './arte/personas';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const juego = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'escena',
  width: ANCHO,
  height: ALTO,
  backgroundColor: '#070b14',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [Calle],
  audio: { noAudio: true },
});

/** En celular vertical la escena se acerca y recorta los bordes; en lo demás cabe entera. */
const vertical = window.matchMedia('(orientation: portrait) and (max-width: 820px)');
function ajustarEscala(): void {
  const modo = vertical.matches ? Phaser.Scale.ENVELOP : Phaser.Scale.FIT;
  juego.scale.scaleMode = modo;
  // Phaser solo lee el modo al arrancar; el tamaño visible también hay que avisarlo.
  juego.scale.displaySize.setAspectMode(modo);
  juego.scale.refresh();
}
vertical.addEventListener('change', ajustarEscala);

const sonido = new Sonido();
const dialogo = new Dialogo();
dialogo.alEscribir = (quien, letra) => sonido.voz(quien, letra);
dialogo.alDecidir = () => sonido.decision();
let partida: Juego | undefined;

const pantallas = ['menu', 'final', 'galeria'] as const;
function mostrar(p: (typeof pantallas)[number] | null): void {
  for (const id of pantallas) $(id).hidden = id !== p;
  const jugando = p === null;
  $('hud').hidden = !jugando;
  $('botones').hidden = !jugando;
  dialogo.pausa = !jugando;
  if (!jugando) dialogo.mostrar(false);
  document.body.classList.toggle('sin-dialogo', !jugando);
  // Phaser recalcula el tamaño cuando cambia el contenedor.
  requestAnimationFrame(() => juego.scale.refresh());
}

function pintarMenu(): void {
  $('btn-seguir').hidden = !partidaGuardada();
  $('btn-empezar').textContent = partidaGuardada() ? 'Empezar de nuevo' : 'Empezar la vuelta';
  $('btn-finales').textContent = `Finales vistos: ${finalesVistos().length} de ${FINALES.length}`;
  $('btn-ver-finales').textContent = $('btn-finales').textContent;
  $('btn-sonido').textContent = `Sonido: ${sonido.activo ? 'sí' : 'no'}`;
}

const VELOZ = new URLSearchParams(location.search).has('veloz');
const pausa = (ms: number) => new Promise<void>((ok) => window.setTimeout(ok, VELOZ ? ms / 20 : ms));

/** Espera un toque o un tiempo, lo que pase primero. */
function toqueOTiempo(ms: number): Promise<void> {
  return new Promise((ok) => {
    const telon = $('telon');
    let hecho = false;
    const fin = () => {
      if (hecho) return;
      hecho = true;
      telon.removeEventListener('click', fin);
      window.removeEventListener('keydown', tecla);
      ok();
    };
    const tecla = (ev: KeyboardEvent) => {
      if (ev.key === ' ' || ev.key === 'Enter') {
        ev.preventDefault();
        fin();
      }
    };
    telon.addEventListener('click', fin);
    window.addEventListener('keydown', tecla);
    window.setTimeout(fin, VELOZ ? ms / 20 : ms);
  });
}

/**
 * El cierre: la pantalla se va a negro y aparece, uno por uno, qué pasó con
 * cada quien. Al final, el título del final y la lista completa para releer.
 */
async function terminar(e: Estado): Promise<void> {
  const f = finalDe(e);
  guardarFinal(f.id);
  const recuerdos = epilogo(e);
  $('hud').hidden = true;
  $('botones').hidden = true;
  const telon = $('telon');
  const caja = $('telon-caja');
  const lienzo = $<HTMLCanvasElement>('telon-retrato');
  telon.hidden = false;
  await pausa(50);
  telon.classList.add('negro');
  await pausa(2800);
  $('telon-hora').textContent = 'Después de esa noche';
  $('telon-hora').classList.add('visible');
  await pausa(2200);
  $('telon-hora').classList.remove('visible');
  await pausa(900);
  for (const r of recuerdos) {
    const ctx = lienzo.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 22, 22);
    ctx.drawImage(retrato(r.quien), 0, 0);
    $('telon-texto').textContent = r.texto;
    caja.classList.add('visible');
    await pausa(900);
    await toqueOTiempo(Math.max(4200, r.texto.length * 55));
    caja.classList.remove('visible');
    await pausa(800);
  }

  $('final-hora').textContent = `Terminal Norte, ${hora(e.minutos)}`;
  $('final-titulo').textContent = f.titulo;
  $('final-hora').textContent = `Terminal Norte, ${hora(e.minutos)}`;
  $('final-titulo').textContent = f.titulo;
  $('final-texto').textContent = f.texto;
  $('epilogo').replaceChildren(
    ...recuerdos.map((r) => {
      const li = document.createElement('li');
      li.textContent = r.texto;
      return li;
    }),
  );
  pintarMenu();
  mostrar('final');
  $('btn-otra').focus({ preventScroll: true });
}

function galeria(volverA: 'menu' | 'final'): void {
  const vistos = finalesVistos();
  $('lista-finales').replaceChildren(
    ...FINALES.map((f) => {
      const li = document.createElement('li');
      const visto = vistos.includes(f.id);
      li.className = visto ? '' : 'bloqueado';
      const t = document.createElement('div');
      t.className = 't';
      t.textContent = visto ? f.titulo : 'Sin descubrir';
      const p = document.createElement('p');
      p.textContent = visto ? f.texto : 'Otra forma de manejar la última vuelta.';
      li.append(t, p);
      return li;
    }),
  );
  $('btn-cerrar-galeria').onclick = () => mostrar(volverA);
  mostrar('galeria');
}

function quitarTelon(): void {
  $('telon').classList.remove('negro');
  $('telon').hidden = true;
  $('telon-caja').classList.remove('visible');
}

function jugar(decisiones: number[] = []): void {
  sonido.iniciar();
  quitarTelon();
  mostrar(null);
  void partida?.empezar(decisiones);
}

juego.events.once('calle-lista', () => {
  ajustarEscala();
  const calle = juego.scene.getScene('calle') as Calle;
  partida = new Juego(calle, dialogo, sonido, (e) => void terminar(e));
});

$('btn-empezar').addEventListener('click', () => {
  borrarPartida();
  jugar();
});
$('btn-seguir').addEventListener('click', () => jugar(partidaGuardada()?.decisiones ?? []));
$('btn-finales').addEventListener('click', () => galeria('menu'));
$('btn-ver-finales').addEventListener('click', () => galeria('final'));
$('btn-otra').addEventListener('click', () => jugar());
$('btn-menu').addEventListener('click', () => {
  partida?.detener();
  quitarTelon();
  sonido.motor('quieto');
  sonido.musica(null);
  pintarMenu();
  mostrar('menu');
});
$('btn-sonido').addEventListener('click', () => {
  sonido.iniciar();
  sonido.alternar();
  pintarMenu();
});

$('pie').textContent = `v${__VERSION__} · por toriikarii · arte y sonido hechos en código`;
pintarMenu();
mostrar('menu');

// Gancho de solo lectura para las pruebas automáticas.
(window as unknown as { __bus: unknown }).__bus = { juego, get partida() { return partida; } };
