import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { esCorreoPermitido } from "./acceso";
import { datosSupabase } from "./entorno";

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

/**
 * Devuelve al usuario con sesión válida o lo manda a /login. Debe llamarse al
 * inicio de toda acción de servidor: las acciones son direcciones públicas y no
 * dependen de que el usuario haya pasado por una pantalla protegida.
 */
export async function requerirUsuario() {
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
