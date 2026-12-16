import { eq } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { pgSchema, text, uuid } from "drizzle-orm/pg-core";
import { asegurarUsuario } from "./usuarios";

// Solo para leer el correo. No va en `db/schema.ts`: la tabla es de Supabase y no se migra.
const usuariosAuth = pgSchema("auth").table("users", {
  id: uuid("id").primaryKey(),
  correo: text("email"),
});

/**
 * El usuario con el que se entra a la demo, o null si esta base no es de demostración.
 * La marca es un usuario de Supabase con ese id y un correo `@example.com`: una base real no lo
 * tiene, así que activar el modo demo sobre ella no abre nada.
 */
export async function usuarioDemo(
  db: Pick<PgDatabase<PgQueryResultHKT>, "select" | "insert">,
  id: string,
): Promise<{ id: string; correo: string } | null> {
  const [fila] = await db
    .select({ correo: usuariosAuth.correo })
    .from(usuariosAuth)
    .where(eq(usuariosAuth.id, id));
  if (!fila?.correo?.toLowerCase().endsWith("@example.com")) return null;
  const usuario = { id, correo: fila.correo };
  await asegurarUsuario(db, usuario);
  return usuario;
}
