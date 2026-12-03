import { isRealPoster } from "@/lib/video/source";

export interface LoadedPoster {
  url: string;
  image: HTMLImageElement;
  /** La imagen llegó con permiso CORS: la GPU puede usarla como textura. */
  shareable: boolean;
}

const cache = new Map<string, Promise<LoadedPoster | null>>();

function load(url: string, shareable: boolean): Promise<LoadedPoster | null> {
  return new Promise((resolve) => {
    const image = new Image();
    if (shareable) image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.onload = () => resolve(isRealPoster(image.naturalWidth) ? { url, image, shareable } : null);
    image.onerror = () => resolve(null);
    image.src = url;
  });
}

/** Una carátula, primero como textura (con CORS) y, si el servidor no lo permite, como imagen común. */
const fetchPoster = async (url: string) => (await load(url, true)) ?? (await load(url, false));

/** La mejor carátula que exista de la lista, probando en orden. Cada dirección se pide una sola vez. */
export async function bestPoster(candidates: string[]): Promise<LoadedPoster | null> {
  for (const url of candidates) {
    if (!cache.has(url)) cache.set(url, fetchPoster(url));
    const poster = await cache.get(url)!;
    if (poster) return poster;
  }
  return null;
}

const warmed = new Set<string>();

/** Abre la conexión con los servidores del reproductor antes del clic (una vez por servidor). */
export function warmUp(origins: string[]) {
  for (const origin of origins) {
    if (warmed.has(origin)) continue;
    warmed.add(origin);
    const link = document.createElement("link");
    link.rel = "preconnect";
    link.href = origin;
    document.head.append(link);
  }
}
