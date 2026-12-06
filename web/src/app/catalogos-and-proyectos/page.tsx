import type { Metadata } from "next";
import Link from "next/link";
import { EditableHidden, EditableList, EditableText } from "@/components/cms/editable";
import { SectionRenderer } from "@/components/layout-engine/SectionRenderer";
import { NarrationSlot } from "@/components/narration/NarrationSlot";
import { spineOf, WOOD_GRAIN } from "@/lib/books/spine";
import { getPage, getSettings, listCatalogs } from "@/lib/content/repo";
import s from "./catalogos.module.scss";

export async function generateMetadata(): Promise<Metadata> {
  const p = await getPage("catalogos-and-proyectos");
  return { title: "Catálogos y proyectos", description: p?.description };
}

export default async function Catalogos() {
  const [page, all, site] = await Promise.all([getPage("catalogos-and-proyectos"), listCatalogs(), getSettings()]);
  const catalogs = all.filter((c) => c.kind === "catalog");
  const projects = all.filter((c) => c.kind !== "catalog");
  const intro = page?.sections.find((x) => x.id === "intro");
  const resena = page?.sections.findIndex((x) => x.id === "resena") ?? -1;
  return (
    <>
      <header className={s.hero}>
        <h1 className={s.title}>Catálogos<br />y proyectos</h1>
        {intro?.blocks.map((b) => (b.type === "paragraph" ? <p key={b.id} className={s.lead}>{b.text}</p> : null))}
      </header>

      {/* Biblioteca: cada catálogo es un lomo; al tocarlo se abre el PDF */}
      <section className={s.shelfSection} aria-labelledby="cat-biblioteca">
        <h2 id="cat-biblioteca" className="visually-hidden">Catálogos digitales</h2>
        <EditableList path="catalogs" itemType="catalog" className={s.shelf}>
          {catalogs.map((c, i) => {
            const spine = spineOf(c.id, i, c.title);
            const author = c.author || site.siteName;
            return (
              <a
                key={c.id}
                href={c.fileUrl}
                data-pdf-title={c.title}
                className={s.spine}
                data-cover={spine.cover}
                data-sfx-over="pull"
                data-sfx-out="shelve"
                data-sfx-rate={spine.pitch}
                style={{ "--h": spine.height, "--thick": spine.thickness, "--texture": spine.texture } as React.CSSProperties}
              >
                {/* el libro entero: el lomo (lo único que se ve en el estante), la tapa y el canto de las hojas */}
                <span className={s.volume}>
                  <span className={s.book}>
                    <span className={s.fillet} aria-hidden />
                    <EditableText path={`catalogs/${c.id}#title`} value={c.title} className={s.spineTitle} />
                    <span className={s.fillet} aria-hidden />
                    {c.year && <EditableText path={`catalogs/${c.id}#year`} value={String(c.year)} className={s.spineYear} />}
                  </span>
                  {/* La tapa: lo que se ve al sacar el libro. El título y el año se editan en el lomo; acá, el autor y la editorial. */}
                  <span className={s.cover} data-layout={spine.layout} aria-hidden>
                    <span className={s.coverHead}>
                      <EditableText path={`catalogs/${c.id}#author`} value={author} className={s.coverAuthor} />
                      <span className={s.coverTitle}>{c.title}</span>
                    </span>
                    <span className={s.coverFoot}>
                      {c.publisher ? (
                        <EditableText path={`catalogs/${c.id}#publisher`} value={c.publisher} className={s.coverImprint} />
                      ) : (
                        <EditableHidden path={`catalogs/${c.id}#publisher`} value="" label="Editorial" />
                      )}
                      {c.year && <span className={s.coverYear}>{String(c.year)}</span>}
                    </span>
                  </span>
                  <span className={s.pages} aria-hidden />
                </span>
                <span className="visually-hidden">, de {author}{c.publisher ? `, ${c.publisher}` : ""}: leer el catálogo{c.summary ? ` (${c.summary})` : ""}</span>
              </a>
            );
          })}
        </EditableList>
        <div className={s.board} style={{ "--grain": WOOD_GRAIN } as React.CSSProperties} aria-hidden />
      </section>

      {projects.length > 0 && (
        <section className={s.projects} aria-labelledby="cat-proyectos">
          <NarrationSlot beat="18" />
          <h2 id="cat-proyectos" className={s.h2}>Archivo de proyectos</h2>
          <ul className={s.projectList}>
            {projects.map((p) => (
              <li key={p.id}>
                <Link href={`/catalogos-and-proyectos/${p.slug}`} className={s.project}>
                  <span className={s.projectYear}>{p.year ? String(p.year) : ""}</span>
                  <EditableText path={`catalogs/${p.id}#title`} value={p.title} className={s.projectTitle} />
                  {p.summary && <span className={s.projectSummary}>{p.summary}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {resena >= 0 && page && (
        <SectionRenderer section={page.sections[resena]} base={`pages/catalogos-and-proyectos#sections.${resena}`} />
      )}
    </>
  );
}
