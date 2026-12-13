import type { CSSProperties, ReactNode } from "react";
import { EditableHidden, EditableList, EditableText } from "@/components/cms/editable";
import { WOOD_GRAIN, type Spine } from "@/lib/books/spine";
import b from "./books.module.scss";

/** Lo que se puede editar de un libro en el lugar: la ruta de cada campo en el contenido. */
type BookField = "title" | "year" | "author" | "imprint";

export interface BookProps {
  /** A dónde lleva: un PDF (se abre en el lector), otra página o un lugar de esta. Un libro sin archivo no lleva a nada. */
  href?: string;
  spine: Spine;
  /** Estampado en el lomo y repetido en la tapa. */
  title: string;
  /** Al pie del lomo. */
  year?: string;
  /** En la tapa: arriba, el autor; al pie, la editorial (o lo que haga de pie de imprenta) y una nota corta. */
  author: string;
  imprint?: string;
  note?: string;
  /** Lo que escucha, después del título, quien no ve el libro. */
  label: string;
  edit?: Partial<Record<BookField, string>>;
  /** El título con que el lector de PDF abre el archivo. */
  pdfTitle?: string;
  /** Un archivo que no se lee en el sitio: se abre en otra pestaña. */
  external?: boolean;
}

/**
 * Un libro de canto en un estante: al pasar el puntero se lo saca, gira y muestra la tapa; suena a tela al salir
 * y golpea al volver (los sonidos los pide el enlace: ver SoundRoot). Todo lo que se ve está en books.module.scss.
 */
export function Book({ href, spine, title, year, author, imprint, note, label, edit = {}, pdfTitle, external = false }: BookProps) {
  const text = (field: BookField, value: string, className: string) =>
    edit[field] ? <EditableText path={edit[field]} value={value} className={className} /> : <span className={className}>{value}</span>;
  return (
    <a
      href={href}
      data-pdf-title={pdfTitle}
      className={b.spine}
      data-cover={spine.cover}
      data-sfx-over="pull"
      data-sfx-out="shelve"
      data-sfx-rate={spine.pitch}
      style={{ "--h": spine.height, "--thick": spine.thickness, "--texture": spine.texture } as CSSProperties}
      {...(external ? { target: "_blank", rel: "noopener" } : {})}
    >
      {/* el libro entero: el lomo (lo único que se ve en el estante), la tapa y el canto de las hojas */}
      <span className={b.volume}>
        <span className={b.book}>
          <span className={b.fillet} aria-hidden />
          {text("title", title, b.spineTitle)}
          <span className={b.fillet} aria-hidden />
          {year && text("year", year, b.spineYear)}
        </span>
        {/* La tapa: lo que se ve al sacar el libro. El título y el año se editan en el lomo; acá, el autor y el pie. */}
        <span className={b.cover} data-layout={spine.layout} aria-hidden>
          <span className={b.coverHead}>
            {text("author", author, b.coverAuthor)}
            <span className={b.coverTitle}>{title}</span>
          </span>
          <span className={b.coverFoot}>
            {imprint ? text("imprint", imprint, b.coverImprint) : edit.imprint && <EditableHidden path={edit.imprint} value="" label="Editorial" />}
            {note && <span className={b.coverYear}>{note}</span>}
          </span>
        </span>
        <span className={b.pages} aria-hidden />
      </span>
      <span className="visually-hidden">
        {label}
        {external ? " (se abre en otra pestaña)" : ""}
      </span>
    </a>
  );
}

/** Un hueco en el estante, entre dos grupos de libros. */
export function ShelfGap() {
  return <span className={b.gap} aria-hidden />;
}

/**
 * El mueble: los libros en fila sobre su tabla de madera. Si los libros son una lista del contenido (`list`),
 * la fila es esa lista y se le pueden agregar, quitar y ordenar libros desde el editor.
 */
export function Shelf({ children, list, className }: { children: ReactNode; list?: { path: string; itemType: string }; className?: string }) {
  return (
    <div className={className ? `${b.case} ${className}` : b.case}>
      {list ? (
        <EditableList path={list.path} itemType={list.itemType} className={b.shelf}>
          {children}
        </EditableList>
      ) : (
        <div className={b.shelf}>{children}</div>
      )}
      <div className={b.board} style={{ "--grain": WOOD_GRAIN } as CSSProperties} aria-hidden />
    </div>
  );
}
