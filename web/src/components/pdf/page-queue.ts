/**
 * Cola de dibujo de las páginas de un PDF.
 *
 * Dibujar una página es caro y pdf.js las procesa de a una. Si cada página que pasa cerca de la pantalla
 * empieza a dibujarse, un deslizón rápido deja decenas de trabajos a medio hacer y las páginas que al final
 * quedan a la vista esperan en blanco detrás de todos ellos. Aquí se dibujan pocas a la vez, siempre la más
 * cercana al centro primero, y mientras la lista pasa volando (`hold`) no se empieza ninguna.
 */
export interface PageQueue {
  /** Pedir que se dibuje (o se vuelva a dibujar) una página. */
  want(page: number): void;
  /** La página ya no hace falta: si todavía no empezó, no se dibuja. */
  drop(page: number): void;
  /** Frenar la cola (scroll rápido) o soltarla. */
  hold(on: boolean): void;
  clear(): void;
}

export function createPageQueue(draw: (page: number) => Promise<void>, distance: (page: number) => number, atOnce = 2): PageQueue {
  const waiting = new Set<number>();
  const drawing = new Set<number>();
  let held = false;

  const pump = () => {
    while (!held && drawing.size < atOnce) {
      const ready = [...waiting].filter((page) => !drawing.has(page));
      if (!ready.length) return;
      const next = ready.reduce((near, page) => (distance(page) < distance(near) ? page : near));
      waiting.delete(next);
      drawing.add(next);
      void draw(next)
        .catch(() => {}) // un fallo al dibujar una página no frena a las demás
        .finally(() => {
          drawing.delete(next);
          pump();
        });
    }
  };

  return {
    want(page) {
      waiting.add(page);
      pump();
    },
    drop(page) {
      waiting.delete(page);
    },
    hold(on) {
      held = on;
      if (!on) pump();
    },
    clear() {
      waiting.clear();
    },
  };
}
