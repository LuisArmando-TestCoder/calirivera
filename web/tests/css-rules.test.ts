import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SRC = path.resolve(__dirname, "../src");

const scssFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return scssFiles(full);
    return e.name.endsWith(".scss") ? [full] : [];
  });

/** Declaraciones propias de cada bloque { … } (sin las de los bloques anidados), con su línea. */
const blocks = (css: string) => {
  const out: { line: number; decls: string }[] = [];
  const stack: { start: number; own: string }[] = [];
  const clean = css.replace(/\/\/[^\n]*/g, (m) => " ".repeat(m.length)).replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === "{") stack.push({ start: i, own: "" });
    else if (ch === "}") {
      const b = stack.pop();
      if (b) out.push({ line: clean.slice(0, b.start).split("\n").length, decls: b.own });
    } else if (stack.length) stack[stack.length - 1].own += ch;
  }
  return out;
};

// Cada regla de acá nació de un error real: se escribe como chequeo para que no vuelva a pasar.
describe("reglas de CSS", () => {
  it("display: contents no lleva position ni z-index (no tiene caja: se ignoran y el ancla queda en otro lado)", () => {
    const bad = scssFiles(SRC).flatMap((file) =>
      blocks(readFileSync(file, "utf8"))
        .filter(({ decls }) => /(^|[;\s])display:\s*contents\b/.test(decls) && /(^|[;\s])(position|z-index|inset|top|right|bottom|left):/.test(decls))
        .map(({ line }) => `${path.relative(SRC, file)}:${line}`),
    );
    expect(bad, "Con display: contents el elemento no tiene caja; ancla o apila en un elemento que sí la tenga.").toEqual([]);
  });
});
