import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import Home from "./page";

afterEach(cleanup);

test("muestra el nombre del CRM y los accesos a Negocios, Cuentas y Huginn", () => {
  render(<Home />);
  expect(screen.getByRole("heading", { name: "Yggdrasil" })).toBeDefined();
  expect(
    screen.getByRole("link", { name: /Negocios/ }).getAttribute("href"),
  ).toBe("/negocios");
  expect(
    screen.getByRole("link", { name: /Cuentas/ }).getAttribute("href"),
  ).toBe("/cuentas");
  expect(
    screen.getByRole("link", { name: /Huginn/ }).getAttribute("href"),
  ).toBe("/huginn");
});
