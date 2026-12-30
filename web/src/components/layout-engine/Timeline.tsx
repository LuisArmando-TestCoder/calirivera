import Link from "next/link";
import { EditableHidden, EditableList, EditableText } from "@/components/cms/editable";
import type { TimelineItem } from "@/lib/content/types";
import { anchorOf, linkLabel, metaOf, tierOf, yearOf } from "@/lib/trayectoria/timeline";
import s from "./Timeline.module.scss";

/**
 * Una trayectoria, año por año, en tres pesos: los hitos van grandes, con su hilo dorado al costado; lo demás,
 * como un renglón de registro; y las menciones, en una sola línea.
 * Cada renglón es un hijo directo de la lista (contrato del CMS); el año se muestra solo en el primero de cada
 * año, que además es a donde se salta desde el estante.
 */
export function Timeline({ items, path }: { items: TimelineItem[]; path: string }) {
  return (
    <EditableList path={`${path}.items`} itemType="timeline" className={s.timeline}>
      {items.map((item, i) => {
        const first = i === 0 || items[i - 1].year !== item.year;
        const year = yearOf(item);
        const tier = tierOf(item);
        const meta = metaOf(item);
        // en una mención todo va de corrido: el nombre, después el tipo y el dato
        const inline = tier === "mencion";
        const field = (name: keyof TimelineItem) => `${path}.items.${i}.${name}`;
        return (
          <div key={i} id={first && year !== null ? anchorOf(year) : undefined} className={`${s.item} ${first ? s.first : ""}`} data-tier={tier}>
            <EditableText path={field("year")} value={item.year} as="p" className={`${s.year} ${first ? "" : s.repeat}`} />
            <div className={s.body}>
              {meta && !inline && <p className={s.meta}>{meta}</p>}
              <EditableText path={field("title")} value={item.title} as="p" className={s.title} fit={tier === "hito"} />
              {meta && inline && <span className={s.meta}>{meta}</span>}
              {item.detail && <EditableText path={field("detail")} value={item.detail} as="p" className={s.detail} />}
              {item.href && <Link href={item.href} className={s.more}>{linkLabel(item.href)} <span aria-hidden>→</span></Link>}
              <EditableHidden path={field("href")} value={item.href ?? ""} label="Enlace (a su colección, proyecto, entrada o crítica en el sitio)" />
              <EditableHidden path={field("tier")} value={item.tier ?? ""} label="Peso (hito, mención o vacío)" />
              <EditableHidden path={field("kind")} value={item.kind ?? ""} label="Tipo (individual o colectiva)" />
              <EditableHidden path={field("country")} value={item.country ?? ""} label="País (solo si fue fuera de Costa Rica)" />
            </div>
          </div>
        );
      })}
    </EditableList>
  );
}
