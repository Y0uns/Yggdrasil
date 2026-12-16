import { and, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "../../db/schema";

type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
const { oportunidades } = schema;

export type Indicadores = {
  ganadas: number;
  perdidas: number;
  cerradas: number;
  montoGanado: number;
  montoPerdido: number;
  /** % de lo cerrado que se ganó (por cantidad); vacío si no se cerró nada. */
  conversion: number | null;
  /** Lo mismo, medido en pesos. */
  conversionMonto: number | null;
  /** Días entre crear y ganar; vacío si no hubo ganadas. */
  cicloPromedio: number | null;
  cicloMediana: number | null;
  ticketPromedio: number | null;
};

const mediana = (valores: number[]) => {
  const orden = [...valores].sort((a, b) => a - b);
  const medio = Math.floor(orden.length / 2);
  return orden.length % 2 === 1
    ? orden[medio]
    : (orden[medio - 1] + orden[medio]) / 2;
};

const promedio = (valores: number[]) =>
  valores.reduce((suma, v) => suma + v, 0) / valores.length;

/**
 * Cómo se cerraron los negocios en un período (sin período, todo el historial).
 * Un negocio cuenta por el día de su cierre, en hora de Chile.
 */
export async function calcularIndicadores(
  db: Db,
  periodo: { desde: string; hasta: string } | null,
): Promise<Indicadores> {
  const diaCierre = sql`(${oportunidades.cerradaEn} at time zone 'America/Santiago')::date`;
  const filas = await db
    .select({
      estado: oportunidades.estado,
      monto: oportunidades.monto,
      ciclo: sql<number>`${diaCierre} - (${oportunidades.creadoEn} at time zone 'America/Santiago')::date`,
    })
    .from(oportunidades)
    .where(
      and(
        sql`${oportunidades.estado} <> 'abierta'`,
        periodo
          ? sql`${diaCierre} between ${periodo.desde} and ${periodo.hasta}`
          : undefined,
      ),
    );

  const ganadas = filas.filter((f) => f.estado === "ganada");
  const perdidas = filas.filter((f) => f.estado === "perdida");
  const montoGanado = ganadas.reduce((suma, f) => suma + f.monto, 0);
  const montoPerdido = perdidas.reduce((suma, f) => suma + f.monto, 0);
  const montoCerrado = montoGanado + montoPerdido;
  const ciclos = ganadas.map((f) => Number(f.ciclo));

  return {
    ganadas: ganadas.length,
    perdidas: perdidas.length,
    cerradas: filas.length,
    montoGanado,
    montoPerdido,
    conversion: filas.length ? (ganadas.length / filas.length) * 100 : null,
    conversionMonto: montoCerrado ? (montoGanado / montoCerrado) * 100 : null,
    cicloPromedio: ciclos.length ? promedio(ciclos) : null,
    cicloMediana: ciclos.length ? mediana(ciclos) : null,
    ticketPromedio: ganadas.length
      ? Math.round(montoGanado / ganadas.length)
      : null,
  };
}
