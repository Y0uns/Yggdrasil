"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { obtenerDb } from "@/db/client";
import { estadoCotizacion } from "@/db/schema";
import { exito, fallo, type EstadoForm } from "@/lib/estado";
import { esDemo } from "@/modules/heimdall/entorno";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import { asegurarUsuario } from "@/modules/heimdall/usuarios";
import { hoyEnChile } from "@/modules/urdr/fechas";
import {
  borrarCotizacion,
  cambiarEstado,
  crearDesdeOportunidad,
  guardarCotizacion,
  guardarEmpresa,
} from "./operaciones";
import { validarCotizacion, validarEmpresa } from "./validacion";

const esUuid = (valor: string) => z.uuid().safeParse(valor).success;

export async function guardarDatosEmpresa(
  anterior: EstadoForm,
  datos: FormData,
): Promise<EstadoForm> {
  const usuario = await requerirUsuario();
  const validado = await validarEmpresa(datos);
  if (!validado.ok) return fallo(anterior, datos, validado.errores);
  if (esDemo() && validado.datos.logo.accion === "subir") {
    return fallo(anterior, datos, {
      logo: "En la demo no se pueden subir archivos.",
    });
  }

  const db = obtenerDb();
  await asegurarUsuario(db, usuario);
  await guardarEmpresa(db, usuario.id, validado.datos);
  revalidatePath("/bragi", "layout");
  return exito(anterior);
}

/** Crea una cotización en borrador desde un negocio y abre su editor. */
export async function nuevaCotizacion(oportunidadId: string): Promise<void> {
  const usuario = await requerirUsuario();
  const db = obtenerDb();
  await asegurarUsuario(db, usuario);
  const id = await crearDesdeOportunidad(
    db,
    oportunidadId,
    usuario.id,
    hoyEnChile(),
  );
  if (!id) redirect("/negocios");
  revalidatePath("/bragi", "layout");
  redirect(`/bragi/${id}`);
}

export async function editarCotizacion(
  id: string,
  anterior: EstadoForm,
  datos: FormData,
): Promise<EstadoForm> {
  await requerirUsuario();
  if (!esUuid(id))
    return fallo(anterior, datos, {}, "Cotización no encontrada.");
  const validado = validarCotizacion(datos);
  if (!validado.ok) return fallo(anterior, datos, validado.errores);

  try {
    const ok = await guardarCotizacion(obtenerDb(), id, validado.datos);
    if (!ok) return fallo(anterior, datos, {}, "Esa cotización ya no existe.");
  } catch {
    // La base exige que el contacto sea de la empresa de la cotización.
    return fallo(anterior, datos, {
      contactoId: "Ese contacto no es de la empresa.",
    });
  }
  revalidatePath("/bragi", "layout");
  return exito(anterior);
}

export async function cambiarEstadoCotizacion(
  id: string,
  estado: string,
): Promise<void> {
  await requerirUsuario();
  const valido = estadoCotizacion.enumValues.find((e) => e === estado);
  if (valido) await cambiarEstado(obtenerDb(), id, valido);
  revalidatePath("/bragi", "layout");
}

export async function borrarCotizacionAccion(id: string): Promise<void> {
  await requerirUsuario();
  await borrarCotizacion(obtenerDb(), id);
  revalidatePath("/bragi", "layout");
  redirect("/bragi");
}
