import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArtImage } from "@/components/media/ArtImage";
import { JsonLd } from "@/components/seo/JsonLd";
import { saleGroups, saleLabel } from "@/lib/artworks/for-sale";
import { shownPrice } from "@/lib/artworks/price";
import { whatsappLink } from "@/lib/contact";
import { getSettings, listArtworks, listCollections } from "@/lib/content/repo";
import { breadcrumbLd } from "@/lib/seo";
import s from "./disponibles.module.scss";

export const metadata: Metadata = {
  title: "Obras disponibles",
  description: "Obras de Cali Rivera que hoy se pueden adquirir: pintura, arte textil y arte objeto, con su técnica y sus medidas. El precio se consulta directamente con el artista.",
};

const INQUIRY = "Hola, quisiera consultar por las obras disponibles de Cali Rivera.";

/**
 * Las obras que hoy se pueden adquirir (las que el editor marca como «Disponible»), por colección.
 * Cada una lleva a su ficha, donde está el botón para consultar por ella. El precio no se publica: se consulta.
 * Si no hay ninguna marcada, la página no existe.
 */
export default async function ObrasDisponibles() {
  const [works, collections, settings] = await Promise.all([listArtworks(), listCollections(), getSettings()]);
  const groups = saleGroups(works, collections);
  const total = groups.reduce((sum, group) => sum + group.works.length, 0);
  if (total === 0) notFound();
  // con precios publicados, la que no trae uno lo dice; sin ninguno, alcanza con la presentación
  const priced = groups.some((group) => group.works.some((work) => shownPrice(work)));
  return (
    <article className={s.page}>
      <JsonLd data={breadcrumbLd([{ name: "Colecciones", path: "/colecciones" }, { name: "Obras disponibles", path: "/obras-disponibles" }])} />
      <header className={s.head}>
        <p className={s.kicker}>{saleLabel(total)}</p>
        <h1 className={s.title}>Obras disponibles</h1>
        <p className={s.lead}>
          Estas obras se pueden adquirir hoy. Cada una tiene su ficha con técnica y medidas;{" "}
          {priced ? "los precios están en dólares y la entrega se conversa directamente con el artista." : "el precio y los detalles de entrega se conversan directamente con el artista."}
        </p>
        <div className={s.actions}>
          {settings.whatsapp && <a className={s.primary} href={whatsappLink(settings.whatsapp, INQUIRY)} target="_blank" rel="noopener">Consultar por WhatsApp <span aria-hidden>↗</span></a>}
          <a className={s.secondary} href={`mailto:${settings.email}?subject=${encodeURIComponent("Consulta por obras disponibles")}`}>{settings.email}</a>
        </div>
      </header>
      {groups.map(({ collection, works: group }) => (
        <section key={collection?.id ?? "sueltas"} className={s.group} aria-labelledby={`venta-${collection?.id ?? "sueltas"}`}>
          <h2 id={`venta-${collection?.id ?? "sueltas"}`} className={s.h2}>
            {collection ? <Link href={`/colecciones/${collection.slug}`}>{collection.title}</Link> : "Otras obras"}
            {collection?.period && <span className={s.period}>{collection.period}</span>}
          </h2>
          <ul className={s.wall}>
            {group.map((work) => (
              <li key={work.id}>
                <Link href={`/obra/${work.slug}`} className={s.work}>
                  <ArtImage image={work.images[0]} path={`artworks/${work.id}#images.0`} sizes="(min-width: 60em) 22vw, 50vw" />
                  <span className={s.name}>{work.title}</span>
                  <span className={s.sheet}>{[work.year, work.technique, work.dimensions].filter(Boolean).join(" · ")}</span>
                  {priced && <span className={s.price}>{shownPrice(work) || "Precio a consultar"}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </article>
  );
}
