import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import DisenoCrm from "./layout";
import Ratatoskr from "./ratatoskr/page";

vi.mock("next/navigation", () => ({ usePathname: () => "/ratatoskr" }));
vi.mock("@/modules/heimdall/servidor", () => ({
  requerirUsuario: async () => ({ id: "x", correo: "demo@example.com" }),
}));
vi.mock("@/modules/heimdall/acciones", () => ({ cerrarSesion: vi.fn() }));
vi.mock("@/modules/ratatoskr/acciones", () => ({}));
vi.mock("@/db/client", () => ({ obtenerDb: () => ({}) }));
vi.mock("@/modules/gjallarhorn/alertas", () => ({
  listarAlertas: async () => ({ total: 0 }),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

const activarDemo = () => {
  vi.stubEnv("MODO_DEMO", "1");
  vi.stubEnv("DEMO_USUARIO_ID", "00000000-0000-4000-8000-000000000001");
};

test("la demo avisa que los datos son ficticios y no muestra «Salir»", async () => {
  activarDemo();
  render(await DisenoCrm({ children: null }));
  expect(screen.getByText("Demo con datos ficticios.")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Salir" })).toBeNull();
});

test("fuera de la demo no hay aviso y sí «Salir»", async () => {
  vi.stubEnv("MODO_DEMO", "");
  render(await DisenoCrm({ children: null }));
  expect(screen.queryByText("Demo con datos ficticios.")).toBeNull();
  expect(screen.getByRole("button", { name: "Salir" })).toBeTruthy();
});

test("en la demo, Importar explica en vez de pedir un archivo", async () => {
  activarDemo();
  const { container } = render(await Ratatoskr());
  expect(screen.getByText(/no se pueden subir archivos/)).toBeTruthy();
  expect(container.querySelector('input[type="file"]')).toBeNull();
});
