// @vitest-environment node
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import * as schema from "@/db/schema";

const DEMO = "00000000-0000-4000-8000-000000000001";
const REAL = "00000000-0000-4000-8000-000000000002";
let pg: PGlite;
let db: ReturnType<typeof drizzle<typeof schema>>;

vi.mock("@/db/client", () => ({ obtenerDb: () => db }));
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  connection: vi.fn(async () => {}),
}));

beforeEach(async () => {
  pg = new PGlite();
  await pg.exec(
    "create schema auth; create table auth.users (id uuid primary key, email text);",
  );
  db = drizzle(pg, { schema });
  await migrate(db, { migrationsFolder: "./drizzle" });
  await pg.query("insert into auth.users values ($1, $2), ($3, $4)", [
    DEMO,
    "demo@example.com",
    REAL,
    "persona@empresa.cl",
  ]);
});

afterEach(() => vi.unstubAllEnvs());

const activarDemo = (id: string) => {
  vi.stubEnv("MODO_DEMO", "1");
  vi.stubEnv("DEMO_USUARIO_ID", id);
};

describe("esDemo", () => {
  test("solo con MODO_DEMO=1 y un id de usuario válido", async () => {
    const { esDemo } = await import("./entorno");
    expect(esDemo({})).toBe(false);
    expect(esDemo({ MODO_DEMO: "1" })).toBe(false);
    expect(esDemo({ MODO_DEMO: "1", DEMO_USUARIO_ID: "x" })).toBe(false);
    expect(esDemo({ DEMO_USUARIO_ID: DEMO })).toBe(false);
    expect(esDemo({ MODO_DEMO: "1", DEMO_USUARIO_ID: DEMO })).toBe(true);
  });
});

describe("requerirUsuario en modo demo", () => {
  test("entra con el usuario de demostración y crea su fila", async () => {
    activarDemo(DEMO);
    const { requerirUsuario } = await import("./servidor");
    expect(await requerirUsuario()).toEqual({
      id: DEMO,
      correo: "demo@example.com",
    });
    const { rows } = await pg.query("select correo from usuarios");
    expect(rows).toEqual([{ correo: "demo@example.com" }]);
  });

  test("no abre una base real: el correo no es de ejemplo", async () => {
    activarDemo(REAL);
    const { requerirUsuario } = await import("./servidor");
    await expect(requerirUsuario()).rejects.toThrow("Modo demo");
    const { rows } = await pg.query("select 1 from usuarios");
    expect(rows).toEqual([]);
  });

  test("no abre si el usuario no existe en esa base", async () => {
    activarDemo("00000000-0000-4000-8000-000000000009");
    const { requerirUsuario } = await import("./servidor");
    await expect(requerirUsuario()).rejects.toThrow("Modo demo");
  });
});

describe("proxy en modo demo", () => {
  test("no pide sesión y /login lleva a la portada", async () => {
    activarDemo(DEMO);
    const { actualizarSesion } = await import("./sesion");
    const pedir = (ruta: string) =>
      actualizarSesion(new NextRequest(`http://demo.test${ruta}`));

    const negocios = await pedir("/negocios");
    expect(negocios.headers.get("location")).toBeNull();
    const login = await pedir("/login?next=/odin");
    expect(login.headers.get("location")).toBe("http://demo.test/");
  });
});
