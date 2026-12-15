import { describe, expect, test } from "vitest";
import { validarActividad, validarContacto, validarCuenta } from "./validacion";

const formulario = (campos: Record<string, string>) => {
  const datos = new FormData();
  for (const [nombre, valor] of Object.entries(campos)) {
    datos.set(nombre, valor);
  }
  return datos;
};

const UUID = "11111111-1111-4111-8111-111111111111";

describe("validarCuenta", () => {
  test("exige el nombre y lo deja sin espacios", () => {
    expect(validarCuenta(formulario({ nombre: "   " }))).toEqual({
      ok: false,
      errores: { nombre: "Escribe el nombre de la empresa." },
    });
    expect(validarCuenta(formulario({}))).toMatchObject({ ok: false });
    expect(validarCuenta(formulario({ nombre: "  Minera Norte " }))).toEqual({
      ok: true,
      datos: {
        nombre: "Minera Norte",
        rut: null,
        rubro: null,
        ciudad: null,
        notas: null,
      },
    });
  });

  test("los campos opcionales vacíos quedan en null y los llenos se conservan", () => {
    expect(
      validarCuenta(
        formulario({
          nombre: "A",
          rut: " 76.123.456-7 ",
          rubro: "",
          ciudad: "Santiago",
          notas: "  ",
        }),
      ),
    ).toEqual({
      ok: true,
      datos: {
        nombre: "A",
        rut: "76.123.456-7",
        rubro: null,
        ciudad: "Santiago",
        notas: null,
      },
    });
  });

  test("rechaza un nombre demasiado largo", () => {
    expect(
      validarCuenta(formulario({ nombre: "x".repeat(201) })),
    ).toMatchObject({ ok: false, errores: { nombre: expect.any(String) } });
  });
});

describe("validarContacto", () => {
  test("exige el nombre", () => {
    expect(validarContacto(formulario({ nombre: "" }))).toEqual({
      ok: false,
      errores: { nombre: "Escribe el nombre del contacto." },
    });
  });

  test("el correo es opcional, pero si se escribe debe ser válido", () => {
    expect(
      validarContacto(formulario({ nombre: "Ana", correo: "" })),
    ).toMatchObject({ ok: true, datos: { correo: null } });
    expect(
      validarContacto(
        formulario({ nombre: "Ana", correo: " Ana@Empresa.cl " }),
      ),
    ).toMatchObject({ ok: true, datos: { correo: "ana@empresa.cl" } });
    expect(
      validarContacto(formulario({ nombre: "Ana", correo: "ana@" })),
    ).toEqual({
      ok: false,
      errores: { correo: "Ese correo no parece válido." },
    });
  });
});

describe("validarActividad", () => {
  const base = {
    tipo: "llamada",
    descripcion: "Llamé para coordinar la reunión",
    fecha: "2026-12-10",
    contactoId: "",
    oportunidadId: "",
    fechaSeguimiento: "",
  };

  test("acepta una actividad mínima y guarda la fecha al mediodía UTC", () => {
    const resultado = validarActividad(formulario(base));
    expect(resultado).toEqual({
      ok: true,
      datos: {
        tipo: "llamada",
        descripcion: "Llamé para coordinar la reunión",
        fecha: new Date("2026-12-10T12:00:00Z"),
        contactoId: null,
        oportunidadId: null,
        fechaSeguimiento: null,
      },
    });
  });

  test("acepta contacto, oportunidad y seguimiento", () => {
    expect(
      validarActividad(
        formulario({
          ...base,
          contactoId: UUID,
          oportunidadId: UUID,
          fechaSeguimiento: "2026-12-20",
        }),
      ),
    ).toMatchObject({
      ok: true,
      datos: {
        contactoId: UUID,
        oportunidadId: UUID,
        fechaSeguimiento: "2026-12-20",
      },
    });
  });

  test("rechaza tipos inventados y descripciones vacías", () => {
    expect(validarActividad(formulario({ ...base, tipo: "baile" }))).toEqual({
      ok: false,
      errores: { tipo: "Elige un tipo de actividad." },
    });
    expect(
      validarActividad(formulario({ ...base, descripcion: "  " })),
    ).toEqual({
      ok: false,
      errores: { descripcion: "Cuenta brevemente qué pasó." },
    });
  });

  test.each(["2026-02-31", "10/12/2026", "", "mañana"])(
    "rechaza la fecha %j",
    (fecha) => {
      expect(validarActividad(formulario({ ...base, fecha }))).toMatchObject({
        ok: false,
        errores: { fecha: expect.any(String) },
      });
    },
  );

  test("el seguimiento no puede ser anterior a la actividad", () => {
    expect(
      validarActividad(formulario({ ...base, fechaSeguimiento: "2026-12-09" })),
    ).toEqual({
      ok: false,
      errores: {
        fechaSeguimiento: "El seguimiento no puede ser antes de la actividad.",
      },
    });
    expect(
      validarActividad(formulario({ ...base, fechaSeguimiento: "2026-12-10" })),
    ).toMatchObject({ ok: true });
  });

  test("rechaza identificadores que no son válidos", () => {
    expect(
      validarActividad(formulario({ ...base, contactoId: "no-es-uuid" })),
    ).toMatchObject({ ok: false, errores: { contactoId: expect.any(String) } });
  });
});
