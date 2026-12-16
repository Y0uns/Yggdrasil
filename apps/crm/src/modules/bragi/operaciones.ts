import { and, asc, desc, eq, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { z } from "zod";
import * as schema from "../../db/schema";
import { calcularTotales } from "./calculo";
import type { DatosCotizacion, DatosEmpresa } from "./validacion";

type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
const {
  contactos,
  cotizaciones,
  cuentas,
  datosEmpresa,
  lineasCotizacion,
  oportunidades,
} = schema;

export type Estado = (typeof schema.estadoCotizacion.enumValues)[number];
const esUuid = (valor: string) => z.uuid().safeParse(valor).success;

/** Los datos de la empresa emisora, si ya se guardaron. */
export async function obtenerEmpresa(db: Db) {
  const [fila] = await db.select().from(datosEmpresa).limit(1);
  return fila ?? null;
}

export async function guardarEmpresa(
  db: Db,
  duenoId: string,
  datos: DatosEmpresa,
): Promise<void> {
  const { logo, ...resto } = datos;
  const cambioLogo =
    logo.accion === "subir"
      ? { logoBase64: logo.base64, logoTipo: logo.tipo }
      : logo.accion === "quitar"
        ? { logoBase64: null, logoTipo: null }
        : {};
  await db
    .insert(datosEmpresa)
    .values({ ...resto, ...cambioLogo, duenoId })
    .onConflictDoUpdate({
      target: datosEmpresa.duenoId,
      set: { ...resto, ...cambioLogo },
    });
}

/** Una cotización nueva en borrador, con lo que ya se sabe del negocio. */
export async function crearDesdeOportunidad(
  db: Db,
  oportunidadId: string,
  duenoId: string,
  hoy: string,
): Promise<string | null> {
  if (!esUuid(oportunidadId)) return null;
  const [o] = await db
    .select()
    .from(oportunidades)
    .where(eq(oportunidades.id, oportunidadId));
  if (!o) return null;

  return db.transaction(async (tx) => {
    const [creada] = await tx
      .insert(cotizaciones)
      .values({
        cuentaId: o.cuentaId,
        contactoId: o.contactoId,
        oportunidadId: o.id,
        titulo: o.titulo,
        fecha: hoy,
        duenoId,
      })
      .returning({ id: cotizaciones.id });
    await tx.insert(lineasCotizacion).values({
      cotizacionId: creada.id,
      orden: 0,
      descripcion: o.titulo,
      cantidad: 1,
      precioUnitario: o.monto,
    });
    return creada.id;
  });
}

export async function guardarCotizacion(
  db: Db,
  id: string,
  datos: DatosCotizacion,
): Promise<boolean> {
  if (!esUuid(id)) return false;
  const { lineas, ...resto } = datos;
  return db.transaction(async (tx) => {
    const editadas = await tx
      .update(cotizaciones)
      .set(resto)
      .where(eq(cotizaciones.id, id))
      .returning({ id: cotizaciones.id });
    if (editadas.length === 0) return false;
    await tx
      .delete(lineasCotizacion)
      .where(eq(lineasCotizacion.cotizacionId, id));
    await tx
      .insert(lineasCotizacion)
      .values(lineas.map((l, orden) => ({ ...l, cotizacionId: id, orden })));
    return true;
  });
}

export async function obtenerCotizacion(db: Db, id: string) {
  if (!esUuid(id)) return null;
  const [fila] = await db
    .select({
      cotizacion: cotizaciones,
      cuentaNombre: cuentas.nombre,
      contactoNombre: contactos.nombre,
      contactoCargo: contactos.cargo,
      contactoCorreo: contactos.correo,
    })
    .from(cotizaciones)
    .innerJoin(cuentas, eq(cuentas.id, cotizaciones.cuentaId))
    .leftJoin(contactos, eq(contactos.id, cotizaciones.contactoId))
    .where(eq(cotizaciones.id, id));
  if (!fila) return null;

  const lineas = await db
    .select({
      descripcion: lineasCotizacion.descripcion,
      cantidad: lineasCotizacion.cantidad,
      precioUnitario: lineasCotizacion.precioUnitario,
    })
    .from(lineasCotizacion)
    .where(eq(lineasCotizacion.cotizacionId, id))
    .orderBy(asc(lineasCotizacion.orden));

  const { cotizacion, ...resto } = fila;
  return { ...cotizacion, ...resto, lineas, totales: calcularTotales(lineas) };
}

export async function cambiarEstado(
  db: Db,
  id: string,
  estado: Estado,
): Promise<boolean> {
  if (!esUuid(id)) return false;
  const r = await db
    .update(cotizaciones)
    .set({ estado })
    .where(eq(cotizaciones.id, id))
    .returning({ id: cotizaciones.id });
  return r.length === 1;
}

/** Solo un borrador se puede borrar: lo ya enviado queda como registro. */
export async function borrarCotizacion(db: Db, id: string): Promise<boolean> {
  if (!esUuid(id)) return false;
  const r = await db
    .delete(cotizaciones)
    .where(and(eq(cotizaciones.id, id), eq(cotizaciones.estado, "borrador")))
    .returning({ id: cotizaciones.id });
  return r.length === 1;
}

export type FilaCotizacion = {
  id: string;
  numero: number;
  titulo: string;
  estado: Estado;
  fecha: string;
  cuentaNombre: string;
  oportunidadId: string;
  /** Total con IVA. */
  total: number;
};

async function filas(
  db: Db,
  donde?: ReturnType<typeof eq>,
): Promise<FilaCotizacion[]> {
  const subtotal = sql<string>`coalesce(sum(${lineasCotizacion.cantidad} * ${lineasCotizacion.precioUnitario}), 0)`;
  const lista = await db
    .select({
      id: cotizaciones.id,
      numero: cotizaciones.numero,
      titulo: cotizaciones.titulo,
      estado: cotizaciones.estado,
      fecha: cotizaciones.fecha,
      cuentaNombre: cuentas.nombre,
      oportunidadId: cotizaciones.oportunidadId,
      subtotal,
    })
    .from(cotizaciones)
    .innerJoin(cuentas, eq(cuentas.id, cotizaciones.cuentaId))
    .leftJoin(
      lineasCotizacion,
      eq(lineasCotizacion.cotizacionId, cotizaciones.id),
    )
    .where(donde)
    .groupBy(cotizaciones.id, cuentas.nombre)
    .orderBy(desc(cotizaciones.numero));
  return lista.map(({ subtotal: s, ...resto }) => ({
    ...resto,
    total: calcularTotales([{ cantidad: 1, precioUnitario: Number(s) }]).total,
  }));
}

export const listarCotizaciones = (db: Db) => filas(db);

export async function cotizacionesDeOportunidad(db: Db, oportunidadId: string) {
  if (!esUuid(oportunidadId)) return [];
  return filas(db, eq(cotizaciones.oportunidadId, oportunidadId));
}
