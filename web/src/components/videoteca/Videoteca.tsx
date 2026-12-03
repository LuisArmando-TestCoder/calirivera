import { EditableHidden, EditableList, EditableText } from "@/components/cms/editable";
import { BlockView } from "@/components/layout-engine/Blocks";
import { type Library, twoDigits } from "@/lib/video/library";
import { PLATFORM_LABEL } from "@/lib/video/source";
import { VideoRoom } from "./VideoRoom";
import s from "./videoteca.module.scss";

/**
 * La Videoteca: una sala de proyección. Arriba el nombre; después la pantalla (VideoRoom la mantiene a la
 * vista) y el programa, la lista numerada de todos los videos.
 *
 * El servidor entrega la lista como enlaces comunes a cada video en su plataforma: sin JavaScript se puede
 * ver todo igual. Cada renglón es un bloque de la página, así que desde el editor se agregan, se ordenan, se
 * borran y se les cambia el título, la nota, el enlace y la carátula en el lugar.
 */
export function Videoteca({ title, lead, titlePath, leadPath, library }: { title: string; lead?: string; titlePath: string; leadPath: string; library: Library }) {
  const total = library.videos.length;
  return (
    <div className={s.room} data-cloth="ink" data-weave="floral">
      <header className={s.head}>
        <p className={s.kicker}>
          Taller del Artista · {total} {total === 1 ? "video" : "videos"}
        </p>
        <EditableText path={titlePath} value={title} as="h1" className={s.title} />
        {lead && <EditableText path={leadPath} value={lead} as="p" multiline className={s.lead} />}
      </header>

      <VideoRoom videos={library.videos}>
        <h2 className={s.programmeTitle}>Programa</h2>
        <EditableList path={library.path} itemType="block" className={s.list}>
          {library.entries.map(({ block, index, video }) =>
            video ? (
              <article key={block.id} className={s.row} data-video={video.id}>
                <a className={s.rowLink} href={video.watch} target="_blank" rel="noopener">
                  {/* con el editor abierto, tocar la carátula permite subir otra */}
                  <span className={s.thumb} data-cms-path={`${library.path}.${index}.cover`} data-cms-kind="image">
                    {video.thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={video.thumb} alt="" width={320} height={180} loading="lazy" decoding="async" />
                    ) : (
                      <span className={s.thumbBlank} aria-hidden />
                    )}
                    <svg className={s.thumbPlay} viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d="M8.5 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
                  </span>
                  <span className={s.rowNo}>{twoDigits(video.number)}</span>
                  <span className={s.rowText}>
                    <EditableText path={`${library.path}.${index}.title`} value={block.type === "video" ? (block.title ?? "") : ""} className={s.rowTitle} />
                    <span className={s.rowMeta}>
                      {PLATFORM_LABEL[video.platform]}
                      <EditableText path={`${library.path}.${index}.note`} value={video.note ?? ""} className={s.rowNote} />
                    </span>
                  </span>
                </a>
                {block.type === "video" && <EditableHidden path={`${library.path}.${index}.url`} value={block.url} label="Enlace del video" />}
              </article>
            ) : (
              // cualquier otro bloque que se agregue a la lista (un texto, una foto) va entre los videos, tal cual
              <div key={block.id ?? index} className={s.aside}>
                <BlockView block={block} base={library.path} index={index} />
              </div>
            ),
          )}
        </EditableList>
      </VideoRoom>
    </div>
  );
}
