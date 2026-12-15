// @vitest-environment node
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, describe, expect, test } from "vitest";
import * as schema from "../../db/schema";
import { listarAlertas } from "./alertas";

const DUENO = "00000000-0000-0000-0000-000000000001";
// 15 de diciembre de 2026, mediodía en Chile.
const AHORA = new Date("2026-12-15T15:00:00Z");
const hace = (dias: number) =>
  new Date(Date.UTC(2026, 11, 15 - dias, 12, 0, 0));
const dia = (dias: number) => hace(dias).toISOString().slice(0, 10);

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

const negocio = async (
  cuentaId: string,
  extra: Partial<typeof schema.oportunidades.$inferInsert> = {},
) =>
  (
    await db
      .insert(schema.oportunidades)
      .values({
        cuentaId,
        titulo: "Negocio",
        etapaId,
        probabilidad: 10,
        duenoId: DUENO,
        etapaDesde: hace(1),
        ...extra,
      })
      .returning({ id: schema.oportunidades.id })
  )[0].id;

const actividad = (
  cuentaId: string,
  diasAtras: number,
  seguimiento: string | null = null,
  descripcion = "x",
) =>
  db.insert(schema.actividades).values({
    tipo: "llamada",
    descripcion,
    cuentaId,
    fecha: hace(diasAtras),
    fechaSeguimiento: seguimiento,
  });

describe("listarAlertas", () => {
  test("sin nada que avisar, todo en orden", async () => {
    const c = await cuenta("Minera");
    await negocio(c);
    await actividad(c, 2);
    const alertas = await listarAlertas(db, AHORA);
    expect(alertas).toMatchObject({
      total: 0,
      proximosPasos: [],
      cierresVencidos: [],
      sinContacto: [],
      estancados: [],
    });
  });

  describe("próximos pasos", () => {
    test("avisa el que venció o vence hoy, no el que viene", async () => {
      const a = await cuenta("A");
      const b = await cuenta("B");
      const c = await cuenta("C");
      await actividad(a, 5, dia(3), "Mandar propuesta");
      await actividad(b, 5, dia(0));
      await actividad(c, 5, dia(-2));
      const { proximosPasos } = await listarAlertas(db, AHORA);
      expect(proximosPasos.map((p) => [p.cuentaNombre, p.diasVencido])).toEqual(
        [
          ["A", 3],
          ["B", 0],
        ],
      );
      expect(proximosPasos[0].descripcion).toBe("Mandar propuesta");
    });

    test("se da por atendido si después hubo otra actividad en la cuenta", async () => {
      const a = await cuenta("A");
      await actividad(a, 10, dia(5));
      await actividad(a, 2);
      expect((await listarAlertas(db, AHORA)).proximosPasos).toEqual([]);
    });
  });

  describe("cierres vencidos", () => {
    test("solo abiertas con fecha estimada anterior a hoy, las más atrasadas primero", async () => {
      const c = await cuenta("Minera");
      await negocio(c, { titulo: "Atrasado 2", fechaCierreEstimada: dia(2) });
      await negocio(c, { titulo: "Atrasado 9", fechaCierreEstimada: dia(9) });
      await negocio(c, { titulo: "Hoy", fechaCierreEstimada: dia(0) });
      await negocio(c, { titulo: "Futuro", fechaCierreEstimada: dia(-5) });
      await negocio(c, { titulo: "Sin fecha" });
      await negocio(c, {
        titulo: "Ganado",
        fechaCierreEstimada: dia(30),
        estado: "ganada",
        probabilidad: 100,
        cerradaEn: hace(20),
      });
      const { cierresVencidos } = await listarAlertas(db, AHORA);
      expect(cierresVencidos.map((o) => [o.titulo, o.diasAtraso])).toEqual([
        ["Atrasado 9", 9],
        ["Atrasado 2", 2],
      ]);
    });
  });

  describe("sin contacto", () => {
    test("más de 30 días, solo en cuentas con negocios abiertos", async () => {
      const justo = await cuenta("Justo 30");
      const pasado = await cuenta("Pasado 31");
      const sinNegocio = await cuenta("Sin negocio");
      const cerrado = await cuenta("Solo cerrado");
      await negocio(justo);
      await negocio(pasado);
      await actividad(justo, 30);
      await actividad(pasado, 31);
      await actividad(sinNegocio, 90);
      await negocio(cerrado, {
        estado: "perdida",
        probabilidad: 0,
        motivoPerdida: "Precio",
        cerradaEn: hace(40),
      });
      await actividad(cerrado, 90);
      const { sinContacto } = await listarAlertas(db, AHORA);
      expect(sinContacto.map((s) => [s.cuentaNombre, s.dias])).toEqual([
        ["Pasado 31", 31],
      ]);
    });

    test("una cuenta con negocio y sin ninguna actividad también avisa", async () => {
      const c = await cuenta("Nueva");
      await negocio(c);
      const { sinContacto } = await listarAlertas(db, AHORA);
      expect(sinContacto).toEqual([
        { cuentaId: c, cuentaNombre: "Nueva", dias: null },
      ]);
    });

    test("cuenta la actividad más reciente, no la primera", async () => {
      const c = await cuenta("Minera");
      await negocio(c);
      await actividad(c, 80);
      await actividad(c, 3);
      expect((await listarAlertas(db, AHORA)).sinContacto).toEqual([]);
    });
  });

  describe("negocios estancados", () => {
    test("más de 21 días en la misma etapa, los más estancados primero", async () => {
      const c = await cuenta("Minera");
      await actividad(c, 1);
      await negocio(c, { titulo: "22 días", etapaDesde: hace(22) });
      await negocio(c, { titulo: "21 días", etapaDesde: hace(21) });
      await negocio(c, { titulo: "60 días", etapaDesde: hace(60) });
      const { estancados } = await listarAlertas(db, AHORA);
      expect(estancados.map((e) => [e.titulo, e.dias])).toEqual([
        ["60 días", 60],
        ["22 días", 22],
      ]);
      expect(estancados[0].etapaNombre).toBeTruthy();
    });
  });

  test("el total suma las cuatro listas", async () => {
    const c = await cuenta("Minera");
    await negocio(c, { fechaCierreEstimada: dia(3), etapaDesde: hace(30) });
    await actividad(c, 40, dia(10));
    const alertas = await listarAlertas(db, AHORA);
    expect(alertas.total).toBe(4);
  });
});
