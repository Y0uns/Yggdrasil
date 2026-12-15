import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { usuarios } from "@/db/schema";

/** Crea la fila de `usuarios` la primera vez que alguien entra; después solo actualiza el correo. */
export async function asegurarUsuario(
  db: Pick<PgDatabase<PgQueryResultHKT>, "insert">,
  usuario: { id: string; correo: string },
): Promise<void> {
  await db
    .insert(usuarios)
    .values({
      id: usuario.id,
      correo: usuario.correo,
      nombre: usuario.correo.split("@")[0],
    })
    .onConflictDoUpdate({
      target: usuarios.id,
      set: { correo: usuario.correo },
    });
}
