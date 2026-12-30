/** Cómo se le escribe al Taller: los enlaces de WhatsApp y los mensajes con que empiezan. */

/** Enlace para escribir por WhatsApp a `number`, con el mensaje ya empezado si se da uno. */
export function whatsappLink(number: string, message?: string): string {
  const chat = `https://wa.me/${number.replace(/\D/g, "")}`;
  return message ? `${chat}?text=${encodeURIComponent(message)}` : chat;
}

export const RESERVE_MESSAGE = "Hola, quisiera reservar una mesa en el Taller del Artista.";

/** El mensaje de quien pregunta por una obra: dice cuál es y dónde la vio. */
export function inquiryMessage(work: { title: string; year?: number | string }, url: string): string {
  return `Hola, quisiera consultar por la obra «${work.title}»${work.year ? ` (${work.year})` : ""}: ${url}`;
}

/** Una obra por la que ya no tiene sentido preguntar: vendida, en una colección privada o perdida. */
export function canInquire(availability?: string): boolean {
  return !["sold", "private-collection", "lost"].includes(availability ?? "");
}
