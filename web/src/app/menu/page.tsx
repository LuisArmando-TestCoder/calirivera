import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditableText } from "@/components/cms/editable";
import { BlockView } from "@/components/layout-engine/Blocks";
import { Carta } from "@/components/menu/Carta";
import { RESERVE_MESSAGE, whatsappLink } from "@/lib/contact";
import { getPage, getSettings } from "@/lib/content/repo";
import type { AnyBlock } from "@/lib/content/types";
import { afterTheMenu, categoriesOf, reviewsLink } from "@/lib/menu/carta";
import s from "./menu.module.scss";

const PAGE = "menu";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage(PAGE);
  return { title: page?.seo?.title ?? page?.title ?? "Menú", description: page?.seo?.description ?? page?.description };
}

/** La carta del Taller del Artista: primero la rueda de platos, después lo demás de la página. */
export default async function Menu() {
  const [page, settings] = await Promise.all([getPage(PAGE), getSettings()]);
  if (!page) notFound();
  const path = `pages/${page.id}`;
  const rest = afterTheMenu(page);
  return (
    <>
      <Carta
        title={page.title}
        lead={page.description}
        titlePath={`${path}#title`}
        leadPath={`${path}#description`}
        categories={categoriesOf(page)}
        reviews={reviewsLink(page)}
        reserve={settings.whatsapp ? whatsappLink(settings.whatsapp, RESERVE_MESSAGE) : undefined}
        after={rest[0]?.section.id}
      />
      {rest.map(({ section, index }) => (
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
