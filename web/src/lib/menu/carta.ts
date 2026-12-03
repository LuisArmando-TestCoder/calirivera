import type { AnyBlock, LinkItem, MenuItem, Page } from "@/lib/content/types";

/** Una categoría de la carta: una sección de la página «menu» que trae un bloque de menú. */
export interface Category {
  id: string;
  title: string;
  /** Línea de presentación de la categoría (su primer párrafo), si la tiene. */
  intro?: string;
  items: MenuItem[];
  /** Ruta de edición (CMS) del bloque de menú y, si hay, del párrafo de presentación. */
  path: string;
  introPath?: string;
  titlePath: string;
}

export const REVIEWS_SECTION = "resenas";

export function categoriesOf(page: Page): Category[] {
  const base = `pages/${page.id}#sections`;
  return page.sections.flatMap((section, i) => {
    const blocks = section.blocks as AnyBlock[];
    const menuAt = blocks.findIndex((block) => block.type === "menu");
    const menu = blocks[menuAt];
    if (!menu || menu.type !== "menu") return [];
    const introAt = blocks.findIndex((block) => block.type === "paragraph");
    const intro = blocks[introAt];
    return [{
      id: section.id,
      title: section.title ?? section.id,
      intro: intro?.type === "paragraph" ? intro.text : undefined,
      items: menu.items,
      path: `${base}.${i}.blocks.${menuAt}`,
      introPath: introAt >= 0 ? `${base}.${i}.blocks.${introAt}.text` : undefined,
      titlePath: `${base}.${i}.title`,
    }];
  });
}

/** Un enlace con su ruta en el CMS, para poder editarlo donde se muestre. */
export type PlacedLink = LinkItem & { path: string };

/** El enlace a las reseñas: el primero de la sección «resenas» de la página (se cambia desde el editor). */
export function reviewsLink(page: Page): PlacedLink | undefined {
  const at = page.sections.findIndex((s) => s.id === REVIEWS_SECTION);
  if (at < 0) return undefined;
  const blocks = page.sections[at].blocks as AnyBlock[];
  const block = blocks.findIndex((candidate) => candidate.type === "links" && candidate.items.length > 0);
  const links = blocks[block];
  if (links?.type !== "links") return undefined;
  return { ...links.items[0], path: `pages/${page.id}#sections.${at}.blocks.${block}.items.0` };
}

/** Lo que queda de la página después de la carta (el espacio de arte, los enlaces). */
export function afterTheMenu(page: Page) {
  return page.sections
    .map((section, index) => ({ section, index }))
    .filter(({ section }) => section.id !== REVIEWS_SECTION && !(section.blocks as AnyBlock[]).some((block) => block.type === "menu"));
}

/**
 * Scroll que deja un tramo centrado en su ventana, sin pasarse de los extremos del contenido.
 * Sirve para tener a la vista la pestaña de la categoría del momento, sea la tira horizontal o el índice vertical.
 */
export function centredScroll(start: number, size: number, viewport: number, content: number): number {
  const furthest = Math.max(0, content - viewport);
  return Math.min(Math.max(0, start - (viewport - size) / 2), furthest);
}

/**
 * La rueda es infinita porque la carta está repetida varias veces seguidas. Cuando el dedo suelta, se vuelve
 * sin que se note a la misma altura de la copia del medio (`home`): así siempre queda carta hacia los dos lados.
 * @returns el scrollTop equivalente dentro de la copia `home`
 */
export function sameSpotAtHome(scrollTop: number, viewport: number, firstCycleTop: number, cycleHeight: number, home: number): number {
  if (cycleHeight <= 0) return scrollTop;
  const cycle = Math.floor((scrollTop + viewport / 2 - firstCycleTop) / cycleHeight);
  return scrollTop + (home - cycle) * cycleHeight;
}
