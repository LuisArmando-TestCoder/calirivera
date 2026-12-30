import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { AVAILABILITY, availabilityLabel, canInquire, isForSale } from "../src/lib/artworks/availability";
import { countForSale, saleGroups, saleLabel } from "../src/lib/artworks/for-sale";
import { priceLabel, shownPrice } from "../src/lib/artworks/price";
import type { Artwork, Collection } from "../src/lib/content/types";

const folder = path.resolve(__dirname, "../../content/artworks");
const published = readdirSync(folder).filter((file) => file.endsWith(".json")).map((file) => JSON.parse(readFileSync(path.join(folder, file), "utf8")) as Artwork);

describe("el estado de una obra", () => {
  it("cada obra publicada usa un estado que el sitio conoce (o ninguno)", () => {
    const unknown = published.filter((work) => work.availability && !(work.availability in AVAILABILITY)).map((work) => `${work.id}: ${work.availability}`);
    expect(unknown).toEqual([]);
  });

  it("el editor ofrece exactamente los mismos estados que muestra la ficha", () => {
    const config = readFileSync(path.resolve(__dirname, "../src/lib/cms/config.ts"), "utf8");
    for (const state of Object.keys(AVAILABILITY)) expect(config, state).toContain(`{ value: "${state}",`);
  });

  it("se ofrece consultar por una obra disponible o sin estado, no por una que ya tiene dueño o destino", () => {
    expect([undefined, "available", "unknown"].map(canInquire)).toEqual([true, true, true]);
    expect(["sold", "private-collection", "donated", "artist-collection", "lost"].map(canInquire)).toEqual([false, false, false, false, false]);
  });

  it("solo «Disponible» entra a la galería de obras disponibles", () => {
    expect(Object.keys(AVAILABILITY).filter(isForSale)).toEqual(["available"]);
    expect(isForSale(undefined)).toBe(false);
    expect(availabilityLabel("donated")).toBe("Donada");
    expect(availabilityLabel(undefined)).toBe("");
  });
});

describe("la galería de obras disponibles", () => {
  const work = (id: string, collectionId: string | undefined, order: number, availability?: Artwork["availability"]) => ({ id, collectionId, order, availability }) as Artwork;
  const collections = [{ id: "nueva" }, { id: "vieja" }, { id: "vacia" }] as Collection[];
  const works = [work("c", "vieja", 2, "available"), work("a", "nueva", 5, "available"), work("b", "vieja", 1, "available"), work("x", "nueva", 1, "sold"), work("suelta", undefined, 9, "available"), work("y", "nueva", 2)];

  it("agrupa por colección, en el orden del sitio, con las obras en su orden de sala y las sueltas al final", () => {
    expect(saleGroups(works, collections).map((group) => [group.collection?.id ?? null, group.works.map((w) => w.id)])).toEqual([["nueva", ["a"]], ["vieja", ["b", "c"]], [null, ["suelta"]]]);
  });

  it("sin obras disponibles no hay grupos: la página no existe", () => {
    expect(saleGroups([work("x", "nueva", 1, "sold")], collections)).toEqual([]);
    const page = readFileSync(path.resolve(__dirname, "../src/app/obras-disponibles/page.tsx"), "utf8");
    expect(page).toMatch(/if \(total === 0\) notFound\(\);/);
  });

  it("la cuenta y su rótulo", () => {
    expect(countForSale(works)).toBe(4);
    expect(saleLabel(1)).toBe("1 obra disponible");
    expect(saleLabel(4)).toBe("4 obras disponibles");
  });

  it("una obra tiene precio solo si está disponible, y el precio es un número de dólares", () => {
    const priced = published.filter((work) => work.priceUsd !== undefined);
    expect(priced.filter((work) => !isForSale(work.availability)).map((work) => work.id), "Una obra vendida o sin estado no lleva precio.").toEqual([]);
    expect(priced.filter((work) => !Number.isInteger(work.priceUsd) || (work.priceUsd ?? 0) <= 0).map((work) => work.id)).toEqual([]);
  });

  it("el precio se escribe con su moneda y punto de millares, y no se muestra si la obra no está a la venta", () => {
    expect(priceLabel(250)).toBe("US$ 250");
    expect(priceLabel(1500)).toBe("US$ 1.500");
    expect(priceLabel(35000)).toBe("US$ 35.000");
    expect(shownPrice({ availability: "available", priceUsd: 3500 })).toBe("US$ 3.500");
    expect(shownPrice({ availability: "sold", priceUsd: 3500 })).toBe("");
    expect(shownPrice({ availability: "available" })).toBe("");
  });
});
