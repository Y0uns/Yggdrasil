// @vitest-environment node
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, describe, expect, test } from "vitest";
import * as schema from "../../db/schema";
import {
  APELLIDOS,
  CARGOS,
  CIUDADES,
  NOMBRES_FEMENINOS,
  NOMBRES_MASCULINOS,
  SERVICIOS,
  esRutValido,
} from "./chile";
import { generarDatos, type EtapaRef } from "./generar";
import { limpiarFicticios, sembrar, verificarSiembra } from "./sembrar";

const DUENO = "00000000-0000-0000-0000-000000000001";
const AHORA = new Date("2026-12-15T12:00:00Z");

let pg: PGlite;
let db: ReturnType<typeof drizzle<typeof schema>>;
let etapas: EtapaRef[];

const generar = (semilla: number, cantidadCuentas = 12) =>
  generarDatos({
    semilla,
    cantidadCuentas,
    duenoId: DUENO,
    etapas,
    ahora: AHORA,
  });

const contar = async (tabla: string) =>
  (await pg.query(`select 1 from ${tabla}`)).rows.length;

beforeEach(async () => {
  pg = new PGlite();
  await pg.exec(
    "create schema auth; create table auth.users (id uuid primary key);",
  );
  db = drizzle(pg, { schema });
  await migrate(db, { migrationsFolder: "./drizzle" });
  await pg.query("insert into auth.users (id) values ($1)", [DUENO]);
  await pg.query(
    "insert into usuarios (id, nombre, correo) values ($1, 'Demo', 'demo@example.com')",
    [DUENO],
  );
  etapas = await db.select().from(schema.etapas);
});

describe("generarDatos", () => {
  test("con la misma semilla da lo mismo, con otra da algo distinto", () => {
    expect(generar(1)).toEqual(generar(1));
    expect(generar(1).cuentas.map((c) => c.nombre)).not.toEqual(
      generar(2).cuentas.map((c) => c.nombre),
    );
  });

  test("genera la cantidad pedida de cuentas, todas marcadas como ficticias", () => {
    const { cuentas } = generar(1, 7);
    expect(cuentas).toHaveLength(7);
    expect(cuentas.every((c) => c.ficticio === true)).toBe(true);
    expect(cuentas.every((c) => c.duenoId === DUENO)).toBe(true);
  });

  test("solo usa correos de example.com", () => {
    const { contactos } = generar(1);
    expect(contactos.length).toBeGreaterThan(0);
    for (const c of contactos) expect(c.correo).toMatch(/@example\.com$/);
  });

  test("contactos, oportunidades y actividades apuntan a su misma cuenta", () => {
    const datos = generar(3);
    const contactoDe = new Map(datos.contactos.map((c) => [c.id, c.cuentaId]));
    const oportunidadDe = new Map(
      datos.oportunidades.map((o) => [o.id, o.cuentaId]),
    );
    for (const o of datos.oportunidades) {
      if (o.contactoId) expect(contactoDe.get(o.contactoId)).toBe(o.cuentaId);
    }
    for (const a of datos.actividades) {
      if (a.contactoId) expect(contactoDe.get(a.contactoId)).toBe(a.cuentaId);
      if (a.oportunidadId) {
        expect(oportunidadDe.get(a.oportunidadId)).toBe(a.cuentaId);
      }
    }
  });

  test("la probabilidad respeta el estado y la etapa", () => {
    const probabilidadDe = new Map(etapas.map((e) => [e.id, e.probabilidad]));
    const { oportunidades } = generar(4, 40);
    expect(new Set(oportunidades.map((o) => o.estado))).toEqual(
      new Set(["abierta", "ganada", "perdida"]),
    );
    for (const o of oportunidades) {
      if (o.estado === "ganada") expect(o.probabilidad).toBe(100);
      if (o.estado === "perdida") {
        expect(o.probabilidad).toBe(0);
        expect(o.motivoPerdida?.trim()).toBeTruthy();
      }
      if (o.estado === "abierta") {
        expect(o.probabilidad).toBe(probabilidadDe.get(o.etapaId));
      }
    }
  });

  test("las oportunidades cerradas traen su fecha de cierre, entre su creación y hoy", () => {
    for (const o of generar(4, 40).oportunidades) {
      if (o.estado === "abierta") {
        expect(o.cerradaEn).toBeNull();
      } else {
        expect(o.cerradaEn!.getTime()).toBeGreaterThanOrEqual(
          o.creadoEn!.getTime(),
        );
        expect(o.cerradaEn!.getTime()).toBeLessThanOrEqual(AHORA.getTime());
      }
    }
  });

  test("las empresas son chilenas: forma societaria local, ciudad chilena y RUT ficticio", () => {
    const { cuentas } = generar(5, 60);
    for (const c of cuentas) {
      expect(c.nombre).toMatch(/ (SpA|Ltda\.|S\.A\.|EIRL)$/);
      expect(c.nombre).not.toMatch(/S\.L\.|S\.A\.U|GmbH|Inc/);
      expect(CIUDADES).toContain(c.ciudad);
      expect(c.rut).toMatch(/^7[6-9]\.\d{3}\.\d{3}-[0-9K]$/);
      // Con dígito verificador incorrecto, el RUT no puede ser de una empresa real.
      expect(esRutValido(c.rut!)).toBe(false);
    }
    expect(new Set(cuentas.map((c) => c.nombre)).size).toBe(cuentas.length);
    expect(new Set(cuentas.map((c) => c.rut)).size).toBe(cuentas.length);
  });

  test("los contactos tienen nombre y dos apellidos comunes en Chile, cargo coherente y teléfono chileno", () => {
    const { contactos } = generar(5, 60);
    const nombres = new Set([...NOMBRES_MASCULINOS, ...NOMBRES_FEMENINOS]);
    for (const c of contactos) {
      const [nombre, ap1, ap2, ...resto] = c.nombre.split(" ");
      expect(resto).toEqual([]);
      expect(nombres.has(nombre)).toBe(true);
      expect(APELLIDOS).toContain(ap1);
      expect(APELLIDOS).toContain(ap2);
      expect(c.correo).toMatch(/^[a-z]+\.[a-z]+@example\.com$/);
      expect(c.telefono).toMatch(/^\+56 (9 0000|2 2000) \d{4}$/);
      const par = CARGOS.find(
        (p) => p.masculino === c.cargo || p.femenino === c.cargo,
      );
      expect(par).toBeDefined();
      const esMujer = NOMBRES_FEMENINOS.includes(nombre);
      expect(c.cargo).toBe(esMujer ? par!.femenino : par!.masculino);
    }
  });

  test("los negocios son servicios B2B con monto acorde y título «servicio – empresa» sin «para» repetido", () => {
    const { oportunidades, cuentas } = generar(5, 60);
    const nombreDe = new Map(cuentas.map((c) => [c.id, c.nombre]));
    expect(oportunidades.length).toBeGreaterThan(20);
    for (const o of oportunidades) {
      const servicio = SERVICIOS.find(
        (s) => o.titulo === `${s.nombre} – ${nombreDe.get(o.cuentaId)}`,
      );
      expect(servicio, o.titulo).toBeDefined();
      expect(o.titulo.match(/ para /g)?.length ?? 0).toBeLessThanOrEqual(1);
      expect(o.monto!).toBeGreaterThanOrEqual(servicio!.min);
      expect(o.monto!).toBeLessThanOrEqual(servicio!.max);
      expect(o.monto! % 100_000).toBe(0);
    }
  });

  test("las notas están en español y no hay texto de relleno en latín", () => {
    const notas = generar(5, 60)
      .cuentas.map((c) => c.notas)
      .filter(Boolean);
    expect(notas.length).toBeGreaterThan(0);
    for (const n of notas)
      expect(n).not.toMatch(/lorem|ipsum|\b(ut|et|quia)\b/i);
  });

  test("hay oportunidades abiertas con cierre vencido, para probar alertas", () => {
    const vencidas = generar(4, 40).oportunidades.filter(
      (o) =>
        o.estado === "abierta" &&
        o.fechaCierreEstimada! < AHORA.toISOString().slice(0, 10),
    );
    expect(vencidas.length).toBeGreaterThan(0);
  });
});

describe("sembrar", () => {
  test.each([1, 2, 3, 4, 5, 6, 7, 8])(
    "las reglas de la base aceptan los datos con la semilla %i",
    async (semilla) => {
      const datos = generar(semilla, 15);
      await sembrar(db, datos);
      expect(await contar("cuentas")).toBe(15);
      expect(await contar("oportunidades")).toBe(datos.oportunidades.length);
      expect(await contar("actividades")).toBe(datos.actividades.length);
    },
  );
});

describe("limpiarFicticios", () => {
  test("borra solo lo ficticio y deja las cuentas reales", async () => {
    await pg.query(
      "insert into cuentas (nombre, dueno_id) values ('Cliente real', $1)",
      [DUENO],
    );
    await sembrar(db, generar(1));
    const borradas = await limpiarFicticios(db);
    expect(borradas).toBe(12);
    const { rows } = await pg.query("select nombre from cuentas");
    expect(rows).toEqual([{ nombre: "Cliente real" }]);
    expect(await contar("oportunidades")).toBe(0);
    expect(await contar("actividades")).toBe(0);
    expect(await contar("contactos")).toBe(0);
  });
});

describe("verificarSiembra", () => {
  test("se niega si el entorno no es de desarrollo", async () => {
    expect(await verificarSiembra(db, undefined)).toMatch(/ENTORNO/);
    expect(await verificarSiembra(db, "produccion")).toMatch(/ENTORNO/);
  });

  test("se niega si ya hay cuentas reales", async () => {
    await pg.query(
      "insert into cuentas (nombre, dueno_id) values ('Cliente real', $1)",
      [DUENO],
    );
    expect(await verificarSiembra(db, "desarrollo")).toMatch(/reales/);
  });

  test("deja sembrar en desarrollo con la base vacía o solo con datos ficticios", async () => {
    expect(await verificarSiembra(db, "desarrollo")).toBeNull();
    await sembrar(db, generar(1));
    expect(await verificarSiembra(db, "desarrollo")).toBeNull();
  });
});
