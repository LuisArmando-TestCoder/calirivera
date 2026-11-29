/**
 * La regla del sitio: todo se muestra de lo más nuevo a lo más viejo.
 * Quien entra mira lo primero y se va; lo primero tiene que ser la obra más reciente.
 */

type When = string | number | null | undefined;

/** El año más reciente que nombra una fecha o un periodo: «2020–2023» → 2023, «2001 · 2011» → 2011. Sin año, null. */
export function latestYear(when: When): number | null {
  const years = String(when ?? "").match(/\d{4}/g);
  return years ? Math.max(...years.map(Number)) : null;
}

/**
 * Comparador «lo más nuevo primero». Lo que no tiene fecha va al final;
 * dentro de un mismo año decide `order` (el número menor primero), que es lo que se puede ajustar a mano.
 */
export function newestFirst<T extends { order?: number }>(when: (item: T) => When) {
  return (a: T, b: T) =>
    (latestYear(when(b)) ?? -Infinity) - (latestYear(when(a)) ?? -Infinity) || (a.order ?? 1e9) - (b.order ?? 1e9);
}
