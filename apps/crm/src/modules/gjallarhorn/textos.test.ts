import { expect, test } from "vitest";
import {
  textoCierreVencido,
  textoEstancado,
  textoProximoPaso,
  textoSinContacto,
} from "./textos";

test("próximo paso", () => {
  expect(textoProximoPaso(0)).toBe("Para hoy");
  expect(textoProximoPaso(1)).toBe("Venció ayer");
  expect(textoProximoPaso(4)).toBe("Venció hace 4 días");
});

test("cierre vencido, con singular", () => {
  expect(textoCierreVencido(1)).toBe("1 día de atraso");
  expect(textoCierreVencido(9)).toBe("9 días de atraso");
});

test("sin contacto, con y sin actividad previa", () => {
  expect(textoSinContacto(45)).toBe("Sin contacto hace 45 días");
  expect(textoSinContacto(null)).toBe("Sin actividad registrada");
});

test("estancado", () => {
  expect(textoEstancado(30, "Calificada")).toBe("30 días en Calificada");
});
