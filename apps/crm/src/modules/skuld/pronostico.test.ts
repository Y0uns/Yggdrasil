// @vitest-environment node
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, describe, expect, test } from "vitest";
import * as schema from "../../db/schema";
import { calcularPronostico } from "./pronostico";

const DUENO = "00000000-0000-0000-0000-000000000001";
const META = { monto: 10_000_000, desde: "2026-12-01", hasta: "2026-12-31" };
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

const abierta = (
  titulo: string,
  monto: number,
  probabilidad: number,
  fechaCierreEstimada: string | null,
) =>
  db.insert(schema.oportunidades).values({
    cuentaId,
    titulo,
    monto,
    etapaId,
    probabilidad,
    fechaCierreEstimada,
    duenoId: DUENO,
  });

const ganada = (titulo: string, monto: number, cerradaEn: string) =>
  db.insert(schema.oportunidades).values({
    cuentaId,
    titulo,
    monto,
    etapaId,
    probabilidad: 100,
    estado: "ganada",
    cerradaEn: new Date(cerradaEn),
    duenoId: DUENO,
  });

describe("calcularPronostico", () => {
  test("sin negocios: todo en cero y la meta entera por cubrir", async () => {
    expect(await calcularPronostico(db, META)).toEqual({
      ganado: 0,
      pronostico: 0,
      proyectado: 0,
      faltante: 10_000_000,
      porcentajeGanado: 0,
      porcentajeProyectado: 0,
      negocios: [],
      sinFecha: { ponderado: 0, negocios: [] },
    });
  });

  test("pondera cada negocio abierto por su probabilidad", async () => {
    await abierta("A", 4_000_000, 50, "2026-12-10"); // 2.000.000
    await abierta("B", 1_000_000, 25, "2026-12-20"); // 250.000
    const r = await calcularPronostico(db, META);
    expect(r.pronostico).toBe(2_250_000);
    expect(r.proyectado).toBe(2_250_000);
    expect(r.faltante).toBe(7_750_000);
    expect(r.porcentajeProyectado).toBeCloseTo(22.5);
  });

  test("ordena el detalle por lo que más aporta e incluye el aporte", async () => {
    await abierta("Chico", 1_000_000, 25, "2026-12-20");
    await abierta("Grande", 4_000_000, 50, "2026-12-10");
    const { negocios } = await calcularPronostico(db, META);
    expect(negocios.map((n) => [n.titulo, n.aporte])).toEqual([
      ["Grande", 2_000_000],
      ["Chico", 250_000],
    ]);
    expect(negocios[0]).toMatchObject({
      cuentaNombre: "Minera",
      monto: 4_000_000,
      probabilidad: 50,
      fechaCierreEstimada: "2026-12-10",
    });
  });

  test("solo cuenta fechas dentro del período, bordes incluidos", async () => {
    await abierta("Primer día", 1_000_000, 100, "2026-12-01");
    await abierta("Último día", 1_000_000, 100, "2026-12-31");
    await abierta("Antes", 1_000_000, 100, "2026-11-30");
    await abierta("Después", 1_000_000, 100, "2027-01-01");
    const { negocios, pronostico } = await calcularPronostico(db, META);
    expect(negocios.map((n) => n.titulo).sort()).toEqual([
      "Primer día",
      "Último día",
    ]);
    expect(pronostico).toBe(2_000_000);
  });

  test("lo ganado dentro del período cuenta aparte, con día de Chile", async () => {
    await ganada("Ganada en período", 3_000_000, "2026-12-10T15:00:00Z");
    await ganada("Ganada antes", 9_000_000, "2026-11-20T15:00:00Z");
    // 01:00 UTC del 1 de enero aún es 31 de diciembre en Santiago.
    await ganada("Ganada fin de año", 1_000_000, "2027-01-01T01:00:00Z");
    // 02:00 UTC del 1 de diciembre aún es 30 de noviembre en Santiago.
    await ganada("Ganada antes por zona", 5_000_000, "2026-12-01T02:00:00Z");
    const r = await calcularPronostico(db, META);
    expect(r.ganado).toBe(4_000_000);
    expect(r.porcentajeGanado).toBeCloseTo(40);
  });

  test("proyectado = ganado + pronóstico, y el faltante nunca es negativo", async () => {
    await ganada("Ganada", 8_000_000, "2026-12-05T15:00:00Z");
    await abierta("Abierta", 5_000_000, 100, "2026-12-20");
    const r = await calcularPronostico(db, META);
    expect(r.proyectado).toBe(13_000_000);
    expect(r.faltante).toBe(0);
    expect(r.porcentajeProyectado).toBeCloseTo(130);
  });

  test("las perdidas no cuentan", async () => {
    await db.insert(schema.oportunidades).values({
      cuentaId,
      titulo: "Perdida",
      monto: 7_000_000,
      etapaId,
      probabilidad: 0,
      estado: "perdida",
      motivoPerdida: "Precio",
      cerradaEn: new Date("2026-12-10T15:00:00Z"),
      fechaCierreEstimada: "2026-12-12",
      duenoId: DUENO,
    });
    const r = await calcularPronostico(db, META);
    expect(r.ganado + r.pronostico).toBe(0);
  });

  test("los negocios sin fecha van aparte, ponderados, y no suman al pronóstico", async () => {
    await abierta("Sin fecha", 2_000_000, 50, null);
    const r = await calcularPronostico(db, META);
    expect(r.pronostico).toBe(0);
    expect(r.sinFecha.ponderado).toBe(1_000_000);
    expect(r.sinFecha.negocios.map((n) => n.titulo)).toEqual(["Sin fecha"]);
  });
});
