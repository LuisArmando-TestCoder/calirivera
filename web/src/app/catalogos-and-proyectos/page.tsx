import type { Metadata } from "next";
import Link from "next/link";
import { Book, Shelf } from "@/components/books/Book";
import { EditableText } from "@/components/cms/editable";
import { SectionRenderer } from "@/components/layout-engine/SectionRenderer";
import { NarrationSlot } from "@/components/narration/NarrationSlot";
import { spineOf } from "@/lib/books/spine";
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
      <section aria-labelledby="cat-biblioteca">
        <h2 id="cat-biblioteca" className="visually-hidden">Catálogos digitales</h2>
        <Shelf list={{ path: "catalogs", itemType: "catalog" }}>
          {catalogs.map((c, i) => {
            const author = c.author || site.siteName;
            const field = (name: string) => `catalogs/${c.id}#${name}`;
            return (
              <Book
                key={c.id}
                href={c.fileUrl}
                pdfTitle={c.title}
                spine={spineOf(c.id, i, c.title)}
                title={c.title}
                year={c.year ? String(c.year) : undefined}
                author={author}
                imprint={c.publisher}
                note={c.year ? String(c.year) : undefined}
                label={`, de ${author}${c.publisher ? `, ${c.publisher}` : ""}: leer el catálogo${c.summary ? ` (${c.summary})` : ""}`}
                edit={{ title: field("title"), year: field("year"), author: field("author"), imprint: field("publisher") }}
              />
            );
          })}
        </Shelf>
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
