/**
 * De un enlace de video (YouTube, Vimeo o Facebook) sale todo lo que el sitio necesita para mostrarlo sin
 * cargar su reproductor: dónde se incrusta, dónde se ve en su plataforma, qué carátulas ofrece y a qué
 * servidores conviene ir conectándose antes de que se toque «reproducir».
 */
export type VideoPlatform = "youtube" | "vimeo" | "facebook";

export interface VideoSource {
  platform: VideoPlatform;
  /** El reproductor, listo para arrancar apenas carga. */
  embed: string;
  /** La página del video en su plataforma (también sirve sin JavaScript). */
  watch: string;
  /** Carátulas para la pantalla grande, de la mejor a la que nunca falta. */
  posters: string[];
  /** Carátula chica (16:9) para las listas. */
  thumb?: string;
}

export const PLATFORM_LABEL: Record<VideoPlatform, string> = { youtube: "YouTube", vimeo: "Vimeo", facebook: "Facebook" };

/** Servidores que cada reproductor necesita: se abren antes del clic, cuando el puntero o el dedo se acercan. */
export const PLATFORM_ORIGINS: Record<VideoPlatform, string[]> = {
  youtube: ["https://www.youtube-nocookie.com", "https://i.ytimg.com", "https://www.google.com"],
  vimeo: ["https://player.vimeo.com", "https://i.vimeocdn.com", "https://f.vimeocdn.com"],
  facebook: ["https://www.facebook.com", "https://static.xx.fbcdn.net"],
};

const YOUTUBE_ID = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/;
const VIMEO_ID = /vimeo\.com\/(?:video\/)?(\d+)/;
const FACEBOOK = /^https:\/\/(?:(?:www|m|web)\.)?facebook\.com\/|^https:\/\/fb\.watch\//;

/** «1h2m3s», «90s» o «90» → segundos. */
function seconds(value: string | null): number {
  if (!value) return 0;
  if (/^\d+$/.test(value)) return Number(value);
  const [, h = "0", m = "0", s = "0"] = value.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/) ?? [];
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
}

function startOf(url: string): number {
  try {
    const params = new URL(url).searchParams;
    return seconds(params.get("t") ?? params.get("start"));
  } catch {
    return 0;
  }
}

/** `poster` es la carátula que alguien eligió a mano: va primero, pero no reemplaza a las de la plataforma. */
export function videoSource(url: string, poster?: string): VideoSource | null {
  const chosen = poster ? [poster] : [];
  const youtube = url.match(YOUTUBE_ID)?.[1];
  if (youtube) {
    const start = startOf(url);
    const image = (name: string) => `https://i.ytimg.com/vi/${youtube}/${name}.jpg`;
    // las carátulas «default» de YouTube no son una elección: son las mismas que se piden acá, en chico
    const own = chosen.filter((src) => !src.includes("i.ytimg.com/"));
    return {
      platform: "youtube",
      embed: `https://www.youtube-nocookie.com/embed/${youtube}?autoplay=1&rel=0&playsinline=1${start ? `&start=${start}` : ""}`,
      watch: `https://www.youtube.com/watch?v=${youtube}${start ? `&t=${start}s` : ""}`,
      posters: [...own, image("maxresdefault"), image("sddefault"), image("hqdefault")],
      thumb: own[0] ?? image("mqdefault"),
    };
  }
  const vimeo = url.match(VIMEO_ID)?.[1];
  if (vimeo)
    return {
      platform: "vimeo",
      embed: `https://player.vimeo.com/video/${vimeo}?autoplay=1&dnt=1`,
      watch: `https://vimeo.com/${vimeo}`,
      posters: chosen,
      thumb: chosen[0],
    };
  if (FACEBOOK.test(url))
    return {
      platform: "facebook",
      embed: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false&autoplay=true`,
      watch: url,
      posters: chosen,
      thumb: chosen[0],
    };
  return null;
}

/**
 * YouTube contesta con una imagen gris de 120 px cuando una carátula no existe (y el navegador la da por
 * buena): una carátula de verdad siempre es más ancha.
 */
export const isRealPoster = (naturalWidth: number) => naturalWidth > 120;
