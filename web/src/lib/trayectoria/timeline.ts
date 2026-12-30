/**
 * La trayectoria como datos: de la lista de exposiciones salen el peso de cada renglón, las cifras del
 * encabezado y los libros del estante (uno por año). Nada de esto se escribe a mano en la página.
 */
import type { TimelineItem } from "@/lib/content/types";

export type Tier = "hito" | "mencion" | "normal";
export type Kind = "individual" | "colectiva";

/** Lo que alguien escribió en el editor, sin tildes, mayúsculas ni espacios de más. */
const plain = (text?: string) => (text ?? "").normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();

export function tierOf(item: Pick<TimelineItem, "tier">): Tier {
  const value = plain(item.tier);
  if (value === "hito") return "hito";
  return value.startsWith("mencion") ? "mencion" : "normal";
}

export function kindOf(item: Pick<TimelineItem, "kind">): Kind | null {
  const value = plain(item.kind);
  if (value.startsWith("individual")) return "individual";
  return value.startsWith("colectiv") ? "colectiva" : null;
}

/** El año de un renglón («2004», «2004–2005»: vale el primero); null si no trae ninguno. */
export function yearOf(item: Pick<TimelineItem, "year">): number | null {
  const year = item.year.match(/\d{4}/)?.[0];
  return year ? Number(year) : null;
}

/** A dónde se salta para ver un año (lo lleva el primer renglón de ese año). */
export const anchorOf = (year: number) => `anio-${year}`;

/** La línea que va sobre el título: «Individual · Polonia». */
export function metaOf(item: TimelineItem): string {
  const kind = kindOf(item);
  const label = kind ? kind[0].toUpperCase() + kind.slice(1) : "";
  return [label, item.country?.trim()].filter(Boolean).join(" · ");
}

export interface Figures {
  /** De la primera exposición a la última. */
  years: number;
  entries: number;
  /** Costa Rica y los países de afuera. */
  countries: number;
  solo: number;
}

export function figures(items: TimelineItem[]): Figures {
  const years = items.map(yearOf).filter((year): year is number => year !== null);
  const abroad = new Set(items.map((item) => plain(item.country)).filter(Boolean));
  return {
    years: years.length ? Math.max(...years) - Math.min(...years) : 0,
    entries: items.length,
    countries: abroad.size + 1,
    solo: items.filter((item) => kindOf(item) === "individual").length,
  };
}

/** Cómo se anuncia el enlace de un renglón, según a qué parte del sitio lleva. */
const DESTINATIONS: [prefix: string, label: string][] = [
  ["/colecciones/", "Ver la colección"],
  ["/catalogos-and-proyectos/", "Ver el proyecto"],
  ["/bitacora/", "Leer en la bitácora"],
  ["/puntos-de-vista/", "Leer la crítica"],
  ["/obra/", "Ver la obra"],
];

export function linkLabel(href: string): string {
  return DESTINATIONS.find(([prefix]) => href.startsWith(prefix))?.[1] ?? "Ver más";
}

/** Un año en el estante: cuántos renglones tuvo y cuál lo representa en la tapa. */
export interface Volume {
  year: number;
  count: number;
  lead: string;
}

const WEIGHT: Record<Tier, number> = { hito: 0, normal: 1, mencion: 2 };

/** Los años que tienen algo, en orden. En la tapa va el hito del año; si no hubo, lo primero que no sea una mención. */
export function volumes(items: TimelineItem[]): Volume[] {
  const byYear = new Map<number, TimelineItem[]>();
  for (const item of items) {
    const year = yearOf(item);
    if (year !== null) byYear.set(year, [...(byYear.get(year) ?? []), item]);
  }
  return [...byYear.entries()]
    .sort(([a], [b]) => a - b)
    .map(([year, entries]) => {
      const [lead] = [...entries].sort((a, b) => WEIGHT[tierOf(a)] - WEIGHT[tierOf(b)]);
      return { year, count: entries.length, lead: lead.title };
    });
}

const THICKNESS = { one: 0.75, each: 0.14 };

/** El grosor del libro de un año: más grueso cuantas más exposiciones tuvo. */
export const thicknessOf = (count: number) => Math.round((THICKNESS.one + THICKNESS.each * (count - 1)) * 100) / 100;

/** «1 exposición», «9 exposiciones». */
export const countLabel = (count: number) => (count === 1 ? "1 exposición" : `${count} exposiciones`);
