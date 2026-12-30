import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const read = (file: string) => JSON.parse(readFileSync(path.resolve(__dirname, "../../content", file), "utf8")) as Record<string, unknown>;
// lo que solo dice cuándo se guardó cada copia
const BOOKKEEPING = ["contentVersion", "updatedAt"];
const visible = (settings: Record<string, unknown>) => Object.fromEntries(Object.entries(settings).filter(([key]) => !BOOKKEEPING.includes(key)));

describe("los datos del sitio (horario, dirección, redes) están en dos archivos", () => {
  it("y los dos dicen lo mismo: un cambio de horario se hace en ambos", () => {
    expect(visible(read("settings.json"))).toEqual(visible(read("settings/site.json")));
  });

  it("cada día del horario dice de qué hora a qué hora", () => {
    const hours = read("settings/site.json").hours as { days: string; time: string }[];
    expect(hours.length).toBeGreaterThan(0);
    for (const entry of hours) expect(entry.time, entry.days).toMatch(/^\d{1,2}(:\d{2})? [ap]\. m\. – \d{1,2}(:\d{2})? [ap]\. m\.$/);
  });
});
