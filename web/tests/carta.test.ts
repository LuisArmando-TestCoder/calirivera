import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { afterTheMenu, categoriesOf, centredScroll, reviewsLink, sameSpotAtHome } from "../src/lib/menu/carta";
import type { Page } from "../src/lib/content/types";

const page = {
  id: "menu",
  sections: [
    { id: "postres", title: "Postres", layout: "auto", blocks: [{ type: "menu", id: "m1", items: [{ name: "Flan", price: "2.500" }] }] },
    { id: "cafes", title: "Cafés", layout: "auto", blocks: [{ type: "paragraph", id: "p", text: "Cada café lleva un nombre." }, { type: "menu", id: "m2", items: [{ name: "Negro" }] }] },
    { id: "resenas", layout: "auto", blocks: [{ type: "links", id: "l", items: [{ label: "Reseñas en Google", href: "https://ejemplo.org/resenas", kind: "external" }] }] },
    { id: "arte", title: "Espacio de arte", layout: "auto", blocks: [{ type: "paragraph", id: "a", text: "Aquí el arte se siente." }] },
  ],
} as unknown as Page;

describe("la carta", () => {
  it("cada sección con menú es una categoría, con su ruta de edición", () => {
    const [postres, cafes] = categoriesOf(page);
    expect(postres).toMatchObject({ id: "postres", title: "Postres", path: "pages/menu#sections.0.blocks.0" });
    expect(cafes).toMatchObject({ intro: "Cada café lleva un nombre.", path: "pages/menu#sections.1.blocks.1", introPath: "pages/menu#sections.1.blocks.0.text" });
    expect(categoriesOf(page)).toHaveLength(2);
  });

  it("el enlace de reseñas sale de su sección y no se muestra como contenido", () => {
    expect(reviewsLink(page)?.href).toBe("https://ejemplo.org/resenas");
    expect(afterTheMenu(page).map(({ section }) => section.id)).toEqual(["arte"]);
  });
});

describe("rueda infinita", () => {
  // cinco copias de 1000 px que empiezan en 0; pantalla de 600; la del medio es la 2
  const home = (scrollTop: number) => sameSpotAtHome(scrollTop, 600, 0, 1000, 2);

  it("en la copia del medio no se mueve", () => {
    expect(home(2100)).toBe(2100);
  });

  it("desde otra copia vuelve a la misma altura de la del medio", () => {
    expect(home(3450)).toBe(2450);
    expect(home(250)).toBe(2250);
    expect(home(4300)).toBe(2300);
  });

  it("decide por lo que está en el centro de la pantalla, no por el borde", () => {
    expect(home(1650)).toBe(2650); // el borde ya pasó a la copia 1, pero el centro (1950) también: se corre una copia
    expect(home(1750)).toBe(1750); // el borde está en la copia 1 y el centro (2050) ya en la del medio: no se mueve
  });
});

describe("la pestaña de la categoría del momento queda a la vista", () => {
  // un índice de 11 renglones de 30 px (330) en una ventana de 180
  const row = (index: number) => centredScroll(index * 30, 30, 180, 330);

  it("la deja en el centro de su ventana", () => {
    expect(row(5)).toBe(75); // 150 − (180 − 30) / 2
  });

  it("no se pasa de los extremos", () => {
    expect(row(0)).toBe(0);
    expect(row(10)).toBe(150);
  });

  it("si todo cabe, no hay nada que mover", () => {
    expect(centredScroll(120, 30, 400, 330)).toBe(0);
  });
});

// Nació de un error real: al pasar el puntero por un título de la rueda, el juego del fuego dejaba su copia
// quieta en la pantalla mientras la lista seguía deslizándose por debajo.
describe("la rueda y el juego de los títulos", () => {
  it("los títulos que se deslizan dentro de la rueda no entran al juego", () => {
    const carta = readFileSync(path.resolve(__dirname, "../src/components/menu/Carta.tsx"), "utf8");
    const wheel = carta.match(/<div[^>]*\bdata-wheel\b[^>]*>/)?.[0] ?? "";
    expect(wheel).toContain('data-fx="off"');
  });
});

// Criterio de la carta: el precio se lee al final del plato, con la letra de la descripción y sin signo de moneda.
describe("los precios de la carta", () => {
  const page = JSON.parse(readFileSync(path.resolve(__dirname, "../../content/pages/menu.json"), "utf8")) as Page;
  const prices = categoriesOf(page).flatMap((category) => category.items.flatMap((item) => (item.price ? [item.price] : [])));

  it("van sin signo ni nombre de moneda", () => {
    expect(prices.length).toBeGreaterThan(50);
    expect(prices.filter((price) => /[₡$€]|colon|CRC|USD/i.test(price))).toEqual([]);
  });

  it("la moneda se dice una vez, al principio de la carta", () => {
    expect(page.description).toMatch(/colones/);
  });

  it("no tienen columna ni estilo propio: van dentro del párrafo de la descripción", () => {
    const carta = readFileSync(path.resolve(__dirname, "../src/components/menu/Carta.tsx"), "utf8");
    const paragraph = carta.match(/<p className=\{s\.text\}>[\s\S]*?<\/p>/)?.[0] ?? "";
    expect(paragraph).toContain("<Price ");
    expect(readFileSync(path.resolve(__dirname, "../src/components/menu/carta.module.scss"), "utf8")).not.toMatch(/^\.price\b/m);
  });
});
