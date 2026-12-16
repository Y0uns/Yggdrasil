// @vitest-environment node
import { afterEach, expect, test, vi } from "vitest";
import { importar, leerArchivo, previsualizar } from "./acciones";

vi.mock("@/modules/heimdall/servidor", () => ({
  requerirUsuario: async () => ({ id: "x", correo: "demo@example.com" }),
}));

afterEach(() => vi.unstubAllEnvs());

test("en la demo no se puede leer, previsualizar ni importar archivos", async () => {
  vi.stubEnv("MODO_DEMO", "1");
  vi.stubEnv("DEMO_USUARIO_ID", "00000000-0000-4000-8000-000000000001");
  const datos = new FormData();
  datos.set("archivo", new File(["nombre\nAcme"], "a.csv"));
  for (const accion of [leerArchivo, previsualizar, importar]) {
    expect(await accion(datos)).toEqual({
      ok: false,
      error: "En la demo no se pueden subir archivos.",
    });
  }
});
