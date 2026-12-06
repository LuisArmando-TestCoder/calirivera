import { describe, expect, it } from "vitest";
import { frameShift, MARGIN, whole } from "../src/components/fx/frame";

const VIEW = { width: 1440, height: 900 };
const frameAt = (shift: { x: number; y: number }) => ({ left: shift.x, top: shift.y, ...VIEW });

describe("el lienzo de los títulos: la copia nunca nace cortada", () => {
  it("si el título se ve entero, el lienzo va sobre la pantalla", () => {
    expect(frameShift(VIEW, { left: 80, top: 200, width: 900, height: 300 })).toEqual({ x: 0, y: 0 });
  });

  it("si asoma por arriba (página recargada a mitad de camino), el lienzo sube lo justo y el título entra entero", () => {
    const title = { left: 80, top: -120, width: 900, height: 300 };
    const shift = frameShift(VIEW, title);
    expect(shift).toEqual({ x: 0, y: -120 - MARGIN });
    expect(whole(title, frameAt(shift))).toBe(true);
    expect(whole(title, frameAt({ x: 0, y: 0 }))).toBe(false); // sobre la pantalla, habría nacido cortada
  });

  it("si asoma por abajo, el lienzo baja lo justo", () => {
    const title = { left: 80, top: 760, width: 900, height: 300 };
    const shift = frameShift(VIEW, title);
    expect(shift.y).toBe(760 + 300 + MARGIN - VIEW.height);
    expect(whole(title, frameAt(shift))).toBe(true);
  });

  it("un título más alto que la pantalla no entra de ninguna manera: el lienzo no se corre y la copia queda marcada como cortada", () => {
    const title = { left: 80, top: -200, width: 900, height: 1200 };
    const shift = frameShift(VIEW, title);
    expect(shift.y).toBe(0);
    expect(whole(title, frameAt(shift))).toBe(false);
  });
});
