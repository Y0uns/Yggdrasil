import { describe, expect, test } from "vitest";
import { IVA_TASA, calcularTotales, totalLinea } from "./calculo";

describe("calcularTotales", () => {
  test("sin líneas, todo en cero", () => {
    expect(calcularTotales([])).toEqual({ subtotal: 0, iva: 0, total: 0 });
  });

  test("subtotal neto, IVA del 19 % y total", () => {
    const t = calcularTotales([
      { cantidad: 2, precioUnitario: 500_000 },
      { cantidad: 1, precioUnitario: 250_000 },
    ]);
    expect(IVA_TASA).toBe(0.19);
    expect(t).toEqual({ subtotal: 1_250_000, iva: 237_500, total: 1_487_500 });
  });

  test("el IVA se redondea a pesos enteros", () => {
    // 19 % de 1.001 = 190,19 → 190
    expect(calcularTotales([{ cantidad: 1, precioUnitario: 1001 }])).toEqual({
      subtotal: 1001,
      iva: 190,
      total: 1191,
    });
    // 19 % de 1.003 = 190,57 → 191
    expect(calcularTotales([{ cantidad: 1, precioUnitario: 1003 }]).iva).toBe(
      191,
    );
  });

  test("aguanta montos grandes sin perder precisión", () => {
    const t = calcularTotales([
      { cantidad: 100_000, precioUnitario: 9_999_999_999 },
    ]);
    expect(t.subtotal).toBe(999_999_999_900_000);
    expect(t.total).toBe(t.subtotal + t.iva);
  });
});

test("totalLinea es cantidad por precio", () => {
  expect(totalLinea({ cantidad: 3, precioUnitario: 40_000 })).toBe(120_000);
});
