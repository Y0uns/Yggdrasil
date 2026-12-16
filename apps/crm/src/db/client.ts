import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { opcionesConexion } from "./opciones";
import * as schema from "./schema";

// En desarrollo Next recarga los módulos: se guarda la conexión para no abrir una por recarga.
const global = globalThis as unknown as { __yggdrasilPool?: Pool };

function crearPool(url: string) {
  const pool = new Pool(opcionesConexion(url));
  // Sin esto, que el servidor cierre una conexión quieta botaría el proceso.
  pool.on("error", (error) =>
    console.error("Conexión perdida:", error.message),
  );
  return pool;
}

export function obtenerDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta DATABASE_URL en apps/crm/.env");
  global.__yggdrasilPool ??= crearPool(url);
  return drizzle(global.__yggdrasilPool, { schema });
}
