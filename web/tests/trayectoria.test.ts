import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { TimelineItem } from "../src/lib/content/types";
import { anchorOf, countLabel, figures, kindOf, linkLabel, metaOf, thicknessOf, tierOf, volumes, yearOf } from "../src/lib/trayectoria/timeline";

const page = JSON.parse(readFileSync(path.resolve(__dirname, "../../content/pages/trayectoria-and-entrevistas.json"), "utf8")) as {
  sections: { id: string; blocks: { type: string; items?: TimelineItem[] }[] }[];
};
const items = page.sections.find((section) => section.id === "exposiciones")?.blocks.find((block) => block.type === "timeline")?.items ?? [];
const where = (item: TimelineItem) => `${item.year} · ${item.title}`;

describe("la trayectoria publicada: cada renglón, ordenado", () => {
  it("hay renglones, y van del más viejo al más nuevo", () => {
    expect(items.length).toBeGreaterThan(30);
    const years = items.map(yearOf);
    expect(years).not.toContain(null);
    expect(years).toEqual([...years].sort());
  });

  it("el título es solo el nombre: sin el lugar ni la fecha adentro, y sin punto final", () => {
    const bad = items.filter((item) => [...item.title].length > 72 || /[.;,]$/.test(item.title.trim())).map(where);
    expect(bad, "El lugar y la fecha van en el detalle.").toEqual([]);
  });

  it("ningún título va en mayúsculas sostenidas (una sigla corta sí)", () => {
    const bad = items.filter((item) => /\p{Lu}{5,}/u.test(item.title)).map(where);
    expect(bad, "Escribilo como un nombre: «Identidad», no «IDENTIDAD».").toEqual([]);
  });

  it("todo renglón dice dónde o cuándo fue", () => {
    expect(items.filter((item) => !item.detail?.trim()).map(where), "Un renglón sin detalle es un subtítulo suelto: va dentro de la exposición a la que pertenece.").toEqual([]);
  });

  it("el detalle no repite el tipo, que ya va en su campo", () => {
    const bad = items.filter((item) => kindOf(item) && /^Exposición (individual|colectiva)\b/i.test(item.detail ?? "")).map(where);
    expect(bad).toEqual([]);
  });

  it("peso y tipo usan solo las palabras que la página entiende", () => {
    expect(items.filter((item) => item.tier && tierOf(item) === "normal").map(where), "Peso: «hito» o «mención».").toEqual([]);
    expect(items.filter((item) => item.kind && kindOf(item) === null).map(where), "Tipo: «individual» o «colectiva».").toEqual([]);
  });

  it("el país se anota solo cuando fue afuera, y el detalle lo nombra", () => {
    expect(items.filter((item) => /costa rica/i.test(item.country ?? "")).map(where)).toEqual([]);
    expect(items.filter((item) => item.country && !item.detail?.includes(item.country)).map(where)).toEqual([]);
  });

  it("cada enlace lleva a una página que existe: su colección, su proyecto, su entrada o su crítica", () => {
    const folder: Record<string, string> = { colecciones: "collections", "catalogos-and-proyectos": "catalogs", bitacora: "posts", "puntos-de-vista": "press", obra: "artworks" };
    const missing = items.filter((item) => {
      if (!item.href) return false;
      const [, section, slug, ...rest] = item.href.split("/");
      return rest.length > 0 || !folder[section] || !existsSync(path.resolve(__dirname, "../../content", folder[section], `${slug}.json`));
    });
    expect(missing.map((item) => `${where(item)} → ${item.href}`)).toEqual([]);
    expect(items.filter((item) => item.href).length).toBeGreaterThan(10);
  });

  it("el enlace se anuncia según a dónde lleva", () => {
    expect(linkLabel("/colecciones/identidad")).toBe("Ver la colección");
    expect(linkLabel("/bitacora/one-sky-flags-berna-2026")).toBe("Leer en la bitácora");
    expect(linkLabel("/puntos-de-vista/la-nacion-un-milano-para-el-arte-2001")).toBe("Leer la crítica");
    expect(linkLabel("/videoteca")).toBe("Ver más");
  });

  it("los hitos son pocos: si todo se destaca, nada se destaca", () => {
    const hitos = items.filter((item) => tierOf(item) === "hito").length;
    expect(hitos).toBeGreaterThan(0);
    expect(hitos / items.length).toBeLessThanOrEqual(0.25);
  });
});

describe("lo que alguien escribe en el editor se lee con tolerancia", () => {
  it("el peso", () => {
    expect(tierOf({ tier: "Hito " })).toBe("hito");
    expect(tierOf({ tier: "MENCIÓN" })).toBe("mencion");
    expect(tierOf({ tier: "mencion" })).toBe("mencion");
    expect(tierOf({})).toBe("normal");
    expect(tierOf({ tier: "destacada" })).toBe("normal");
  });

  it("el tipo", () => {
    expect(kindOf({ kind: "Individual" })).toBe("individual");
    expect(kindOf({ kind: "colectivo" })).toBe("colectiva");
    expect(kindOf({ kind: "" })).toBeNull();
  });

  it("el año de un tramo es el primero", () => {
    expect(yearOf({ year: "2004–2005" })).toBe(2004);
    expect(yearOf({ year: "s/f" })).toBeNull();
  });
});

describe("lo que sale de la lista", () => {
  const list: TimelineItem[] = [
    { year: "1993", title: "Primera", kind: "individual" },
    { year: "2015", title: "Colectiva chica", kind: "colectiva", tier: "mención" },
    { year: "2015", title: "En un museo", kind: "individual", country: "Polonia", tier: "hito" },
    { year: "2015", title: "Otra", country: "polonia " },
    { year: "2026", title: "Última", country: "Suiza" },
  ];

  it("las cifras", () => {
    expect(figures(list)).toEqual({ years: 33, entries: 5, countries: 3, solo: 2 });
    expect(figures([])).toEqual({ years: 0, entries: 0, countries: 1, solo: 0 });
  });

  it("un libro por año, con su cuenta; en la tapa va el hito y nunca una mención si hay otra cosa", () => {
    expect(volumes(list)).toEqual([
      { year: 1993, count: 1, lead: "Primera" },
      { year: 2015, count: 3, lead: "En un museo" },
      { year: 2026, count: 1, lead: "Última" },
    ]);
    expect(volumes([list[1], list[3]])[0].lead).toBe("Otra");
  });

  it("un año con más exposiciones es un libro más grueso, y ninguno queda tan fino que no se pueda tocar", () => {
    expect(thicknessOf(9)).toBeGreaterThan(thicknessOf(1));
    expect(thicknessOf(1)).toBeGreaterThanOrEqual(0.75);
  });

  it("la línea de arriba del título y los rótulos", () => {
    expect(metaOf(list[2])).toBe("Individual · Polonia");
    expect(metaOf(list[4])).toBe("Suiza");
    expect(metaOf({ year: "2000", title: "x" })).toBe("");
    expect(countLabel(1)).toBe("1 exposición");
    expect(countLabel(4)).toBe("4 exposiciones");
    expect(anchorOf(2001)).toBe("anio-2001");
  });

  it("cada libro del estante tiene a dónde saltar: el primer renglón de su año lleva el ancla", () => {
    const timeline = readFileSync(path.resolve(__dirname, "../src/components/layout-engine/Timeline.tsx"), "utf8");
    expect(timeline).toMatch(/id=\{first && year !== null \? anchorOf\(year\) : undefined\}/);
  });
});
