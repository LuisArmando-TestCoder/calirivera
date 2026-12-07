import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { articleLd, breadcrumbLd } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EditableText } from "@/components/cms/editable";
import { SectionRenderer } from "@/components/layout-engine/SectionRenderer";
import { chapters } from "@/components/layout-engine/choose";
import { getPost, listSlugs } from "@/lib/content/repo";
import { COLLECTIONS } from "@/lib/content/types";
import { formatMonth, formatYear } from "@/lib/format";
import s from "./post.module.scss";

const EMPTY = "__vacio";

export async function generateStaticParams() {
  const slugs = await listSlugs(COLLECTIONS.posts);
  return (slugs.length ? slugs : [EMPTY]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/bitacora/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = slug === EMPTY ? null : await getPost(slug);
  return { title: p?.title ?? "Bitácora", description: p?.excerpt };
}

async function PostContent({ params }: { params: PageProps<"/bitacora/[slug]">["params"] }) {
  const { slug } = await params;
  const p = slug === EMPTY ? null : await getPost(slug);
  if (!p) notFound();
  const path = `posts/${p.id}`;
  const approx = p.tags?.includes("fecha-aproximada");
  const parts = chapters(p.body);
  return (
    <article className={s.page}>
      <JsonLd data={articleLd(p, `/bitacora/${p.slug}`)} />
      <JsonLd data={breadcrumbLd([{ name: "Bitácora", path: "/bitacora" }, { name: p.title, path: `/bitacora/${p.slug}` }])} />
      <header className={s.hero}>
        <Link href="/bitacora" className={s.back}>Bitácora</Link>
        <time dateTime={p.publishedAt} className={s.date}>{approx ? formatYear(p.publishedAt) : formatMonth(p.publishedAt)}</time>
        <EditableText path={`${path}#title`} value={p.title} as="h1" className={s.title} />
      </header>
      {/* Un registro largo (por meses, por años) se diagrama por capítulos: cada título, cabeza de su sección.
          Todos en columna de lectura: un mes con dos renglones no es una frase para poner en grande. */}
      {parts.map((chapter, i) => (
        <SectionRenderer
          key={chapter.start}
          section={{ id: i === 0 ? "cuerpo" : `cuerpo-${i + 1}`, layout: parts.length > 1 ? "editorial-columns" : "auto", blocks: chapter.blocks }}
          base={`${path}#body`}
          offset={chapter.start}
        />
      ))}
      {p.sourceUrl && (
        <p className={s.source}>
          Rescatado del sitio original de calirivera.com. <a href={p.sourceUrl} target="_blank" rel="noopener">Ver la página archivada</a>.
        </p>
      )}
    </article>
  );
}

/**
 * `params` se lee dentro de <Suspense>: los slugs conocidos se prerenderizan igual
 * (generateStaticParams) y una navegación a un slug nuevo (recién creado en el CMS)
 * muestra el cascarón al instante en vez de bloquear.
 */
export default function Post(props: PageProps<"/bitacora/[slug]">) {
  return (
    <Suspense fallback={<article className={s.page} aria-busy="true" />}>
      <PostContent params={props.params} />
    </Suspense>
  );
}
