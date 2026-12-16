import { describe, expect, test } from "vitest";
import {
  APELLIDOS,
  NOMBRES_FEMENINOS,
  NOMBRES_MASCULINOS,
  SERVICIOS,
  digitoVerificador,
  esRutValido,
  formatearRut,
  rutFicticio,
  sinTildes,
} from "./chile";

describe("RUT", () => {
  test("calcula el dígito verificador con módulo 11", () => {
    expect(digitoVerificador(12345678)).toBe("5");
    expect(digitoVerificador(11111111)).toBe("1");
    expect(digitoVerificador(76123456)).toBe("0");
    expect(digitoVerificador(10000013)).toBe("K");
  });

  test("formatea con puntos y guion", () => {
    expect(formatearRut(76123456, "7")).toBe("76.123.456-7");
    expect(formatearRut(9876543, "K")).toBe("9.876.543-K");
  });

  test("esRutValido distingue el dígito correcto del incorrecto", () => {
    expect(esRutValido("12.345.678-5")).toBe(true);
    expect(esRutValido("12345678-5")).toBe(true);
    expect(esRutValido("12.345.678-9")).toBe(false);
    expect(esRutValido("76.123.456-7")).toBe(false);
    expect(esRutValido("basura")).toBe(false);
  });

  test("rutFicticio siempre trae un dígito verificador incorrecto", () => {
    for (let i = 0; i < 500; i++) {
      const rut = rutFicticio(() => Math.random());
      expect(rut).toMatch(/^7[6-9]\.\d{3}\.\d{3}-[0-9K]$/);
      expect(esRutValido(rut)).toBe(false);
    }
  });
});

describe("catálogos", () => {
  test("sinTildes deja letras simples para los correos", () => {
    expect(sinTildes("Sepúlveda Muñoz")).toBe("Sepulveda Munoz");
  });

  test("hay suficientes nombres y apellidos comunes, sin repetidos", () => {
    const minimos = [
      [NOMBRES_MASCULINOS, 15],
      [NOMBRES_FEMENINOS, 15],
      [APELLIDOS, 25],
    ] as const;
    for (const [lista, minimo] of minimos) {
      expect(lista.length).toBeGreaterThanOrEqual(minimo);
      expect(new Set(lista).size).toBe(lista.length);
    }
  });

  test("cada servicio tiene un rango de monto razonable, en múltiplos de 100.000", () => {
    expect(SERVICIOS.length).toBeGreaterThanOrEqual(8);
    for (const s of SERVICIOS) {
      expect(s.min).toBeGreaterThanOrEqual(500_000);
      expect(s.max).toBeGreaterThan(s.min);
      expect(s.max).toBeLessThanOrEqual(80_000_000);
      expect(s.min % 100_000).toBe(0);
      expect(s.max % 100_000).toBe(0);
    }
  });
});
