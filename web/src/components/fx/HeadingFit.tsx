"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { fitsIn, FLOOR, shrunk } from "./shrink";

const SEL = "main h1, main h2, main h3, footer h2, [data-fit]";

/** Achica un título lo justo para que su palabra más larga entre en su caja (nunca lo agranda). */
export function fitHeading(el: HTMLElement) {
  el.style.removeProperty("font-size");
  el.style.removeProperty("max-width");
  if (!el.isConnected || el.clientWidth < 40 || getComputedStyle(el).writingMode !== "horizontal-tb") return;
  // se mide sin permitir partir palabras: primero achicar, partir es el último recurso (CSS)
  el.style.overflowWrap = "normal";
  el.style.hyphens = "manual";
  const width = el.style.width;
  let cap = ""; // el ancho máximo, fijo en px desde que se empieza a achicar
  for (let i = 0; i < 3; i++) {
    // Se mide con decimales: la caja que tiene, y lo que pide su palabra más larga (min-content, sin tope de
    // ancho). Con medidas enteras (scrollWidth) una palabra que se pasaba por un píxel no se notaba, y el CSS
    // la partía igual.
    const box = el.getBoundingClientRect().width;
    const style = getComputedStyle(el);
    const size = parseFloat(style.fontSize);
    const limit = style.maxWidth;
    el.style.width = "min-content";
    el.style.maxWidth = "none";
    const word = el.getBoundingClientRect().width;
    el.style.width = width;
    el.style.maxWidth = cap;
    if (fitsIn(box, word)) break;
    // Un ancho máximo en ch o em se achica junto con la letra, y la palabra nunca termina de entrar
    // («Globalización» en una caja de 9ch): antes de achicar se lo deja fijo, como estaba a tamaño completo.
    if (i === 0 && limit.endsWith("px")) el.style.maxWidth = cap = limit;
    const next = shrunk(size, box, word);
    el.style.fontSize = `${next.toFixed(2)}px`;
    if (next <= size * (FLOOR + 0.001)) break;
  }
  el.style.removeProperty("overflow-wrap");
  el.style.removeProperty("hyphens");
}

/**
 * Todos los títulos entran en cualquier ancho de ventana. Los tamaños están pensados en proporción a la
 * pantalla, pero una palabra larga («Trayectoria», «Colaboración») puede no caber en una ventana angosta:
 * acá se mide cada título y, si se sale, se achica hasta que entra. Se repite al cambiar el tamaño, la página,
 * las tipografías o el contenido (editor).
 */
export function HeadingFit() {
  const pathname = usePathname();
  useEffect(() => {
    let raf = 0;
    const run = () => {
      raf = 0;
      let changed = false;
      document.querySelectorAll<HTMLElement>(SEL).forEach((el) => {
        if (el.closest("dialog, [data-cms-bar]")) return;
        const before = el.style.fontSize;
        fitHeading(el);
        if (el.style.fontSize !== before) changed = true;
      });
      // solo se avisa si algún título cambió de tamaño de verdad (el contenido de la página cambia seguido:
      // el pie de foto del inicio, las líneas que se revelan… y eso no mueve ningún título)
      if (changed) window.dispatchEvent(new Event("headings:fit"));
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(run);
    };
    queue();
    const t = setTimeout(queue, 600); // contenido que llega después (Suspense)
    addEventListener("resize", queue);
    void document.fonts?.ready.then(queue);
    const mo = new MutationObserver((list) => {
      if (list.some((m) => m.type === "childList" || m.type === "characterData")) queue();
    });
    const main = document.querySelector("main");
    if (main) mo.observe(main, { childList: true, subtree: true, characterData: true });
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
      removeEventListener("resize", queue);
      mo.disconnect();
    };
  }, [pathname]);
  return null;
}
