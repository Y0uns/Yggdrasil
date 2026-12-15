import { describe, expect, test } from "vitest";
import {
  validarMotivoPerdida,
  validarOportunidad,
  validarOportunidadNueva,
} from "./validacion";

const formulario = (campos: Record<string, string>) => {
  const datos = new FormData();
  for (const [nombre, valor] of Object.entries(campos)) {
    datos.set(nombre, valor);
  }
  return datos;
};

const UUID = "11111111-1111-4111-8111-111111111111";
const OTRO = "22222222-2222-4222-8222-222222222222";

describe("validarOportunidad", () => {
  test("acepta una oportunidad completa y normaliza los campos", () => {
    expect(
      validarOportunidad(
        formulario({
          titulo: "  Contrato anual ",
          monto: "1.500.000",
          contactoId: UUID,
          fechaCierreEstimada: "2027-01-15",
          probabilidad: "60",
        }),
      ),
    ).toEqual({
      ok: true,
      datos: {
        titulo: "Contrato anual",
        monto: 1500000,
        contactoId: UUID,
        fechaCierreEstimada: "2027-01-15",
        probabilidad: 60,
      },
    });
  });

  test("los opcionales vacíos quedan en null", () => {
    expect(
      validarOportunidad(formulario({ titulo: "Venta", monto: "0" })),
    ).toEqual({
      ok: true,
      datos: {
        titulo: "Venta",
        monto: 0,
        contactoId: null,
        fechaCierreEstimada: null,
        probabilidad: null,
      },
    });
  });

  test("exige título y monto", () => {
    const resultado = validarOportunidad(formulario({}));
    expect(resultado).toEqual({
      ok: false,
      errores: {
        titulo: "Escribe un título para la oportunidad.",
        monto: "Escribe el monto en pesos.",
      },
    });
  });

  test.each(["-5", "12,5", "abc", "1e9", "99999999999999999"])(
    "rechaza el monto %s",
    (monto) => {
      const resultado = validarOportunidad(formulario({ titulo: "V", monto }));
      expect(resultado).toMatchObject({ ok: false });
      expect(resultado.ok === false && resultado.errores.monto).toBeTruthy();
    },
  );

  test("rechaza probabilidades fuera de 0–100 o con decimales", () => {
    for (const probabilidad of ["101", "-1", "50.5", "x"]) {
      const resultado = validarOportunidad(
        formulario({ titulo: "V", monto: "1", probabilidad }),
      );
      expect(resultado.ok === false && resultado.errores.probabilidad).toBe(
        "La probabilidad es un número entero entre 0 y 100.",
      );
    }
  });

  test("rechaza fechas que no existen y contactos que no son un id", () => {
    const resultado = validarOportunidad(
      formulario({
        titulo: "V",
        monto: "1",
        fechaCierreEstimada: "2027-02-31",
        contactoId: "no-es-id",
      }),
    );
    expect(resultado).toEqual({
      ok: false,
      errores: {
        fechaCierreEstimada: "Elige una fecha válida.",
        contactoId: "Elección no válida.",
      },
    });
  });
});

describe("validarOportunidadNueva", () => {
  const base = { titulo: "V", monto: "1", cuentaId: UUID, etapaId: OTRO };

  test("agrega la cuenta y la etapa", () => {
    expect(validarOportunidadNueva(formulario(base))).toMatchObject({
      ok: true,
      datos: { cuentaId: UUID, etapaId: OTRO, titulo: "V", monto: 1 },
    });
  });

  test("exige elegir empresa y etapa", () => {
    const resultado = validarOportunidadNueva(
      formulario({ titulo: "V", monto: "1" }),
    );
    expect(resultado).toEqual({
      ok: false,
      errores: {
        cuentaId: "Elige la empresa.",
        etapaId: "Elige la etapa.",
      },
    });
  });
});

describe("validarMotivoPerdida", () => {
  test("exige un motivo no vacío y lo recorta", () => {
    expect(validarMotivoPerdida(formulario({ motivo: "   " }))).toEqual({
      ok: false,
      errores: { motivo: "Cuenta por qué se perdió." },
    });
    expect(
      validarMotivoPerdida(formulario({ motivo: " Precio muy alto " })),
    ).toEqual({ ok: true, datos: { motivo: "Precio muy alto" } });
  });

  test("limita el largo", () => {
    expect(
      validarMotivoPerdida(formulario({ motivo: "x".repeat(501) })),
    ).toMatchObject({ ok: false });
  });
});
