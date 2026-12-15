import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// En desarrollo Next recarga los módulos: se guarda la conexión para no abrir una por recarga.
const global = globalThis as unknown as { __yggdrasilSql?: postgres.Sql };

export function obtenerDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta DATABASE_URL en apps/crm/.env");
  global.__yggdrasilSql ??= postgres(url, { max: 5 });
  return drizzle(global.__yggdrasilSql, { schema });
}
