/**
 * El Ave Fénix del capítulo del incendio: una imagen sobre negro puro, dibujada pluma por pluma por
 * tools/phoenix.py (no es una obra de Cali ni una foto: es la ilustración de la escena).
 * Dos tamaños: el chico para teléfonos, el grande para pantallas donde el ave pasa de mil píxeles.
 */
export const PHOENIX_ART = [
  { src: "/media/bio/ave-fenix-1024.webp", width: 1024 },
  { src: "/media/bio/ave-fenix-1600.webp", width: 1600 },
] as const;

/** La más chica que alcanza para pintar `pixels` píxeles de ancho; si ninguna alcanza, la más grande. */
export function phoenixArtFor(pixels: number): string {
  return (PHOENIX_ART.find((art) => art.width >= pixels) ?? PHOENIX_ART[PHOENIX_ART.length - 1]).src;
}
