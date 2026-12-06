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

  it("translate / rotate / scale sueltos no van en el mismo bloque que transform (el compilador los funde y se pierden sus tiempos)", () => {
    const bad = scssFiles(SRC).flatMap((file) =>
      blocks(readFileSync(file, "utf8"))
        .filter(({ decls }) => /(^|[;\s])transform:/.test(decls) && /(^|[;\s])(translate|rotate|scale):/.test(decls))
        .map(({ line }) => `${path.relative(SRC, file)}:${line}`),
    );
    expect(bad, "Juntá todo en un solo transform; si cada parte necesita su tiempo, usá variables registradas (@property).").toEqual([]);
  });

  it("los títulos no se abrevian: ni puntos suspensivos ni tope de renglones en la letra de título", () => {
    // el lomo de un libro es la única excepción: mide lo que mide, y su alto ya se ajusta al título (heightFor)
    const ALLOWED = ["app/catalogos-and-proyectos/catalogos.module.scss"];
    const bad = scssFiles(SRC).flatMap((file) =>
      blocks(readFileSync(file, "utf8"))
        .filter(({ decls }) => /@include display\b/.test(decls) && /text-overflow:\s*ellipsis|line-clamp:/.test(decls))
        .map(({ line }) => `${path.relative(SRC, file)}:${line}`),
    );
    expect(bad.filter((at) => !ALLOWED.some((file) => at.startsWith(file))), "Dejá que el título use los renglones que necesite.").toEqual([]);
  });

  it("lo que se abrevia con puntos suspensivos pide un solo renglón en su mismo bloque (display trae text-wrap: balance, que lo deshace)", () => {
    const bad = scssFiles(SRC).flatMap((file) =>
      blocks(readFileSync(file, "utf8"))
        .filter(({ decls }) => /text-overflow:\s*ellipsis/.test(decls) && /@include display\b/.test(decls))
        .filter(({ decls }) => {
          const after = decls.slice(decls.indexOf("@include display"));
          return !/(white-space|text-wrap):\s*nowrap/.test(after);
        })
        .map(({ line }) => `${path.relative(SRC, file)}:${line}`),
    );
    expect(bad, "Agregá text-wrap: nowrap después del @include display.").toEqual([]);
  });

  it("los títulos no se parten con guion automático (si una palabra no entra, se achica: ver HeadingFit)", () => {
    const bad = scssFiles(SRC).flatMap((file) =>
      blocks(readFileSync(file, "utf8"))
        .filter(({ decls }) => /@include display\b/.test(decls) && /hyphens:\s*auto/.test(decls))
        .map(({ line }) => `${path.relative(SRC, file)}:${line}`),
    );
    expect(bad, "Sacá hyphens: auto; si el título no es h1–h3, marcalo con data-fit.").toEqual([]);
  });

  it("las columnas de texto (columns) no se usan para armar grillas de fotos: en Safari lo animado se pinta fuera de lugar", () => {
    const bad = scssFiles(SRC).flatMap((file) =>
      blocks(readFileSync(file, "utf8"))
        .filter(({ decls }) => /(^|[;\s])columns:/.test(decls))
        .map(({ line }) => `${path.relative(SRC, file)}:${line}`),
    );
    expect(bad, "Usá display: grid.").toEqual([]);
  });

  it("un contenedor no usa unidades cq en su propio bloque (ahí no se miden contra él, sino contra la pantalla)", () => {
    const bad = scssFiles(SRC).flatMap((file) =>
      blocks(readFileSync(file, "utf8"))
        .filter(({ decls }) => /(^|[;\s])container-type:/.test(decls) && /\d(cqw|cqh|cqi|cqb|cqmin|cqmax)\b/.test(decls))
        .map(({ line }) => `${path.relative(SRC, file)}:${line}`),
    );
    expect(bad, "Poné esas medidas en los hijos, o usá porcentajes en el contenedor.").toEqual([]);
  });

  it("el libro que vuelve al estante sigue por delante de los vecinos hasta que entró (z-index baja con demora)", () => {
    const css = readFileSync(path.join(SRC, "app/catalogos-and-proyectos/catalogos.module.scss"), "utf8");
    const start = css.indexOf("\n.spine {");
    const spine = css.slice(start, css.indexOf("\n}\n", start));
    expect(spine).toMatch(/transition: z-index \d+ms steps\(2, jump-start\)/);
    expect(spine).toMatch(/&:hover, &:focus-visible \{ z-index: 4; transition: z-index 0s; \}/);
  });

  it("el lomo es recto mientras se ven la tapa y el canto: se endereza de inmediato y recupera la curva recién al guardarse", () => {
    const css = readFileSync(path.join(SRC, "app/catalogos-and-proyectos/catalogos.module.scss"), "utf8");
    // la tapa, el canto y la curva del lomo esperan lo mismo
    expect(css.match(/transition: visibility 0s \$shelved;/g)).toHaveLength(2);
    expect(css).toMatch(/border-radius 160ms var\(--ease-out\) \$shelved;/);
    expect(css).toMatch(/&:hover \.book, &:focus-visible \.book \{[^}]*border-radius: 0;[^}]*border-radius 0s;/);
  });

  it("en el estante nada se pinta después del libro (un ::after de .spine queda encima y lo cruza como una raya)", () => {
    const css = readFileSync(path.join(SRC, "app/catalogos-and-proyectos/catalogos.module.scss"), "utf8");
    const start = css.indexOf("\n.spine {");
    const spine = css.slice(start, css.indexOf("\n}\n", start));
    expect(start).toBeGreaterThan(-1);
    expect(spine, "Las sombras del estante van en ::before, que se pinta debajo del libro.").not.toMatch(/&(:[\w-]+)*::after/);
  });

  it("la nota de un enlace puede bajar de renglón (es texto libre: sin corte, una nota larga se encima con el nombre)", () => {
    const file = path.join(SRC, "components/layout-engine/Blocks.module.scss");
    const css = readFileSync(file, "utf8");
    const own = (selector: string) => {
      const line = css.split("\n").findIndex((text) => text.startsWith(selector)) + 1;
      return blocks(css).find((block) => block.line === line)?.decls ?? "";
    };
    expect(own(".linkNote")).not.toMatch(/white-space:\s*nowrap/);
    expect(own(".link "), "La columna de la nota necesita un tope (fit-content), no `auto`.").toMatch(/grid-template-columns:[^;]*fit-content\(/);
  });
});
