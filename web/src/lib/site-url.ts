/**
 * La dirección pública del sitio: la que va en el canonical, el sitemap, robots.txt y lo que se comparte.
 * Se puede cambiar con NEXT_PUBLIC_SITE_URL (una copia de pruebas, la máquina de quien desarrolla), pero la
 * dirección de servicio de Netlify (*.netlify.app) nunca es la del sitio: si los buscadores la reciben como
 * oficial, indexan esa y no calirivera.com.
 */
export const HOME = "https://calirivera.com";

export function siteUrl(configured?: string): string {
  const url = (configured ?? "").trim().replace(/\/+$/, "");
  if (!URL.canParse(url)) return HOME;
  return new URL(url).hostname.endsWith(".netlify.app") ? HOME : url;
}
