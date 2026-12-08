import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SRC = path.resolve(__dirname, "../src");
const sources = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const at = path.join(dir, name);
    return statSync(at).isDirectory() ? sources(at) : /\.tsx?$/.test(name) ? [at] : [];
  });

// Una página puede esconder la cabecera mientras se la recorre (Memoria). Si lo hace, tiene que ofrecer el menú
// del sitio en su propia barra: si no, la única forma de salir es desandar toda la página.
describe("quien esconde la cabecera ofrece el menú", () => {
  const lockers = sources(SRC).filter((file) => /chromeLock\s*=\s*"hidden"/.test(readFileSync(file, "utf8")));

  it("hay al menos una página que la esconde (si no, esta regla ya no vigila nada)", () => {
    expect(lockers.length).toBeGreaterThan(0);
  });

  it.each(lockers.map((file) => [path.relative(SRC, file), file]))("%s lleva el botón Menú", (_, file) => {
    expect(readFileSync(file, "utf8")).toMatch(/<MenuButton\b/);
  });

  it("la cabecera escucha el pedido de abrir el menú", () => {
    expect(readFileSync(path.join(SRC, "components/site/Header.tsx"), "utf8")).toMatch(/addEventListener\(MENU_EVENT/);
  });
});
