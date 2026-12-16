"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { obtenerDb } from "@/db/client";
import { metas } from "@/db/schema";
import { fallo, type EstadoForm } from "@/lib/estado";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import { asegurarUsuario } from "@/modules/heimdall/usuarios";
import { validarMeta } from "./validacion";

const esUuid = (valor: string) => z.uuid().safeParse(valor).success;

export async function crearMeta(
  anterior: EstadoForm,
  datos: FormData,
): Promise<EstadoForm> {
  const usuario = await requerirUsuario();
  const validado = validarMeta(datos);
  if (!validado.ok) return fallo(anterior, datos, validado.errores);

  const db = obtenerDb();
  await asegurarUsuario(db, usuario);
  const [creada] = await db
    .insert(metas)
    .values({ ...validado.datos, duenoId: usuario.id })
    .returning({ id: metas.id });
  revalidatePath("/skuld");
  redirect(`/skuld?meta=${creada.id}`);
}

export async function editarMeta(
  id: string,
  anterior: EstadoForm,
  datos: FormData,
): Promise<EstadoForm> {
  await requerirUsuario();
  if (!esUuid(id)) return fallo(anterior, datos, {}, "Meta no encontrada.");
  const validado = validarMeta(datos);
  if (!validado.ok) return fallo(anterior, datos, validado.errores);

  const editadas = await obtenerDb()
    .update(metas)
    .set(validado.datos)
    .where(eq(metas.id, id))
    .returning({ id: metas.id });
  if (editadas.length === 0) {
    return fallo(anterior, datos, {}, "Esa meta ya no existe.");
  }
  revalidatePath("/skuld");
  redirect(`/skuld?meta=${id}`);
}

export async function borrarMeta(id: string): Promise<void> {
  await requerirUsuario();
  if (esUuid(id)) await obtenerDb().delete(metas).where(eq(metas.id, id));
  revalidatePath("/skuld");
  redirect("/skuld");
}
