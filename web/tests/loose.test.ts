import { describe, expect, it } from "vitest";
import { holds, isLoose, type Hold } from "../src/components/memoria/loose";

interface Box {
  name: string;
  parentElement: Box | null;
  style?: Partial<Hold>;
}
const box = (name: string, parentElement: Box | null, style?: Partial<Hold>): Box => ({ name, parentElement, style });
const styleOf = (el: Box): Hold => ({ position: "static", overflowX: "visible", overflowY: "visible", ...el.style });

// Nació de un error real: en la ficha de una obra la columna de la imagen queda pegada (sticky) mientras se lee
// el texto, y la foto dibujada por la GPU se iba hacia arriba con la página, lejos de su marco.
describe("marcos sueltos: los que no viajan con la página", () => {
  const body = box("body", null);

  it("un marco en el flujo normal viaja con la página", () => {
    const frame = box("frame", box("article", body));
    expect(isLoose(frame, body, styleOf)).toBe(false);
  });

  it("dentro de una columna pegada está suelto, aunque la columna esté varios niveles arriba", () => {
    const column = box("column", body, { position: "sticky" });
    const frame = box("frame", box("figure", box("group", column)));
    expect(isLoose(frame, body, styleOf)).toBe(true);
  });

  it("dentro de una caja con scroll propio también", () => {
    const strip = box("strip", body, { overflowX: "auto" });
    expect(isLoose(box("frame", strip), body, styleOf)).toBe(true);
  });

  it("lo que recorta sin deslizar (overflow: hidden) no lo suelta", () => {
    const clip = box("clip", body, { overflowX: "hidden", overflowY: "hidden" });
    expect(isLoose(box("frame", clip), body, styleOf)).toBe(false);
  });

  it("no mira más arriba del tope", () => {
    const html = box("html", null, { overflowY: "scroll" });
    const page = box("body", html);
    expect(isLoose(box("frame", page), page, styleOf)).toBe(false);
  });

  it("consulta cada ancestro una sola vez entre todas las fotos", () => {
    const column = box("column", body, { position: "sticky" });
    const group = box("group", column);
    const asked: string[] = [];
    const counting = (el: Box) => (asked.push(el.name), styleOf(el));
    const known = new Map<Box, boolean>();
    expect(isLoose(box("a", group), body, counting, known)).toBe(true);
    expect(isLoose(box("b", group), body, counting, known)).toBe(true);
    expect(asked.filter((name) => name === "group")).toHaveLength(1);
    expect(asked.filter((name) => name === "column")).toHaveLength(1);
  });

  it("fijo y pegado retienen; relativo y absoluto no", () => {
    const base: Hold = { position: "static", overflowX: "visible", overflowY: "visible" };
    expect(holds({ ...base, position: "fixed" })).toBe(true);
    expect(holds({ ...base, position: "sticky" })).toBe(true);
    expect(holds({ ...base, position: "relative" })).toBe(false);
    expect(holds({ ...base, position: "absolute" })).toBe(false);
  });
});
