"use client";
import { openSiteMenu } from "./menu";
import s from "./MenuButton.module.scss";

/**
 * El botón «Menú» para llevar dentro de una barra propia. Solo se ve mientras la cabecera está escondida
 * a propósito (html[data-chrome-lock="hidden"]): con la cabecera a la vista, alcanza con su botón.
 * Toda página que esconda la cabecera tiene que ofrecer este botón (tests/chrome-lock lo vigila).
 */
export function MenuButton({ className = "" }: { className?: string }) {
  return (
    <button type="button" className={`${s.button} ${className}`} aria-haspopup="dialog" aria-controls="menu" onClick={openSiteMenu}>
      <span className={s.label}>Menú</span>
      <span className={s.icon} aria-hidden><i /><i /></span>
    </button>
  );
}
