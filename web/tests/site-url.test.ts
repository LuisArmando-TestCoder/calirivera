import { describe, expect, it } from "vitest";
import { HOME, siteUrl } from "../src/lib/site-url";

describe("la dirección oficial del sitio (canonical, sitemap, robots, lo que se comparte)", () => {
  it("es calirivera.com si no se configura otra", () => {
    expect(siteUrl()).toBe(HOME);
    expect(siteUrl("  ")).toBe(HOME);
    expect(siteUrl("no es una dirección")).toBe(HOME);
  });

  it("nunca es la dirección de servicio de Netlify, aunque esté configurada", () => {
    expect(siteUrl("https://calirivera.netlify.app")).toBe(HOME);
    expect(siteUrl("https://deploy-preview-12--calirivera.netlify.app/")).toBe(HOME);
  });

  it("respeta cualquier otra (una copia de pruebas, la máquina de quien desarrolla), sin barra final", () => {
    expect(siteUrl("http://localhost:3000/")).toBe("http://localhost:3000");
    expect(siteUrl("https://tallerdelartista.com")).toBe("https://tallerdelartista.com");
  });
});
