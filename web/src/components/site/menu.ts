/**
 * Abrir el menú del sitio desde fuera de la cabecera. Hace falta donde una página esconde la cabecera mientras
 * se la recorre (Memoria): ahí el botón «Menú» va dentro de la propia barra de la página (ver MenuButton).
 */
export const MENU_EVENT = "site:menu";

export const openSiteMenu = () => window.dispatchEvent(new Event(MENU_EVENT));
