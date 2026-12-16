// @vitest-environment node
import { afterEach, expect, test, vi } from "vitest";
import { estadoInicial } from "@/lib/estado";
import { guardarDatosEmpresa } from "./acciones";

vi.mock("@/modules/heimdall/servidor", () => ({
  requerirUsuario: async () => ({ id: "x", correo: "demo@example.com" }),
}));

afterEach(() => vi.unstubAllEnvs());

test("en la demo no se puede subir un logo", async () => {
  vi.stubEnv("MODO_DEMO", "1");
  vi.stubEnv("DEMO_USUARIO_ID", "00000000-0000-4000-8000-000000000001");
  const datos = new FormData();
  datos.set("nombre", "Comercial Demo SpA");
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0]);
  datos.set("logo", new File([png], "logo.png"));
  const estado = await guardarDatosEmpresa(estadoInicial, datos);
  expect(estado.errores.logo).toBe("En la demo no se pueden subir archivos.");
});
