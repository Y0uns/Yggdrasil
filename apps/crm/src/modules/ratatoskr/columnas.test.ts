import { describe, expect, test } from "vitest";
import { CAMPOS, proponerMapeo, validarMapeo } from "./columnas";

describe("proponerMapeo", () => {
  test("reconoce títulos parecidos, sin tildes ni mayúsculas", () => {
    expect(
      proponerMapeo([
        "Razón Social",
        "R.U.T.",
        "Giro",
        "Comuna",
        "Nombre contacto",
        "Cargo",
        "E-mail",
        "Fono",
        "Observaciones",
      ]),
    ).toEqual([
      "empresa",
      "rut",
      "rubro",
      "ciudad",
      "contacto",
      "cargo",
      "correo",
      "telefono",
      "notas",
    ]);
  });

  test("no repite un campo y deja sin elegir lo desconocido", () => {
    expect(proponerMapeo(["Empresa", "Nombre", "Otra cosa"])).toEqual([
      "empresa",
      "contacto",
      "",
    ]);
  });
});

describe("validarMapeo", () => {
  test("exige el nombre de la empresa", () => {
    expect(validarMapeo(["rut", ""])).toBe(
      "Elige qué columna trae el nombre de la empresa.",
    );
  });
  test("no admite un campo en dos columnas", () => {
    expect(validarMapeo(["empresa", "empresa"])).toBe(
      "Cada campo se puede usar en una sola columna.",
    );
  });
  test("acepta un mapeo válido y rechaza campos desconocidos", () => {
    expect(validarMapeo(["empresa", "", "correo"])).toBeNull();
    expect(validarMapeo(["empresa", "inventado"])).toBe(
      "Hay un campo que no existe.",
    );
    expect(CAMPOS.map((c) => c.clave)).toContain("telefono");
  });
});
