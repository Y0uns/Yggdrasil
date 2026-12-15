import { and, asc, desc, eq, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { z } from "zod";
import * as schema from "../../db/schema";

type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
const { contactos, cuentas, etapas, oportunidades } = schema;

export type TarjetaEmbudo = {
  id: string;
  titulo: string;
  monto: number;
  probabilidad: number;
  fechaCierreEstimada: string | null;
  cuentaId: string;
  cuentaNombre: string;
  contactoNombre: string | null;
};

export type ColumnaEmbudo = {
  id: string;
  nombre: string;
  probabilidad: number;
  cantidad: number;
  total: number;
  oportunidades: TarjetaEmbudo[];
};

const esUuid = (valor: string) => z.uuid().safeParse(valor).success;

/** Una columna por etapa, en orden, con sus oportunidades abiertas (la que cierra antes, primero). */
export async function listarEmbudo(db: Db): Promise<ColumnaEmbudo[]> {
  const [listaEtapas, abiertas] = await Promise.all([
    db.select().from(etapas).orderBy(asc(etapas.orden)),
    db
      .select({
        id: oportunidades.id,
        etapaId: oportunidades.etapaId,
        titulo: oportunidades.titulo,
        monto: oportunidades.monto,
        probabilidad: oportunidades.probabilidad,
        fechaCierreEstimada: oportunidades.fechaCierreEstimada,
        cuentaId: oportunidades.cuentaId,
        cuentaNombre: cuentas.nombre,
        contactoNombre: contactos.nombre,
      })
      .from(oportunidades)
      .innerJoin(cuentas, eq(cuentas.id, oportunidades.cuentaId))
      .leftJoin(contactos, eq(contactos.id, oportunidades.contactoId))
      .where(eq(oportunidades.estado, "abierta"))
      .orderBy(
        sql`${oportunidades.fechaCierreEstimada} asc nulls last`,
        asc(oportunidades.titulo),
      ),
  ]);

  return listaEtapas.map((etapa) => {
    const tarjetas = abiertas
      .filter((o) => o.etapaId === etapa.id)
      .map(({ etapaId: _etapaId, ...tarjeta }) => tarjeta);
    return {
      id: etapa.id,
      nombre: etapa.nombre,
      probabilidad: etapa.probabilidad,
      cantidad: tarjetas.length,
      total: tarjetas.reduce((suma, o) => suma + o.monto, 0),
      oportunidades: tarjetas,
    };
  });
}

export type Cerrada = {
  id: string;
  titulo: string;
  monto: number;
  estado: "ganada" | "perdida";
  motivoPerdida: string | null;
  cerradaEn: Date;
  cuentaId: string;
  cuentaNombre: string;
};

export async function listarCerradasRecientes(
  db: Db,
  limite = 10,
): Promise<Cerrada[]> {
  const filas = await db
    .select({
      id: oportunidades.id,
      titulo: oportunidades.titulo,
      monto: oportunidades.monto,
      estado: oportunidades.estado,
      motivoPerdida: oportunidades.motivoPerdida,
      cerradaEn: oportunidades.cerradaEn,
      cuentaId: oportunidades.cuentaId,
      cuentaNombre: cuentas.nombre,
    })
    .from(oportunidades)
    .innerJoin(cuentas, eq(cuentas.id, oportunidades.cuentaId))
    .where(sql`${oportunidades.estado} <> 'abierta'`)
    .orderBy(desc(oportunidades.cerradaEn))
    .limit(limite);
  // La restricción de la base garantiza que toda cerrada tiene fecha de cierre.
  return filas as Cerrada[];
}

/** Pasa una oportunidad abierta a otra etapa; su probabilidad pasa a ser la de esa etapa. */
export async function moverEtapa(
  db: Db,
  id: string,
  etapaId: string,
  ahora = new Date(),
): Promise<boolean> {
  if (!esUuid(id) || !esUuid(etapaId)) return false;
  const [etapa] = await db.select().from(etapas).where(eq(etapas.id, etapaId));
  if (!etapa) return false;
  const movidas = await db
    .update(oportunidades)
    .set({
      etapaId: etapa.id,
      probabilidad: etapa.probabilidad,
      // Soltarla en la misma etapa no reinicia el conteo de días.
      etapaDesde: sql`case when ${oportunidades.etapaId} = ${etapa.id} then ${oportunidades.etapaDesde} else ${ahora.toISOString()}::timestamptz end`,
    })
    .where(and(eq(oportunidades.id, id), eq(oportunidades.estado, "abierta")))
    .returning({ id: oportunidades.id });
  return movidas.length === 1;
}

export async function marcarGanada(
  db: Db,
  id: string,
  ahora = new Date(),
): Promise<boolean> {
  if (!esUuid(id)) return false;
  const cerradas = await db
    .update(oportunidades)
    .set({
      estado: "ganada",
      probabilidad: 100,
      motivoPerdida: null,
      cerradaEn: ahora,
    })
    .where(and(eq(oportunidades.id, id), eq(oportunidades.estado, "abierta")))
    .returning({ id: oportunidades.id });
  return cerradas.length === 1;
}

export async function marcarPerdida(
  db: Db,
  id: string,
  motivo: string,
  ahora = new Date(),
): Promise<boolean> {
  if (!esUuid(id)) return false;
  const cerradas = await db
    .update(oportunidades)
    .set({
      estado: "perdida",
      probabilidad: 0,
      motivoPerdida: motivo,
      cerradaEn: ahora,
    })
    .where(and(eq(oportunidades.id, id), eq(oportunidades.estado, "abierta")))
    .returning({ id: oportunidades.id });
  return cerradas.length === 1;
}

/** Vuelve a abrir una cerrada, en la misma etapa y con la probabilidad de esa etapa. */
export async function reabrir(
  db: Db,
  id: string,
  ahora = new Date(),
): Promise<boolean> {
  if (!esUuid(id)) return false;
  const reabiertas = await db
    .update(oportunidades)
    .set({
      estado: "abierta",
      probabilidad: sql`(select ${etapas.probabilidad} from ${etapas} where ${etapas.id} = ${oportunidades.etapaId})`,
      motivoPerdida: null,
      cerradaEn: null,
      etapaDesde: ahora,
    })
    .where(
      and(eq(oportunidades.id, id), sql`${oportunidades.estado} <> 'abierta'`),
    )
    .returning({ id: oportunidades.id });
  return reabiertas.length === 1;
}

export type DetalleOportunidad = typeof oportunidades.$inferSelect & {
  cuentaNombre: string;
  etapaNombre: string;
  contactosCuenta: { id: string; nombre: string }[];
};

export async function obtenerOportunidad(
  db: Db,
  id: string,
): Promise<DetalleOportunidad | null> {
  if (!esUuid(id)) return null;
  const [fila] = await db
    .select({
      oportunidad: oportunidades,
      cuentaNombre: cuentas.nombre,
      etapaNombre: etapas.nombre,
    })
    .from(oportunidades)
    .innerJoin(cuentas, eq(cuentas.id, oportunidades.cuentaId))
    .innerJoin(etapas, eq(etapas.id, oportunidades.etapaId))
    .where(eq(oportunidades.id, id));
  if (!fila) return null;
  const contactosCuenta = await db
    .select({ id: contactos.id, nombre: contactos.nombre })
    .from(contactos)
    .where(eq(contactos.cuentaId, fila.oportunidad.cuentaId))
    .orderBy(asc(contactos.nombre));
  return {
    ...fila.oportunidad,
    cuentaNombre: fila.cuentaNombre,
    etapaNombre: fila.etapaNombre,
    contactosCuenta,
  };
}

export type CuentaConContactos = {
  id: string;
  nombre: string;
  contactos: { id: string; nombre: string }[];
};

/** Para el formulario de oportunidad nueva: cada empresa con sus contactos. */
export async function listarCuentasConContactos(
  db: Db,
): Promise<CuentaConContactos[]> {
  const [listaCuentas, listaContactos] = await Promise.all([
    db
      .select({ id: cuentas.id, nombre: cuentas.nombre })
      .from(cuentas)
      .orderBy(asc(cuentas.nombre)),
    db
      .select({
        id: contactos.id,
        nombre: contactos.nombre,
        cuentaId: contactos.cuentaId,
      })
      .from(contactos)
      .orderBy(asc(contactos.nombre)),
  ]);
  return listaCuentas.map((cuenta) => ({
    ...cuenta,
    contactos: listaContactos
      .filter((c) => c.cuentaId === cuenta.id)
      .map(({ id, nombre }) => ({ id, nombre })),
  }));
}
