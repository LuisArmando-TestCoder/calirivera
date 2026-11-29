import { describe, expect, it } from "vitest";
import { anchorAt } from "../src/components/memoria/anchor";

// pantalla de 800 px, 280 de margen arriba y abajo → lienzo de 1360; página de 5000
const at = (scrollY: number, pageBottom = 5000) => anchorAt(scrollY, 280, 1360, pageBottom);

describe("lienzo anclado al documento", () => {
  it("en medio de la página deja el mismo margen arriba y abajo de la pantalla", () => {
    expect(at(2000)).toEqual({ top: 1720, shift: 280, height: 1360 });
  });

  it("arriba del todo no se sale del documento", () => {
    expect(at(0)).toEqual({ top: 0, shift: 0, height: 1360 });
    expect(at(100)).toEqual({ top: 0, shift: 100, height: 1360 });
  });

  it("al final se recorta para no alargar la página", () => {
    const end = at(4200); // la pantalla llega justo al final (4200 + 800)
    expect(end.top + end.height).toBe(5000);
    expect(end.top + end.shift).toBe(4200);
  });

  it("en una página más corta que el lienzo la capa mide lo que la página", () => {
    expect(at(0, 900)).toEqual({ top: 0, shift: 0, height: 900 });
  });

  it("lo dibujado para un scroll sigue en su sitio aunque la página ya se haya movido", () => {
    // una foto en el documento a 2300: se dibuja en el lienzo a (pantalla + shift)
    const drawn = at(2000);
    const inCanvas = 2300 - 2000 + drawn.shift;
    // el navegador se adelanta 150 px sin avisar: la foto y el lienzo suben lo mismo
    const onScreen = (scrollNow: number) => drawn.top + inCanvas - scrollNow;
    expect(onScreen(2150)).toBe(2300 - 2150);
  });
});
