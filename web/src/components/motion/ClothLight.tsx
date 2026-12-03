"use client";
import { useEffect } from "react";
import { inView, lightIn } from "@/lib/motion/cloth";

/** Cuánto queda encendida la luz después del último movimiento (ms). */
const LINGER = 1400;

/**
 * La luz de las telas ([data-cloth], estilos en globals.scss). Mientras el puntero se mueve (o el dedo toca),
 * cada tela a la vista recibe dónde cae la luz (--light-x, --light-y) y queda encendida (data-lit, --light-on);
 * cuando el puntero se queda quieto o sale de la ventana, se apaga sola.
 * En la tela café eso es todo lo que se ve de la trama: sin luz, el fondo es café liso.
 * No escucha el scroll: un cuadro por movimiento, y solo mide las telas que haya en la página.
 */
export function ClothLight() {
  useEffect(() => {
    let frame = 0;
    let linger = 0;
    let pointer = { x: 0, y: 0 };
    const cloths = () => document.querySelectorAll<HTMLElement>("[data-cloth]");

    const paint = () => {
      frame = 0;
      for (const cloth of cloths()) {
        const box = cloth.getBoundingClientRect();
        if (!inView(box, innerHeight)) continue;
        const light = lightIn(pointer, { x: box.left, y: box.top });
        cloth.style.setProperty("--light-x", light.x);
        cloth.style.setProperty("--light-y", light.y);
        cloth.style.setProperty("--light-on", "1");
        cloth.setAttribute("data-lit", "");
      }
    };
    const dim = () => {
      for (const cloth of cloths()) {
        cloth.style.setProperty("--light-on", "0");
        cloth.removeAttribute("data-lit");
      }
    };
    const onMove = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY };
      frame ||= requestAnimationFrame(paint);
      clearTimeout(linger);
      linger = window.setTimeout(dim, LINGER);
    };

    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("pointerdown", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", dim);
    return () => {
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerdown", onMove);
      document.documentElement.removeEventListener("pointerleave", dim);
      cancelAnimationFrame(frame);
      clearTimeout(linger);
    };
  }, []);
  return null;
}
