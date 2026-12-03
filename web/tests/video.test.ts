import { describe, expect, it } from "vitest";
import type { Page } from "../src/lib/content/types";
import { afterTheVideos, libraryOf, twoDigits } from "../src/lib/video/library";
import { isRealPoster, videoSource } from "../src/lib/video/source";
import { coverFit } from "../src/components/videoteca/projector";

describe("de un enlace sale todo lo que hace falta para mostrar el video", () => {
  it("YouTube: reproductor sin cookies, que arranca solo, y carátulas de la mejor a la que nunca falta", () => {
    const source = videoSource("https://www.youtube.com/watch?v=cVzMeR0X4Tk");
    expect(source?.platform).toBe("youtube");
    expect(source?.embed).toBe("https://www.youtube-nocookie.com/embed/cVzMeR0X4Tk?autoplay=1&rel=0&playsinline=1");
    expect(source?.posters.map((url) => url.split("/").pop())).toEqual(["maxresdefault.jpg", "sddefault.jpg", "hqdefault.jpg"]);
    expect(source?.thumb).toBe("https://i.ytimg.com/vi/cVzMeR0X4Tk/mqdefault.jpg");
  });

  it("entiende las otras formas de un enlace de YouTube y respeta el momento de inicio", () => {
    expect(videoSource("https://youtu.be/cVzMeR0X4Tk")?.watch).toBe("https://www.youtube.com/watch?v=cVzMeR0X4Tk");
    expect(videoSource("https://www.youtube.com/watch?feature=share&v=cVzMeR0X4Tk")?.platform).toBe("youtube");
    expect(videoSource("https://www.youtube.com/watch?v=1YvCZqRK5Gw&t=1m5s")?.embed).toContain("&start=65");
    expect(videoSource("https://www.youtube.com/watch?v=1YvCZqRK5Gw&t=1s")?.watch).toBe("https://www.youtube.com/watch?v=1YvCZqRK5Gw&t=1s");
  });

  it("la carátula «default» de YouTube guardada no cuenta como elegida; una propia va primero", () => {
    const stored = videoSource("https://www.youtube.com/watch?v=cVzMeR0X4Tk", "https://i.ytimg.com/vi/cVzMeR0X4Tk/hqdefault.jpg");
    expect(stored?.posters).toHaveLength(3);
    const own = videoSource("https://www.youtube.com/watch?v=cVzMeR0X4Tk", "https://ejemplo.org/caratula.jpg");
    expect(own?.posters[0]).toBe("https://ejemplo.org/caratula.jpg");
    expect(own?.thumb).toBe("https://ejemplo.org/caratula.jpg");
  });

  it("Vimeo y Facebook: su reproductor, y la carátula solo si alguien la puso", () => {
    const vimeo = videoSource("https://vimeo.com/2355017", "https://i.vimeocdn.com/video/x_960");
    expect(vimeo?.embed).toBe("https://player.vimeo.com/video/2355017?autoplay=1&dnt=1");
    expect(vimeo?.posters).toEqual(["https://i.vimeocdn.com/video/x_960"]);
    const facebook = videoSource("https://www.facebook.com/tallerdelartistacr/videos/960541046715351/");
    expect(facebook?.platform).toBe("facebook");
    expect(facebook?.embed).toContain(encodeURIComponent("https://www.facebook.com/tallerdelartistacr/videos/960541046715351/"));
    expect(facebook?.posters).toEqual([]);
    expect(facebook?.thumb).toBeUndefined();
  });

  it("un enlace que no es de un reproductor conocido no se muestra", () => {
    expect(videoSource("https://ejemplo.org/video.mp4")).toBeNull();
  });

  it("la imagen gris de 120 px que YouTube da por una carátula inexistente no vale", () => {
    expect(isRealPoster(120)).toBe(false);
    expect(isRealPoster(480)).toBe(true);
  });
});

describe("la videoteca sale de una sección de la página", () => {
  const page = {
    id: "videoteca",
    sections: [
      { id: "intro", layout: "auto", blocks: [{ type: "paragraph", id: "p", text: "Antes" }] },
      {
        id: "videos",
        layout: "auto",
        blocks: [
          { type: "video", id: "a", url: "https://www.youtube.com/watch?v=cVzMeR0X4Tk", title: "Uno", note: "2012" },
          { type: "paragraph", id: "nota", text: "Un texto entre videos" },
          { type: "video", id: "roto", url: "https://ejemplo.org/x" },
          { type: "video", id: "b", url: "https://vimeo.com/2355017" },
        ],
      },
    ],
  } as unknown as Page;

  it("numera solo los videos que sabe reproducir y conserva la posición de cada bloque para el editor", () => {
    const library = libraryOf(page)!;
    expect(library.path).toBe("pages/videoteca#sections.1.blocks");
    expect(library.entries.map(({ index, video }) => [index, video?.number])).toEqual([[0, 1], [1, undefined], [2, undefined], [3, 2]]);
    expect(library.videos.map((video) => video.id)).toEqual(["a", "b"]);
    expect(library.entries[0].video?.note).toBe("2012");
    expect(library.entries[3].video?.title).toBe("Video");
  });

  it("una carátula subida desde el editor manda sobre las de la plataforma, y en la lista va su versión liviana", () => {
    const cover = { src: "/media/taller-del-artista/caratula-1122.jpg", alt: "", width: 1122, height: 631, widths: [640, 1122] };
    const withCover = { id: "v", sections: [{ id: "videos", layout: "auto", blocks: [{ type: "video", id: "a", url: "https://www.facebook.com/x/videos/1/", cover }] }] } as unknown as Page;
    const [entry] = libraryOf(withCover)!.entries;
    expect(entry.video?.posters).toEqual(["/media/taller-del-artista/caratula-1122.jpg"]);
    expect(entry.video?.thumb).toBe("/media/taller-del-artista/caratula-640.webp");
  });

  it("lo demás de la página queda para después de la sala, con su posición original", () => {
    expect(afterTheVideos(page).map(({ section, index }) => [section.id, index])).toEqual([["intro", 0]]);
  });

  it("sin sección de videos no hay videoteca", () => {
    expect(libraryOf({ id: "x", sections: [] } as unknown as Page)).toBeNull();
  });

  it("los números van siempre de dos cifras", () => {
    expect([twoDigits(3), twoDigits(12)]).toEqual(["03", "12"]);
  });
});

describe("la carátula llena la pantalla sin deformarse", () => {
  it("una carátula 4:3 en pantalla 16:9 pierde arriba y abajo (ahí YouTube pone sus franjas negras)", () => {
    const [x, y] = coverFit(480, 360, 1600, 900);
    expect(x).toBe(1);
    expect(y).toBeCloseTo(0.75);
  });

  it("una carátula más ancha que la pantalla pierde los costados", () => {
    const [x, y] = coverFit(2100, 900, 1600, 900);
    expect(x).toBeCloseTo(16 / 21);
    expect(y).toBe(1);
  });

  it("de la misma proporción entra entera", () => {
    expect(coverFit(1280, 720, 1600, 900)).toEqual([1, 1]);
  });
});
