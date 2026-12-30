/** El precio de una obra, cuando se publica: en dólares, como en el catálogo de ventas. Sin precio, se consulta. */
import type { Artwork } from "@/lib/content/types";
import { isForSale } from "./availability";

/** «US$ 1.500»: el número con punto de millares. */
export function priceLabel(usd: number): string {
  return `US$ ${Math.round(usd).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

/** El precio que se muestra de una obra: solo si está disponible y tiene uno puesto. */
export function shownPrice(work: Pick<Artwork, "availability" | "priceUsd">): string {
  return isForSale(work.availability) && work.priceUsd && work.priceUsd > 0 ? priceLabel(work.priceUsd) : "";
}
