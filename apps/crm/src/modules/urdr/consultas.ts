import { and, asc, desc, eq, ilike, max, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { z } from "zod";
import * as schema from "../../db/schema";
import type { ActividadLinea } from "./linea-tiempo";

type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
const { actividades, contactos, cuentas, etapas, oportunidades } = schema;

export type FilaCuenta = {
  id: string;
  nombre: string;
  rubro: string | null;
  ciudad: string | null;
  oportunidadesAbiertas: number;
  ultimaActividad: Date | null;
};

/** Escapa % y _ para que la búsqueda los tome como texto normal. */
const comodinesLiterales = (texto: string) =>
  texto.replace(/[\\%_]/g, (caracter) => `\\${caracter}`);

/** Cuentas con quien llevas más tiempo sin hablar primero; las que nunca tuvieron actividad, antes que todas. */
export async function listarCuentas(
  db: Db,
  busqueda = "",
): Promise<FilaCuenta[]> {
  const termino = busqueda.trim();
  const ultimaActividad = max(actividades.fecha);

  return db
    .select({
      id: cuentas.id,
      nombre: cuentas.nombre,
      rubro: cuentas.rubro,
      ciudad: cuentas.ciudad,
      oportunidadesAbiertas:
        sql<number>`count(distinct ${oportunidades.id}) filter (where ${oportunidades.estado} = 'abierta')`.mapWith(
          Number,
        ),
      ultimaActividad,
    })
    .from(cuentas)
    .leftJoin(actividades, eq(actividades.cuentaId, cuentas.id))
    .leftJoin(oportunidades, eq(oportunidades.cuentaId, cuentas.id))
    .where(
      termino
        ? ilike(cuentas.nombre, `%${comodinesLiterales(termino)}%`)
        : undefined,
    )
    .groupBy(cuentas.id)
    .orderBy(sql`${ultimaActividad} asc nulls first`, asc(cuentas.nombre));
}

export type Ficha = {
  cuenta: typeof cuentas.$inferSelect;
  contactos: (typeof contactos.$inferSelect)[];
  oportunidades: (typeof oportunidades.$inferSelect & { etapa: string })[];
  actividades: ActividadLinea[];
};

export async function obtenerFicha(db: Db, id: string): Promise<Ficha | null> {
  if (!z.uuid().safeParse(id).success) return null;

  const [cuenta] = await db.select().from(cuentas).where(eq(cuentas.id, id));
  if (!cuenta) return null;

  const [contactosCuenta, oportunidadesCuenta, actividadesCuenta] =
    await Promise.all([
      db
        .select()
        .from(contactos)
        .where(eq(contactos.cuentaId, id))
        .orderBy(asc(contactos.nombre)),
      db
        .select({ oportunidad: oportunidades, etapa: etapas.nombre })
        .from(oportunidades)
        .innerJoin(etapas, eq(etapas.id, oportunidades.etapaId))
        .where(eq(oportunidades.cuentaId, id))
        .orderBy(
          sql`${oportunidades.estado} <> 'abierta'`,
          desc(oportunidades.creadoEn),
        ),
      db
        .select({
          id: actividades.id,
          tipo: actividades.tipo,
          fecha: actividades.fecha,
          descripcion: actividades.descripcion,
          contactoNombre: contactos.nombre,
          oportunidadTitulo: oportunidades.titulo,
          fechaSeguimiento: actividades.fechaSeguimiento,
        })
        .from(actividades)
        .leftJoin(contactos, eq(contactos.id, actividades.contactoId))
        .leftJoin(
          oportunidades,
          and(eq(oportunidades.id, actividades.oportunidadId)),
        )
        .where(eq(actividades.cuentaId, id))
        .orderBy(desc(actividades.fecha)),
    ]);

  return {
    cuenta,
    contactos: contactosCuenta,
    oportunidades: oportunidadesCuenta.map(({ oportunidad, etapa }) => ({
      ...oportunidad,
      etapa,
    })),
    actividades: actividadesCuenta,
  };
}
