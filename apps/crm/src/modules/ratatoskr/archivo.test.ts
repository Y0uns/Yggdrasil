// @vitest-environment node
import ExcelJS from "exceljs";
import { describe, expect, test } from "vitest";
import { ErrorArchivo, leerTabla } from "./archivo";

const bytes = (texto: string) => new TextEncoder().encode(texto);

async function xlsx(filas: unknown[][]) {
  const libro = new ExcelJS.Workbook();
  const hoja = libro.addWorksheet("Clientes");
  filas.forEach((f) => hoja.addRow(f));
  return new Uint8Array(await libro.xlsx.writeBuffer());
}

describe("leerTabla (CSV)", () => {
  test("lee encabezados y filas, ignorando filas vacías", async () => {
    const t = await leerTabla(
      "a.csv",
      bytes("Empresa,Contacto\nAcme,Ana\n\n,\nBeta,Luis\n"),
    );
    expect(t.encabezados).toEqual(["Empresa", "Contacto"]);
    expect(t.filas).toEqual([
      { numero: 2, celdas: ["Acme", "Ana"] },
      { numero: 5, celdas: ["Beta", "Luis"] },
    ]);
  });

  test("detecta punto y coma, comillas y saltos de línea dentro de comillas", async () => {
    const t = await leerTabla(
      "a.csv",
      bytes('Empresa;Notas\r\n"Acme; Ltda";"dijo ""hola""\nmañana"\r\n'),
    );
    expect(t.filas[0].celdas).toEqual(["Acme; Ltda", 'dijo "hola"\nmañana']);
  });

  test("quita el BOM de Excel", async () => {
    const t = await leerTabla("a.csv", bytes("﻿Empresa\nAcme"));
    expect(t.encabezados).toEqual(["Empresa"]);
  });
});

describe("leerTabla (Excel)", () => {
  test("lee la primera hoja y convierte números, fechas y fórmulas en texto", async () => {
    const t = await leerTabla(
      "a.xlsx",
      await xlsx([
        ["Empresa", "Teléfono", "Correo"],
        [
          "Acme",
          56912345678,
          { text: "ana@example.com", hyperlink: "mailto:ana@example.com" },
        ],
        ["Beta", " 22345678 ", { formula: "A3", result: "Beta" }],
      ]),
    );
    expect(t.encabezados).toEqual(["Empresa", "Teléfono", "Correo"]);
    expect(t.filas.map((f) => f.celdas)).toEqual([
      ["Acme", "56912345678", "ana@example.com"],
      ["Beta", "22345678", "Beta"],
    ]);
  });
});

describe("límites y errores", () => {
  test("rechaza formatos desconocidos", async () => {
    await expect(leerTabla("a.pdf", bytes("x"))).rejects.toThrow(ErrorArchivo);
  });

  test("rechaza un Excel dañado", async () => {
    await expect(leerTabla("a.xlsx", bytes("no es un excel"))).rejects.toThrow(
      "No pude leer el Excel",
    );
  });

  test("rechaza archivos sin datos", async () => {
    await expect(leerTabla("a.csv", bytes("Empresa\n"))).rejects.toThrow(
      "no tiene filas",
    );
  });

  test("rechaza más de 5.000 filas", async () => {
    const csv =
      "Empresa\n" + Array.from({ length: 5001 }, (_, i) => `E${i}`).join("\n");
    await expect(leerTabla("a.csv", bytes(csv))).rejects.toThrow("5.000 filas");
  });

  test("rechaza archivos de más de 5 MB", async () => {
    await expect(
      leerTabla("a.csv", new Uint8Array(5 * 1024 * 1024 + 1)),
    ).rejects.toThrow("5 MB");
  });
});
