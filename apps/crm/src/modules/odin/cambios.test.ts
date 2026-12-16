import { describe, expect, test } from "vitest";
import { cambioCiclo, cambioConversion, cambioTicket } from "./cambios";

describe("cambioConversion", () => {
  test("diferencia en puntos porcentuales", () => {
    expect(cambioConversion(45, 40)).toEqual({
      texto: "+5 puntos frente al período anterior",
      tono: "bueno",
    });
    expect(cambioConversion(30, 40)).toEqual({
      texto: "−10 puntos frente al período anterior",
      tono: "malo",
    });
  });

  test("igual, o sin dato con qué comparar", () => {
    expect(cambioConversion(40, 40)).toEqual({
      texto: "Igual que el período anterior",
      tono: "neutro",
    });
    expect(cambioConversion(40, null)).toEqual({
      texto: "Sin datos en el período anterior para comparar",
      tono: "neutro",
    });
  });
});

describe("cambioCiclo", () => {
  test("menos días es mejor", () => {
    expect(cambioCiclo(18, 25)).toEqual({
      texto: "7 días menos que el período anterior",
      tono: "bueno",
    });
    expect(cambioCiclo(26, 25)).toEqual({
      texto: "1 día más que el período anterior",
      tono: "malo",
    });
  });

  test("sin dato anterior", () => {
    expect(cambioCiclo(10, null).tono).toBe("neutro");
  });
});

describe("cambioTicket", () => {
  test("variación porcentual", () => {
    expect(cambioTicket(11_000_000, 10_000_000)).toEqual({
      texto: "+10 % frente al período anterior",
      tono: "bueno",
    });
    expect(cambioTicket(9_000_000, 10_000_000)).toEqual({
      texto: "−10 % frente al período anterior",
      tono: "malo",
    });
  });

  test("sin dato anterior", () => {
    expect(cambioTicket(5, null).tono).toBe("neutro");
  });
});
