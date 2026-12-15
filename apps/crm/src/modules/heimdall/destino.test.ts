import { describe, expect, test } from "vitest";
import { destinoSeguro } from "./destino";

describe("destinoSeguro", () => {
  test.each([
    ["/cuentas", "/cuentas"],
    ["/cuentas?pagina=2", "/cuentas?pagina=2"],
    ["/negocios#etapa", "/negocios#etapa"],
  ])("acepta la ruta interna %s", (entrada, esperado) => {
    expect(destinoSeguro(entrada)).toBe(esperado);
  });

  test.each([
    ["//sitio.com"],
    ["/\\sitio.com"],
    ["https://sitio.com"],
    ["javascript:alert(1)"],
    ["cuentas"],
    ["/login"],
    ["/login?next=/"],
    [""],
    [null],
    [undefined],
  ])("manda a / cuando el destino es %s", (entrada) => {
    expect(destinoSeguro(entrada)).toBe("/");
  });
});
