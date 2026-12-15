import { describe, expect, test } from "vitest";
import { validarRegistroRapido } from "./validacion";

const formulario = (campos: Record<string, string>) => {
  const datos = new FormData();
  for (const [nombre, valor] of Object.entries(campos)) {
    datos.set(nombre, valor);
  }
  return datos;
};

const CUENTA = "11111111-1111-4111-8111-111111111111";
const base = {
  cuentaId: CUENTA,
  tipo: "llamada",
  descripcion: "Quedamos en revisar la propuesta",
  fecha: "2026-12-15",
  fechaSeguimiento: "2026-12-22",
};

describe("validarRegistroRapido", () => {
  test("acepta lo mínimo: empresa, tipo, una frase y el próximo paso", () => {
    expect(validarRegistroRapido(formulario(base))).toEqual({
      ok: true,
      datos: {
        cuentaId: CUENTA,
        tipo: "llamada",
        descripcion: "Quedamos en revisar la propuesta",
        fecha: new Date("2026-12-15T12:00:00Z"),
        contactoId: null,
        oportunidadId: null,
        fechaSeguimiento: "2026-12-22",
      },
    });
  });

  test("el próximo paso es opcional", () => {
    const resultado = validarRegistroRapido(
      formulario({ ...base, fechaSeguimiento: "" }),
    );
    expect(resultado).toMatchObject({
      ok: true,
      datos: { fechaSeguimiento: null },
    });
  });

  test("exige elegir la empresa", () => {
    expect(
      validarRegistroRapido(formulario({ ...base, cuentaId: "" })),
    ).toEqual({ ok: false, errores: { cuentaId: "Elige la empresa." } });
    expect(
      validarRegistroRapido(formulario({ ...base, cuentaId: "hola" })),
    ).toMatchObject({ ok: false, errores: { cuentaId: "Elige la empresa." } });
  });

  test("mantiene los errores de la actividad y suma el de la empresa", () => {
    const resultado = validarRegistroRapido(
      formulario({ ...base, cuentaId: "", descripcion: " " }),
    );
    expect(resultado).toEqual({
      ok: false,
      errores: {
        cuentaId: "Elige la empresa.",
        descripcion: "Cuenta brevemente qué pasó.",
      },
    });
  });

  test("el próximo paso no puede ser antes de la actividad", () => {
    const resultado = validarRegistroRapido(
      formulario({ ...base, fechaSeguimiento: "2026-12-01" }),
    );
    expect(resultado).toMatchObject({
      ok: false,
      errores: {
        fechaSeguimiento: "El seguimiento no puede ser antes de la actividad.",
      },
    });
  });
});
