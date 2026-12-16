import { and, eq, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "../../db/schema";

type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
const { cuentas, oportunidades } = schema;

export type Periodo = { monto: number; desde: string; hasta: string };

export type NegocioPronosticado = {
  id: string;
  titulo: string;
  cuentaId: string;
  cuentaNombre: string;
  monto: number;
  probabilidad: number;
  fechaCierreEstimada: string | null;
  /** monto × probabilidad, en pesos enteros. */
  aporte: number;
};

export type Pronostico = {
  /** Negocios ganados con cierre dentro del período. */
  ganado: number;
  /** Suma ponderada de los abiertos con fecha de cierre dentro del período. */
  pronostico: number;
  proyectado: number;
  faltante: number;
  porcentajeGanado: number;
  porcentajeProyectado: number;
  negocios: NegocioPronosticado[];
  /** Abiertos sin fecha de cierre: no entran en el pronóstico, pero se muestran. */
  sinFecha: { ponderado: number; negocios: NegocioPronosticado[] };
};

const suma = (lista: { aporte: number }[]) =>
  lista.reduce((total, n) => total + n.aporte, 0);

/** Lo ganado y lo que se espera ganar en el período de una meta. */
export async function calcularPronostico(
  db: Db,
  meta: Periodo,
): Promise<Pronostico> {
  const [[ganadas], abiertas] = await Promise.all([
    db
      .select({
        total: sql<string>`coalesce(sum(${oportunidades.monto}), 0)`,
      })
      .from(oportunidades)
      .where(
        and(
          eq(oportunidades.estado, "ganada"),
          // El día se mide en Chile, igual que el resto de la app.
          sql`(${oportunidades.cerradaEn} at time zone 'America/Santiago')::date between ${meta.desde} and ${meta.hasta}`,
        ),
      ),
    db
      .select({
        id: oportunidades.id,
        titulo: oportunidades.titulo,
        cuentaId: oportunidades.cuentaId,
        cuentaNombre: cuentas.nombre,
        monto: oportunidades.monto,
        probabilidad: oportunidades.probabilidad,
        fechaCierreEstimada: oportunidades.fechaCierreEstimada,
      })
      .from(oportunidades)
      .innerJoin(cuentas, eq(cuentas.id, oportunidades.cuentaId))
      .where(
        and(
          eq(oportunidades.estado, "abierta"),
          sql`(${oportunidades.fechaCierreEstimada} is null or ${oportunidades.fechaCierreEstimada} between ${meta.desde} and ${meta.hasta})`,
        ),
      ),
  ]);

  const todas: NegocioPronosticado[] = abiertas
    .map((o) => ({
      ...o,
      aporte: Math.round((o.monto * o.probabilidad) / 100),
    }))
    .sort((a, b) => b.aporte - a.aporte || a.titulo.localeCompare(b.titulo));

  const negocios = todas.filter((n) => n.fechaCierreEstimada !== null);
  const sinFecha = todas.filter((n) => n.fechaCierreEstimada === null);

  const ganado = Number(ganadas.total);
  const pronostico = suma(negocios);
  const proyectado = ganado + pronostico;

  return {
    ganado,
    pronostico,
    proyectado,
    faltante: Math.max(meta.monto - proyectado, 0),
    porcentajeGanado: (ganado / meta.monto) * 100,
    porcentajeProyectado: (proyectado / meta.monto) * 100,
    negocios,
    sinFecha: { ponderado: suma(sinFecha), negocios: sinFecha },
  };
}
