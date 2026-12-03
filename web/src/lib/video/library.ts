import { smallestVariant } from "@/lib/content/faces";
import type { AnyBlock, Page } from "@/lib/content/types";
import { type VideoPlatform, videoSource } from "./source";

/** La sección de la página que guarda los videos (los demás bloques que tenga se muestran entre ellos). */
export const VIDEOS_SECTION = "videos";

type VideoBlock = Extract<AnyBlock, { type: "video" }>;

/** Lo que la pantalla necesita de cada video. Viaja al navegador: solo datos. */
export interface StageVideo {
  id: string;
  title: string;
  platform: VideoPlatform;
  embed: string;
  watch: string;
  posters: string[];
}

export interface LibraryEntry {
  block: AnyBlock;
  /** Posición en la lista de bloques (para la ruta del CMS). */
  index: number;
  /** Solo los videos que el sitio sabe reproducir. */
  video?: StageVideo & { thumb?: string; note?: string; number: number };
}

export interface Library {
  /** Ruta CMS de la lista de bloques, p. ej. "pages/videoteca#sections.0.blocks". */
  path: string;
  entries: LibraryEntry[];
  videos: StageVideo[];
}

const isVideo = (block: AnyBlock): block is VideoBlock => block.type === "video";

export function libraryOf(page: Page): Library | null {
  const at = page.sections.findIndex((section) => section.id === VIDEOS_SECTION);
  if (at < 0) return null;
  let number = 0;
  const entries = (page.sections[at].blocks as AnyBlock[]).map((block, index): LibraryEntry => {
    // la carátula subida desde el editor manda; si no hay, la dirección guardada; si no, las de la plataforma
    const source = isVideo(block) ? videoSource(block.url, block.cover?.src ?? block.poster) : null;
    if (!isVideo(block) || !source) return { block, index };
    number += 1;
    const { thumb, ...stage } = source;
    const small = block.cover ? smallestVariant(block.cover) : thumb;
    return { block, index, video: { ...stage, id: block.id, title: block.title ?? "Video", note: block.note, thumb: small, number } };
  });
  const videos = entries.flatMap(({ video }) => (video ? [{ id: video.id, title: video.title, platform: video.platform, embed: video.embed, watch: video.watch, posters: video.posters }] : []));
  return { path: `pages/${page.id}#sections.${at}.blocks`, entries, videos };
}

/** Las secciones que siguen a los videos, con su posición original (para las rutas del CMS). */
export const afterTheVideos = (page: Page) => page.sections.map((section, index) => ({ section, index })).filter(({ section }) => section.id !== VIDEOS_SECTION);

/** «03»: los números de la lista, siempre de dos cifras. */
export const twoDigits = (n: number) => String(n).padStart(2, "0");
