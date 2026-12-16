import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import Home from "./page";

afterEach(cleanup);

const destino = (nombre: RegExp) =>
  screen.getByRole("link", { name: nombre }).getAttribute("href");

test("pregunta qué quieres hacer y ofrece las cuatro tareas principales", () => {
  render(<Home />);
  expect(screen.getByRole("heading", { name: "Yggdrasil" })).toBeDefined();
  expect(
    screen.getByRole("heading", { name: "¿Qué quieres hacer hoy?" }),
  ).toBeDefined();
  expect(destino(/Ver mis negocios/)).toBe("/negocios");
  expect(destino(/Crear una cotización/)).toBe("/bragi");
  expect(destino(/Anotar lo que hablé/)).toBe("/huginn");
  expect(destino(/Ver mis avisos/)).toBe("/gjallarhorn");
});

test("lista el resto de las secciones con su nombre funcional", () => {
  render(<Home />);
  expect(destino(/Clientes/)).toBe("/cuentas");
  expect(destino(/Pronóstico/)).toBe("/skuld");
  expect(destino(/Indicadores/)).toBe("/odin");
  expect(destino(/Importar/)).toBe("/ratatoskr");
  expect(destino(/Guía/)).toBe("/guia");
});

test("la portada no usa nombres de personajes", () => {
  render(<Home />);
  const texto = document.body.textContent ?? "";
  for (const nombre of [
    "Huginn",
    "Skuld",
    "Odín",
    "Bragi",
    "Ratatoskr",
    "Gjallarhorn",
    "Verðandi",
    "Urðr",
  ]) {
    expect(texto).not.toContain(nombre);
  }
});
