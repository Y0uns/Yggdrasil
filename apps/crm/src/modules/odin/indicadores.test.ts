// @vitest-environment node
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, describe, expect, test } from "vitest";
import * as schema from "../../db/schema";
import { calcularIndicadores } from "./indicadores";

const DUENO = "00000000-0000-0000-0000-000000000001";
const NOV = { desde: "2026-11-01", hasta: "2026-11-30" };
let db: ReturnType<typeof drizzle<typeof schema>>;
let etapaId: string;
let cuentaId: string;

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
  [{ id: cuentaId }] = await db
    .insert(schema.cuentas)
    .values({ nombre: "Minera", duenoId: DUENO })
    .returning({ id: schema.cuentas.id });
});

const cerrar = (
  estado: "ganada" | "perdida",
  monto: number,
  creada: string,
  cerrada: string,
) =>
  db.insert(schema.oportunidades).values({
    cuentaId,
    titulo: `${estado} ${monto}`,
    monto,
    etapaId,
    estado,
    probabilidad: estado === "ganada" ? 100 : 0,
    motivoPerdida: estado === "perdida" ? "Precio" : null,
    creadoEn: new Date(creada),
    cerradaEn: new Date(cerrada),
    duenoId: DUENO,
  });

describe("calcularIndicadores", () => {
  test("sin negocios cerrados, nada que calcular (no ceros engañosos)", async () => {
    expect(await calcularIndicadores(db, NOV)).toEqual({
      ganadas: 0,
      perdidas: 0,
      cerradas: 0,
      montoGanado: 0,
      montoPerdido: 0,
      conversion: null,
      conversionMonto: null,
      cicloPromedio: null,
      cicloMediana: null,
      ticketPromedio: null,
    });
  });

  test("conversión en cantidad y en monto", async () => {
    await cerrar(
      "ganada",
      3_000_000,
      "2026-10-01T15:00:00Z",
      "2026-11-10T15:00:00Z",
    );
    await cerrar(
      "perdida",
      1_000_000,
      "2026-10-01T15:00:00Z",
      "2026-11-11T15:00:00Z",
    );
    await cerrar(
      "perdida",
      4_000_000,
      "2026-10-01T15:00:00Z",
      "2026-11-12T15:00:00Z",
    );
    await cerrar(
      "perdida",
      2_000_000,
      "2026-10-01T15:00:00Z",
      "2026-11-13T15:00:00Z",
    );
    const r = await calcularIndicadores(db, NOV);
    expect(r).toMatchObject({ ganadas: 1, perdidas: 3, cerradas: 4 });
    expect(r.conversion).toBeCloseTo(25);
    // 3 de 10 millones cerrados fueron ganados.
    expect(r.conversionMonto).toBeCloseTo(30);
  });

  test("ticket promedio: solo sobre las ganadas", async () => {
    await cerrar(
      "ganada",
      2_000_000,
      "2026-11-01T15:00:00Z",
      "2026-11-10T15:00:00Z",
    );
    await cerrar(
      "ganada",
      4_000_000,
      "2026-11-01T15:00:00Z",
      "2026-11-12T15:00:00Z",
    );
    await cerrar(
      "perdida",
      90_000_000,
      "2026-11-01T15:00:00Z",
      "2026-11-13T15:00:00Z",
    );
    const r = await calcularIndicadores(db, NOV);
    expect(r.ticketPromedio).toBe(3_000_000);
    expect(r.montoGanado).toBe(6_000_000);
  });

  test("ciclo: promedio y mediana de días entre crear y ganar, solo ganadas", async () => {
    // 10, 20 y 90 días: promedio 40, mediana 20 (el largo no distorsiona la mediana).
    await cerrar("ganada", 1, "2026-10-31T15:00:00Z", "2026-11-10T15:00:00Z");
    await cerrar("ganada", 1, "2026-10-21T15:00:00Z", "2026-11-10T15:00:00Z");
    await cerrar("ganada", 1, "2026-08-12T15:00:00Z", "2026-11-10T15:00:00Z");
    await cerrar("perdida", 1, "2026-01-01T15:00:00Z", "2026-11-10T15:00:00Z");
    const r = await calcularIndicadores(db, NOV);
    expect(r.cicloPromedio).toBeCloseTo(40);
    expect(r.cicloMediana).toBe(20);
  });

  test("la mediana con cantidad par promedia los dos del medio", async () => {
    await cerrar("ganada", 1, "2026-10-31T15:00:00Z", "2026-11-10T15:00:00Z"); // 10
    await cerrar("ganada", 1, "2026-10-21T15:00:00Z", "2026-11-10T15:00:00Z"); // 20
    expect((await calcularIndicadores(db, NOV)).cicloMediana).toBe(15);
  });

  test("solo cuenta lo cerrado dentro del período, con día de Chile", async () => {
    await cerrar("ganada", 1, "2026-10-01T15:00:00Z", "2026-10-31T15:00:00Z"); // antes
    await cerrar("ganada", 1, "2026-10-01T15:00:00Z", "2026-12-01T15:00:00Z"); // después
    // 02:00 UTC del 1 de noviembre aún es 31 de octubre en Santiago.
    await cerrar("ganada", 1, "2026-10-01T15:00:00Z", "2026-11-01T02:00:00Z");
    // 02:00 UTC del 1 de diciembre aún es 30 de noviembre en Santiago.
    await cerrar("ganada", 1, "2026-10-01T15:00:00Z", "2026-12-01T02:00:00Z");
    expect((await calcularIndicadores(db, NOV)).ganadas).toBe(1);
  });

  test("las abiertas no cuentan", async () => {
    await db.insert(schema.oportunidades).values({
      cuentaId,
      titulo: "Abierta",
      monto: 5_000_000,
      etapaId,
      probabilidad: 10,
      duenoId: DUENO,
    });
    expect((await calcularIndicadores(db, NOV)).cerradas).toBe(0);
  });

  test("sin período (todo) cuenta todo lo cerrado", async () => {
    await cerrar("ganada", 1, "2020-01-01T15:00:00Z", "2020-02-01T15:00:00Z");
    await cerrar("perdida", 1, "2026-01-01T15:00:00Z", "2026-02-01T15:00:00Z");
    expect(await calcularIndicadores(db, null)).toMatchObject({
      ganadas: 1,
      perdidas: 1,
    });
  });
});
