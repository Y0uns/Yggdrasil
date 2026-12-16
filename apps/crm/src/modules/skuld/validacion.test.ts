import { describe, expect, test } from "vitest";
import { validarMeta } from "./validacion";

const formulario = (campos: Record<string, string>) => {
  const datos = new FormData();
  for (const [nombre, valor] of Object.entries(campos)) {
    datos.set(nombre, valor);
  }
  return datos;
};

const base = {
  nombre: "Diciembre",
  monto: "50.000.000",
  desde: "2026-12-01",
  hasta: "2026-12-31",
};

describe("validarMeta", () => {
  test("acepta una meta completa y lee el monto con puntos", () => {
    expect(validarMeta(formulario(base))).toEqual({
      ok: true,
      datos: {
        nombre: "Diciembre",
        monto: 50_000_000,
        desde: "2026-12-01",
        hasta: "2026-12-31",
      },
    });
  });

  test("el nombre es opcional", () => {
    expect(validarMeta(formulario({ ...base, nombre: "" }))).toMatchObject({
      ok: true,
      datos: { nombre: null },
    });
  });

  test("un período de un solo día es válido", () => {
    expect(
      validarMeta(
        formulario({ ...base, desde: "2026-12-10", hasta: "2026-12-10" }),
      ),
    ).toMatchObject({ ok: true });
  });

  test("el monto es obligatorio, entero y mayor que cero", () => {
    expect(validarMeta(formulario({ ...base, monto: "" }))).toMatchObject({
      ok: false,
      errores: { monto: "Escribe el monto de la meta en pesos." },
    });
    expect(validarMeta(formulario({ ...base, monto: "12,5" }))).toMatchObject({
      ok: false,
      errores: {
        monto: "El monto es un número entero de pesos, sin decimales.",
      },
    });
    expect(validarMeta(formulario({ ...base, monto: "0" }))).toMatchObject({
      ok: false,
      errores: { monto: "La meta debe ser mayor que cero." },
    });
  });

  test("exige las dos fechas y que existan en el calendario", () => {
    expect(
      validarMeta(formulario({ ...base, desde: "", hasta: "2026-02-30" })),
    ).toEqual({
      ok: false,
      errores: {
        desde: "Elige la fecha de inicio.",
        hasta: "Elige la fecha de fin.",
      },
    });
  });

  test("el fin no puede ser antes del inicio", () => {
    expect(
      validarMeta(
        formulario({ ...base, desde: "2026-12-31", hasta: "2026-12-01" }),
      ),
    ).toEqual({
      ok: false,
      errores: { hasta: "El fin no puede ser antes del inicio." },
    });
  });

  test("limita el largo del nombre", () => {
    expect(
      validarMeta(formulario({ ...base, nombre: "x".repeat(101) })),
    ).toMatchObject({
      ok: false,
      errores: { nombre: "Máximo 100 caracteres." },
    });
  });
});
