import { describe, expect, test } from "vitest";
import { opcionesConexion } from "./opciones";

const SUPABASE =
  "postgresql://postgres.abc:clave@aws-0-x.pooler.supabase.com:6543/postgres";

describe("opcionesConexion", () => {
  test("en Vercel cada instancia abre pocas conexiones", () => {
    expect(opcionesConexion(SUPABASE, { VERCEL: "1" }).max).toBe(3);
    expect(opcionesConexion(SUPABASE, {}).max).toBe(5);
  });

  test("no se queda esperando para siempre y suelta las conexiones quietas", () => {
    const o = opcionesConexion(SUPABASE, {});
    expect(o.connectionTimeoutMillis).toBe(15_000);
    expect(o.idleTimeoutMillis).toBe(10_000);
    expect(o.connectionString).toBe(SUPABASE);
  });

  test("cifra la conexión con Supabase, pero no exige cifrado en una base local", () => {
    expect(opcionesConexion(SUPABASE, {}).ssl).toEqual({
      rejectUnauthorized: false,
    });
    expect(opcionesConexion("postgresql://u:c@localhost:5432/db", {}).ssl).toBe(
      false,
    );
  });
});
