import type { Estado } from './motor';
import { num } from './motor';

export interface Final {
  id: string;
  titulo: string;
  texto: string;
}

export const FINALES: Final[] = [
  {
    id: 'vuelta-completa',
    titulo: 'La vuelta completa',
    texto:
      'Esa noche, en una ciudad donde nadie se mira, un bus viejo llevó a cada uno a donde tenía que llegar. Efraín no lo supo del todo, pero varias personas se acordaron de él por muchos años.',
  },
  {
    id: 'treinta-y-un-anos',
    titulo: 'Treinta y un años',
    texto:
      'No pudo con todo, nadie puede. Pero la ruta 14 se despidió como había sido siempre: con alguien que frenaba un poquito más cuando veía a una persona corriendo bajo la lluvia.',
  },
  {
    id: 'un-dia-mas',
    titulo: 'Un día más',
    texto:
      'Fue una vuelta como tantas otras. Algunos se bajaron con algo más liviano en el pecho; otros se perdieron en la noche sin que nadie preguntara.',
  },
  {
    id: 'puntual',
    titulo: 'Puntual hasta el final',
    texto:
      'El horario se cumplió al minuto, como en los últimos treinta y un años. Efraín se fue a la casa pensando que la ciudad cambia muy rápido y que la gente ya no se saluda.',
  },
];

export function finalDe(e: Estado): Final {
  const ayuda = num(e, 'ayuda');
  if (ayuda >= 6 && e.vars['sara_alcanzo']) return FINALES[0]!;
  if (ayuda >= 4) return FINALES[1]!;
  if (ayuda >= 2) return FINALES[2]!;
  return FINALES[3]!;
}

export interface Recuerdo {
  quien: string;
  texto: string;
}

/** Qué pasó con cada uno después de esa noche, con el retrato de quien corresponde. */
export function epilogo(e: Estado): Recuerdo[] {
  const v = (k: string) => Boolean(e.vars[k]);
  const r: Recuerdo[] = [];
  const de = (quien: string) => (texto: string) => void r.push({ quien, texto });
  const rubiela = de('rubiela');
  const aurelio = de('aurelio');
  const kevin = de('kevin');
  const valentina = de('valentina');
  const ramiro = de('ramiro');
  const sara = de('sara');

  if (v('rubiela_perdonada')) rubiela('Doña Rubiela le contó a toda la plaza de mercado que el conductor de la 14 le regaló el pasaje. Y llevó arepas a la terminal el lunes, aunque él ya no estaba.');
  else if (v('rubiela_debe')) rubiela('Doña Rubiela fue a pagar los seiscientos pesos el lunes. Le dijeron que Efraín se había pensionado. Todavía los tiene guardados en un sobre.');
  else rubiela('Doña Rubiela empezó a coger otra ruta. Dice que la 14 ya no es lo que era.');

  if (v('aurelio_desvio')) aurelio('A Carmen la operaron a las ocho. Lo primero que vio al despertar fue la foto de los nietos en la mesa de noche y su cobija de cuadros.');
  else if (v('aurelio_gratis')) aurelio('Don Aurelio llegó a su casa empapado, pero llegó. Carmen salió bien de la operación.');
  else aurelio('Don Aurelio se resfrió caminando bajo el aguacero. Carmen salió bien de la operación, que es lo que importa.');

  if (v('kevin_bajo')) kevin('Kevin llegó a tiempo al turno de las siete. Años después fue jefe de enfermería en el San Rafael.');
  else kevin('Kevin caminó cuarenta minutos bajo la lluvia y llegó tarde al turno. Desde entonces se pone tres alarmas.');

  if (v('pareja_bien') || v('valentina_avenida')) valentina('Valentina se fue a Bogotá en enero. Johan la visita cada quince días. Se van en bus, claro.');
  else if (v('valentina_sola')) valentina('Johan la alcanzó en el puente. No se sabe qué se dijeron, pero esa noche llegaron juntos a la casa de ella.');
  else valentina('Valentina y Johan terminaron esa semana. Ninguno de los dos se acuerda bien del bus.');

  if (v('ramiro_canta')) ramiro('Ramiro grabó la canción del bus con su celular al día siguiente. La subió a internet con el título «Ruta 14».');
  else if (v('ramiro_sube')) ramiro('Ramiro llegó seco a su casa. Esa semana volvió a tocar, ahora cobrando por adelantado.');
  else ramiro('Ramiro esperó el bus de las cinco de la mañana debajo del techo de la tienda de don Pacho.');

  if (v('sara_alcanzo') && v('sara_mensaje')) sara('Sara pasó diciembre donde su abuela en San Vicente. Su mamá fue a recogerla el 24, y se abrazaron en la puerta.');
  else if (v('sara_alcanzo')) sara('Sara llegó a San Vicente de madrugada. Su mamá pasó la noche llamando a hospitales.');
  else if (v('sara_mensaje')) sara('Sara no alcanzó el intermunicipal. Su mamá llegó a la terminal a la una de la mañana, con chanclas y sin paraguas.');
  else sara('Sara durmió en la sala de espera hasta el bus de las cinco. Nadie en su casa sabía dónde estaba.');

  de('efrain')(
    'Efraín puso la foto de Gladys en la mesa de la sala, al lado del termo. Los domingos todavía coge la 14, de pasajero, y se sienta adelante para conversar con el conductor.',
  );

  return r;
}

const CLAVE = 'ultimo-bus:finales';

/** Finales que este navegador ya vio (para la galería del menú). */
export function finalesVistos(): string[] {
  try {
    const t = localStorage.getItem(CLAVE);
    const l = t ? (JSON.parse(t) as unknown) : [];
    return Array.isArray(l) ? l.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function guardarFinal(id: string): void {
  try {
    const l = finalesVistos();
    if (!l.includes(id)) localStorage.setItem(CLAVE, JSON.stringify([...l, id]));
  } catch {
    // Sin almacenamiento (modo privado): la galería simplemente no recuerda.
  }
}
