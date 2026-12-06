/** Hasta cuánto se achica un título de una vez: 45 % de su tamaño (más allá, ya parte la palabra el CSS). */
export const FLOOR = 0.45;
/** Un pelo de más al achicar, por el redondeo de subpíxeles. */
const MARGIN = 0.985;

/** El tamaño de letra con el que un contenido de `content` px de ancho entra en una caja de `box` px. */
export function shrunk(size: number, box: number, content: number): number {
  if (content <= box) return size;
  return Math.max(size * FLOOR, size * (box / content) * MARGIN);
}
