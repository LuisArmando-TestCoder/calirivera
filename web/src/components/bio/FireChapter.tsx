import { EditableText } from "@/components/cms/editable";
import { ArtImage } from "@/components/media/ArtImage";
import { NarrationSlot } from "@/components/narration/NarrationSlot";
import type { Section } from "@/lib/content/types";
import { Flames } from "./Flames";
import { Phoenix } from "./Phoenix";
import { PHOENIX_ART } from "./phoenix-art";
import s from "./FireChapter.module.scss";

/**
 * Clímax de la biografía: 8 de noviembre de 2017.
 *
 * El escenario (fotos, fuego, fecha, fénix) queda fijo y el texto corre por encima con el scroll de la página:
 * ningún párrafo puede quedar cortado, mida lo que mida y lo edite quien lo edite. Cada párrafo es un «tiempo»
 * con su pantalla, y el escenario lee --beat (MotionRoot, [data-beats]): qué tiempo pasa por el centro.
 *   0        la fecha, sola
 *   1        el incendio: su foto, llamas altas, el fondo en brasa
 *   2 … n-1  lo que quedó: su foto, solo brasas
 *   n        el último párrafo: el fondo vuelve a ceniza y el Ave Fénix empieza a nacer, a un lado del texto
 *   n + 1    el fénix, solo: al centro, entero, ardiendo
 * Sin JS o con movimiento reducido es una sección normal, de corrido, que termina con el ave quieta.
 */
export function FireChapter({ section, base }: { section: Section; base: string }) {
  const blocksBase = `${base}.blocks`;
  const indexed = section.blocks.map((block, index) => ({ block, index }));
  const paragraphs = indexed.flatMap(({ block, index }) => (block.type === "paragraph" ? [{ block, index }] : []));
  const photos = indexed.flatMap(({ block, index }) => (block.type === "image" ? [{ block, index }] : []));
  const heading = indexed.flatMap(({ block, index }) => (block.type === "heading" ? [{ block, index }] : [])).at(0);
  const title = heading?.block.text ?? "De las cenizas";
  const [opening, ...following] = paragraphs;
  const paragraph = ({ block, index }: (typeof paragraphs)[number]) => (
    <EditableText path={`${blocksBase}.${index}.text`} value={block.text} as="p" multiline className={s.p} />
  );
  const embers = Array.from({ length: 22 }, (_, i) => i);
  return (
    <section
      className={s.chapter}
      id={section.id}
      data-beats
      aria-label={title}
      style={{ "--beats": Math.max(1, paragraphs.length) } as React.CSSProperties}
    >
      <NarrationSlot beat="08" />
      <div className={s.stage} aria-hidden>
        <div className={s.backdrop}>
          {photos.map(({ block, index }, k) => (
            <div key={index} className={s.photo} style={{ "--k": k } as React.CSSProperties}>
              <ArtImage image={block.image} path={`${blocksBase}.${index}.image`} fit="cover" frame={false} sizes="100vw" />
            </div>
          ))}
        </div>
        <Flames className={s.flames} />
        <div className={s.embers}>
          {embers.map((i) => (
            <i key={i} style={{ "--e": i, "--sz": i % 4, "--dur": i % 5, "--dx": (i % 3) - 1 } as React.CSSProperties} />
          ))}
        </div>
        <div className={s.phoenix}>
          <Phoenix className={s.alive} />
          {/* la misma ave, quieta: lo que se ve sin WebGL, con movimiento reducido o sin JS */}
          {/* eslint-disable-next-line @next/next/no-img-element -- ya viene en sus dos tamaños; el lienzo usa los mismos archivos */}
          <img
            className={s.bird}
            src={PHOENIX_ART[0].src}
            srcSet={PHOENIX_ART.map((art) => `${art.src} ${art.width}w`).join(", ")}
            sizes="(min-width: 60em) 98svh, 112vw"
            width={PHOENIX_ART[0].width}
            height={PHOENIX_ART[0].width}
            alt=""
            loading="lazy"
            decoding="async"
          />
        </div>
        <div className={s.date}>
          <span>8 · XI</span>
          <span>2017</span>
        </div>
      </div>
      <div className={s.text}>
        <span className={s.alone} data-beat aria-hidden />
        <div className={s.beat} data-beat>
          {heading ? <EditableText path={`${blocksBase}.${heading.index}.text`} value={title} as="h2" className={s.title} /> : <h2 className={s.title}>{title}</h2>}
          {opening && paragraph(opening)}
        </div>
        {following.map((item) => (
          <div key={item.index} className={s.beat} data-beat>
            {paragraph(item)}
          </div>
        ))}
        <span className={s.alone} data-beat aria-hidden />
      </div>
    </section>
  );
}
