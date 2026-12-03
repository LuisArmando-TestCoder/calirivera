import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditableText } from "@/components/cms/editable";
import { BlockView } from "@/components/layout-engine/Blocks";
import { Videoteca } from "@/components/videoteca/Videoteca";
import { getPage } from "@/lib/content/repo";
import type { AnyBlock } from "@/lib/content/types";
import { afterTheVideos, libraryOf } from "@/lib/video/library";
import s from "./videoteca.module.scss";

const PAGE = "videoteca";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage(PAGE);
  return { title: page?.seo?.title ?? page?.title ?? "Videoteca", description: page?.seo?.description ?? page?.description };
}

/** La Videoteca del Taller: primero la sala (pantalla y programa); después, lo demás que tenga la página. */
export default async function VideotecaPage() {
  const page = await getPage(PAGE);
  const library = page && libraryOf(page);
  if (!page || !library) notFound();
  const path = `pages/${page.id}`;
  return (
    <>
      <Videoteca title={page.title} lead={page.description} titlePath={`${path}#title`} leadPath={`${path}#description`} library={library} />
      {afterTheVideos(page).map(({ section, index }) => (
        <section key={section.id} id={section.id} className={s.section}>
          {section.title && <EditableText path={`${path}#sections.${index}.title`} value={section.title} as="h2" className={s.h2} />}
          <div className={s.flow}>
            {(section.blocks as AnyBlock[]).map((block, k) => (
              <BlockView key={block.id ?? k} block={block} base={`${path}#sections.${index}.blocks`} index={k} marks />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
