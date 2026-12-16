// @vitest-environment node
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, expect, test } from "vitest";
import * as schema from "../../db/schema";
import { cargarExistentes, importarPlan } from "./operaciones";
import { armarPlan } from "./plan";

const DUENO = "00000000-0000-0000-0000-000000000001";
let db: ReturnType<typeof drizzle<typeof schema>>;
const MAPEO = ["empresa", "rut", "contacto", "correo"] as const;
const fila = (numero: number, ...celdas: string[]) => ({ numero, celdas });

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
});

test("importa empresas y contactos a nombre del usuario, y una segunda vez no duplica nada", async () => {
  const filas = [
    fila(2, "Acme", "76.123.456-7", "Ana", "ana@example.com"),
    fila(3, "Acme", "76.123.456-7", "Luis", "luis@example.com"),
    fila(4, "Beta", "", "", ""),
  ];
  const plan = armarPlan(filas, [...MAPEO], await cargarExistentes(db));
  expect(await importarPlan(db, plan, DUENO)).toEqual({
    empresas: 2,
    contactos: 2,
  });

  const cuentas = await db.select().from(schema.cuentas);
  expect(cuentas.map((c) => c.nombre).sort()).toEqual(["Acme", "Beta"]);
  expect(
    cuentas.every((c) => c.duenoId === DUENO && c.ficticio === false),
  ).toBe(true);
  const contactos = await db.select().from(schema.contactos);
  const acme = cuentas.find((c) => c.nombre === "Acme")!;
  expect(contactos.every((c) => c.cuentaId === acme.id)).toBe(true);

  const segundo = armarPlan(filas, [...MAPEO], await cargarExistentes(db));
  expect(segundo.resumen).toMatchObject({
    empresasNuevas: 0,
    empresasExistentes: 2,
    contactosNuevos: 0,
    contactosOmitidos: 2,
  });
  expect(await importarPlan(db, segundo, DUENO)).toEqual({
    empresas: 0,
    contactos: 0,
  });
  expect(await db.select().from(schema.cuentas)).toHaveLength(2);
});

test("agrega contactos nuevos a una empresa que ya existía", async () => {
  await db
    .insert(schema.cuentas)
    .values({ nombre: "Acme", rut: "76.123.456-7", duenoId: DUENO });
  const plan = armarPlan(
    [fila(2, "Acme", "76123456-7", "Eva", "eva@example.com")],
    [...MAPEO],
    await cargarExistentes(db),
  );
  await importarPlan(db, plan, DUENO);
  expect(await db.select().from(schema.cuentas)).toHaveLength(1);
  expect((await db.select().from(schema.contactos))[0].nombre).toBe("Eva");
});

test("es todo o nada: si falla, no queda nada a medias", async () => {
  const plan = armarPlan(
    [fila(2, "Acme", "", "Ana", "ana@example.com")],
    [...MAPEO],
    await cargarExistentes(db),
  );
  plan.contactosNuevos[0].cuentaId = "00000000-0000-4000-8000-000000000000"; // no existe
  await expect(importarPlan(db, plan, DUENO)).rejects.toThrow();
  expect(await db.select().from(schema.cuentas)).toHaveLength(0);
});
