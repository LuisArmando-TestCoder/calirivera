import { describe, expect, it } from "vitest";
import { canInquire, inquiryMessage, RESERVE_MESSAGE, whatsappLink } from "../src/lib/contact";

describe("escribirle al Taller por WhatsApp", () => {
  it("el número va solo con cifras, como lo pide WhatsApp", () => {
    expect(whatsappLink("+506 8348 3785")).toBe("https://wa.me/50683483785");
  });

  it("el mensaje va ya empezado, con sus tildes y signos a salvo en la dirección", () => {
    const link = whatsappLink("+506 8348 3785", RESERVE_MESSAGE);
    expect(link.startsWith("https://wa.me/50683483785?text=")).toBe(true);
    expect(decodeURIComponent(link.split("?text=")[1])).toBe(RESERVE_MESSAGE);
  });
});

describe("consultar por una obra", () => {
  it("el mensaje dice qué obra es y dónde la vieron", () => {
    expect(inquiryMessage({ title: "Luto", year: 2026 }, "https://calirivera.com/obra/luto")).toBe("Hola, quisiera consultar por la obra «Luto» (2026): https://calirivera.com/obra/luto");
    expect(inquiryMessage({ title: "Sin fecha" }, "https://x.test/obra/s")).toBe("Hola, quisiera consultar por la obra «Sin fecha»: https://x.test/obra/s");
  });

  it("no se ofrece por una obra vendida, en una colección privada o perdida", () => {
    expect(["sold", "private-collection", "lost"].map(canInquire)).toEqual([false, false, false]);
    expect([undefined, "available", "unknown"].map(canInquire)).toEqual([true, true, true]);
  });
});
