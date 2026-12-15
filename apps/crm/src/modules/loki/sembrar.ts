import { eq, inArray } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "../../db/schema";
import type { DatosLoki } from "./generar";

type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

/** Devuelve por qué no se puede sembrar, o null si se puede. */
export async function verificarSiembra(
  db: Db,
  entorno: string | undefined,
): Promise<string | null> {
  if (entorno !== "desarrollo") {
    return "Loki solo corre si apps/crm/.env tiene ENTORNO=desarrollo.";
  }
  const reales = await db
    .select({ id: schema.cuentas.id })
    .from(schema.cuentas)
    .where(eq(schema.cuentas.ficticio, false))
    .limit(1);
  if (reales.length > 0) {
    return "La base ya tiene cuentas reales; Loki no se mezcla con ellas.";
  }
  return null;
}

export async function sembrar(db: Db, datos: DatosLoki): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.insert(schema.cuentas).values(datos.cuentas);
    await tx.insert(schema.contactos).values(datos.contactos);
    if (datos.oportunidades.length > 0) {
      await tx.insert(schema.oportunidades).values(datos.oportunidades);
    }
    await tx.insert(schema.actividades).values(datos.actividades);
  });
}

/** Borra las cuentas ficticias con todo su historial. Devuelve cuántas cuentas borró. */
export async function limpiarFicticios(db: Db): Promise<number> {
  return db.transaction(async (tx) => {
    const ids = (
      await tx
        .select({ id: schema.cuentas.id })
        .from(schema.cuentas)
        .where(eq(schema.cuentas.ficticio, true))
    ).map((c) => c.id);
    if (ids.length === 0) return 0;
    // Primero lo que apunta a oportunidades y contactos; los contactos se van con la cuenta.
    await tx
      .delete(schema.actividades)
      .where(inArray(schema.actividades.cuentaId, ids));
    await tx
      .delete(schema.oportunidades)
      .where(inArray(schema.oportunidades.cuentaId, ids));
    await tx.delete(schema.cuentas).where(inArray(schema.cuentas.id, ids));
    return ids.length;
  });
}
