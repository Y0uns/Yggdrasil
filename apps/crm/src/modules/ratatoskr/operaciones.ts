import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "../../db/schema";
import type { Existentes, Plan } from "./plan";

type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
const TANDA = 500;

const tandas = <T>(lista: T[]) =>
  Array.from({ length: Math.ceil(lista.length / TANDA) }, (_, i) =>
    lista.slice(i * TANDA, (i + 1) * TANDA),
  );

/** Lo que ya hay en el CRM, para reconocer repetidos. */
export async function cargarExistentes(db: Db): Promise<Existentes> {
  const [cuentas, contactos] = await Promise.all([
    db
      .select({
        id: schema.cuentas.id,
        nombre: schema.cuentas.nombre,
        rut: schema.cuentas.rut,
      })
      .from(schema.cuentas),
    db
      .select({
        cuentaId: schema.contactos.cuentaId,
        nombre: schema.contactos.nombre,
        correo: schema.contactos.correo,
      })
      .from(schema.contactos),
  ]);
  return { cuentas, contactos };
}

/** Guarda el plan completo en una sola transacción: o entra todo o no entra nada. */
export async function importarPlan(
  db: Db,
  plan: Plan,
  duenoId: string,
): Promise<{ empresas: number; contactos: number }> {
  return db.transaction(async (tx) => {
    const ids = new Map<string, string>();
    for (const tanda of tandas(plan.empresasNuevas)) {
      const creadas = await tx
        .insert(schema.cuentas)
        .values(
          tanda.map((e) => ({
            nombre: e.nombre,
            rut: e.rut,
            rubro: e.rubro,
            ciudad: e.ciudad,
            notas: e.notas,
            duenoId,
          })),
        )
        .returning({ id: schema.cuentas.id });
      // `returning` respeta el orden de inserción.
      tanda.forEach((e, i) => ids.set(e.clave, creadas[i].id));
    }
    for (const tanda of tandas(plan.contactosNuevos)) {
      await tx.insert(schema.contactos).values(
        tanda.map((c) => ({
          ...c,
          cuentaId: ids.get(c.cuentaId) ?? c.cuentaId,
        })),
      );
    }
    return {
      empresas: plan.empresasNuevas.length,
      contactos: plan.contactosNuevos.length,
    };
  });
}
