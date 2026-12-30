import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { clockOf, daysOf, openingHours } from "../src/lib/hours";

describe("el horario, de como se escribe a como lo leen los buscadores", () => {
  it("los días: un tramo, una lista o uno solo; en singular o plural, con o sin tilde", () => {
    expect(daysOf("Martes a jueves")).toEqual(["Tuesday", "Wednesday", "Thursday"]);
    expect(daysOf("Viernes y sábado")).toEqual(["Friday", "Saturday"]);
    expect(daysOf("Domingos")).toEqual(["Sunday"]);
    expect(daysOf("Lunes, miercoles y viernes")).toEqual(["Monday", "Wednesday", "Friday"]);
  });

  it("lo que no se entiende no se publica", () => {
    expect(daysOf("Feriados")).toEqual([]);
    expect(daysOf("Jueves a martes")).toEqual([]);
    expect(clockOf("al atardecer")).toBeNull();
    expect(openingHours([{ days: "Feriados", time: "4 p. m. – 12 a. m." }, { days: "Domingo", time: "todo el día" }])).toEqual([]);
  });

  it("las horas, de 12 a 24: la medianoche es 00:00 y el mediodía 12:00", () => {
    expect(clockOf("4 p. m.")).toBe("16:00");
    expect(clockOf("12 a. m.")).toBe("00:00");
    expect(clockOf("12 p. m.")).toBe("12:00");
    expect(clockOf("2:30 a. m.")).toBe("02:30");
  });

  it("un cierre pasada la medianoche queda con hora menor que la apertura", () => {
    expect(openingHours([{ days: "Viernes y sábado", time: "4 p. m. – 2 a. m." }])).toEqual([
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Friday", "Saturday"], opens: "16:00", closes: "02:00" },
    ]);
  });

  it("el horario publicado se entiende entero: cada renglón llega a los buscadores", () => {
    const { hours } = JSON.parse(readFileSync(path.resolve(__dirname, "../../content/settings/site.json"), "utf8")) as { hours: { days: string; time: string }[] };
    expect(openingHours(hours)).toHaveLength(hours.length);
  });
});
