"use server";

import { revalidatePath } from "next/cache";
import { obtenerDb } from "@/db/client";
import { actividades } from "@/db/schema";
import {
  esViolacionDeLlave,
  exito,
  fallo,
  type EstadoForm,
} from "@/lib/estado";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import { validarRegistroRapido } from "./validacion";

export async function registrarActividadRapida(
  anterior: EstadoForm,
  datos: FormData,
): Promise<EstadoForm> {
  await requerirUsuario();
  const validado = validarRegistroRapido(datos);
  if (!validado.ok) return fallo(anterior, datos, validado.errores);

  try {
    await obtenerDb().insert(actividades).values(validado.datos);
  } catch (error) {
    // La base exige que la empresa exista y que el contacto y la oportunidad sean de ella.
    if (esViolacionDeLlave(error)) {
      return fallo(
        anterior,
        datos,
        {},
        "La empresa, el contacto o la oportunidad elegidos no coinciden.",
      );
    }
    throw error;
  }
  revalidatePath("/cuentas", "layout");
  return exito(anterior);
}
