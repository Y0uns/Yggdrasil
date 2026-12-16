import { describe, expect, test } from "vitest";
import { armarPlan, type Existentes } from "./plan";

const MAPEO = [
  "empresa",
  "rut",
  "contacto",
  "cargo",
  "correo",
  "telefono",
] as const;
const fila = (numero: number, ...celdas: string[]) => ({ numero, celdas });
const vacio: Existentes = { cuentas: [], contactos: [] };

describe("armarPlan", () => {
  test("crea empresas nuevas con sus contactos, y una empresa repetida se crea una vez", () => {
    const p = armarPlan(
      [
        fila(
          2,
          "Acme",
          "76.123.456-7",
          "Ana",
          "Gerente",
          "ana@example.com",
          "123",
        ),
        fila(3, "ACME ", "76123456-7", "Luis", "", "luis@example.com", ""),
      ],
      [...MAPEO],
      vacio,
    );
    expect(p.empresasNuevas).toHaveLength(1);
    expect(p.empresasNuevas[0]).toMatchObject({
      nombre: "Acme",
      rut: "76.123.456-7",
    });
    expect(p.contactosNuevos.map((c) => c.nombre)).toEqual(["Ana", "Luis"]);
    expect(p.resumen).toMatchObject({
      empresasNuevas: 1,
      empresasExistentes: 0,
      contactosNuevos: 2,
      contactosOmitidos: 0,
      filasConError: 0,
    });
  });

  test("una empresa que ya existe (por RUT) no se toca; solo suma contactos nuevos", () => {
    const existentes: Existentes = {
      cuentas: [{ id: "c1", nombre: "Otro nombre", rut: "76.123.456-7" }],
      contactos: [{ cuentaId: "c1", nombre: "Ana", correo: "ANA@example.com" }],
    };
    const p = armarPlan(
      [
        fila(2, "Acme", "76123456-7", "Ana Pérez", "", "ana@example.com", ""),
        fila(3, "Acme", "76123456-7", "Luis", "", "luis@example.com", ""),
      ],
      [...MAPEO],
      existentes,
    );
    expect(p.empresasNuevas).toEqual([]);
    expect(p.contactosNuevos).toMatchObject([
      { cuentaId: "c1", nombre: "Luis" },
    ]);
    expect(p.resumen).toMatchObject({
      empresasExistentes: 1,
      contactosNuevos: 1,
      contactosOmitidos: 1,
    });
  });

  test("sin RUT, reconoce la empresa por nombre sin tildes ni mayúsculas", () => {
    const existentes: Existentes = {
      cuentas: [{ id: "c1", nombre: "Constructora Peñalolén", rut: null }],
      contactos: [],
    };
    const p = armarPlan(
      [fila(2, "constructora penalolen", "", "Ana", "", "", "")],
      [...MAPEO],
      existentes,
    );
    expect(p.empresasNuevas).toEqual([]);
    expect(p.contactosNuevos[0]).toMatchObject({ cuentaId: "c1" });
  });

  test("una fila solo con empresa crea la empresa sin contacto", () => {
    const p = armarPlan(
      [fila(2, "Acme", "", "", "", "", "")],
      [...MAPEO],
      vacio,
    );
    expect(p.empresasNuevas).toHaveLength(1);
    expect(p.contactosNuevos).toEqual([]);
  });

  test("las filas con problemas se reportan con su número y no se importan", () => {
    const p = armarPlan(
      [
        fila(2, "", "", "Ana", "", "", ""),
        fila(3, "Beta", "", "Luis", "", "no-es-correo", ""),
        fila(4, "Gamma", "", "", "Gerente", "", ""),
        fila(5, "Delta", "", "Eva", "", "eva@example.com", ""),
      ],
      [...MAPEO],
      vacio,
    );
    expect(p.errores).toEqual([
      { fila: 2, motivo: "Falta el nombre de la empresa." },
      { fila: 3, motivo: "El correo no parece válido." },
      { fila: 4, motivo: "Hay datos de contacto pero falta su nombre." },
    ]);
    expect(p.empresasNuevas.map((e) => e.nombre)).toEqual(["Delta"]);
    expect(p.resumen.filasConError).toBe(3);
  });

  test("rechaza textos demasiado largos", () => {
    const p = armarPlan(
      [fila(2, "x".repeat(201), "", "", "", "", "")],
      [...MAPEO],
      vacio,
    );
    expect(p.errores[0].motivo).toBe(
      "El nombre de la empresa supera los 200 caracteres.",
    );
  });

  test("ignora las columnas sin campo asignado", () => {
    const p = armarPlan([fila(2, "Acme", "basura")], ["empresa", ""], vacio);
    expect(p.empresasNuevas[0]).toMatchObject({ nombre: "Acme", rut: null });
  });
});
