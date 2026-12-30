/**
 * El estado de una obra: dónde está hoy y si se puede adquirir. Una sola lista para la ficha de la obra,
 * el editor y la galería de obras disponibles.
 */
export const AVAILABILITY = {
  available: "Disponible",
  sold: "Vendida",
  "private-collection": "Colección privada",
  donated: "Donada",
  "artist-collection": "Colección del autor",
  lost: "Perdida",
  unknown: "Paradero desconocido",
} as const;

export type Availability = keyof typeof AVAILABILITY;

/** Estados en los que la obra ya tiene dueño o destino: no se ofrece consultar por ella. */
const SETTLED: readonly string[] = ["sold", "private-collection", "donated", "artist-collection", "lost"] satisfies Availability[];

export const availabilityLabel = (availability?: string): string => AVAILABILITY[availability as Availability] ?? "";

/** La obra está a la venta: entra a la galería de obras disponibles. */
export const isForSale = (availability?: string): boolean => availability === "available";

/** Tiene sentido preguntar por la obra: está disponible, o no se sabe (y entonces se pregunta). */
export const canInquire = (availability?: string): boolean => !SETTLED.includes(availability ?? "");
