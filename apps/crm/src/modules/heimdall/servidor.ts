import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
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
