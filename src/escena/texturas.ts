import type Phaser from 'phaser';
import { calle, cerros, cielo, edificios, lugar, NOMBRE_PARADA } from '../arte/ciudad';
import { carroceria, faro, gota, halo, interior, rueda, salpicadura, timon, torta } from '../arte/bus';
import { ASPECTOS, parado, sentado } from '../arte/personas';

/** Registra todas las texturas dibujadas en código. Se llama una vez al arrancar. */
export function registrarTexturas(scene: Phaser.Scene): void {
  const t = scene.textures;
  const add = (clave: string, c: HTMLCanvasElement) => {
    if (!t.exists(clave)) t.addCanvas(clave, c);
  };
  add('cielo', cielo());
  add('cerros', cerros());
  add('edificios', edificios());
  add('calle', calle());
  add('bus-interior', interior());
  add('bus-carroceria', carroceria());
  add('timon', timon());
  add('rueda', rueda());
  add('faro', faro());
  add('halo', halo());
  add('gota', gota());
  add('salpicadura', salpicadura());
  add('torta', torta());
  for (const id of Object.keys(NOMBRE_PARADA)) add(`lugar-${id}`, lugar(id));
  for (const id of Object.keys(ASPECTOS)) {
    add(`sentado-${id}`, sentado(id));
    add(`dormido-${id}`, sentado(id, true));
    if (!t.exists(`parado-${id}`)) {
      const tex = t.addCanvas(`parado-${id}`, parado(id));
      tex?.add('0', 0, 0, 0, 16, 30);
      tex?.add('1', 0, 16, 0, 16, 30);
    }
  }
}
