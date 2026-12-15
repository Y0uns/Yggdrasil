import { and, asc, eq, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "../../db/schema";
import { diasDesde, hoyEnChile } from "../urdr/fechas";

type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
const { actividades, cuentas, etapas, oportunidades } = schema;

/** Días sin actividad a partir de los cuales una cuenta con negocios abiertos avisa. */
export const DIAS_SIN_CONTACTO = 30;
/** Días en la misma etapa a partir de los cuales un negocio abierto avisa. */
export const DIAS_ESTANCADO = 21;

export type ProximoPaso = {
  actividadId: string;
  cuentaId: string;
  cuentaNombre: string;
  descripcion: string;
  /** Día pactado (AAAA-MM-DD). */
  fechaSeguimiento: string;
  diasVencido: number;
};

export type CierreVencido = {
  id: string;
  titulo: string;
  cuentaId: string;
  cuentaNombre: string;
  fechaCierreEstimada: string;
  diasAtraso: number;
};

export type SinContacto = {
  cuentaId: string;
  cuentaNombre: string;
  /** Días desde la última actividad; vacío si nunca hubo una. */
  dias: number | null;
};

export type Estancado = {
  id: string;
  titulo: string;
  cuentaId: string;
  cuentaNombre: string;
  etapaNombre: string;
  dias: number;
};

export type Alertas = {
  proximosPasos: ProximoPaso[];
  cierresVencidos: CierreVencido[];
  sinContacto: SinContacto[];
  estancados: Estancado[];
  total: number;
};

const mediodia = (dia: string) => new Date(`${dia}T12:00:00Z`);

/** Todo lo que hoy pide atención, de lo más atrasado a lo menos. */
export async function listarAlertas(
  db: Db,
  ahora = new Date(),
): Promise<Alertas> {
  const hoy = hoyEnChile(ahora);

  const [pasos, cierres, ultimas, abiertas] = await Promise.all([
    // Un seguimiento queda atendido si después hubo otra actividad en la cuenta.
    db
      .select({
        actividadId: actividades.id,
        cuentaId: actividades.cuentaId,
        cuentaNombre: cuentas.nombre,
        descripcion: actividades.descripcion,
        fechaSeguimiento: actividades.fechaSeguimiento,
      })
      .from(actividades)
      .innerJoin(cuentas, eq(cuentas.id, actividades.cuentaId))
      .where(
        and(
          sql`${actividades.fechaSeguimiento} <= ${hoy}`,
          sql`not exists (
            select 1 from ${actividades} posterior
            where posterior.cuenta_id = ${actividades.cuentaId}
              and posterior.id <> ${actividades.id}
              and (posterior.fecha, posterior.creado_en) > (${actividades.fecha}, ${actividades.creadoEn})
          )`,
        ),
      )
      .orderBy(asc(actividades.fechaSeguimiento)),
    db
      .select({
        id: oportunidades.id,
        titulo: oportunidades.titulo,
        cuentaId: oportunidades.cuentaId,
        cuentaNombre: cuentas.nombre,
        fechaCierreEstimada: oportunidades.fechaCierreEstimada,
      })
      .from(oportunidades)
      .innerJoin(cuentas, eq(cuentas.id, oportunidades.cuentaId))
      .where(
        and(
          eq(oportunidades.estado, "abierta"),
          sql`${oportunidades.fechaCierreEstimada} < ${hoy}`,
        ),
      )
      .orderBy(asc(oportunidades.fechaCierreEstimada)),
    db
      // Dentro de las subconsultas, "cuentas"."id" va escrito a mano: Drizzle
      // omite el prefijo de tabla en un select de una sola tabla y chocaría con el alias.
      .select({
        cuentaId: cuentas.id,
        cuentaNombre: cuentas.nombre,
        ultima: sql<Date | null>`(select max(a.fecha) from ${actividades} a where a.cuenta_id = "cuentas"."id")`,
      })
      .from(cuentas)
      .where(
        sql`exists (select 1 from ${oportunidades} o where o.cuenta_id = "cuentas"."id" and o.estado = 'abierta')`,
      ),
    db
      .select({
        id: oportunidades.id,
        titulo: oportunidades.titulo,
        cuentaId: oportunidades.cuentaId,
        cuentaNombre: cuentas.nombre,
        etapaNombre: etapas.nombre,
        etapaDesde: oportunidades.etapaDesde,
      })
      .from(oportunidades)
      .innerJoin(cuentas, eq(cuentas.id, oportunidades.cuentaId))
      .innerJoin(etapas, eq(etapas.id, oportunidades.etapaId))
      .where(eq(oportunidades.estado, "abierta")),
  ]);

  const proximosPasos = pasos.map((p) => ({
    ...p,
    fechaSeguimiento: p.fechaSeguimiento as string,
    diasVencido: diasDesde(mediodia(p.fechaSeguimiento as string), ahora),
  }));

  const cierresVencidos = cierres.map((o) => ({
    ...o,
    fechaCierreEstimada: o.fechaCierreEstimada as string,
    diasAtraso: diasDesde(mediodia(o.fechaCierreEstimada as string), ahora),
  }));

  const sinContacto = ultimas
    .map((c) => ({
      cuentaId: c.cuentaId,
      cuentaNombre: c.cuentaNombre,
      dias: c.ultima ? diasDesde(new Date(c.ultima), ahora) : null,
    }))
    .filter((c) => c.dias === null || c.dias > DIAS_SIN_CONTACTO)
    // Las que nunca tuvieron actividad son las más desatendidas.
    .sort((a, b) => (b.dias ?? Infinity) - (a.dias ?? Infinity));

  const estancados = abiertas
    .map(({ etapaDesde, ...o }) => ({
      ...o,
      dias: diasDesde(etapaDesde, ahora),
    }))
    .filter((o) => o.dias > DIAS_ESTANCADO)
    .sort((a, b) => b.dias - a.dias);

  return {
    proximosPasos: proximosPasos.sort((a, b) => b.diasVencido - a.diasVencido),
    cierresVencidos: cierresVencidos.sort(
      (a, b) => b.diasAtraso - a.diasAtraso,
    ),
    sinContacto,
    estancados,
    total:
      proximosPasos.length +
      cierresVencidos.length +
      sinContacto.length +
      estancados.length,
  };
}
