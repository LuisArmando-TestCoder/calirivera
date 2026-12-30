import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlockView } from "@/components/layout-engine/Blocks";
import { PrintButton } from "@/components/trayectoria/PrintButton";
import { whatsappLink } from "@/lib/contact";
import { getPage, getSettings } from "@/lib/content/repo";
import type { AnyBlock, TimelineItem } from "@/lib/content/types";
import { SITE } from "@/lib/seo";
import { OPENING_PARTS, partsOf, signedOn, type Part } from "@/lib/trayectoria/cv";
import { figures, metaOf, tierOf } from "@/lib/trayectoria/timeline";
import s from "./curriculum.module.scss";

const SOURCE = "trayectoria-and-entrevistas";

export const metadata: Metadata = {
  title: "Currículum",
  description: "Currículum de Cali Rivera, artista multidisciplinario costarricense: perfil, formación, hitos y todas sus exposiciones y proyectos. Siempre al día; se puede guardar en PDF.",
};

/**
 * El currículum de Cali como documento: se arma con lo mismo que muestra Trayectoria (el currículum resumido y
 * la lista de exposiciones), así que nunca queda atrasado. En pantalla es una hoja; al imprimirla (o guardarla
 * en PDF) salen solo el documento y sus datos de contacto, sin el encabezado ni el pie del sitio.
 */
export default async function Curriculum() {
  const [page, site] = await Promise.all([getPage(SOURCE), getSettings()]);
  const summaryAt = page?.sections.findIndex((section) => section.id === "semblanza") ?? -1;
  const timeline = page?.sections.flatMap((section) => section.blocks as AnyBlock[]).find((block) => block.type === "timeline");
  if (!page || summaryAt < 0 || timeline?.type !== "timeline") notFound();
  const items = timeline.items;
  const parts = partsOf(page.sections[summaryAt].blocks as AnyBlock[]);
  const totals = figures(items);
  const facts: [number, string][] = [
    [totals.years, "años de trayectoria"],
    [totals.entries, "exposiciones y proyectos"],
    [totals.solo, "exposiciones individuales"],
    [totals.countries, "países"],
  ];
  const milestones = items.filter((item) => tierOf(item) === "hito");
  const base = `pages/${SOURCE}#sections.${summaryAt}.blocks`;
  const part = ({ start, blocks }: Part) => (
    <section key={start} className={s.part}>
      {blocks.map((block, i) => (
        <BlockView key={block.id ?? i} block={block} base={base} index={start + i} />
      ))}
    </section>
  );
  const row = (item: TimelineItem, i: number, withYear: boolean) => (
    <li key={i} className={s.row}>
      <span className={s.year}>{withYear ? item.year : ""}</span>
      <span>
        <b className={s.name}>{item.title}</b>
        {metaOf(item) && <span className={s.meta}> ({metaOf(item)})</span>}
        {item.detail && <span className={s.detail}>. {item.detail}</span>}
      </span>
    </li>
  );
  return (
    // data-fx="off": los títulos de un documento no entran al juego del fuego (y así se imprimen)
    <article className={s.sheet} data-fx="off" data-print="document">
      <header className={s.head}>
        <p className={s.kicker}>Currículum · al {signedOn(page.updatedAt)}</p>
        <h1 className={s.title}>{site.siteName}</h1>
        <p className={s.role}>Artista multidisciplinario costarricense. San José, 1969.</p>
        <ul className={s.contact}>
          <li><a href={`mailto:${site.email}`}>{site.email}</a></li>
          {site.whatsapp && <li><a href={whatsappLink(site.whatsapp)}>WhatsApp {site.whatsapp}</a></li>}
          <li><a href={SITE}>{SITE.replace(/^https?:\/\//, "")}</a></li>
          {site.address && <li>Taller del Artista: {site.address}</li>}
        </ul>
        <div className={s.actions}>
          <PrintButton className={s.print}>Guardar en PDF o imprimir</PrintButton>
          <Link href="/trayectoria-and-entrevistas" className={s.back}>Ver la trayectoria completa, con sus enlaces</Link>
        </div>
      </header>

      <dl className={s.figures}>
        {facts.map(([value, label]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      {parts.slice(0, OPENING_PARTS).map(part)}

      {milestones.length > 0 && (
        <section className={s.part}>
          <h2 className={s.h2}>Hitos</h2>
          <ol className={s.list}>{milestones.map((item, i) => row(item, i, true))}</ol>
        </section>
      )}

      <section className={s.part}>
        <h2 className={s.h2}>Exposiciones y proyectos</h2>
        <ol className={s.list}>{items.map((item, i) => row(item, i, i === 0 || items[i - 1].year !== item.year))}</ol>
      </section>

      {parts.slice(OPENING_PARTS).map(part)}

      <footer className={s.foot}>Este currículum se arma con los datos del sitio y se actualiza con él: {SITE.replace(/^https?:\/\//, "")}/curriculum</footer>
    </article>
  );
}
