import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import Home from "./page";

afterEach(cleanup);

test("muestra el nombre del CRM", () => {
  render(<Home />);
  expect(screen.getByRole("heading", { name: "Yggdrasil CRM" })).toBeDefined();
});
