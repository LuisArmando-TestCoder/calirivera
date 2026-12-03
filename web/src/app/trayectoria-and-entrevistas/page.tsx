import type { Metadata } from "next";
import Link from "next/link";
import { BlockView } from "@/components/layout-engine/Blocks";
import { NarrationSlot } from "@/components/narration/NarrationSlot";
import { getPage } from "@/lib/content/repo";
import type { AnyBlock } from "@/lib/content/types";
import s from "./trayectoria.module.scss";

export async function generateMetadata(): Promise<Metadata> {
  const p = await getPage("trayectoria-and-entrevistas");
  return { title: "Trayectoria y entrevistas", description: p?.description };
}

/**
 * Trayectoria: un libro de registro. A la izquierda la línea de tiempo de exposiciones
 * (con el año fijo mientras se recorre); a la derecha, en columna estrecha, el currículum,
 * las entrevistas. La crítica y la prensa tienen su propia página (/puntos-de-vista), anunciada al final.
 */
export default async function Trayectoria() {
  const page = await getPage("trayectoria-and-entrevistas");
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
  const side = ["curriculum", "entrevistas"].map(sec).filter(Boolean) as NonNullable<ReturnType<typeof sec>>[];
  const timelineBlock = expo?.s.blocks.findIndex((b) => b.type === "timeline") ?? -1;
  const years = expo && timelineBlock >= 0 && expo.s.blocks[timelineBlock].type === "timeline"
    ? (expo.s.blocks[timelineBlock] as { items: { year: string }[] }).items.flatMap((x) => x.year.match(/\d{4}/g) ?? []).map(Number) : [];
  // el tramo «de … a …» no depende del orden en que estén las exposiciones
  const [from, to] = [Math.min(...years), Math.max(...years)];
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
      </header>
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
          {side.map((x) => (
            <section key={x.s.id} className={s.sideBlock}>
              {x.s.blocks.map((b, i) => <BlockView key={b.id ?? i} block={b} base={x.base} index={i} />)}
            </section>
          ))}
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
      <Link href="/puntos-de-vista" className={s.pv} data-cloth="ink" data-weave="poplin">
        <span className={s.pvKicker}>Crítica y prensa, 1995–2011</span>
        <span className={s.pvTitle}>Puntos de vista</span>
        <span className={s.pvGo} aria-hidden>→</span>
      </Link>
    </>
  );
}
