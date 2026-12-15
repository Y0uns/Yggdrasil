"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { obtenerDb } from "@/db/client";
import { etapas, oportunidades } from "@/db/schema";
import { esViolacionDeLlave, fallo, type EstadoForm } from "@/lib/estado";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import { asegurarUsuario } from "@/modules/heimdall/usuarios";
import {
  marcarGanada,
  marcarPerdida,
  moverEtapa,
  reabrir,
} from "./operaciones";
import {
  validarMotivoPerdida,
  validarOportunidad,
  validarOportunidadNueva,
} from "./validacion";

const esUuid = (valor: string) => z.uuid().safeParse(valor).success;

function refrescar() {
  revalidatePath("/embudo");
  revalidatePath("/cuentas", "layout");
}

export async function crearOportunidad(
  anterior: EstadoForm,
  datos: FormData,
): Promise<EstadoForm> {
  const usuario = await requerirUsuario();
  const validado = validarOportunidadNueva(datos);
  if (!validado.ok) return fallo(anterior, datos, validado.errores);
  const { cuentaId, etapaId, probabilidad, ...resto } = validado.datos;

  const db = obtenerDb();
  const [etapa] = await db.select().from(etapas).where(eq(etapas.id, etapaId));
  if (!etapa) return fallo(anterior, datos, { etapaId: "Elige la etapa." });

  await asegurarUsuario(db, usuario);
  try {
    await db.insert(oportunidades).values({
      ...resto,
      cuentaId,
      etapaId,
      probabilidad: probabilidad ?? etapa.probabilidad,
      duenoId: usuario.id,
    });
  } catch (error) {
    // La base exige que la empresa exista y que el contacto sea de esa empresa.
    if (esViolacionDeLlave(error)) {
      return fallo(
        anterior,
        datos,
        {},
        "La empresa o el contacto elegidos no son válidos.",
      );
    }
    throw error;
  }
  refrescar();
  redirect("/embudo");
}

export async function editarOportunidad(
  id: string,
  anterior: EstadoForm,
  datos: FormData,
): Promise<EstadoForm> {
  await requerirUsuario();
  if (!esUuid(id)) return fallo(anterior, datos, {}, "Oportunidad no encontrada.");
  const validado = validarOportunidad(datos);
  if (!validado.ok) return fallo(anterior, datos, validado.errores);
  const { probabilidad, ...resto } = validado.datos;

  let editadas: { id: string }[];
  try {
    editadas = await obtenerDb()
      .update(oportunidades)
      .set({
        ...resto,
        // Sin probabilidad escrita, se conserva la actual.
        ...(probabilidad === null ? {} : { probabilidad }),
      })
      .where(and(eq(oportunidades.id, id), eq(oportunidades.estado, "abierta")))
      .returning({ id: oportunidades.id });
  } catch (error) {
    if (esViolacionDeLlave(error)) {
      return fallo(
        anterior,
        datos,
        { contactoId: "Ese contacto no es de la empresa de esta oportunidad." },
      );
    }
    throw error;
  }
  if (editadas.length === 0) {
    return fallo(
      anterior,
      datos,
      {},
      "Esa oportunidad no existe o ya está cerrada.",
    );
  }
  refrescar();
  redirect("/embudo");
}

/** Cambia de etapa (arrastrar o "Mover a…"). Devuelve si se pudo, para que la pantalla deshaga el cambio si no. */
export async function moverOportunidad(
  id: string,
  etapaId: string,
): Promise<{ ok: boolean }> {
  await requerirUsuario();
  const ok = await moverEtapa(obtenerDb(), id, etapaId);
  refrescar();
  return { ok };
}

export async function ganarOportunidad(id: string): Promise<void> {
  await requerirUsuario();
  await marcarGanada(obtenerDb(), id);
  refrescar();
  redirect("/embudo");
}

export async function perderOportunidad(
  id: string,
  anterior: EstadoForm,
  datos: FormData,
): Promise<EstadoForm> {
  await requerirUsuario();
  const validado = validarMotivoPerdida(datos);
  if (!validado.ok) return fallo(anterior, datos, validado.errores);
  const ok = await marcarPerdida(obtenerDb(), id, validado.datos.motivo);
  if (!ok) {
    return fallo(anterior, datos, {}, "Esta oportunidad ya está cerrada.");
  }
  refrescar();
  redirect("/embudo");
}

export async function reabrirOportunidad(id: string): Promise<void> {
  await requerirUsuario();
  await reabrir(obtenerDb(), id);
  refrescar();
  redirect("/embudo");
}
