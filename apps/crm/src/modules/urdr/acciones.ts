"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { obtenerDb } from "@/db/client";
import { actividades, contactos, cuentas } from "@/db/schema";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import { asegurarUsuario } from "@/modules/heimdall/usuarios";
import { valoresDe, type EstadoForm } from "./estado";
import { validarActividad, validarContacto, validarCuenta } from "./validacion";

const fallo = (
  anterior: EstadoForm,
  datos: FormData,
  errores: Record<string, string> = {},
  error: string | null = null,
): EstadoForm => ({
  errores,
  error,
  valores: valoresDe(datos),
  version: anterior.version,
});

const exito = (anterior: EstadoForm): EstadoForm => ({
  errores: {},
  error: null,
  valores: {},
  version: anterior.version + 1,
});

const esUuid = (valor: string) => z.uuid().safeParse(valor).success;

/** Postgres avisa con el código 23503 cuando una llave foránea no se cumple. */
function esViolacionDeLlave(error: unknown): boolean {
  for (let actual = error; actual && typeof actual === "object";) {
    if ((actual as { code?: unknown }).code === "23503") return true;
    actual = (actual as { cause?: unknown }).cause;
  }
  return false;
}

export async function crearCuenta(
  anterior: EstadoForm,
  datos: FormData,
): Promise<EstadoForm> {
  const usuario = await requerirUsuario();
  const validado = validarCuenta(datos);
  if (!validado.ok) return fallo(anterior, datos, validado.errores);

  const db = obtenerDb();
  await asegurarUsuario(db, usuario);
  const [nueva] = await db
    .insert(cuentas)
    .values({ ...validado.datos, duenoId: usuario.id })
    .returning({ id: cuentas.id });
  revalidatePath("/cuentas");
  redirect(`/cuentas/${nueva.id}`);
}

export async function editarCuenta(
  cuentaId: string,
  anterior: EstadoForm,
  datos: FormData,
): Promise<EstadoForm> {
  await requerirUsuario();
  if (!esUuid(cuentaId))
    return fallo(anterior, datos, {}, "Cuenta no encontrada.");
  const validado = validarCuenta(datos);
  if (!validado.ok) return fallo(anterior, datos, validado.errores);

  const actualizadas = await obtenerDb()
    .update(cuentas)
    .set(validado.datos)
    .where(eq(cuentas.id, cuentaId))
    .returning({ id: cuentas.id });
  if (actualizadas.length === 0) {
    return fallo(anterior, datos, {}, "Cuenta no encontrada.");
  }
  revalidatePath("/cuentas");
  revalidatePath(`/cuentas/${cuentaId}`);
  redirect(`/cuentas/${cuentaId}`);
}

export async function crearContacto(
  cuentaId: string,
  anterior: EstadoForm,
  datos: FormData,
): Promise<EstadoForm> {
  await requerirUsuario();
  if (!esUuid(cuentaId))
    return fallo(anterior, datos, {}, "Cuenta no encontrada.");
  const validado = validarContacto(datos);
  if (!validado.ok) return fallo(anterior, datos, validado.errores);

  try {
    await obtenerDb()
      .insert(contactos)
      .values({ ...validado.datos, cuentaId });
  } catch (error) {
    if (esViolacionDeLlave(error)) {
      return fallo(anterior, datos, {}, "Cuenta no encontrada.");
    }
    throw error;
  }
  revalidatePath(`/cuentas/${cuentaId}`);
  return exito(anterior);
}

export async function editarContacto(
  contactoId: string,
  anterior: EstadoForm,
  datos: FormData,
): Promise<EstadoForm> {
  await requerirUsuario();
  if (!esUuid(contactoId)) {
    return fallo(anterior, datos, {}, "Contacto no encontrado.");
  }
  const validado = validarContacto(datos);
  if (!validado.ok) return fallo(anterior, datos, validado.errores);

  const [actualizado] = await obtenerDb()
    .update(contactos)
    .set(validado.datos)
    .where(eq(contactos.id, contactoId))
    .returning({ cuentaId: contactos.cuentaId });
  if (!actualizado)
    return fallo(anterior, datos, {}, "Contacto no encontrado.");
  revalidatePath(`/cuentas/${actualizado.cuentaId}`);
  return exito(anterior);
}

export async function anotarActividad(
  cuentaId: string,
  anterior: EstadoForm,
  datos: FormData,
): Promise<EstadoForm> {
  await requerirUsuario();
  if (!esUuid(cuentaId))
    return fallo(anterior, datos, {}, "Cuenta no encontrada.");
  const validado = validarActividad(datos);
  if (!validado.ok) return fallo(anterior, datos, validado.errores);

  try {
    await obtenerDb()
      .insert(actividades)
      .values({ ...validado.datos, cuentaId });
  } catch (error) {
    // La base exige que el contacto y la oportunidad sean de esta misma cuenta.
    if (esViolacionDeLlave(error)) {
      return fallo(
        anterior,
        datos,
        {},
        "El contacto o la oportunidad elegidos no pertenecen a esta cuenta.",
      );
    }
    throw error;
  }
  revalidatePath(`/cuentas/${cuentaId}`);
  revalidatePath("/cuentas");
  return exito(anterior);
}
