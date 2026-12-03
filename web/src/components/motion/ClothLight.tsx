"use client";
import { useEffect } from "react";
import { lightAt } from "@/lib/motion/cloth";

/**
 * Mueve la luz de las telas de oro ([data-cloth="gold"], ver el mixin gold-cloth) con el puntero.
 * Solo con ratón o trackpad: en pantallas táctiles la luz queda quieta en su lugar. No mide nada ni escucha el
 * scroll: un cuadro por movimiento, y solo toca las telas que haya en la página.
 */
export function ClothLight() {
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let frame = 0;
    let pointer = { x: 0, y: 0 };
    const paint = () => {
      frame = 0;
      const light = lightAt(pointer.x, pointer.y, innerWidth, innerHeight);
      for (const cloth of document.querySelectorAll<HTMLElement>('[data-cloth="gold"]')) {
        cloth.style.setProperty("--light-x", light.x);
        cloth.style.setProperty("--light-y", light.y);
      }
    };
    const onMove = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY };
      frame ||= requestAnimationFrame(paint);
    };
    addEventListener("pointermove", onMove, { passive: true });
    return () => {
      removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
