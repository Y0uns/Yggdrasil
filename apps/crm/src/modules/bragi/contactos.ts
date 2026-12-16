import { asc, eq } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "../../db/schema";

type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

/** Los contactos de una empresa, para elegir a quién va dirigida la cotización. */
export function listarContactos(db: Db, cuentaId: string) {
  return db
    .select({ id: schema.contactos.id, nombre: schema.contactos.nombre })
    .from(schema.contactos)
    .where(eq(schema.contactos.cuentaId, cuentaId))
    .orderBy(asc(schema.contactos.nombre));
}
