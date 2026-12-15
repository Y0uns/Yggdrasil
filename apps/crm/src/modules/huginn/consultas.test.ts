// @vitest-environment node
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, describe, expect, test } from "vitest";
import * as schema from "../../db/schema";
import { listarCuentasParaRegistro } from "./consultas";

const DUENO = "00000000-0000-0000-0000-000000000001";
let db: ReturnType<typeof drizzle<typeof schema>>;
let etapaId: string;

beforeEach(async () => {
  const pg = new PGlite();
  await pg.exec(
    "create schema auth; create table auth.users (id uuid primary key);",
  );
  db = drizzle(pg, { schema });
  await migrate(db, { migrationsFolder: "./drizzle" });
  await pg.query("insert into auth.users (id) values ($1)", [DUENO]);
  await db
    .insert(schema.usuarios)
    .values({ id: DUENO, nombre: "Demo", correo: "demo@example.com" });
  [{ id: etapaId }] = await db
    .select({ id: schema.etapas.id })
    .from(schema.etapas)
    .limit(1);
});

const cuenta = async (nombre: string) =>
  (
    await db
      .insert(schema.cuentas)
      .values({ nombre, duenoId: DUENO })
      .returning({ id: schema.cuentas.id })
  )[0].id;

const actividad = (cuentaId: string, fecha: string) =>
  db.insert(schema.actividades).values({
    tipo: "nota",
    descripcion: "x",
    cuentaId,
    fecha: new Date(fecha),
  });

describe("listarCuentasParaRegistro", () => {
  test("primero las que tocaste más recientemente; las sin actividad, al final por nombre", async () => {
    const vieja = await cuenta("Vieja");
    const reciente = await cuenta("Reciente");
    await cuenta("Zeta");
    await cuenta("Alfa");
    await actividad(vieja, "2026-10-01T12:00:00Z");
    await actividad(reciente, "2026-12-10T12:00:00Z");

    const lista = await listarCuentasParaRegistro(db);
    expect(lista.map((c) => c.nombre)).toEqual([
      "Reciente",
      "Vieja",
      "Alfa",
      "Zeta",
    ]);
  });

  test("trae los contactos de cada empresa y solo sus oportunidades abiertas", async () => {
    const id = await cuenta("Minera");
    await db.insert(schema.contactos).values([
      { cuentaId: id, nombre: "Beatriz" },
      { cuentaId: id, nombre: "Ana" },
    ]);
    const base = {
      cuentaId: id,
      etapaId,
      probabilidad: 10,
      duenoId: DUENO,
    };
    await db.insert(schema.oportunidades).values([
      { ...base, titulo: "Abierta" },
      {
        ...base,
        titulo: "Ganada",
        estado: "ganada",
        probabilidad: 100,
        cerradaEn: new Date("2026-12-01T12:00:00Z"),
      },
    ]);

    const [fila] = await listarCuentasParaRegistro(db);
    expect(fila.contactos.map((c) => c.nombre)).toEqual(["Ana", "Beatriz"]);
    expect(fila.oportunidades.map((o) => o.titulo)).toEqual(["Abierta"]);
  });

  test("una actividad reciente en una cuenta no duplica filas", async () => {
    const id = await cuenta("Minera");
    await actividad(id, "2026-12-10T12:00:00Z");
    await actividad(id, "2026-12-11T12:00:00Z");
    await db.insert(schema.contactos).values({ cuentaId: id, nombre: "Ana" });
    expect(await listarCuentasParaRegistro(db)).toHaveLength(1);
  });
});
