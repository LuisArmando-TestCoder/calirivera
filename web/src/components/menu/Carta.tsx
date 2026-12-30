import { EditableHidden, EditableText } from "@/components/cms/editable";
import { Price } from "./Price";
import type { Category, PlacedLink } from "@/lib/menu/carta";
import { CartaWheel } from "./CartaWheel";
import s from "./carta.module.scss";

const two = (n: number) => String(n).padStart(2, "0");

/**
 * La carta del Taller. Una sola lista: categoría, sus platos y, al cerrar cada categoría, la invitación a dejar
 * una reseña. Arriba, las pestañas de categorías. CartaWheel la vuelve una rueda infinita; sin él es una
 * lista común con las pestañas como enlaces a cada categoría.
 *
 * Los títulos de la lista no entran al juego del fuego (data-fx="off"): pasan en movimiento dentro de su propio
 * scroll, y la copia que dibuja ese juego solo viaja con la página.
 */
export function Carta({ title, lead, titlePath, leadPath, categories, reviews, reserve, after }: {
  title: string;
  lead?: string;
  titlePath: string;
  leadPath: string;
  categories: Category[];
  reviews?: PlacedLink;
  /** a dónde se escribe para reservar una mesa */
  reserve?: string;
  /** ancla de lo que sigue después de la carta */
  after?: string;
}) {
  return (
    <CartaWheel className={s.carta}>
      <header className={s.head}>
        <EditableText path={titlePath} value={title} as="h1" className={s.title} />
        {lead && <EditableText path={leadPath} value={lead} as="p" multiline className={s.lead} />}
        {reserve && <a className={s.reserve} href={reserve} target="_blank" rel="noopener">Reservar una mesa <span aria-hidden>↗</span></a>}
      </header>

      <nav className={s.bar} data-bar aria-label="Categorías de la carta">
        {categories.map((category, i) => (
          <a key={category.id} href={`#${category.id}`} className={s.tab} data-tab={category.id}>
            <span className={s.tabNo} aria-hidden>{two(i + 1)}</span>
            {category.title}
          </a>
        ))}
      </nav>

      <div className={s.wheel} data-wheel data-fx="off" data-lenis-prevent tabIndex={0} role="region" aria-label="La carta">
        <div className={s.cycle} data-cycle>
          {categories.map((category, i) => (
            <section key={category.id} id={category.id} className={s.category} data-cat={category.id} data-title={category.title} aria-labelledby={`${category.id}-titulo`}>
              <header className={s.categoryHead} data-stop data-head>
                <span className={s.categoryNo} aria-hidden>{two(i + 1)} / {two(categories.length)}</span>
                <h2 className={s.categoryTitle} id={`${category.id}-titulo`}>
                  <EditableText path={category.titlePath} value={category.title} />
                </h2>
                {category.intro && category.introPath && <EditableText path={category.introPath} value={category.intro} as="p" multiline className={s.categoryIntro} />}
              </header>
              <ul className={s.items}>
                {category.items.map((item, k) => (
                  <li key={k} className={s.item} data-stop data-pos={`${k + 1} de ${category.items.length}`}>
                    <EditableText path={`${category.path}.items.${k}.name`} value={item.name} as="span" className={s.name} />
                    {/* el precio cierra la descripción, con su misma letra y sin signo de moneda (ver carta.module.scss) */}
                    <p className={s.text}>
                      {item.text && <EditableText path={`${category.path}.items.${k}.text`} value={item.text} multiline />}
                      {item.text && item.price && " "}
                      {item.price && <Price path={`${category.path}.items.${k}.price`} value={item.price} />}
                    </p>
                  </li>
                ))}
              </ul>
              {reviews && (
                <p className={s.review} data-stop>
                  {reviews.note && <EditableText path={`${reviews.path}.note`} value={reviews.note} />}
                  <a href={reviews.href} target="_blank" rel="noopener">
                    <EditableText path={`${reviews.path}.label`} value={reviews.label} /> <span aria-hidden>↗</span>
                  </a>
                  <EditableHidden path={`${reviews.path}.href`} value={reviews.href} label="Enlace de las reseñas" />
                </p>
              )}
            </section>
          ))}
        </div>
      </div>

      <div className={s.foot}>
        <span className={s.where} data-where aria-hidden />
        {after && <a href={`#${after}`} className={s.onward}>Más del Taller <span aria-hidden>↓</span></a>}
      </div>
    </CartaWheel>
  );
}
