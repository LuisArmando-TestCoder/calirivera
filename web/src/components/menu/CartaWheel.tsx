"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { centredScroll, sameSpotAtHome } from "@/lib/menu/carta";

const COPIES_EACH_SIDE = 2; // la carta, dos veces antes y dos después: sobra para cualquier deslizón
const SETTLE_MS = 160;

/**
 * Convierte la carta en una rueda: una lista que no termina, donde lo que pasa por el centro se enciende.
 *
 * Nada de lo que se ve mientras el dedo arrastra depende de eventos de scroll (en el teléfono llegan tarde o
 * recién al soltar): el encendido lo hace el CSS con la posición de cada renglón (animation-timeline: view())
 * y, donde eso no existe, un IntersectionObserver sobre la línea del centro. El JavaScript solo marca la
 * categoría, mueve las pestañas y, cuando el scroll descansa, vuelve a la copia del medio.
 *
 * Sin JavaScript, con movimiento reducido o editando, la carta queda como una lista común.
 */
export function CartaWheel({ className, children }: { className?: string; children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = stage.current;
    const wheel = root?.querySelector<HTMLElement>("[data-wheel]");
    const original = wheel?.querySelector<HTMLElement>("[data-cycle]");
    const bar = root?.querySelector<HTMLElement>("[data-bar]");
    const where = root?.querySelector<HTMLElement>("[data-where]");
    if (!root || !wheel || !original || !bar) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || document.cookie.includes("cr_admin=1")) return;

    // ---------- la carta repetida ----------
    const copy = () => {
      const clone = original.cloneNode(true) as HTMLElement;
      clone.setAttribute("aria-hidden", "true"); // para quien lee con lector de pantalla hay una sola carta
      clone.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
      clone.querySelectorAll("a").forEach((a) => a.setAttribute("tabindex", "-1"));
      return clone;
    };
    const before = Array.from({ length: COPIES_EACH_SIDE }, copy);
    const after = Array.from({ length: COPIES_EACH_SIDE }, copy);
    original.before(...before);
    original.after(...after);
    root.dataset.rueda = "";

    const centre = (el: Element) => {
      const box = el.getBoundingClientRect();
      return box.top + box.height / 2;
    };
    const wheelCentre = () => centre(wheel);
    /** Lleva un renglón al centro de la rueda. */
    const bring = (el: Element, smooth: boolean) =>
      wheel.scrollTo({ top: wheel.scrollTop + centre(el) - wheelCentre(), behavior: smooth ? "smooth" : "instant" });

    const wanted = location.hash && original.querySelector(`[data-cat="${CSS.escape(location.hash.slice(1))}"] > [data-head]`);
    bring(wanted || original.querySelector("[data-head]")!, false);

    /** Deja una pestaña en el centro de las categorías: la tira horizontal del teléfono o el índice vertical. */
    const reveal = (tab: HTMLElement) => {
      const strip = bar.getBoundingClientRect();
      const box = tab.getBoundingClientRect();
      bar.scrollTo({
        left: centredScroll(box.left - strip.left + bar.scrollLeft, box.width, bar.clientWidth, bar.scrollWidth),
        top: centredScroll(box.top - strip.top + bar.scrollTop, box.height, bar.clientHeight, bar.scrollHeight),
        behavior: "smooth",
      });
    };

    // ---------- qué pasa por el centro ----------
    let current: Element | null = null;
    let settle = 0;
    let touching = false;
    const rest = () => {
      clearTimeout(settle);
      settle = window.setTimeout(goHome, SETTLE_MS);
    };
    const goHome = () => {
      if (touching) return; // con el dedo apoyado no se toca el scroll: se espera a que suelte
      const cycle = original.offsetHeight;
      const top = sameSpotAtHome(wheel.scrollTop, wheel.clientHeight, before[0].offsetTop, cycle, COPIES_EACH_SIDE);
      if (top !== wheel.scrollTop) wheel.scrollTo({ top, behavior: "instant" });
    };
    const show = (stop: Element) => {
      if (stop === current) return;
      current?.removeAttribute("data-center");
      current = stop;
      stop.setAttribute("data-center", "");
      const cat = stop.closest<HTMLElement>("[data-cat]");
      if (where && cat) where.textContent = [cat.dataset.title, (stop as HTMLElement).dataset.pos].filter(Boolean).join(" · ");
      for (const tab of bar.querySelectorAll<HTMLElement>("[data-tab]")) {
        const on = tab.dataset.tab === cat?.dataset.cat;
        if (on === tab.hasAttribute("aria-current")) continue;
        if (!on) tab.removeAttribute("aria-current");
        else {
          tab.setAttribute("aria-current", "true");
          reveal(tab);
        }
      }
    };
    // una línea en el centro de la rueda: lo que la cruza es el renglón del momento
    const line = new IntersectionObserver(
      (entries) => {
        const crossing = entries.filter((entry) => entry.isIntersecting).at(-1);
        if (crossing) show(crossing.target);
        rest(); // cada cruce cuenta como movimiento, aunque el evento de scroll no haya llegado
      },
      { root: wheel, rootMargin: "-50% 0px -50% 0px" },
    );
    wheel.querySelectorAll("[data-stop]").forEach((stop) => line.observe(stop));

    // ---------- pestañas ----------
    const onTab = (event: MouseEvent) => {
      const tab = (event.target as Element).closest<HTMLElement>("[data-tab]");
      if (!tab) return;
      event.preventDefault();
      const heads = [...wheel.querySelectorAll(`[data-cat="${CSS.escape(tab.dataset.tab!)}"] > [data-head]`)];
      const nearest = heads.reduce((near, head) => (Math.abs(centre(head) - wheelCentre()) < Math.abs(centre(near) - wheelCentre()) ? head : near));
      bring(nearest, true);
    };
    bar.addEventListener("click", onTab);
    wheel.addEventListener("scroll", rest, { passive: true });
    wheel.addEventListener("scrollend", goHome);
    const onTouch = (event: TouchEvent) => {
      touching = event.touches.length > 0;
      rest();
    };
    for (const type of ["touchstart", "touchend", "touchcancel"] as const) wheel.addEventListener(type, onTouch, { passive: true });

    return () => {
      clearTimeout(settle);
      line.disconnect();
      bar.removeEventListener("click", onTab);
      wheel.removeEventListener("scroll", rest);
      wheel.removeEventListener("scrollend", goHome);
      for (const type of ["touchstart", "touchend", "touchcancel"] as const) wheel.removeEventListener(type, onTouch);
      [...before, ...after].forEach((clone) => clone.remove());
      current?.removeAttribute("data-center");
      delete root.dataset.rueda;
    };
  }, []);

  return (
    <div ref={stage} className={className} data-cloth="ink" data-weave="quatrefoil">
      {children}
    </div>
  );
}
