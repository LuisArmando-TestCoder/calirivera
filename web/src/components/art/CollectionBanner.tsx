import Link from "next/link";
import { EditableText } from "@/components/cms/editable";
import { ArtImage } from "@/components/media/ArtImage";
import { ratioOf } from "@/components/media/ratio";
import type { Collection } from "@/lib/content/types";
import { clothFor } from "@/lib/motion/cloth";
import s from "./CollectionBanner.module.scss";

/**
 * Una colección como estandarte: imagen arriba, nombre en la tela, periodo en la cola.
 * La obra se ve ENTERA: el recuadro toma su proporción (con tope), así cada estandarte cuelga con su propio largo.
 */
export function CollectionBanner({ c, index, priority = false }: { c: Collection; index: number; priority?: boolean }) {
  // el color de la tela sigue el orden: dorado oscuro, vino, oro, blanco
  const tones = ["tinta", "vino", "ocre", "hilo"] as const;
  const tone = tones[index % tones.length];
  return (
    <Link href={`/colecciones/${c.slug}`} className={`${s.banner} ${s[tone]}`} style={{ "--drop": (index % 3) } as React.CSSProperties}>
      <span className={s.cloth} data-cloth={clothFor(tone)} data-weave="floral">
        {c.cover && (
          <span className={s.media} style={{ "--ratio": ratioOf(c.cover) } as React.CSSProperties}>
            <ArtImage image={c.cover} path={`collections/${c.id}#cover`} sizes="(min-width: 60em) 22vw, 70vw" frame={false} priority={priority} />
          </span>
        )}
        <EditableText path={`collections/${c.id}#title`} value={c.title} className={s.title} />
        {c.period && <span className={s.period}>{c.period}</span>}
      </span>
    </Link>
  );
}
