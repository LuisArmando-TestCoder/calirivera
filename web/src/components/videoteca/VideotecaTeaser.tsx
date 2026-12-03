import Link from "next/link";
import { EditableText } from "@/components/cms/editable";
import type { Library } from "@/lib/video/library";
import s from "./teaser.module.scss";

/** Cuántos videos se asoman en el adelanto. */
const PEEK = 3;

/**
 * La Videoteca vista desde el Taller: el nombre, de qué se trata, tres carátulas y la puerta a la sala.
 * Los textos son los mismos de la página de la Videoteca (se editan desde cualquiera de los dos lugares).
 */
export function VideotecaTeaser({ title, lead, library }: { title: string; lead?: string; library: Library }) {
  const withPoster = library.entries.flatMap(({ video }) => (video?.thumb ? [video] : [])).slice(0, PEEK);
  const total = library.videos.length;
  return (
    <section className={s.teaser} aria-label="Videoteca" data-cloth="ink" data-weave="floral">
      <div className={s.text}>
        <EditableText path="pages/videoteca#title" value={title} as="h2" className={s.title} />
        {lead && <EditableText path="pages/videoteca#description" value={lead} as="p" multiline className={s.lead} />}
        <Link href="/videoteca" className={s.door}>
          Entrar a la Videoteca <span className={s.doorCount}>{total} videos</span> <span aria-hidden>→</span>
        </Link>
      </div>
      <ul className={s.peek}>
        {withPoster.map((video) => (
          <li key={video.id}>
            <Link href={`/videoteca#${encodeURIComponent(video.id)}`} className={s.card}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={video.thumb} alt="" width={320} height={180} loading="lazy" decoding="async" />
              <span className={s.cardTitle}>{video.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
