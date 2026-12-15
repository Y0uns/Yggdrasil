import { asc, eq, max, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "../../db/schema";

type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
const { actividades, contactos, cuentas, oportunidades } = schema;

export type CuentaParaRegistro = {
  id: string;
  nombre: string;
  contactos: { id: string; nombre: string }[];
  oportunidades: { id: string; titulo: string }[];
};

/**
 * Las empresas para elegir en el formulario rápido: primero las que tocaste
 * más recientemente; las que nunca tuvieron actividad, al final por nombre.
 */
export async function listarCuentasParaRegistro(
  db: Db,
): Promise<CuentaParaRegistro[]> {
  const ultima = max(actividades.fecha);
  const [lista, listaContactos, abiertas] = await Promise.all([
    db
      .select({ id: cuentas.id, nombre: cuentas.nombre })
      .from(cuentas)
      .leftJoin(actividades, eq(actividades.cuentaId, cuentas.id))
      .groupBy(cuentas.id)
      .orderBy(sql`${ultima} desc nulls last`, asc(cuentas.nombre)),
    db
      .select({
        id: contactos.id,
        nombre: contactos.nombre,
        cuentaId: contactos.cuentaId,
      })
      .from(contactos)
      .orderBy(asc(contactos.nombre)),
    db
      .select({
        id: oportunidades.id,
        titulo: oportunidades.titulo,
        cuentaId: oportunidades.cuentaId,
      })
      .from(oportunidades)
      .where(eq(oportunidades.estado, "abierta"))
      .orderBy(asc(oportunidades.titulo)),
  ]);

  return lista.map((cuenta) => ({
    ...cuenta,
    contactos: listaContactos
      .filter((c) => c.cuentaId === cuenta.id)
      .map(({ id, nombre }) => ({ id, nombre })),
    oportunidades: abiertas
      .filter((o) => o.cuentaId === cuenta.id)
      .map(({ id, titulo }) => ({ id, titulo })),
  }));
}
