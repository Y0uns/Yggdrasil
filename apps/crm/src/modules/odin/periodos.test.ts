import { describe, expect, test } from "vitest";
import { resolverPeriodo } from "./periodos";

const HOY = "2026-12-15";

describe("resolverPeriodo", () => {
  test("este mes: del día 1 hasta hoy", () => {
    expect(resolverPeriodo({ periodo: "mes" }, HOY)).toMatchObject({
      clave: "mes",
      desde: "2026-12-01",
      hasta: HOY,
    });
  });

  test("este año: del 1 de enero hasta hoy", () => {
    expect(resolverPeriodo({ periodo: "anio" }, HOY)).toMatchObject({
      clave: "anio",
      desde: "2026-01-01",
      hasta: HOY,
    });
  });

  test("últimos 3 meses: tres meses de calendario, hoy incluido", () => {
    expect(resolverPeriodo({ periodo: "trimestre" }, HOY)).toMatchObject({
      desde: "2026-09-16",
      hasta: HOY,
    });
  });

  test("últimos 3 meses ajusta el día si el mes de inicio es más corto", () => {
    // 31 de mayo menos 3 meses cae en febrero, que no tiene día 31.
    expect(
      resolverPeriodo({ periodo: "trimestre" }, "2026-05-31"),
    ).toMatchObject({ desde: "2026-03-01" });
  });

  test("todo: sin límites y sin período anterior", () => {
    expect(resolverPeriodo({ periodo: "todo" }, HOY)).toMatchObject({
      clave: "todo",
      desde: null,
      hasta: null,
      anterior: null,
    });
  });

  test("fechas propias válidas", () => {
    expect(
      resolverPeriodo({ desde: "2026-11-10", hasta: "2026-11-20" }, HOY),
    ).toMatchObject({
      clave: "propio",
      desde: "2026-11-10",
      hasta: "2026-11-20",
    });
  });

  test("el período anterior dura lo mismo y termina el día antes", () => {
    // 11 días (10 al 20 de noviembre) → del 30 de octubre al 9 de noviembre.
    expect(
      resolverPeriodo({ desde: "2026-11-10", hasta: "2026-11-20" }, HOY)
        .anterior,
    ).toEqual({ desde: "2026-10-30", hasta: "2026-11-09" });
    expect(resolverPeriodo({ periodo: "mes" }, HOY).anterior).toEqual({
      desde: "2026-11-16",
      hasta: "2026-11-30",
    });
  });

  test("sin nada o con datos inválidos, usa los últimos 3 meses", () => {
    for (const entrada of [
      {},
      { periodo: "inventado" },
      { desde: "2026-11-20", hasta: "2026-11-10" },
      { desde: "2026-02-30", hasta: "2026-03-10" },
      { desde: "2026-11-10" },
    ]) {
      expect(resolverPeriodo(entrada, HOY)).toMatchObject({
        clave: "trimestre",
        desde: "2026-09-16",
      });
    }
  });
});
