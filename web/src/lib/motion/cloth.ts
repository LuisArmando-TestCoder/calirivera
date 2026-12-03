/**
 * La luz de las telas de oro sigue al puntero: dónde está el puntero dentro de la ventana (en porcentaje) es
 * dónde cae el brillo dentro de cada tela. Así todas las telas de la página se mueven juntas, como paños que
 * reciben la misma luz, y no hace falta medir ninguna.
 */
export interface Light {
  x: string;
  y: string;
}

const percent = (part: number, whole: number) => `${Math.round(Math.min(1, Math.max(0, part / Math.max(1, whole))) * 1000) / 10}%`;

export const lightAt = (pointerX: number, pointerY: number, viewportWidth: number, viewportHeight: number): Light => ({
  x: percent(pointerX, viewportWidth),
  y: percent(pointerY, viewportHeight),
});

/** Qué tela lleva una superficie según su tono: el oro (tono «clay» de las secciones, «ocre» de los estandartes). */
export const clothFor = (tone?: string): "gold" | undefined => (tone === "clay" || tone === "ocre" ? "gold" : undefined);
