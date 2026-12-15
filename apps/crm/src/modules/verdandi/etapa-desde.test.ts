// @vitest-environment node
import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, describe, expect, test } from "vitest";
import * as schema from "../../db/schema";
import { moverEtapa, reabrir, marcarGanada } from "./operaciones";

const DUENO = "00000000-0000-0000-0000-000000000001";
const ANTES = new Date("2026-11-01T12:00:00Z");
const AHORA = new Date("2026-12-15T15:00:00Z");
let db: ReturnType<typeof drizzle<typeof schema>>;
let etapas: { id: string }[];
let oportunidadId: string;

const etapaDesde = async () =>
  (
    await db
      .select({ d: schema.oportunidades.etapaDesde })
      .from(schema.oportunidades)
      .where(eq(schema.oportunidades.id, oportunidadId))
  )[0].d;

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
  etapas = await db
    .select({ id: schema.etapas.id })
    .from(schema.etapas)
    .orderBy(schema.etapas.orden);
  const [{ id: cuentaId }] = await db
    .insert(schema.cuentas)
    .values({ nombre: "Minera", duenoId: DUENO })
    .returning({ id: schema.cuentas.id });
  [{ id: oportunidadId }] = await db
    .insert(schema.oportunidades)
    .values({
      cuentaId,
      titulo: "Negocio",
      etapaId: etapas[0].id,
      probabilidad: 10,
      duenoId: DUENO,
      etapaDesde: ANTES,
    })
    .returning({ id: schema.oportunidades.id });
});

describe("etapaDesde", () => {
  test("cambiar de etapa reinicia el conteo", async () => {
    await moverEtapa(db, oportunidadId, etapas[1].id, AHORA);
    expect(await etapaDesde()).toEqual(AHORA);
  });

  test("soltarla en la misma etapa no lo reinicia", async () => {
    await moverEtapa(db, oportunidadId, etapas[0].id, AHORA);
    expect(await etapaDesde()).toEqual(ANTES);
  });

  test("reabrir una cerrada empieza el conteo de nuevo", async () => {
    await marcarGanada(db, oportunidadId, ANTES);
    await reabrir(db, oportunidadId, AHORA);
    expect(await etapaDesde()).toEqual(AHORA);
  });

  test("una oportunidad nueva parte con la fecha de creación", async () => {
    const [{ id, etapaDesde: desde }] = await db
      .insert(schema.oportunidades)
      .values({
        cuentaId: (await db.select().from(schema.cuentas))[0].id,
        titulo: "Otra",
        etapaId: etapas[0].id,
        probabilidad: 10,
        duenoId: DUENO,
      })
      .returning({
        id: schema.oportunidades.id,
        etapaDesde: schema.oportunidades.etapaDesde,
      });
    expect(id).toBeDefined();
    expect(Math.abs(desde.getTime() - Date.now())).toBeLessThan(60_000);
  });
});
