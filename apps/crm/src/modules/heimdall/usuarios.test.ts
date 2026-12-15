// @vitest-environment node
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, expect, test } from "vitest";
import * as schema from "@/db/schema";
import { asegurarUsuario } from "./usuarios";

const ID = "00000000-0000-0000-0000-000000000001";
let pg: PGlite;
let db: ReturnType<typeof drizzle<typeof schema>>;

beforeEach(async () => {
  pg = new PGlite();
  await pg.exec(
    "create schema auth; create table auth.users (id uuid primary key);",
  );
  db = drizzle(pg, { schema });
  await migrate(db, { migrationsFolder: "./drizzle" });
  await pg.query("insert into auth.users (id) values ($1)", [ID]);
});

test("crea el usuario con el nombre sacado del correo", async () => {
  await asegurarUsuario(db, { id: ID, correo: "ana.perez@empresa.cl" });
  const { rows } = await pg.query("select nombre, correo from usuarios");
  expect(rows).toEqual([
    { nombre: "ana.perez", correo: "ana.perez@empresa.cl" },
  ]);
});

test("entrar dos veces no duplica y actualiza el correo", async () => {
  await asegurarUsuario(db, { id: ID, correo: "ana@empresa.cl" });
  await asegurarUsuario(db, { id: ID, correo: "ana@nuevo.cl" });
  const { rows } = await pg.query("select nombre, correo from usuarios");
  expect(rows).toEqual([{ nombre: "ana", correo: "ana@nuevo.cl" }]);
});
