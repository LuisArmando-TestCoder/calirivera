import type { Metadata } from "next";
import Link from "next/link";
import { Book, Shelf, ShelfGap } from "@/components/books/Book";
import { BlockView } from "@/components/layout-engine/Blocks";
import { NarrationSlot } from "@/components/narration/NarrationSlot";
import { isPdfHref } from "@/components/pdf/pdf-core";
import { spineOf } from "@/lib/books/spine";
import { getPage, getSettings } from "@/lib/content/repo";
import type { AnyBlock } from "@/lib/content/types";
import { anchorOf, countLabel, figures, thicknessOf, volumes, yearOf } from "@/lib/trayectoria/timeline";
import s from "./trayectoria.module.scss";

export async function generateMetadata(): Promise<Metadata> {
  const p = await getPage("trayectoria-and-entrevistas");
  return { title: "Trayectoria y entrevistas", description: p?.description };
}

type BlockOf<T extends AnyBlock["type"]> = Extract<AnyBlock, { type: T }>;
const blockOf = <T extends AnyBlock["type"]>(blocks: AnyBlock[] | undefined, type: T) =>
  blocks?.find((block): block is BlockOf<T> => block.type === type);

/**
 * Trayectoria: un libro de registro. Arriba, las cifras y un estante con un libro por año (más grueso cuantas
 * más exposiciones tuvo; al final, el currículum para descargar). Debajo, a la izquierda, la línea de tiempo en
 * tres pesos (hitos, exposiciones, menciones); a la derecha, en columna estrecha, las entrevistas.
 * Las cifras y el estante salen de la misma lista: no hay nada que mantener a mano.
 * La crítica y la prensa tienen su propia página (/puntos-de-vista), anunciada al final.
 */
export default async function Trayectoria() {
  const [page, site] = await Promise.all([getPage("trayectoria-and-entrevistas"), getSettings()]);
  const sec = (id: string) => {
    const i = page?.sections.findIndex((x) => x.id === id) ?? -1;
    return i >= 0 && page
      ? { s: { ...page.sections[i], blocks: page.sections[i].blocks as AnyBlock[] }, base: `pages/trayectoria-and-entrevistas#sections.${i}.blocks` }
      : null;
  };
  const expo = sec("exposiciones");
  // el currículum resumido (perfil, formación, gestión cultural), como texto y no solo como descarga
  const cvI = page?.sections.findIndex((x) => x.id === "semblanza") ?? -1;
  const cv = page && cvI >= 0 ? { s: page.sections[cvI], i: cvI } : null;
  const downloads = sec("curriculum");
  const interviews = sec("entrevistas");
  const items = blockOf(expo?.s.blocks, "timeline")?.items ?? [];
  const years = items.map(yearOf).filter((year): year is number => year !== null);
  // el tramo «de … a …» no depende del orden en que estén las exposiciones
  const [from, to] = [Math.min(...years), Math.max(...years)];
  const totals = figures(items);
  const facts: [number, string][] = [
    [totals.years, "años de trayectoria"],
    [totals.entries, "exposiciones y proyectos"],
    [totals.solo, "exposiciones individuales"],
    [totals.countries, "países"],
  ];
  const shelf = volumes(items);
  const documents = blockOf(downloads?.s.blocks, "links")?.items ?? [];
  return (
    <>
      <header className={s.hero}>
        <NarrationSlot beat="09" />
        <h1 className={s.title}>Trayectoria</h1>
        {years.length > 0 && (
          <p className={s.span} aria-label={`De ${from} a ${to}`}>
            <span>{from}</span><span aria-hidden className={s.dash} /><span>{to}</span>
          </p>
        )}
        {items.length > 0 && (
          <dl className={s.figures}>
            {facts.map(([value, label]) => (
              <div key={label} className={s.figure}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </header>
      {shelf.length > 0 && (
        <nav className={s.years} aria-labelledby="tray-anios">
          <h2 id="tray-anios" className="visually-hidden">La trayectoria, año por año</h2>
          <Shelf className={s.case}>
            {shelf.map((volume, i) => (
              <Book
                key={volume.year}
                href={`#${anchorOf(volume.year)}`}
                spine={spineOf(`trayectoria-${volume.year}`, i, String(volume.year), thicknessOf(volume.count))}
                title={String(volume.year)}
                author={site.siteName}
                imprint={volume.lead}
                note={volume.count > 1 ? `y ${volume.count - 1} más` : undefined}
                label={`: ${countLabel(volume.count)}. Ir a ese año`}
              />
            ))}
            {documents.length > 0 && <ShelfGap />}
            {documents.map((link, i) => (
              <Book
                key={link.href}
                href={link.href}
                external={!link.href.startsWith("/") || link.kind === "doc"}
                pdfTitle={isPdfHref(link.href) ? link.label : undefined}
                spine={spineOf(link.href, shelf.length + i, link.label)}
                title={link.label}
                author={site.siteName}
                imprint={link.note}
                label={link.href.startsWith("/files/") ? ": descargar" : ": leer"}
              />
            ))}
          </Shelf>
          <p className={s.legend}>Cada libro es un año: cuanto más grueso, más exposiciones. Al final del estante, el currículum.</p>
        </nav>
      )}
      <div className={s.grid}>
        {expo && (
          <section className={s.main} aria-labelledby="tray-expo">
            <h2 id="tray-expo" className={s.h2}>{expo.s.title ?? "Exposiciones"}</h2>
            {expo.s.blocks.map((b, i) => (
              <BlockView key={b.id ?? i} block={b} base={expo.base} index={i} />
            ))}
          </section>
        )}
        <aside className={s.side}>
          {/* Los documentos del currículum son los últimos libros del estante; acá se editan (nombre, nota y archivo). */}
          {downloads && (
            <div className="cms-only" data-cms-label="Currículum para descargar (los últimos libros del estante)">
              {downloads.s.blocks.map((b, i) => <BlockView key={b.id ?? i} block={b} base={downloads.base} index={i} />)}
            </div>
          )}
          {interviews && (
            <section className={s.sideBlock}>
              {interviews.s.blocks.map((b, i) => <BlockView key={b.id ?? i} block={b} base={interviews.base} index={i} />)}
            </section>
          )}
        </aside>
      </div>
      {cv && (
        <section className={s.cv} id="curriculum" aria-labelledby="tray-cv">
          <h2 id="tray-cv" className={s.h2}>{cv.s.title ?? "Currículum"}</h2>
          <div className={s.cvBody}>
            {(cv.s.blocks as AnyBlock[]).map((b, i) => (
              <div key={b.id ?? i} className={b.type === "heading" ? s.cvHead : s.cvText}>
                <BlockView block={b} base={`pages/trayectoria-and-entrevistas#sections.${cv.i}.blocks`} index={i} />
              </div>
            ))}
          </div>
        </section>
      )}
      <Link href="/puntos-de-vista" className={s.pv} data-cloth="ink">
        <span className={s.pvKicker}>Crítica y prensa, 1995–2011</span>
        <span className={s.pvTitle}>Puntos de vista</span>
        <span className={s.pvGo} aria-hidden>→</span>
      </Link>
    </>
  );
}
