/** Las obras que hoy se pueden adquirir, ordenadas como la galería las muestra. */
import type { Artwork, Collection } from "@/lib/content/types";
import { isForSale } from "./availability";

export interface SaleGroup {
  /** La colección a la que pertenecen; null para las obras sueltas. */
  collection: Collection | null;
  works: Artwork[];
}

/**
 * Las obras disponibles, agrupadas por colección: las colecciones en el orden en que el sitio las lista y,
 * dentro de cada una, las obras en su orden de sala. Las obras sin colección van al final.
 */
export function saleGroups(works: Artwork[], collections: Collection[]): SaleGroup[] {
  const available = works.filter((work) => isForSale(work.availability)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const known = new Set(collections.map((collection) => collection.id));
  const groups: SaleGroup[] = collections.map((collection) => ({ collection, works: available.filter((work) => work.collectionId === collection.id) }));
  groups.push({ collection: null, works: available.filter((work) => !work.collectionId || !known.has(work.collectionId)) });
  return groups.filter((group) => group.works.length > 0);
}

export const countForSale = (works: Artwork[]): number => works.filter((work) => isForSale(work.availability)).length;

/** «1 obra disponible», «12 obras disponibles». */
export const saleLabel = (count: number): string => (count === 1 ? "1 obra disponible" : `${count} obras disponibles`);
