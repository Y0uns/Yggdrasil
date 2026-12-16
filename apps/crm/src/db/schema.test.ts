// @vitest-environment node
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, describe, expect, test } from "vitest";

const CIERRE = "2026-12-01T12:00:00Z";

let db: PGlite;
let dueno: string;
let etapa: string;

async function id(sql: string, params: unknown[] = []) {
  const { rows } = await db.query<{ id: string }>(sql, params);
  return rows[0].id;
}

const cuenta = (nombre: string) =>
  id("insert into cuentas (nombre, dueno_id) values ($1, $2) returning id", [
    nombre,
    dueno,
  ]);

const contacto = (cuentaId: string) =>
  id(
    "insert into contactos (cuenta_id, nombre) values ($1, 'Ana') returning id",
    [cuentaId],
  );

function oportunidad(cuentaId: string, campos: Record<string, unknown> = {}) {
  const fila = {
    cuenta_id: cuentaId,
    titulo: "Venta",
    etapa_id: etapa,
    probabilidad: 10,
    dueno_id: dueno,
    ...campos,
  };
  const columnas = Object.keys(fila);
  return id(
    `insert into oportunidades (${columnas.join(",")})
     values (${columnas.map((_, i) => `$${i + 1}`).join(",")}) returning id`,
    Object.values(fila),
  );
}

const actividad = (cuentaId: string, columna: string, valor: string) =>
  db.query(
    `insert into actividades (tipo, descripcion, cuenta_id, ${columna})
     values ('nota', 'x', $1, $2)`,
    [cuentaId, valor],
  );

const contar = async (tabla: string) =>
  (await db.query(`select 1 from ${tabla}`)).rows.length;

const borrar = (tabla: string, fila: string) =>
  db.query(`delete from ${tabla} where id = $1`, [fila]);

beforeEach(async () => {
  db = new PGlite();
  // En Supabase el esquema auth ya existe.
  await db.exec(
    "create schema auth; create table auth.users (id uuid primary key);",
  );
  await migrate(drizzle(db), { migrationsFolder: "./drizzle" });
  dueno = "00000000-0000-0000-0000-000000000001";
  await db.query("insert into auth.users (id) values ($1)", [dueno]);
  await db.query(
    "insert into usuarios (id, nombre, correo) values ($1, 'Demo', 'demo@example.com')",
    [dueno],
  );
  etapa = await id("select id from etapas where orden = 1");
});

describe("modelo de datos", () => {
  test("parte con las cuatro etapas del embudo", async () => {
    const { rows } = await db.query(
      "select nombre, probabilidad from etapas order by orden",
    );
    expect(rows).toEqual([
      { nombre: "Prospecto", probabilidad: 10 },
      { nombre: "Calificada", probabilidad: 25 },
      { nombre: "Propuesta enviada", probabilidad: 50 },
      { nombre: "Negociación", probabilidad: 75 },
    ]);
  });

  test("todas las tablas tienen seguridad por filas y ninguna política", async () => {
    const tablas = await db.query<{ relname: string; rls: boolean }>(
      `select relname, relrowsecurity as rls from pg_class
       where relkind = 'r' and relnamespace = 'public'::regnamespace
       order by relname`,
    );
    expect(tablas.rows).toEqual(
      [
        "actividades",
        "contactos",
        "cotizaciones",
        "cuentas",
        "datos_empresa",
        "etapas",
        "lineas_cotizacion",
        "metas",
        "oportunidades",
        "usuarios",
      ].map((relname) => ({ relname, rls: true })),
    );
    expect((await db.query("select 1 from pg_policies")).rows).toEqual([]);
  });

  test("una oportunidad perdida exige motivo y probabilidad 0", async () => {
    const c = await cuenta("A");
    const perdida = {
      estado: "perdida",
      probabilidad: 0,
      cerrada_en: CIERRE,
    };
    await expect(oportunidad(c, perdida)).rejects.toThrow();
    await expect(
      oportunidad(c, { ...perdida, motivo_perdida: "  " }),
    ).rejects.toThrow();
    await expect(
      oportunidad(c, {
        ...perdida,
        probabilidad: 10,
        motivo_perdida: "Precio",
      }),
    ).rejects.toThrow();
    await oportunidad(c, { ...perdida, motivo_perdida: "Precio" });
  });

  test("una oportunidad ganada queda en 100 %", async () => {
    const c = await cuenta("A");
    const ganada = { estado: "ganada", cerrada_en: CIERRE };
    await expect(
      oportunidad(c, { ...ganada, probabilidad: 75 }),
    ).rejects.toThrow();
    await oportunidad(c, { ...ganada, probabilidad: 100 });
  });

  test("la fecha de cierre existe solo en oportunidades ganadas o perdidas", async () => {
    const c = await cuenta("A");
    await expect(oportunidad(c, { cerrada_en: CIERRE })).rejects.toThrow();
    await expect(
      oportunidad(c, { estado: "ganada", probabilidad: 100 }),
    ).rejects.toThrow();
    await oportunidad(c, {
      estado: "ganada",
      probabilidad: 100,
      cerrada_en: CIERRE,
    });
  });

  test("rechaza probabilidad fuera de rango y montos negativos", async () => {
    const c = await cuenta("A");
    await expect(oportunidad(c, { probabilidad: 101 })).rejects.toThrow();
    await expect(oportunidad(c, { monto: -1 })).rejects.toThrow();
  });

  test("no mezcla contactos ni oportunidades de otra cuenta", async () => {
    const a = await cuenta("A");
    const b = await cuenta("B");
    const contactoB = await contacto(b);
    const oportunidadB = await oportunidad(b);
    await expect(oportunidad(a, { contacto_id: contactoB })).rejects.toThrow();
    await expect(actividad(a, "contacto_id", contactoB)).rejects.toThrow();
    await expect(
      actividad(a, "oportunidad_id", oportunidadB),
    ).rejects.toThrow();
  });

  test("no borra una cuenta con oportunidades", async () => {
    const c = await cuenta("A");
    await oportunidad(c);
    await expect(borrar("cuentas", c)).rejects.toThrow();
  });

  test("al borrar una cuenta sin oportunidades se van sus contactos y actividades", async () => {
    const c = await cuenta("A");
    await actividad(c, "contacto_id", await contacto(c));
    await borrar("cuentas", c);
    expect(await contar("contactos")).toBe(0);
    expect(await contar("actividades")).toBe(0);
  });

  test("no borra un contacto ni una oportunidad con historial", async () => {
    const c = await cuenta("A");
    const persona = await contacto(c);
    const venta = await oportunidad(c);
    await actividad(c, "contacto_id", persona);
    await actividad(c, "oportunidad_id", venta);
    await expect(borrar("contactos", persona)).rejects.toThrow();
    await expect(borrar("oportunidades", venta)).rejects.toThrow();
  });
});
