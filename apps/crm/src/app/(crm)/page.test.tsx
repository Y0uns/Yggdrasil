import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import Home from "./page";

afterEach(cleanup);

test("muestra el nombre del CRM y los accesos a Negocios, Cuentas, Huginn, Gjallarhorn, Skuld, Odín, Bragi, Ratatoskr y la Guía", () => {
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
  expect(
    screen.getByRole("link", { name: /Gjallarhorn/ }).getAttribute("href"),
  ).toBe("/gjallarhorn");
  expect(screen.getByRole("link", { name: /Skuld/ }).getAttribute("href")).toBe(
    "/skuld",
  );
  expect(screen.getByRole("link", { name: /Odín/ }).getAttribute("href")).toBe(
    "/odin",
  );
  expect(screen.getByRole("link", { name: /Bragi/ }).getAttribute("href")).toBe(
    "/bragi",
  );
  expect(
    screen.getByRole("link", { name: /Ratatoskr/ }).getAttribute("href"),
  ).toBe("/ratatoskr");
  expect(screen.getByRole("link", { name: /Guía/ }).getAttribute("href")).toBe(
    "/guia",
  );
});
