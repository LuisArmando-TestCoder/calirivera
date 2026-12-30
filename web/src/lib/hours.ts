/**
 * El horario, de como lo escribe una persona («Martes a jueves», «4 p. m. – 12 a. m.») a como lo leen los
 * buscadores (schema.org: días en inglés, horas de 24). Lo que no se entiende no se publica: mejor un día
 * menos en Google que un horario inventado.
 */
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export type Day = (typeof DAYS)[number];
const NAMES = ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"];

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
/** El día de la semana (0 = lunes) que nombra una palabra, también en plural («domingos»); -1 si no es un día. */
const dayOf = (name: string): number => {
  const day = plain(name);
  const exact = NAMES.indexOf(day);
  return exact >= 0 ? exact : NAMES.indexOf(day.replace(/s$/, ""));
};

/** «Martes a jueves» → martes, miércoles y jueves; «Viernes y sábado» → los dos; «Domingo» → uno. Vacío si no se entiende. */
export function daysOf(text: string): Day[] {
  const range = plain(text).match(/^(\p{L}+) a (\p{L}+)$/u);
  if (range) {
    const [from, to] = [dayOf(range[1]), dayOf(range[2])];
    return from < 0 || to < from ? [] : DAYS.slice(from, to + 1);
  }
  const listed = plain(text).split(/\s*(?:,| y )\s*/).map(dayOf);
  return listed.includes(-1) ? [] : listed.map((day) => DAYS[day]);
}

/** «4 p. m.» → «16:00»; «12 a. m.» → «00:00»; «2:30 a. m.» → «02:30». null si no es una hora. */
export function clockOf(text: string): string | null {
  const time = plain(text).match(/^(\d{1,2})(?::(\d{2}))? ?([ap])\. ?m\.$/);
  if (!time) return null;
  const hour = (Number(time[1]) % 12) + (time[3] === "p" ? 12 : 0);
  return `${String(hour).padStart(2, "0")}:${time[2] ?? "00"}`;
}

export interface OpeningHours {
  "@type": "OpeningHoursSpecification";
  dayOfWeek: Day[];
  opens: string;
  /** Si cierra pasada la medianoche, la hora de cierre es menor que la de apertura: así lo pide schema.org. */
  closes: string;
}

export function openingHours(hours: { days: string; time: string }[]): OpeningHours[] {
  return hours.flatMap(({ days, time }) => {
    const dayOfWeek = daysOf(days);
    const [opens, closes] = time.split(/\s*[–—-]\s*/).map(clockOf);
    return dayOfWeek.length && opens && closes ? [{ "@type": "OpeningHoursSpecification" as const, dayOfWeek, opens, closes }] : [];
  });
}
