"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { obtenerDb } from "@/db/client";
import { esCorreoPermitido, leerCredenciales } from "./acceso";
import { destinoSeguro } from "./destino";
import { crearClienteServidor } from "./servidor";
import { asegurarUsuario } from "./usuarios";

export type EstadoLogin = { error: string | null };

// Mismo texto para clave mala, correo desconocido o correo no autorizado.
const ERROR_GENERICO = "Correo o contraseña incorrectos.";

export async function iniciarSesion(
  _anterior: EstadoLogin,
  datos: FormData,
): Promise<EstadoLogin> {
  const credenciales = leerCredenciales(datos);
  if (!credenciales) return { error: "Escribe tu correo y tu contraseña." };

  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: credenciales.correo,
    password: credenciales.clave,
  });
  if (error || !data.user) return { error: ERROR_GENERICO };

  const correo = data.user.email;
  if (!correo || !esCorreoPermitido(correo, process.env.CORREO_PERMITIDO)) {
    await supabase.auth.signOut();
    return { error: ERROR_GENERICO };
  }

  await asegurarUsuario(obtenerDb(), { id: data.user.id, correo });
  revalidatePath("/", "layout");
  const siguiente = datos.get("next");
  redirect(destinoSeguro(typeof siguiente === "string" ? siguiente : null));
}

export async function cerrarSesion() {
  const supabase = await crearClienteServidor();
  await supabase.auth.signOut();
  redirect("/login");
}
