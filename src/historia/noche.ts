import { num, sumar, type Estado, type Historia } from './motor';

/**
 * La última noche de Efraín en la ruta 14. Santa Lucía de los Cerros es una
 * ciudad inventada. Cada parada es un bloque de nodos; las decisiones dejan
 * marcas en `vars` que deciden el final y lo que se cuenta de cada pasajero.
 */

export const PASAJE = 2800;
/** El intermunicipal para San Vicente sale de la Terminal Norte a las 12:20 a. m. */
export const SALIDA_INTERMUNICIPAL = 24 * 60 + 20;

const v = (k: string) => (e: Estado) => Boolean(e.vars[k]);
const no = (k: string) => (e: Estado) => !e.vars[k];
const aBordo = (p: string) => (e: Estado) => e.aBordo.includes(p);
const marcar =
  (...ks: string[]) =>
  (e: Estado) => {
    for (const k of ks) e.vars[k] = true;
  };
const ayudar =
  (...ks: string[]) =>
  (e: Estado) => {
    marcar(...ks)(e);
    sumar(e, 'ayuda');
  };
const cobrar = (n: number) => (e: Estado) => {
  e.caja += n;
};
/** Doña Rubiela conversa solo si no se fue resentida. */
const rubielaConversa = (e: Estado) => e.aBordo.includes('rubiela') && !e.vars['rubiela_ofendida'];

export const INICIO = 'inicio';

export const NOCHE: Historia = {
  // ── Terminal del Sur ─────────────────────────────────────────
  inicio: {
    id: 'inicio',
    lineas: [
      { quien: 'narrador', texto: 'Terminal del Sur, Santa Lucía de los Cerros. Las 11:10 de la noche y lloviendo, como casi todo noviembre.' },
      { quien: 'narrador', texto: 'Efraín Cárdenas lleva treinta y un años manejando la ruta 14. Esta es su última vuelta: el lunes empieza la pensión.' },
      { quien: 'narrador', texto: 'En el tablero, pegada con cinta, va la foto de Gladys. Treinta años lo esperó en la Terminal Norte con un termo de tinto. Hace dos que ya no lo espera nadie.' },
      { quien: 'radio', texto: 'Central a la catorce. ¿Efraín? Aquí Lucho.' },
      { quien: 'radio', texto: 'Última vuelta, hermano. Llegue a la Terminal Norte antes de las doce y cuarto, que acá le tenemos una cosita. No me pregunte qué.' },
    ],
    opciones: [
      { texto: 'Recibido, Lucho. Allá llego.', ir: 'inicio-sale' },
      { texto: '¿Una cosita? Ustedes no se aguantan.', ir: 'inicio-risa' },
      { texto: 'Bajar el volumen de la radio.', ir: 'inicio-silencio', efecto: marcar('radio_baja') },
    ],
  },
  'inicio-risa': {
    id: 'inicio-risa',
    lineas: [{ quien: 'radio', texto: 'Usted maneje y deje la curiosidad, viejo. Cambio y fuera.' }],
    ir: 'inicio-sale',
  },
  'inicio-silencio': {
    id: 'inicio-silencio',
    lineas: [{ quien: 'narrador', texto: 'La radio se queda zumbando bajito. Afuera, el limpiaparabrisas marca el tiempo.' }],
    ir: 'inicio-sale',
  },
  'inicio-sale': {
    id: 'inicio-sale',
    acciones: [{ tipo: 'conducir', hacia: 'mercado', minutos: 9 }],
    lineas: [{ quien: 'narrador', texto: 'El bus arranca vacío. Las luces del centro se estiran en el vidrio mojado.' }],
    ir: 'mercado',
  },

  // ── Plaza de Mercado La Concordia: doña Rubiela ─────────────
  mercado: {
    id: 'mercado',
    acciones: [{ tipo: 'detener' }, { tipo: 'subir', pasajero: 'rubiela' }],
    lineas: [
      { quien: 'narrador', texto: 'Plaza de Mercado La Concordia. Bajo el alero, una señora con un balde tapado y un termo rojo hace la seña.' },
      { quien: 'rubiela', texto: '¡Ay, don Efraín, menos mal! Pensé que ya había pasado.' },
      { quien: 'rubiela', texto: 'Hoy no vendí ni la mitad de las arepas. Le tengo dos mil doscientos, mijo. Me faltan seiscientos.' },
    ],
    opciones: [
      { texto: 'Tranquila, doña Rubiela. Hoy no me debe nada.', ir: 'mercado-perdon', efecto: ayudar('rubiela_perdonada') },
      { texto: 'Deme lo que tenga y el resto me lo queda debiendo.', ir: 'mercado-debe', efecto: (e) => (cobrar(2200)(e), marcar('rubiela_debe')(e)) },
      { texto: 'Son dos mil ochocientos, doña Rubiela. Lo siento.', ir: 'mercado-cobro', efecto: marcar('rubiela_ofendida') },
    ],
  },
  'mercado-perdon': {
    id: 'mercado-perdon',
    lineas: [
      { quien: 'rubiela', texto: 'Usted siempre tan querido. Veinte años cogiendo este bus y nunca me ha dejado botada.' },
      { quien: 'rubiela', texto: 'Recíbame por lo menos una arepa. Están frías, pero son de las buenas.' },
    ],
    opciones: [
      { texto: 'Recibirla. Gracias, doña Rubiela.', ir: 'mercado-charla', efecto: marcar('arepa') },
      { texto: 'Guárdela para sus nietos.', ir: 'mercado-charla' },
    ],
  },
  'mercado-debe': {
    id: 'mercado-debe',
    lineas: [
      { quien: 'rubiela', texto: 'Se lo pago el lunes, se lo juro por mi mamá.' },
      { quien: 'narrador', texto: 'Efraín no le dice que el lunes ya no va a estar.' },
    ],
    ir: 'mercado-charla',
  },
  'mercado-cobro': {
    id: 'mercado-cobro',
    efecto: cobrar(2800),
    lineas: [
      { quien: 'rubiela', texto: 'Ah, bueno. Tiene razón, cada uno con lo suyo.' },
      { quien: 'narrador', texto: 'Busca en el delantal y cuenta monedas de cien hasta completar. Se sienta atrás, lejos.' },
    ],
    ir: 'mercado-sale',
  },
  'mercado-charla': {
    id: 'mercado-charla',
    lineas: [{ quien: 'rubiela', texto: '¿Y usted qué tiene hoy? Tiene cara de domingo por la tarde.' }],
    opciones: [
      { texto: 'Hoy es mi última vuelta, doña Rubiela. Me pensiono.', ir: 'mercado-sabe', efecto: marcar('rubiela_sabe') },
      { texto: 'Nada, cansancio. Siéntese que ya arrancamos.', ir: 'mercado-sale' },
    ],
  },
  'mercado-sabe': {
    id: 'mercado-sabe',
    lineas: [
      { quien: 'rubiela', texto: '¿Cómo así? ¿Y ahora quién me va a llevar?' },
      { quien: 'rubiela', texto: 'Usted me llevó al hospital embarazada de la Yolanda. Y ahora la Yolanda tiene dos hijos. Ay, Dios mío.' },
      { quien: 'rubiela', texto: 'La Gladys estaría orgullosa, mijo. Ella decía que usted manejaba como si llevara huevos en el bus.' },
      { quien: 'narrador', texto: 'Se sienta en la primera silla, al lado de la puerta, para seguir conversando.' },
    ],
    ir: 'mercado-sale',
  },
  'mercado-sale': {
    id: 'mercado-sale',
    acciones: [{ tipo: 'conducir', hacia: 'hospital', minutos: 9 }],
    lineas: [
      { quien: 'narrador', texto: 'El bus sube por la carrera Séptima. Doña Rubiela destapa el termo y el olor a tinto llena el pasillo.', si: no('rubiela_ofendida') },
      { quien: 'narrador', texto: 'El bus sube por la carrera Séptima. Doña Rubiela mira la lluvia sin decir nada.', si: v('rubiela_ofendida') },
    ],
    ir: 'hospital',
  },

  // ── Hospital San Rafael: Kevin y don Aurelio ────────────────
  hospital: {
    id: 'hospital',
    acciones: [{ tipo: 'detener' }, { tipo: 'subir', pasajero: 'kevin' }],
    efecto: cobrar(PASAJE),
    lineas: [
      { quien: 'narrador', texto: 'Hospital San Rafael. Dos personas esperan bajo la marquesina de urgencias.' },
      { quien: 'narrador', texto: 'Un señor de sombrero con una bolsa plástica en las manos, y un muchacho de uniforme azul que no puede con el sueño.' },
      { quien: 'kevin', texto: 'Buenas, señor. Una pregunta: ¿me puede despertar en La Esperanza? Llevo catorce horas de turno y si me siento, me duermo.' },
    ],
    opciones: [
      { texto: 'Claro, mijo. Duerma tranquilo, yo le aviso.', ir: 'hospital-kevin', efecto: marcar('kevin_prometido') },
      { texto: 'Mejor póngase una alarma. Yo voy pendiente de la vía.', ir: 'hospital-alarma', efecto: marcar('kevin_alarma') },
    ],
  },
  'hospital-kevin': {
    id: 'hospital-kevin',
    lineas: [{ quien: 'kevin', texto: 'Mil gracias. Usted es un duro.' }, { quien: 'narrador', texto: 'Se sienta y a los dos minutos ya está dormido, con la cabeza contra el vidrio.' }],
    ir: 'hospital-aurelio',
  },
  'hospital-alarma': {
    id: 'hospital-alarma',
    lineas: [{ quien: 'kevin', texto: 'Tiene razón. Ya la pongo.' }, { quien: 'narrador', texto: 'Se sienta con el celular en la mano. A los dos minutos ya está dormido.' }],
    ir: 'hospital-aurelio',
  },
  'hospital-aurelio': {
    id: 'hospital-aurelio',
    acciones: [{ tipo: 'subir', pasajero: 'aurelio' }],
    lineas: [
      { quien: 'aurelio', texto: 'Buenas noches, señor conductor. Me disculpa: se me quedó la billetera en la casa. Salí corriendo detrás de la ambulancia de mi Carmen.' },
      { quien: 'aurelio', texto: 'Voy a traerle la foto de los nietos y su cobija. Mañana la operan, y ella sin sus cosas no duerme.' },
    ],
    opciones: [
      { texto: 'Suba, don. Hoy no le cobro.', ir: 'hospital-casa', efecto: ayudar('aurelio_gratis') },
      { texto: 'Suba, y me paga cuando pueda.', ir: 'hospital-casa', efecto: marcar('aurelio_debe') },
    ],
  },
  'hospital-casa': {
    id: 'hospital-casa',
    lineas: [
      { quien: 'aurelio', texto: 'Dios se lo pague, mijo.' },
      { quien: 'aurelio', texto: 'Una cosa más, y perdone el abuso. Vivo en Los Pinos, a cuatro cuadras de la ruta. Con este aguacero y estas rodillas...' },
      { quien: 'aurelio', texto: '¿Usted cree que me podría dejar en la puerta?' },
    ],
    opciones: [
      { texto: 'Vamos hasta su puerta, don Aurelio.', ir: 'aurelio-desvio', minutos: 4, efecto: ayudar('aurelio_desvio') },
      { texto: 'No me puedo salir de la ruta. Lo dejo en la esquina más cercana.', ir: 'hospital-sale', efecto: marcar('aurelio_esquina') },
    ],
  },
  'aurelio-desvio': {
    id: 'aurelio-desvio',
    acciones: [{ tipo: 'conducir', hacia: 'los-pinos', minutos: 4 }, { tipo: 'detener' }, { tipo: 'bajar', pasajero: 'aurelio' }],
    lineas: [
      { quien: 'narrador', texto: 'El bus se mete por calles donde nunca ha entrado. Las ramas de los urapanes raspan el techo.' },
      { quien: 'rubiela', texto: '¿Y esto qué, don Efraín? ¿Nos secuestraron?', si: rubielaConversa },
      { quien: 'aurelio', texto: 'Es aquí, la de la puerta verde. Cuarenta años vivimos en esta casa, Carmen y yo.' },
      { quien: 'aurelio', texto: 'Mañana a las seis estoy en el hospital con la foto. Efraín, ¿cierto? Así dice el letrero. No se me va a olvidar.' },
    ],
    ir: 'hospital-vuelve',
  },
  'hospital-vuelve': {
    id: 'hospital-vuelve',
    acciones: [{ tipo: 'conducir', hacia: 'universidad', minutos: 9 }],
    lineas: [{ quien: 'narrador', texto: 'De vuelta a la ruta. Por el retrovisor, una luz se prende en la casa de la puerta verde.' }],
    ir: 'universidad',
  },
  'hospital-sale': {
    id: 'hospital-sale',
    acciones: [{ tipo: 'conducir', hacia: 'universidad', minutos: 8 }],
    lineas: [{ quien: 'narrador', texto: 'Don Aurelio se sienta con la bolsa en las piernas y mira por la ventana como contando las cuadras.' }],
    ir: 'universidad',
  },

  // ── Universidad del Cerro: Valentina y Johan ────────────────
  universidad: {
    id: 'universidad',
    acciones: [{ tipo: 'detener' }],
    lineas: [],
    ir: (e) => (e.aBordo.includes('aurelio') ? 'universidad-aurelio' : 'universidad-pareja'),
  },
  'universidad-aurelio': {
    id: 'universidad-aurelio',
    acciones: [{ tipo: 'bajar', pasajero: 'aurelio' }],
    lineas: [
      { quien: 'aurelio', texto: 'Gracias, mijo. Cuatro cuadritas no matan a nadie.' },
      { quien: 'narrador', texto: 'Se aleja despacio, con la bolsa sobre el sombrero para que no se moje la foto.' },
    ],
    ir: 'universidad-pareja',
  },
  'universidad-pareja': {
    id: 'universidad-pareja',
    acciones: [{ tipo: 'subir', pasajero: 'valentina' }, { tipo: 'subir', pasajero: 'johan' }],
    efecto: cobrar(PASAJE * 2),
    lineas: [
      { quien: 'narrador', texto: 'Universidad del Cerro. Suben dos muchachos con los ojos rojos, y no es por la lluvia.' },
      { quien: 'valentina', texto: 'Yo me bajo en el puente. De ahí camino.' },
      { quien: 'johan', texto: '¿Por el puente, a esta hora? Vale, no sea así.' },
      { quien: 'valentina', texto: 'No me diga cómo ser.' },
      { quien: 'narrador', texto: 'Se sientan en puestos separados. El silencio pesa más que el aguacero.' },
    ],
    opciones: [
      { texto: '¿Todo bien, muchachos?', ir: 'pareja-pregunta' },
      { texto: 'Prender la radio, para que no se sienta tan pesado.', ir: 'pareja-radio', efecto: marcar('pareja_radio') },
      { texto: 'No meterse. Seguir manejando.', ir: 'universidad-sale' },
    ],
  },
  'pareja-pregunta': {
    id: 'pareja-pregunta',
    lineas: [
      { quien: 'valentina', texto: 'Todo perfecto, señor. Gracias.' },
      { quien: 'johan', texto: 'Ella se quiere ir a vivir a Bogotá. Y me lo dijo hoy, así, de una.' },
      { quien: 'valentina', texto: '¡No es de una! Llevo seis meses diciéndoselo y usted no escucha.' },
    ],
    opciones: [
      {
        texto: 'Yo me casé de veinte años. Lo que más me sirvió fue aprender a escuchar sin contestar de una vez.',
        ir: 'pareja-consejo',
        efecto: ayudar('pareja_bien'),
      },
      { texto: 'Bogotá es lejos, pero hay buses todo el día.', ir: 'pareja-chiste', efecto: marcar('pareja_bien') },
      { texto: 'Perdón, no es asunto mío.', ir: 'universidad-sale' },
    ],
  },
  'pareja-consejo': {
    id: 'pareja-consejo',
    lineas: [
      { quien: 'narrador', texto: 'Johan abre la boca para contestar. La cierra.' },
      { quien: 'johan', texto: 'Bueno. La escucho. Pero no se baje sola en el puente, por favor. La acompaño hasta la casa.' },
      { quien: 'valentina', texto: '...Bueno.' },
      { quien: 'narrador', texto: 'Ella se cambia a la silla de al lado. No le habla, pero se queda ahí.' },
    ],
    ir: 'universidad-sale',
  },
  'pareja-chiste': {
    id: 'pareja-chiste',
    lineas: [
      { quien: 'narrador', texto: 'Valentina se ríe sin querer, con la nariz tapada.' },
      { quien: 'valentina', texto: 'Ay, señor.' },
      { quien: 'johan', texto: 'Es verdad, Vale. Hay buses todo el día.' },
      { quien: 'narrador', texto: 'Ella no le contesta, pero se cambia a la silla de al lado.' },
    ],
    ir: 'universidad-sale',
  },
  'pareja-radio': {
    id: 'pareja-radio',
    acciones: [{ tipo: 'musica', on: true }],
    lineas: [
      { quien: 'narrador', texto: 'Una emisora de baladas viejas, de las que sonaban en los buses cuando todo era más lento.' },
      { quien: 'narrador', texto: 'Johan tararea el coro. Valentina le pega en el brazo.' },
      { quien: 'valentina', texto: 'Ni se le ocurra cantar.' },
      { quien: 'narrador', texto: 'Casi se ríe.' },
    ],
    ir: 'universidad-sale',
  },
  'universidad-sale': {
    id: 'universidad-sale',
    acciones: [{ tipo: 'conducir', hacia: 'esperanza', minutos: 11 }],
    lineas: [{ quien: 'narrador', texto: 'Bajando hacia La Esperanza, la calle se vuelve un río. El bus avanza despacio, levantando olas.' }],
    ir: 'esperanza',
  },

  // ── Barrio La Esperanza: Ramiro y la promesa a Kevin ────────
  esperanza: {
    id: 'esperanza',
    acciones: [{ tipo: 'detener' }],
    lineas: [
      { quien: 'narrador', texto: 'Barrio La Esperanza. Bajo el techo de la tienda de don Pacho, un hombre con un estuche de guitarra intenta prender un cigarrillo mojado.' },
      { quien: 'ramiro', texto: 'Maestro, buenas. Le voy a ser sincero: tocamos en un matrimonio en Villa Rica y el novio se voló sin pagarnos.' },
      { quien: 'ramiro', texto: 'No tengo ni para el pasaje. Pero le canto lo que quiera hasta la terminal.' },
    ],
    opciones: [
      { texto: 'Súbase, maestro. Y cante.', ir: 'esperanza-ramiro', efecto: ayudar('ramiro_sube', 'ramiro_canta') },
      { texto: 'Súbase. Pero sin cantar, que hay gente durmiendo.', ir: 'esperanza-ramiro', efecto: ayudar('ramiro_sube') },
      { texto: 'Lo siento, maestro. Sin pasaje no puedo.', ir: 'esperanza-sin-ramiro', efecto: marcar('ramiro_fuera') },
    ],
  },
  'esperanza-ramiro': {
    id: 'esperanza-ramiro',
    acciones: [{ tipo: 'subir', pasajero: 'ramiro' }],
    lineas: [
      { quien: 'ramiro', texto: 'Usted es de los que ya no hay. Dios le pague.' },
      { quien: 'narrador', texto: 'Se sacude el agua del sombrero y se sienta con el estuche abrazado como si fuera un niño.' },
    ],
    ir: 'esperanza-puerta',
  },
  'esperanza-sin-ramiro': {
    id: 'esperanza-sin-ramiro',
    lineas: [
      { quien: 'ramiro', texto: 'No, tranquilo. Usted también tiene jefe.' },
      { quien: 'narrador', texto: 'Se queda debajo del techo de la tienda, mirando cómo se cierra la puerta.', si: no('kevin_alarma') },
    ],
    ir: 'esperanza-puerta',
  },
  'esperanza-puerta': {
    id: 'esperanza-puerta',
    lineas: [],
    ir: (e) => (e.aBordo.includes('kevin') && e.vars['kevin_alarma'] ? 'kevin-alarma' : 'esperanza-salida'),
  },
  'kevin-alarma': {
    id: 'kevin-alarma',
    acciones: [{ tipo: 'bajar', pasajero: 'kevin' }],
    efecto: marcar('kevin_bajo'),
    lineas: [
      { quien: 'narrador', texto: 'Suena una alarma. El muchacho del hospital se despierta de un brinco.' },
      { quien: 'kevin', texto: '¡Mi parada! Gracias, señor, buena noche.' },
    ],
    ir: 'esperanza-salida',
  },
  'esperanza-salida': {
    id: 'esperanza-salida',
    lineas: [{ quien: 'narrador', texto: 'La puerta sigue abierta. Afuera, el barrio duerme debajo del agua.' }],
    opciones: [
      { texto: 'Despertar al muchacho del uniforme azul.', ir: 'kevin-despierta', si: aBordo('kevin') },
      { texto: 'Cerrar la puerta y arrancar.', ir: 'esperanza-sale' },
    ],
  },
  'kevin-despierta': {
    id: 'kevin-despierta',
    acciones: [{ tipo: 'bajar', pasajero: 'kevin' }],
    efecto: (e) => {
      marcar('kevin_bajo')(e);
      if (e.vars['kevin_prometido']) sumar(e, 'ayuda');
    },
    lineas: [
      { quien: 'kevin', texto: '¿Ah? ¿Ya? ¡Uy, sí, mi parada!' },
      { quien: 'kevin', texto: 'Mañana entro a las siete. Si me paso, me toca caminar cuarenta minutos. Usted me salvó la vida.' },
    ],
    ir: 'esperanza-sale',
  },
  'esperanza-sale': {
    id: 'esperanza-sale',
    acciones: [{ tipo: 'conducir', hacia: 'puente', minutos: 9 }],
    lineas: [],
    ir: (e) => (e.vars['ramiro_canta'] ? 'cancion' : 'puente'),
  },
  cancion: {
    id: 'cancion',
    acciones: [{ tipo: 'musica', on: true }],
    lineas: [
      { quien: 'ramiro', texto: 'Esta la compuse para mi señora, que ya no me quiere. Pero la canción sí me salió bonita.' },
      { quien: 'narrador', texto: 'Canta bajito, con la voz ronca. Hasta la lluvia parece bajar el volumen.' },
      { quien: 'narrador', texto: 'Valentina apoya la cabeza en el hombro de Johan.', si: (e) => aBordo('valentina')(e) && Boolean(e.vars['pareja_bien']) },
      { quien: 'rubiela', texto: '¡Ay, qué bonito! Así cantaba mi difunto.', si: rubielaConversa },
    ],
    ir: 'puente',
  },

  // ── Puente de los Tres Ríos: la pareja se baja, sube Sara ───
  puente: {
    id: 'puente',
    acciones: [{ tipo: 'detener' }],
    lineas: [{ quien: 'narrador', texto: 'Puente de los Tres Ríos. Abajo, el agua ruge café y crecida.' }],
    ir: (e) => (e.vars['pareja_bien'] ? 'puente-juntos' : 'puente-sola'),
  },
  'puente-juntos': {
    id: 'puente-juntos',
    acciones: [{ tipo: 'bajar', pasajero: 'valentina' }, { tipo: 'bajar', pasajero: 'johan' }],
    lineas: [
      { quien: 'johan', texto: 'Gracias, señor. En serio.' },
      { quien: 'narrador', texto: 'Se bajan juntos, debajo de una sola sombrilla que no alcanza para los dos.' },
    ],
    ir: 'puente-sara',
  },
  'puente-sola': {
    id: 'puente-sola',
    lineas: [
      { quien: 'valentina', texto: 'Aquí me bajo.' },
      { quien: 'johan', texto: 'Vale, por favor. Ese puente a esta hora...' },
    ],
    opciones: [
      { texto: 'Abrir la puerta. Ella ya decidió.', ir: 'puente-sola-baja', efecto: marcar('valentina_sola') },
      {
        texto: 'Señorita, a esta hora el puente es peligroso. La dejo en el paradero de la avenida, que tiene luz.',
        ir: 'puente-sara',
        efecto: ayudar('valentina_avenida'),
      },
    ],
  },
  'puente-sola-baja': {
    id: 'puente-sola-baja',
    acciones: [{ tipo: 'bajar', pasajero: 'valentina' }],
    lineas: [
      { quien: 'narrador', texto: 'Valentina se baja y camina rápido hacia la oscuridad del puente, con la capucha puesta.' },
      { quien: 'narrador', texto: 'Johan se queda en la silla, mirando la ventana empañada. A la siguiente cuadra pide parada y sale corriendo detrás de ella.' },
    ],
    ir: 'puente-johan',
  },
  'puente-johan': {
    id: 'puente-johan',
    acciones: [{ tipo: 'bajar', pasajero: 'johan' }],
    lineas: [],
    ir: 'puente-sara',
  },
  'puente-sara': {
    id: 'puente-sara',
    acciones: [{ tipo: 'subir', pasajero: 'sara' }],
    efecto: cobrar(PASAJE),
    lineas: [
      { quien: 'narrador', texto: 'En el paradero del puente espera una muchacha de capucha, con un morral más grande que ella. No tendrá más de diecisiete años.' },
      { quien: 'sara', texto: 'Buenas. ¿Este va para la Terminal Norte? ¿Alcanzo el intermunicipal de las doce y veinte para San Vicente?' },
      { quien: 'narrador', texto: 'Efraín mira el reloj del tablero: {hora}.' },
    ],
    opciones: [
      { texto: 'Si no nos varamos, alcanza. ¿Va solita tan tarde?', ir: 'sara-pregunta' },
      { texto: 'Siéntese adelante, mija. Yo le aviso.', ir: 'sara-adelante' },
      { texto: 'Asentir y arrancar.', ir: 'puente-sale' },
    ],
  },
  'sara-adelante': {
    id: 'sara-adelante',
    lineas: [
      { quien: 'sara', texto: 'Gracias.' },
      { quien: 'narrador', texto: 'Se sienta en la primera fila, con el morral en las piernas. Tiene los ojos hinchados.' },
    ],
    opciones: [
      { texto: '¿Todo bien, mija?', ir: 'sara-pregunta' },
      { texto: 'No preguntar nada.', ir: 'puente-sale' },
    ],
  },
  'sara-pregunta': {
    id: 'sara-pregunta',
    lineas: [
      { quien: 'sara', texto: 'Voy donde mi abuela. Bueno... me volé de la casa. Me peleé con mi mamá.' },
      { quien: 'sara', texto: 'No me vaya a sermonear, por favor.' },
    ],
    opciones: [
      { texto: 'No la voy a sermonear. Solo avísele a su mamá dónde va a estar, para que no se muera del susto.', ir: 'sara-llamar' },
      { texto: 'Doña Rubiela, usted que crió cinco hijos...', ir: 'sara-rubiela', si: rubielaConversa },
      { texto: 'Cada uno sabe lo suyo.', ir: 'puente-sale' },
    ],
  },
  'sara-llamar': {
    id: 'sara-llamar',
    lineas: [{ quien: 'sara', texto: 'Si la llamo me va a gritar.' }],
    opciones: [
      { texto: 'Escríbale entonces. Un mensaje y ya.', ir: 'sara-mensaje', efecto: ayudar('sara_mensaje') },
      {
        texto: 'Llámela con calma. Yo espero aquí un momento para que se oiga bien.',
        ir: 'sara-llamada',
        minutos: 4,
        efecto: ayudar('sara_mensaje', 'sara_llamada'),
      },
    ],
  },
  'sara-mensaje': {
    id: 'sara-mensaje',
    lineas: [
      { quien: 'narrador', texto: 'Sara escribe, borra, vuelve a escribir. Al final manda algo corto.' },
      { quien: 'sara', texto: 'Ya me contestó. Dice: «Cuídese. Avíseme cuando llegue. La quiero».' },
      { quien: 'sara', texto: 'Ella nunca dice eso.' },
    ],
    ir: 'puente-sale',
  },
  'sara-llamada': {
    id: 'sara-llamada',
    lineas: [
      { quien: 'narrador', texto: 'Efraín deja el bus quieto en el paradero, con las luces de parqueo prendidas. La lluvia tamborilea en el techo.' },
      { quien: 'sara', texto: '¿Mami? ... Sí, estoy bien. Voy donde la abuela. ... No, no estoy brava. Bueno, un poquito.' },
      { quien: 'narrador', texto: 'Habla un buen rato, mirando el piso. Cuando cuelga, tiene la cara mojada, pero no de lluvia.' },
      { quien: 'sara', texto: 'Dice que me va a esperar despierta. Gracias, señor.' },
    ],
    ir: 'puente-sale',
  },
  'sara-rubiela': {
    id: 'sara-rubiela',
    efecto: ayudar('sara_mensaje', 'sara_rubiela'),
    lineas: [
      { quien: 'rubiela', texto: 'Mija, yo le digo una cosa: la mamá que grita es la que está asustada.' },
      { quien: 'rubiela', texto: 'Mándele un mensajito, aunque sea un corazoncito. Y venga, siéntese aquí conmigo, que le tengo arepa.' },
      { quien: 'narrador', texto: 'Sara se ríe por primera vez. Escribe en el celular con una mano y recibe la arepa con la otra.' },
    ],
    ir: 'puente-sale',
  },
  'puente-sale': {
    id: 'puente-sale',
    acciones: [{ tipo: 'conducir', hacia: 'avenida', minutos: 4 }],
    lineas: [],
    ir: (e) => (e.vars['valentina_avenida'] ? 'avenida-pareja' : 'avenida'),
  },
  'avenida-pareja': {
    id: 'avenida-pareja',
    acciones: [{ tipo: 'detener' }, { tipo: 'bajar', pasajero: 'valentina' }, { tipo: 'bajar', pasajero: 'johan' }],
    efecto: (e) => {
      e.minutos += 2;
    },
    lineas: [
      { quien: 'narrador', texto: 'Paradero de la avenida, debajo de un poste de luz blanca.' },
      { quien: 'valentina', texto: 'Gracias, señor. Tenía razón.' },
      { quien: 'narrador', texto: 'Johan se baja detrás de ella. Caminan juntos, todavía sin hablarse, pero juntos.' },
    ],
    ir: 'avenida',
  },

  // ── Avenida del Cerro: último tramo ─────────────────────────
  avenida: {
    id: 'avenida',
    lineas: [
      { quien: 'narrador', texto: 'Avenida del Cerro, último tramo. El reloj del tablero marca las {hora}.' },
      { quien: 'narrador', texto: 'La muchacha del morral mira el celular cada minuto.', si: aBordo('sara') },
      { quien: 'radio', texto: 'Central a la catorce. ¿Cómo va eso, Efraín? Aquí la gente ya está preguntando.', si: (e) => e.minutos > 24 * 60 + 9 },
    ],
    opciones: [
      { texto: 'Pisarle un poquito. La vía está mojada, pero me conozco cada hueco.', ir: 'avenida-rapido', minutos: -4, efecto: marcar('acelero') },
      { texto: 'Ir al ritmo de siempre.', ir: 'avenida-normal' },
    ],
  },
  'avenida-rapido': {
    id: 'avenida-rapido',
    acciones: [{ tipo: 'conducir', hacia: 'terminal-norte', minutos: 10 }],
    lineas: [
      { quien: 'narrador', texto: 'El bus brinca en un charco y el agua sube hasta las ventanas.' },
      { quien: 'ramiro', texto: '¡Eso, maestro, como en las películas!', si: aBordo('ramiro') },
      { quien: 'rubiela', texto: '¡Don Efraín, por Dios, que yo tengo nietos!', si: aBordo('rubiela') },
    ],
    ir: 'llegada',
  },
  'avenida-normal': {
    id: 'avenida-normal',
    acciones: [{ tipo: 'conducir', hacia: 'terminal-norte', minutos: 10 }],
    lineas: [{ quien: 'narrador', texto: 'Treinta y un años al mismo ritmo. Efraín no va a cambiar hoy.' }],
    ir: 'llegada',
  },

  // ── Terminal Norte ──────────────────────────────────────────
  llegada: {
    id: 'llegada',
    acciones: [{ tipo: 'detener' }],
    lineas: [{ quien: 'narrador', texto: 'Terminal Norte. Las {hora}.' }],
    ir: (e) => (e.aBordo.includes('sara') ? (e.minutos <= SALIDA_INTERMUNICIPAL ? 'sara-alcanza' : 'sara-pierde') : 'llegada-kevin'),
  },
  'sara-alcanza': {
    id: 'sara-alcanza',
    acciones: [{ tipo: 'bajar', pasajero: 'sara' }],
    efecto: marcar('sara_alcanzo'),
    lineas: [
      { quien: 'sara', texto: '¡Ahí está el de San Vicente! ¡Gracias, señor!' },
      { quien: 'narrador', texto: 'Sale corriendo con el morral rebotando. Desde la puerta del intermunicipal se voltea y le hace adiós con la mano.' },
    ],
    ir: 'llegada-kevin',
  },
  'sara-pierde': {
    id: 'sara-pierde',
    acciones: [{ tipo: 'bajar', pasajero: 'sara' }],
    lineas: [
      { quien: 'narrador', texto: 'El intermunicipal de las doce y veinte se va justo cuando ustedes entran. Las luces rojas se pierden en la avenida.' },
      { quien: 'sara', texto: 'No... Bueno. No es culpa suya, señor.' },
      { quien: 'sara', texto: 'Mi mamá dice que viene por mí. Que no me mueva de la sala de espera.', si: v('sara_mensaje') },
      { quien: 'sara', texto: 'Me quedo en la sala de espera hasta el de las cinco.', si: no('sara_mensaje') },
    ],
    ir: 'llegada-kevin',
  },
  'llegada-kevin': {
    id: 'llegada-kevin',
    lineas: [],
    ir: (e) => (e.aBordo.includes('kevin') ? 'kevin-olvidado' : 'llegada-otros'),
  },
  'kevin-olvidado': {
    id: 'kevin-olvidado',
    acciones: [{ tipo: 'bajar', pasajero: 'kevin' }],
    efecto: marcar('kevin_olvidado'),
    lineas: [
      { quien: 'narrador', texto: 'Cuando se apagan las luces de adentro, el muchacho del uniforme azul se despierta.' },
      { quien: 'kevin', texto: '¿Dónde estamos? ¿La Terminal Norte? No, no, no...' },
      { quien: 'kevin', texto: 'Usted me dijo que me despertaba.', si: v('kevin_prometido') },
      { quien: 'narrador', texto: 'Se baja sin despedirse y se queda bajo el alero, buscando un taxi que no va a pasar.' },
    ],
    ir: 'llegada-otros',
  },
  'llegada-otros': {
    id: 'llegada-otros',
    acciones: [{ tipo: 'bajar', pasajero: 'ramiro' }, { tipo: 'bajar', pasajero: 'rubiela' }],
    lineas: [
      { quien: 'ramiro', texto: 'Maestro, si algún día me ve tocando en el centro, la que usted pida va por cuenta de la casa.', si: aBordo('ramiro') },
      { quien: 'rubiela', texto: 'Venga le doy un abrazo, mijo. Que Dios lo acompañe en esa pensión. Y no se me vaya a aburrir.', si: (e) => aBordo('rubiela')(e) && Boolean(e.vars['rubiela_sabe']) },
      { quien: 'rubiela', texto: 'Buenas noches, don Efraín. Hasta el lunes.', si: (e) => aBordo('rubiela')(e) && !e.vars['rubiela_sabe'] && !e.vars['rubiela_ofendida'] },
      { quien: 'narrador', texto: 'Doña Rubiela se baja sin despedirse.', si: (e) => aBordo('rubiela')(e) && Boolean(e.vars['rubiela_ofendida']) },
    ],
    ir: (e) => (e.minutos <= 24 * 60 + 15 ? 'fiesta-completa' : e.minutos <= 24 * 60 + 21 ? 'fiesta-media' : 'fiesta-lucho'),
  },
  'fiesta-completa': {
    id: 'fiesta-completa',
    acciones: [{ tipo: 'fiesta', gente: 4 }],
    lineas: [
      { quien: 'narrador', texto: 'En la caseta de despacho hay una torta con una velita y un letrero escrito a mano: «Gracias, Efraín. 31 años».' },
      { quien: 'narrador', texto: 'Están todos: Lucho, doña Marleny la de los tiquetes, los muchachos del turno de la mañana que no se fueron a dormir.' },
      { quien: 'lucho', texto: 'Y llegó a tiempo, el condenado. ¡Como siempre!' },
      { quien: 'lucho', texto: 'Treinta y un años, hermano. Usted le enseñó a manejar a medio turno de la mañana.' },
    ],
    ir: 'apagar',
  },
  'fiesta-media': {
    id: 'fiesta-media',
    acciones: [{ tipo: 'fiesta', gente: 2 }],
    lineas: [
      { quien: 'narrador', texto: 'En la caseta de despacho quedan Lucho y doña Marleny. Los demás se fueron, pero dejaron la torta y un letrero: «Gracias, Efraín. 31 años».' },
      { quien: 'lucho', texto: 'Se le demoró la vuelta, ¿no? Ya me imagino por qué. Usted no cambia.' },
    ],
    ir: 'apagar',
  },
  'fiesta-lucho': {
    id: 'fiesta-lucho',
    acciones: [{ tipo: 'fiesta', gente: 1 }],
    lineas: [
      { quien: 'narrador', texto: 'En la caseta solo está Lucho, dormido en la silla de despacho, con la torta a medio comer al lado.' },
      { quien: 'narrador', texto: 'Se despierta con el ruido del motor y se ríe.' },
      { quien: 'lucho', texto: 'Treinta y un años sin llegar tarde, y justo hoy. Venga, que le guardé el pedazo de la velita.' },
    ],
    ir: 'apagar',
  },
  apagar: {
    id: 'apagar',
    lineas: [
      { quien: 'narrador', texto: 'Los demás se van a la caseta a partir la torta. Efraín se queda un momento más en el bus.' },
      { quien: 'narrador', texto: 'Pasa la mano por el timón gastado. Afuera ya casi no llueve.' },
    ],
    opciones: [{ texto: 'Apagar el motor.', ir: 'despedida' }],
  },
  despedida: {
    id: 'despedida',
    acciones: [{ tipo: 'apagar' }],
    lineas: [
      { quien: 'narrador', texto: 'El motor tose dos veces y se queda callado. Por primera vez en toda la noche se oye la lluvia sola.' },
      { quien: 'narrador', texto: 'Efraín se queda sentado, pensando en la gente de esta vuelta.' },
      { quien: 'narrador', texto: 'En doña Rubiela, contando monedas de cien que al final no tuvo que contar.', si: v('rubiela_perdonada') },
      { quien: 'narrador', texto: 'En doña Rubiela, sentada atrás, sin mirarlo.', si: v('rubiela_ofendida') },
      { quien: 'narrador', texto: 'En la casa de la puerta verde, en Los Pinos, con la luz prendida.', si: v('aurelio_desvio') },
      { quien: 'narrador', texto: 'En don Aurelio, caminando bajo el agua con la foto de los nietos sobre el sombrero.', si: v('aurelio_esquina') },
      { quien: 'narrador', texto: 'En el muchacho del uniforme azul, que mañana entra a las siete.', si: (e) => Boolean(e.vars['kevin_bajo']) },
      { quien: 'narrador', texto: 'En el muchacho del uniforme azul, buscando un taxi que no iba a pasar.', si: v('kevin_olvidado') },
      { quien: 'narrador', texto: 'En los dos muchachos de la universidad, debajo de una sola sombrilla.', si: (e) => Boolean(e.vars['pareja_bien'] || e.vars['valentina_avenida']) },
      { quien: 'narrador', texto: 'En la canción de Ramiro, que todavía le da vueltas en la cabeza.', si: v('ramiro_canta') },
      { quien: 'narrador', texto: 'En la niña del morral, haciéndole adiós desde la puerta del intermunicipal.', si: v('sara_alcanzo') },
      { quien: 'narrador', texto: 'En la niña del morral, sola en la sala de espera.', si: (e) => !e.vars['sara_alcanzo'] },
      { quien: 'narrador', texto: 'Despega la foto de Gladys del tablero con cuidado, para no romperle las esquinas.' },
      { quien: 'efrain', texto: 'Bueno, mija. Ya terminamos.' },
      { quien: 'efrain', texto: 'Creo que te habría gustado esta vuelta.', si: (e) => num(e, 'ayuda') >= 4 },
      { quien: 'efrain', texto: 'No sé si lo hice bien. Uno se acostumbra a mirar el reloj y no la gente.', si: (e) => num(e, 'ayuda') < 2 },
      { quien: 'efrain', texto: 'Hice lo que pude, como siempre.', si: (e) => num(e, 'ayuda') >= 2 && num(e, 'ayuda') < 4 },
      { quien: 'narrador', texto: 'Se guarda la foto en el bolsillo de la camisa, apaga las luces de adentro y se baja del bus por última vez.' },
    ],
    ir: 'fin',
  },
  fin: {
    id: 'fin',
    acciones: [{ tipo: 'fin' }],
    lineas: [],
  },
};

/** Cuántas personas ayudó Efraín esta noche (para el final). */
export function ayudas(e: Estado): number {
  return num(e, 'ayuda');
}
