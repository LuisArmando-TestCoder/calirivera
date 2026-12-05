import Link from "next/link";
import { EditableHidden, EditableList, EditableText } from "@/components/cms/editable";
import { ArtImage } from "@/components/media/ArtImage";
import type { AnyBlock as Block, ImageAsset, LinkItem, MenuItem, TimelineItem } from "@/lib/content/types";
import { LiteVideo } from "./LiteVideo";
import s from "./Blocks.module.scss";

type Ctx = { base: string; index: number; sizes?: string; reveal?: boolean; marks?: boolean };

/** Un bloque de contenido. `base` = ruta CMS de la lista de bloques, p. ej. "pages/biografia#sections.2.blocks". */
export function BlockView({ block, base, index, sizes, reveal = true, marks = false }: { block: Block } & Ctx) {
  const p = `${base}.${index}`;
  switch (block.type) {
    case "heading": {
      const level = [2, 3, 4].includes(block.level) ? block.level : 2; // contenido migrado sin nivel: nunca una etiqueta inválida
      const Tag = (`h${level}`) as "h2" | "h3" | "h4";
      return (
        <EditableText
          path={`${p}.text`}
          value={block.text}
          as={Tag}
          className={`${s.heading} ${s[`h${level}`] ?? ""}`}
        />
      );
    }
    case "paragraph":
      return (
        <div data-reveal={reveal && block.lead ? "lines" : undefined}>
          <EditableText path={`${p}.text`} value={block.text} as="p" multiline marks={marks} className={block.lead ? s.lead : s.p} />
        </div>
      );
    case "quote":
      return (
        <figure className={s.quote}>
          <EditableText path={`${p}.text`} value={block.text} as="blockquote" multiline marks={marks} className={s.quoteText} />
          {block.cite && (
            <figcaption className={s.cite}>
              {block.href ? <a href={block.href}>{block.cite}</a> : <EditableText path={`${p}.cite`} value={block.cite} />}
            </figcaption>
          )}
        </figure>
      );
    case "poem":
      return (
        <figure className={s.poem}>
          {block.title && <EditableText path={`${p}.title`} value={block.title} as="h3" className={s.poemTitle} />}
          <div className={s.poemLines} data-reveal={reveal ? "lines" : undefined}>
            {block.lines.map((l, i) => (
              <EditableText key={i} path={`${p}.lines.${i}`} value={l} as="p" className={s.poemLine} />
            ))}
          </div>
          {block.author && <figcaption className={s.cite}>{block.author}</figcaption>}
        </figure>
      );
    case "image":
      return (
        <div className={s.image}>
          <ArtImage image={block.image} path={`${p}.image`} sizes={sizes} />
          {block.caption && <EditableText path={`${p}.caption`} value={block.caption} as="p" className={s.caption} />}
        </div>
      );
    case "gallery":
      return (
        <>
          <EditableList path={`${p}.images`} itemType="image" className={`${s.gallery} ${hangsTogether(block.images) ? s.hanging : ""}`}>
            {block.images.map((im, i) => (
              <ArtImage key={im.src + i} image={im} path={`${p}.images.${i}`} sizes="(min-width: 60em) 33vw, 50vw" />
            ))}
          </EditableList>
          {block.caption && <EditableText path={`${p}.caption`} value={block.caption} as="p" className={s.caption} />}
        </>
      );
    case "links":
      return <Links items={block.items} title={block.title} path={p} />;
    case "video":
      return <LiteVideo url={block.url} title={block.title} poster={block.poster} path={p} />;
    case "audio":
      return (
        <figure className={s.audio}>
          {block.title && <figcaption className={s.cite}>{block.title}</figcaption>}
          <audio controls preload="none" src={block.src} />
        </figure>
      );
    case "timeline":
      return <Timeline items={block.items} path={p} />;
    case "menu":
      return <Menu items={block.items} note={block.note} path={p} />;
  }
}

/** Pocas piezas muy verticales (estandartes, banderas): se cuelgan una al lado de la otra, como en la sala. */
function hangsTogether(images: ImageAsset[]): boolean {
  return images.length >= 2 && images.length <= 4 && images.every((im) => (im.width ?? 1) / (im.height ?? 1) < 0.5);
}

export function Links({ items, title, path }: { items: LinkItem[]; title?: string; path: string }) {
  return (
    <nav className={s.links} aria-label={title}>
      {title && <EditableText path={`${path}.title`} value={title} as="h3" className={s.linksTitle} />}
      <EditableList path={`${path}.items`} itemType="link" className={s.linkList}>
        {items.map((it, i) => {
          const ext = it.kind !== "internal" && it.kind !== "pdf" && !/\.pdf($|[?#])/i.test(it.href);
          const item = `${path}.items.${i}`;
          const inner = (
            <>
              <EditableText path={`${item}.label`} value={it.label} className={s.linkLabel} />
              {it.note && <EditableText path={`${item}.note`} value={it.note} className={s.linkNote} />}
              <EditableHidden path={`${item}.href`} value={it.href} label="Enlace" />
            </>
          );
          return it.kind === "internal" ? (
            <Link key={i} href={it.href} className={s.link}>{inner}</Link>
          ) : (
            <a key={i} href={it.href} className={s.link} {...(ext ? { target: "_blank", rel: "noopener" } : {})}>
              {inner}
              {ext && <span className="visually-hidden"> (se abre en otra pestaña)</span>}
            </a>
          );
        })}
      </EditableList>
    </nav>
  );
}

/** Una carta: cada renglón con su nombre, su precio y su descripción; todo se edita en el lugar. */
export function Menu({ items, note, path }: { items: MenuItem[]; note?: string; path: string }) {
  return (
    <div className={s.menu}>
      <ul className={s.menuList}>
        {items.map((it, i) => (
          <li key={i} className={s.menuItem}>
            <EditableText path={`${path}.items.${i}.name`} value={it.name} as="span" className={s.menuName} />
            {/* el precio cierra la descripción, con su misma letra: sin columna de precios */}
            <p className={s.menuText}>
              {it.text && <EditableText path={`${path}.items.${i}.text`} value={it.text} multiline />}
              {it.text && it.price && " "}
              {it.price && <EditableText path={`${path}.items.${i}.price`} value={it.price} />}
            </p>
          </li>
        ))}
      </ul>
      {note && <EditableText path={`${path}.note`} value={note} as="p" multiline className={s.menuNote} />}
    </div>
  );
}

export function Timeline({ items, path }: { items: TimelineItem[]; path: string }) {
  // Cada obra/exposición es un hijo directo de la lista (contrato CMS); el año se muestra
  // solo en la primera entrada de cada año.
  return (
    <EditableList path={`${path}.items`} itemType="timeline" className={s.timeline}>
      {items.map((it, i) => {
        const first = i === 0 || items[i - 1].year !== it.year;
        return (
          <div key={i} className={`${s.tlItem} ${first ? s.tlFirst : ""}`}>
            <EditableText path={`${path}.items.${i}.year`} value={it.year} as="p" className={`${s.tlYearLabel} ${first ? "" : s.tlRepeat}`} />
            <div className={s.tlBody}>
              <EditableText path={`${path}.items.${i}.title`} value={it.title} as="p" className={s.tlTitle} />
              {it.detail && <EditableText path={`${path}.items.${i}.detail`} value={it.detail} as="p" className={s.tlDetail} />}
            </div>
          </div>
        );
      })}
    </EditableList>
  );
}
