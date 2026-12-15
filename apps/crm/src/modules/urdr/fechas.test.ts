import { describe, expect, test } from "vitest";
import { diasDesde, hoyEnChile, sumarDias, textoHace } from "./fechas";

describe("hoyEnChile", () => {
  test("usa la fecha de Chile, no la de UTC", () => {
    // 01:30 UTC del 16 de diciembre es todavía 15 en Santiago (UTC-3).
    expect(hoyEnChile(new Date("2026-12-16T01:30:00Z"))).toBe("2026-12-15");
    expect(hoyEnChile(new Date("2026-12-16T12:00:00Z"))).toBe("2026-12-16");
  });
});

describe("diasDesde", () => {
  test("cuenta días de calendario en Chile", () => {
    const ahora = new Date("2026-12-15T15:00:00Z");
    expect(diasDesde(new Date("2026-12-10T12:00:00Z"), ahora)).toBe(5);
    expect(diasDesde(new Date("2026-12-15T12:00:00Z"), ahora)).toBe(0);
    expect(diasDesde(new Date("2026-12-14T23:59:00Z"), ahora)).toBe(1);
  });
});

describe("textoHace", () => {
  test.each([
    [0, "hoy"],
    [1, "ayer"],
    [2, "hace 2 días"],
    [59, "hace 59 días"],
    [60, "hace 2 meses"],
    [400, "hace 13 meses"],
  ])("%i días → %s", (dias, esperado) => {
    expect(textoHace(dias)).toBe(esperado);
  });

  test("una fecha futura se dice como futura", () => {
    expect(textoHace(-3)).toBe("en 3 días");
    expect(textoHace(-1)).toBe("mañana");
  });
});

describe("sumarDias", () => {
  test("suma días de calendario a un AAAA-MM-DD", () => {
    expect(sumarDias("2026-12-15", 1)).toBe("2026-12-16");
    expect(sumarDias("2026-12-15", 7)).toBe("2026-12-22");
  });

  test("cruza fin de mes y de año, y años bisiestos", () => {
    expect(sumarDias("2026-12-30", 3)).toBe("2027-01-02");
    expect(sumarDias("2028-02-28", 1)).toBe("2028-02-29");
    expect(sumarDias("2027-02-28", 1)).toBe("2027-03-01");
  });
});
