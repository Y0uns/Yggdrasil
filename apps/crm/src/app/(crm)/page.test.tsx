import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import Home from "./page";

afterEach(cleanup);

test("muestra el nombre del CRM y los accesos a Embudo y Cuentas", () => {
  render(<Home />);
  expect(screen.getByRole("heading", { name: "Yggdrasil" })).toBeDefined();
  expect(
    screen.getByRole("link", { name: /Embudo/ }).getAttribute("href"),
  ).toBe("/embudo");
  expect(
    screen.getByRole("link", { name: /Cuentas/ }).getAttribute("href"),
  ).toBe("/cuentas");
});
