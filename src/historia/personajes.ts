/** Quién habla en la historia. El color se usa en el nombre del cuadro de diálogo. */
export interface Personaje {
  id: string;
  nombre: string;
  color: string;
}

export const PERSONAJES: Record<string, Personaje> = {
  narrador: { id: 'narrador', nombre: '', color: '#c9c2d6' },
  efrain: { id: 'efrain', nombre: 'Efraín', color: '#f2c36b' },
  radio: { id: 'radio', nombre: 'Lucho (radio)', color: '#8fd3c7' },
  rubiela: { id: 'rubiela', nombre: 'Doña Rubiela', color: '#f29b7c' },
  aurelio: { id: 'aurelio', nombre: 'Don Aurelio', color: '#b7c4e8' },
  kevin: { id: 'kevin', nombre: 'Kevin', color: '#9fd8f5' },
  valentina: { id: 'valentina', nombre: 'Valentina', color: '#e8a3c8' },
  johan: { id: 'johan', nombre: 'Johan', color: '#a8d99a' },
  ramiro: { id: 'ramiro', nombre: 'Ramiro', color: '#e8cf8a' },
  sara: { id: 'sara', nombre: 'Sara', color: '#c3a8f0' },
  lucho: { id: 'lucho', nombre: 'Lucho', color: '#8fd3c7' },
};

/** Pasajeros que pueden ir sentados en el bus (los demás solo hablan por radio o narran). */
export const PASAJEROS = ['rubiela', 'aurelio', 'kevin', 'valentina', 'johan', 'ramiro', 'sara'] as const;
export type IdPasajero = (typeof PASAJEROS)[number];
