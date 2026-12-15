import { describe, expect, test } from "vitest";
import { esCorreoPermitido, leerCredenciales } from "./acceso";

describe("esCorreoPermitido", () => {
  test("ignora mayúsculas y espacios", () => {
    expect(esCorreoPermitido("  Ana@Empresa.CL ", "ana@empresa.cl")).toBe(true);
    expect(esCorreoPermitido("ana@empresa.cl", " ANA@empresa.cl ")).toBe(true);
  });

  test("rechaza otro correo", () => {
    expect(esCorreoPermitido("otra@empresa.cl", "ana@empresa.cl")).toBe(false);
  });

  test("si falta el correo permitido, no deja entrar a nadie", () => {
    expect(esCorreoPermitido("ana@empresa.cl", undefined)).toBe(false);
    expect(esCorreoPermitido("ana@empresa.cl", "")).toBe(false);
    expect(esCorreoPermitido("ana@empresa.cl", "   ")).toBe(false);
  });

  test("si falta el correo de la sesión, no entra", () => {
    expect(esCorreoPermitido(undefined, "ana@empresa.cl")).toBe(false);
    expect(esCorreoPermitido(null, "ana@empresa.cl")).toBe(false);
  });
});

describe("leerCredenciales", () => {
  const formulario = (campos: Record<string, string>) => {
    const datos = new FormData();
    for (const [nombre, valor] of Object.entries(campos)) {
      datos.set(nombre, valor);
    }
    return datos;
  };

  test("devuelve el correo sin espacios y la clave tal cual", () => {
    expect(
      leerCredenciales(
        formulario({ correo: " ana@empresa.cl ", clave: " x y " }),
      ),
    ).toEqual({ correo: "ana@empresa.cl", clave: " x y " });
  });

  test("devuelve null si falta algún campo", () => {
    expect(
      leerCredenciales(formulario({ correo: "ana@empresa.cl" })),
    ).toBeNull();
    expect(leerCredenciales(formulario({ clave: "x" }))).toBeNull();
    expect(
      leerCredenciales(formulario({ correo: "  ", clave: "x" })),
    ).toBeNull();
    expect(
      leerCredenciales(formulario({ correo: "ana@empresa.cl", clave: "" })),
    ).toBeNull();
  });

  test("devuelve null si el correo no tiene arroba", () => {
    expect(
      leerCredenciales(formulario({ correo: "ana", clave: "x" })),
    ).toBeNull();
  });
});
