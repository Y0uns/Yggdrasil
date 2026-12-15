// @vitest-environment node
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, describe, expect, test } from "vitest";
import * as schema from "../../db/schema";
import { listarCuentas, obtenerFicha } from "./consultas";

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

async function cuenta(nombre: string) {
  const [fila] = await db
    .insert(schema.cuentas)
    .values({ nombre, duenoId: DUENO })
    .returning({ id: schema.cuentas.id });
  return fila.id;
}

const actividad = (cuentaId: string, fecha: string, extra = {}) =>
  db.insert(schema.actividades).values({
    tipo: "nota",
    descripcion: "x",
    cuentaId,
    fecha: new Date(fecha),
    ...extra,
  });

async function oportunidad(
  cuentaId: string,
  extra: Partial<typeof schema.oportunidades.$inferInsert> = {},
) {
  const [fila] = await db
    .insert(schema.oportunidades)
    .values({
      cuentaId,
      titulo: "Venta",
      etapaId,
      probabilidad: 10,
      duenoId: DUENO,
      ...extra,
    })
    .returning({ id: schema.oportunidades.id });
  return fila.id;
}

describe("listarCuentas", () => {
  test("parte por quien lleva más tiempo sin contacto; sin actividades va primero", async () => {
    const reciente = await cuenta("Reciente");
    const antigua = await cuenta("Antigua");
    await cuenta("Nunca");
    await actividad(reciente, "2026-12-10T12:00:00Z");
    await actividad(antigua, "2026-10-01T12:00:00Z");
    await actividad(antigua, "2026-11-01T12:00:00Z");

    const filas = await listarCuentas(db);
    expect(filas.map((f) => f.nombre)).toEqual([
      "Nunca",
      "Antigua",
      "Reciente",
    ]);
    expect(filas[0].ultimaActividad).toBeNull();
    expect(filas[1].ultimaActividad).toEqual(new Date("2026-11-01T12:00:00Z"));
  });

  test("cuenta solo las oportunidades abiertas, sin duplicar por actividades", async () => {
    const c = await cuenta("A");
    await actividad(c, "2026-12-01T12:00:00Z");
    await actividad(c, "2026-12-02T12:00:00Z");
    await actividad(c, "2026-12-03T12:00:00Z");
    await oportunidad(c);
    await oportunidad(c);
    await oportunidad(c, {
      estado: "ganada",
      probabilidad: 100,
      cerradaEn: new Date("2026-12-01T12:00:00Z"),
    });
    const [fila] = await listarCuentas(db);
    expect(fila.oportunidadesAbiertas).toBe(2);
  });

  test("busca por nombre sin distinguir mayúsculas", async () => {
    await cuenta("Minera Norte");
    await cuenta("Retail Sur");
    expect((await listarCuentas(db, "minera")).map((f) => f.nombre)).toEqual([
      "Minera Norte",
    ]);
    expect(await listarCuentas(db, "zzz")).toEqual([]);
  });

  test("los comodines de la búsqueda se toman literalmente", async () => {
    await cuenta("Minera Norte");
    await cuenta("100% Frío");
    expect((await listarCuentas(db, "%")).map((f) => f.nombre)).toEqual([
      "100% Frío",
    ]);
    expect(await listarCuentas(db, "_")).toEqual([]);
  });

  test("una búsqueda en blanco devuelve todo", async () => {
    await cuenta("A");
    await cuenta("B");
    expect(await listarCuentas(db, "   ")).toHaveLength(2);
  });
});

describe("obtenerFicha", () => {
  test("devuelve null si la cuenta no existe o el id no es válido", async () => {
    expect(
      await obtenerFicha(db, "22222222-2222-4222-8222-222222222222"),
    ).toBeNull();
    expect(await obtenerFicha(db, "no-es-uuid")).toBeNull();
  });

  test("trae contactos, oportunidades y actividades con sus nombres", async () => {
    const c = await cuenta("A");
    const [ana] = await db
      .insert(schema.contactos)
      .values({ cuentaId: c, nombre: "Ana" })
      .returning({ id: schema.contactos.id });
    await db.insert(schema.contactos).values({ cuentaId: c, nombre: "Aldo" });
    const cerrada = await oportunidad(c, {
      titulo: "Vieja",
      estado: "perdida",
      probabilidad: 0,
      motivoPerdida: "Precio",
      cerradaEn: new Date("2026-11-01T12:00:00Z"),
    });
    const abierta = await oportunidad(c, { titulo: "Nueva" });
    await actividad(c, "2026-12-01T12:00:00Z", {
      contactoId: ana.id,
      oportunidadId: abierta,
    });
    await actividad(c, "2026-12-09T12:00:00Z");

    const ficha = await obtenerFicha(db, c);
    expect(ficha?.cuenta.nombre).toBe("A");
    expect(ficha?.contactos.map((x) => x.nombre)).toEqual(["Aldo", "Ana"]);
    expect(ficha?.oportunidades.map((o) => o.id)).toEqual([abierta, cerrada]);
    expect(ficha?.oportunidades[0].etapa).toBe("Prospecto");
    expect(ficha?.actividades.map((a) => a.fecha)).toEqual([
      new Date("2026-12-09T12:00:00Z"),
      new Date("2026-12-01T12:00:00Z"),
    ]);
    expect(ficha?.actividades[1]).toMatchObject({
      contactoNombre: "Ana",
      oportunidadTitulo: "Nueva",
    });
  });

  test("no mezcla datos de otras cuentas", async () => {
    const a = await cuenta("A");
    const b = await cuenta("B");
    await oportunidad(b);
    await actividad(b, "2026-12-01T12:00:00Z");
    const ficha = await obtenerFicha(db, a);
    expect(ficha?.oportunidades).toEqual([]);
    expect(ficha?.actividades).toEqual([]);
  });
});
