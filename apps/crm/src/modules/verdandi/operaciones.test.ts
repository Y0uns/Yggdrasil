// @vitest-environment node
import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, describe, expect, test } from "vitest";
import * as schema from "../../db/schema";
import {
  listarCerradasRecientes,
  listarCuentasConContactos,
  listarEmbudo,
  marcarGanada,
  marcarPerdida,
  moverEtapa,
  obtenerOportunidad,
  reabrir,
} from "./operaciones";

const DUENO = "00000000-0000-0000-0000-000000000001";
const AHORA = new Date("2026-12-15T15:00:00Z");
let db: ReturnType<typeof drizzle<typeof schema>>;
let etapas: { id: string; nombre: string; probabilidad: number }[];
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
  etapas = await db
    .select({
      id: schema.etapas.id,
      nombre: schema.etapas.nombre,
      probabilidad: schema.etapas.probabilidad,
    })
    .from(schema.etapas)
    .orderBy(schema.etapas.orden);
  [{ id: cuentaId }] = await db
    .insert(schema.cuentas)
    .values({ nombre: "Minera Norte", duenoId: DUENO })
    .returning({ id: schema.cuentas.id });
});

async function oportunidad(
  extra: Partial<typeof schema.oportunidades.$inferInsert> = {},
) {
  const [fila] = await db
    .insert(schema.oportunidades)
    .values({
      cuentaId,
      titulo: "Venta",
      etapaId: etapas[0].id,
      probabilidad: etapas[0].probabilidad,
      duenoId: DUENO,
      monto: 1000,
      ...extra,
    })
    .returning({ id: schema.oportunidades.id });
  return fila.id;
}

const leer = async (id: string) =>
  (
    await db
      .select()
      .from(schema.oportunidades)
      .where(eq(schema.oportunidades.id, id))
  )[0];

describe("listarEmbudo", () => {
  test("devuelve todas las etapas en orden, con sus abiertas, cantidad y monto", async () => {
    await oportunidad({ monto: 1000 });
    await oportunidad({ monto: 500 });
    await oportunidad({
      etapaId: etapas[3].id,
      probabilidad: 75,
      monto: 2000,
      titulo: "Grande",
    });
    const embudo = await listarEmbudo(db);

    expect(embudo.map((e) => e.nombre)).toEqual(etapas.map((e) => e.nombre));
    expect(embudo[0]).toMatchObject({ cantidad: 2, total: 1500 });
    expect(embudo[1]).toMatchObject({
      cantidad: 0,
      total: 0,
      oportunidades: [],
    });
    expect(embudo[3].oportunidades[0]).toMatchObject({
      titulo: "Grande",
      cuentaNombre: "Minera Norte",
      probabilidad: 75,
    });
  });

  test("no incluye las ganadas ni las perdidas", async () => {
    const id = await oportunidad();
    await marcarGanada(db, id, AHORA);
    await oportunidad();
    const embudo = await listarEmbudo(db);
    expect(embudo[0].cantidad).toBe(1);
  });

  test("ordena por fecha de cierre más cercana; sin fecha al final", async () => {
    await oportunidad({ titulo: "Sin fecha" });
    await oportunidad({ titulo: "Lejana", fechaCierreEstimada: "2027-03-01" });
    await oportunidad({ titulo: "Cercana", fechaCierreEstimada: "2027-01-01" });
    const [primera] = await listarEmbudo(db);
    expect(primera.oportunidades.map((o) => o.titulo)).toEqual([
      "Cercana",
      "Lejana",
      "Sin fecha",
    ]);
  });
});

describe("moverEtapa", () => {
  test("cambia la etapa y toma la probabilidad de la etapa nueva", async () => {
    const id = await oportunidad();
    expect(await moverEtapa(db, id, etapas[2].id)).toBe(true);
    expect(await leer(id)).toMatchObject({
      etapaId: etapas[2].id,
      probabilidad: etapas[2].probabilidad,
      estado: "abierta",
    });
  });

  test("no mueve una oportunidad cerrada ni una etapa inexistente", async () => {
    const id = await oportunidad();
    await marcarGanada(db, id, AHORA);
    expect(await moverEtapa(db, id, etapas[1].id)).toBe(false);
    expect((await leer(id)).etapaId).toBe(etapas[0].id);

    const abierta = await oportunidad();
    const inexistente = "99999999-9999-4999-8999-999999999999";
    expect(await moverEtapa(db, abierta, inexistente)).toBe(false);
    expect(await moverEtapa(db, inexistente, etapas[1].id)).toBe(false);
  });
});

describe("marcarGanada / marcarPerdida / reabrir", () => {
  test("ganada queda al 100 % con fecha de cierre", async () => {
    const id = await oportunidad();
    expect(await marcarGanada(db, id, AHORA)).toBe(true);
    expect(await leer(id)).toMatchObject({
      estado: "ganada",
      probabilidad: 100,
      cerradaEn: AHORA,
      motivoPerdida: null,
    });
  });

  test("perdida queda al 0 % con motivo y fecha de cierre", async () => {
    const id = await oportunidad();
    expect(await marcarPerdida(db, id, "Precio", AHORA)).toBe(true);
    expect(await leer(id)).toMatchObject({
      estado: "perdida",
      probabilidad: 0,
      motivoPerdida: "Precio",
      cerradaEn: AHORA,
    });
  });

  test("no cierra dos veces ni una que no existe", async () => {
    const id = await oportunidad();
    await marcarGanada(db, id, AHORA);
    expect(await marcarPerdida(db, id, "Tarde", AHORA)).toBe(false);
    expect((await leer(id)).estado).toBe("ganada");
    expect(
      await marcarGanada(db, "99999999-9999-4999-8999-999999999999", AHORA),
    ).toBe(false);
  });

  test("reabrir la deja abierta con la probabilidad de su etapa y sin motivo", async () => {
    const id = await oportunidad({
      etapaId: etapas[2].id,
      probabilidad: etapas[2].probabilidad,
    });
    await marcarPerdida(db, id, "Precio", AHORA);
    expect(await reabrir(db, id)).toBe(true);
    expect(await leer(id)).toMatchObject({
      estado: "abierta",
      probabilidad: etapas[2].probabilidad,
      cerradaEn: null,
      motivoPerdida: null,
    });
  });

  test("reabrir una abierta no hace nada", async () => {
    const id = await oportunidad();
    expect(await reabrir(db, id)).toBe(false);
  });
});

describe("listarCerradasRecientes", () => {
  test("lista las más recientes primero y respeta el límite", async () => {
    const a = await oportunidad({ titulo: "A" });
    const b = await oportunidad({ titulo: "B" });
    const c = await oportunidad({ titulo: "C" });
    await marcarGanada(db, a, new Date("2026-12-01T12:00:00Z"));
    await marcarPerdida(db, b, "Precio", new Date("2026-12-10T12:00:00Z"));
    await marcarGanada(db, c, new Date("2026-12-05T12:00:00Z"));

    const lista = await listarCerradasRecientes(db, 2);
    expect(lista.map((o) => o.titulo)).toEqual(["B", "C"]);
    expect(lista[0]).toMatchObject({
      estado: "perdida",
      motivoPerdida: "Precio",
      cuentaNombre: "Minera Norte",
    });
  });
});

describe("obtenerOportunidad", () => {
  test("trae la empresa, la etapa y los contactos de esa empresa", async () => {
    const otra = await db
      .insert(schema.cuentas)
      .values({ nombre: "Otra", duenoId: DUENO })
      .returning({ id: schema.cuentas.id });
    await db.insert(schema.contactos).values([
      { cuentaId, nombre: "Beatriz" },
      { cuentaId, nombre: "Ana" },
      { cuentaId: otra[0].id, nombre: "Ajeno" },
    ]);
    const id = await oportunidad({ titulo: "Contrato" });
    const detalle = await obtenerOportunidad(db, id);
    expect(detalle).toMatchObject({
      titulo: "Contrato",
      cuentaNombre: "Minera Norte",
      etapaNombre: etapas[0].nombre,
    });
    expect(detalle?.contactosCuenta.map((c) => c.nombre)).toEqual([
      "Ana",
      "Beatriz",
    ]);
  });

  test("devuelve null si no existe o el id no es válido", async () => {
    expect(
      await obtenerOportunidad(db, "99999999-9999-4999-8999-999999999999"),
    ).toBeNull();
    expect(await obtenerOportunidad(db, "hola")).toBeNull();
  });
});

describe("listarCuentasConContactos", () => {
  test("anida los contactos en su empresa y ordena por nombre", async () => {
    await db.insert(schema.cuentas).values({ nombre: "Alfa", duenoId: DUENO });
    await db.insert(schema.contactos).values({ cuentaId, nombre: "Ana" });
    const lista = await listarCuentasConContactos(db);
    expect(lista.map((c) => c.nombre)).toEqual(["Alfa", "Minera Norte"]);
    expect(lista[0].contactos).toEqual([]);
    expect(lista[1].contactos.map((c) => c.nombre)).toEqual(["Ana"]);
  });
});
