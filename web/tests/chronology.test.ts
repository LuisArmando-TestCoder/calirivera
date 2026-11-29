import { describe, expect, it } from "vitest";
import { latestYear, newestFirst } from "../src/lib/content/chronology";

interface Dated {
  id: string;
  period?: string;
  year?: number | string;
  order?: number;
}

describe("de lo más nuevo a lo más viejo", () => {
  it("lee el año más reciente de un periodo", () => {
    expect(latestYear("2020–2023")).toBe(2023);
    expect(latestYear("2001 · 2011")).toBe(2011);
    expect(latestYear(1993)).toBe(1993);
    expect(latestYear("s/f")).toBeNull();
    expect(latestYear(undefined)).toBeNull();
  });

  it("pone primero lo más reciente y al final lo que no tiene fecha", () => {
    const series: Dated[] = [
      { id: "atmosfera", period: "1993" },
      { id: "sin-fecha" },
      { id: "geometria", period: "2025" },
      { id: "biomaster", period: "2023–2024" },
    ];
    expect(series.sort(newestFirst((s) => s.period)).map((s) => s.id)).toEqual(["geometria", "biomaster", "atmosfera", "sin-fecha"]);
  });

  it("dentro de un mismo año respeta el orden puesto a mano", () => {
    const works: Dated[] = [
      { id: "b", year: 2003, order: 2 },
      { id: "a", year: 2003, order: 1 },
      { id: "c", year: "2003" },
    ];
    expect(works.sort(newestFirst((w) => w.year)).map((w) => w.id)).toEqual(["a", "b", "c"]);
  });
});
