import ExcelJS from "exceljs";

export class ErrorArchivo extends Error {}

export const MAXIMO_BYTES = 5 * 1024 * 1024;
export const MAXIMO_FILAS = 5000;

export type Tabla = {
  encabezados: string[];
  /** `numero` es la fila tal como se ve en el Excel (el encabezado es la 1). */
  filas: { numero: number; celdas: string[] }[];
};

function aTexto(valor: unknown): string {
  if (valor === null || valor === undefined) return "";
  if (typeof valor === "string") return valor.trim();
  if (typeof valor === "number" || typeof valor === "boolean")
    return String(valor);
  if (valor instanceof Date) return valor.toISOString().slice(0, 10);
  if (typeof valor === "object") {
    const v = valor as Record<string, unknown>;
    if (Array.isArray(v.richText)) {
      return aTexto(
        v.richText.map((t: { text?: string }) => t.text ?? "").join(""),
      );
    }
    if ("result" in v) return aTexto(v.result);
    if ("text" in v) return aTexto(v.text);
    if ("error" in v) return "";
  }
  return "";
}

function filasDeCsv(texto: string): string[][] {
  const limpio = texto.replace(/^﻿/, "");
  const primera = limpio.split(/\r?\n/, 1)[0] ?? "";
  const delimitador = [",", ";", "\t"]
    .map((d) => ({ d, n: primera.split(d).length }))
    .sort((a, b) => b.n - a.n)[0].d;

  const registros: string[][] = [];
  let celda = "";
  let registro: string[] = [];
  let entreComillas = false;
  const cerrarCelda = () => {
    registro.push(celda.trim());
    celda = "";
  };
  const cerrarRegistro = () => {
    cerrarCelda();
    registros.push(registro);
    registro = [];
  };

  for (let i = 0; i < limpio.length; i++) {
    const c = limpio[i];
    if (entreComillas) {
      if (c === '"' && limpio[i + 1] === '"') {
        celda += '"';
        i++;
      } else if (c === '"') entreComillas = false;
      else celda += c;
    } else if (c === '"') entreComillas = true;
    else if (c === delimitador) cerrarCelda();
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && limpio[i + 1] === "\n") i++;
      cerrarRegistro();
    } else celda += c;
  }
  if (celda !== "" || registro.length > 0) cerrarRegistro();
  return registros;
}

async function filasDeExcel(bytes: Uint8Array): Promise<string[][]> {
  const libro = new ExcelJS.Workbook();
  try {
    await libro.xlsx.load(Buffer.from(bytes) as unknown as ArrayBuffer);
  } catch {
    throw new ErrorArchivo(
      "No pude leer el Excel. Revisa que no esté dañado y que sea .xlsx (no .xls antiguo).",
    );
  }
  const hoja = libro.worksheets[0];
  if (!hoja) throw new ErrorArchivo("El Excel no tiene hojas.");
  const resultado: string[][] = [];
  for (let f = 1; f <= hoja.rowCount; f++) {
    const fila = hoja.getRow(f);
    const celdas: string[] = [];
    for (let c = 1; c <= hoja.columnCount; c++) {
      celdas.push(aTexto(fila.getCell(c).value));
    }
    resultado.push(celdas);
  }
  return resultado;
}

/** Lee un .xlsx o .csv de una sola hoja y lo deja como encabezados + filas de texto. */
export async function leerTabla(
  nombre: string,
  bytes: Uint8Array,
): Promise<Tabla> {
  if (bytes.length > MAXIMO_BYTES) {
    throw new ErrorArchivo("El archivo pesa más de 5 MB.");
  }
  const extension = nombre.toLowerCase().split(".").pop();
  let registros: string[][];
  if (extension === "xlsx") registros = await filasDeExcel(bytes);
  else if (extension === "csv")
    registros = filasDeCsv(new TextDecoder().decode(bytes));
  else throw new ErrorArchivo("Sube un archivo .xlsx o .csv.");

  const [cabecera, ...resto] = registros;
  if (!cabecera || cabecera.every((c) => c === "")) {
    throw new ErrorArchivo(
      "La primera fila debe traer los títulos de las columnas.",
    );
  }
  const encabezados = cabecera.map((c, i) =>
    c === "" ? `Columna ${i + 1}` : c,
  );

  const filas = resto
    .map((celdas, i) => ({
      numero: i + 2,
      celdas: encabezados.map((_, j) => celdas[j] ?? ""),
    }))
    .filter((f) => f.celdas.some((c) => c !== ""));

  if (filas.length === 0)
    throw new ErrorArchivo("El archivo no tiene filas con datos.");
  if (filas.length > MAXIMO_FILAS) {
    throw new ErrorArchivo(
      "El archivo tiene más de 5.000 filas. Divídelo en partes.",
    );
  }
  return { encabezados, filas };
}
