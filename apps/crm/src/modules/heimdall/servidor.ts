import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { obtenerDb } from "@/db/client";
import { esCorreoPermitido } from "./acceso";
import { usuarioDemo } from "./demo";
import { datosSupabase, esDemo } from "./entorno";

/** Cliente de Supabase ligado a las cookies de la petición actual. Crear uno por petición. */
export async function crearClienteServidor() {
  const almacen = await cookies();
  const { url, clave } = datosSupabase();
  return createServerClient(url, clave, {
    cookies: {
      getAll: () => almacen.getAll(),
      setAll(lista) {
        try {
          for (const { name, value, options } of lista) {
            almacen.set(name, value, options);
          }
        } catch {
          // En un componente de servidor no se pueden escribir cookies; el proxy ya las renovó.
        }
      },
    },
  });
}

// Una sola consulta por petición, aunque la pidan el diseño y la página.
const usuarioDeLaDemo = cache(() =>
  usuarioDemo(obtenerDb(), process.env.DEMO_USUARIO_ID!),
);

/**
 * Devuelve al usuario con sesión válida o lo manda a /login. Debe llamarse al
 * inicio de toda acción de servidor: las acciones son direcciones públicas y no
 * dependen de que el usuario haya pasado por una pantalla protegida.
 */
export async function requerirUsuario() {
  if (esDemo()) {
    // Sin cookies que leer, hay que decirle a Next que no precalcule la página al compilar.
    await connection();
    const demo = await usuarioDeLaDemo();
    // Un redirect a /login haría un bucle: en la demo /login devuelve a la portada.
    if (!demo) {
      throw new Error(
        "Modo demo: DEMO_USUARIO_ID no es un usuario @example.com de esta base.",
      );
    }
    return demo;
  }
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getUser();
  const usuario = data.user;
  if (
    !usuario?.email ||
    !esCorreoPermitido(usuario.email, process.env.CORREO_PERMITIDO)
  ) {
    redirect("/login");
  }
  return { id: usuario.id, correo: usuario.email };
}
