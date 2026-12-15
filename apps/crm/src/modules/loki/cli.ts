/**
 * Loki desde la terminal.
 *   pnpm loki:sembrar [cuentas]   reemplaza los datos ficticios por unos nuevos (12 cuentas por defecto)
 *   pnpm loki:limpiar             borra todos los datos ficticios
 */
import { existsSync } from "node:fs";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../../db/schema";
import { generarDatos } from "./generar";
import { limpiarFicticios, sembrar, verificarSiembra } from "./sembrar";

if (existsSync(".env")) process.loadEnvFile(".env");

async function main() {
  const [orden, argumento] = process.argv.slice(2);
  if (orden !== "sembrar" && orden !== "limpiar") {
    throw new Error("Uso: loki:sembrar [cuentas] | loki:limpiar");
  }
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta DATABASE_URL en apps/crm/.env");

  const conexion = postgres(url, { max: 1 });
  const db = drizzle(conexion, { schema });
  try {
    // Limpiar solo toca filas marcadas como ficticias, así que es seguro en cualquier momento.
    if (orden === "limpiar") {
      console.log(`Borré ${await limpiarFicticios(db)} cuentas ficticias.`);
      return;
    }

    const cantidad = Number(argumento ?? 12);
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 200) {
      throw new Error(
        "La cantidad de cuentas debe ser un número entre 1 y 200.",
      );
    }
    const motivo = await verificarSiembra(db, process.env.ENTORNO);
    if (motivo) throw new Error(motivo);
    const [dueno] = await db
      .select({ id: schema.usuarios.id })
      .from(schema.usuarios);
    if (!dueno) {
      throw new Error(
        "Aún no hay usuarios: entra una vez al CRM y vuelve a intentar.",
      );
    }
    await limpiarFicticios(db);
    const etapas = await db.select().from(schema.etapas);
    const datos = generarDatos({
      semilla: Date.now() % 1_000_000,
      cantidadCuentas: cantidad,
      duenoId: dueno.id,
      etapas,
      ahora: new Date(),
    });
    await sembrar(db, datos);
    console.log(
      `Listo: ${datos.cuentas.length} cuentas, ${datos.contactos.length} contactos, ` +
        `${datos.oportunidades.length} oportunidades y ${datos.actividades.length} actividades ficticias.`,
    );
  } finally {
    await conexion.end();
  }
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
