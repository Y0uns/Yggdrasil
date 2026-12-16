// @vitest-environment node
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, describe, expect, test } from "vitest";
import * as schema from "../../db/schema";
import {
  borrarCotizacion,
  cambiarEstado,
  cotizacionesDeOportunidad,
  crearDesdeOportunidad,
  guardarCotizacion,
  guardarEmpresa,
  listarCotizaciones,
  obtenerCotizacion,
  obtenerEmpresa,
} from "./operaciones";

const DUENO = "00000000-0000-0000-0000-000000000001";
let db: ReturnType<typeof drizzle<typeof schema>>;
let cuentaId: string;
let contactoId: string;
let oportunidadId: string;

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
  const [etapa] = await db.select().from(schema.etapas).limit(1);
  [{ id: cuentaId }] = await db
    .insert(schema.cuentas)
    .values({ nombre: "Minera Demo", duenoId: DUENO })
    .returning({ id: schema.cuentas.id });
  [{ id: contactoId }] = await db
    .insert(schema.contactos)
    .values({ cuentaId, nombre: "Ana Pérez" })
    .returning({ id: schema.contactos.id });
  [{ id: oportunidadId }] = await db
    .insert(schema.oportunidades)
    .values({
      cuentaId,
      contactoId,
      titulo: "Equipos para planta",
      monto: 4_000_000,
      etapaId: etapa.id,
      probabilidad: 50,
      duenoId: DUENO,
    })
    .returning({ id: schema.oportunidades.id });
});

const nueva = () =>
  crearDesdeOportunidad(db, oportunidadId, DUENO, "2026-12-16");

describe("crearDesdeOportunidad", () => {
  test("parte del negocio: empresa, contacto, título y una línea con su monto", async () => {
    const id = await nueva();
    const c = await obtenerCotizacion(db, id!);
    expect(c).toMatchObject({
      numero: 1,
      titulo: "Equipos para planta",
      cuentaId,
      cuentaNombre: "Minera Demo",
      contactoId,
      contactoNombre: "Ana Pérez",
      fecha: "2026-12-16",
      validezDias: 15,
      estado: "borrador",
      lineas: [
        {
          descripcion: "Equipos para planta",
          cantidad: 1,
          precioUnitario: 4_000_000,
        },
      ],
      totales: { subtotal: 4_000_000, iva: 760_000, total: 4_760_000 },
    });
  });

  test("los números son correlativos", async () => {
    await nueva();
    const id2 = await nueva();
    expect((await obtenerCotizacion(db, id2!))?.numero).toBe(2);
  });

  test("un negocio que no existe no genera cotización", async () => {
    expect(
      await crearDesdeOportunidad(
        db,
        "11111111-1111-4111-8111-111111111111",
        DUENO,
        "2026-12-16",
      ),
    ).toBeNull();
  });
});

describe("guardarCotizacion", () => {
  test("reemplaza las líneas, en orden, y actualiza los datos", async () => {
    const id = (await nueva())!;
    const ok = await guardarCotizacion(db, id, {
      titulo: "Propuesta final",
      fecha: "2026-12-20",
      validezDias: 30,
      condiciones: "Pago a 30 días",
      notas: null,
      contactoId: null,
      lineas: [
        { descripcion: "B", cantidad: 2, precioUnitario: 100_000 },
        { descripcion: "A", cantidad: 1, precioUnitario: 50_000 },
      ],
    });
    expect(ok).toBe(true);
    const c = await obtenerCotizacion(db, id);
    expect(c).toMatchObject({
      titulo: "Propuesta final",
      fecha: "2026-12-20",
      validezDias: 30,
      condiciones: "Pago a 30 días",
      contactoId: null,
      totales: { subtotal: 250_000, iva: 47_500, total: 297_500 },
    });
    expect(c!.lineas.map((l) => l.descripcion)).toEqual(["B", "A"]);
  });

  test("devuelve falso si la cotización no existe", async () => {
    expect(
      await guardarCotizacion(db, "11111111-1111-4111-8111-111111111111", {
        titulo: "x",
        fecha: "2026-12-16",
        validezDias: 15,
        condiciones: null,
        notas: null,
        contactoId: null,
        lineas: [{ descripcion: "x", cantidad: 1, precioUnitario: 1 }],
      }),
    ).toBe(false);
  });
});

describe("estado, borrado y listas", () => {
  test("cambia de estado", async () => {
    const id = (await nueva())!;
    await cambiarEstado(db, id, "enviada");
    expect((await obtenerCotizacion(db, id))?.estado).toBe("enviada");
  });

  test("solo se borran los borradores", async () => {
    const a = (await nueva())!;
    const b = (await nueva())!;
    await cambiarEstado(db, b, "enviada");
    expect(await borrarCotizacion(db, a)).toBe(true);
    expect(await borrarCotizacion(db, b)).toBe(false);
    expect(await obtenerCotizacion(db, a)).toBeNull();
    expect(await obtenerCotizacion(db, b)).not.toBeNull();
  });

  test("lista con su total (IVA incluido), la más nueva primero", async () => {
    await nueva();
    await nueva();
    const lista = await listarCotizaciones(db);
    expect(lista.map((c) => c.numero)).toEqual([2, 1]);
    expect(lista[0]).toMatchObject({
      cuentaNombre: "Minera Demo",
      estado: "borrador",
      total: 4_760_000,
    });
  });

  test("las de un negocio", async () => {
    await nueva();
    expect(await cotizacionesDeOportunidad(db, oportunidadId)).toHaveLength(1);
    expect(
      await cotizacionesDeOportunidad(
        db,
        "11111111-1111-4111-8111-111111111111",
      ),
    ).toEqual([]);
  });
});

describe("datos de la empresa", () => {
  const base = {
    nombre: "Comercial Demo SpA",
    rut: "76.123.456-7",
    direccion: null,
    telefono: null,
    correo: "ventas@example.com",
  };

  test("sin datos todavía", async () => {
    expect(await obtenerEmpresa(db)).toBeNull();
  });

  test("guarda, actualiza sobre la misma fila y maneja el logo", async () => {
    await guardarEmpresa(db, DUENO, {
      ...base,
      logo: { accion: "subir", base64: "QUJD", tipo: "image/png" },
    });
    expect(await obtenerEmpresa(db)).toMatchObject({
      nombre: "Comercial Demo SpA",
      logoBase64: "QUJD",
      logoTipo: "image/png",
    });

    await guardarEmpresa(db, DUENO, {
      ...base,
      nombre: "Nuevo Nombre",
      logo: { accion: "conservar" },
    });
    expect(await obtenerEmpresa(db)).toMatchObject({
      nombre: "Nuevo Nombre",
      logoBase64: "QUJD",
    });

    await guardarEmpresa(db, DUENO, { ...base, logo: { accion: "quitar" } });
    expect(await obtenerEmpresa(db)).toMatchObject({
      logoBase64: null,
      logoTipo: null,
    });
    expect(await db.select().from(schema.datosEmpresa)).toHaveLength(1);
  });
});
