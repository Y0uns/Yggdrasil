import { readdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { SECCIONES } from "./secciones";

test("cada sección tiene todos sus textos y una dirección única", () => {
  const hrefs = SECCIONES.map((s) => s.href);
  expect(new Set(hrefs).size).toBe(hrefs.length);
  for (const s of SECCIONES) {
    expect(s.href).toMatch(/^\/[a-z]+$/);
    expect(s.titulo.trim().length).toBeGreaterThan(2);
    expect(s.personaje.trim().length).toBeGreaterThan(2);
    expect(s.epigrafe.trim().length).toBeGreaterThanOrEqual(5);
    for (const texto of [s.descripcion, s.mito, s.cuando]) {
      expect(texto.trim().length).toBeGreaterThanOrEqual(10);
    }
  }
});

test("toda carpeta de sección del CRM está en la lista (o es una excepción conocida)", () => {
  const carpetas = readdirSync(join(__dirname, "../app/(crm)"), {
    withFileTypes: true,
  })
    .filter((d) => d.isDirectory())
    .map((d) => `/${d.name}`);
  const conocidas = ["/guia"]; // la Guía no se describe a sí misma
  const faltan = carpetas.filter(
    (c) => !conocidas.includes(c) && !SECCIONES.some((s) => s.href === c),
  );
  expect(faltan).toEqual([]);
});
