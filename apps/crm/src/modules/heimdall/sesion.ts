import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { esCorreoPermitido } from "./acceso";
import { datosSupabase, esDemo } from "./entorno";

/** Renueva la sesión y manda a /login a quien no tenga una válida. Lo usa `src/proxy.ts`. */
export async function actualizarSesion(request: NextRequest) {
  // La demo no tiene sesión: el control de que la base es de demostración está en `requerirUsuario`.
  if (esDemo()) {
    if (request.nextUrl.pathname !== "/login") return NextResponse.next();
    const portada = request.nextUrl.clone();
    portada.pathname = "/";
    portada.search = "";
    return NextResponse.redirect(portada);
  }
  let respuesta = NextResponse.next({ request });
  const { url, clave } = datosSupabase();

  const supabase = createServerClient(url, clave, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(lista, cabeceras) {
        for (const { name, value } of lista) request.cookies.set(name, value);
        respuesta = NextResponse.next({ request });
        for (const { name, value, options } of lista) {
          respuesta.cookies.set(name, value, options);
        }
        for (const [nombre, valor] of Object.entries(cabeceras)) {
          respuesta.headers.set(nombre, valor);
        }
      },
    },
  });

  // No poner código entre crear el cliente y getClaims: cortaría las sesiones al azar.
  const { data } = await supabase.auth.getClaims();
  const correo = data?.claims?.email;
  const conSesion = esCorreoPermitido(
    typeof correo === "string" ? correo : null,
    process.env.CORREO_PERMITIDO,
  );

  const enLogin = request.nextUrl.pathname === "/login";
  if (!conSesion && !enLogin) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/login";
    destino.search = "";
    const original = request.nextUrl.pathname + request.nextUrl.search;
    if (original !== "/") destino.searchParams.set("next", original);
    return NextResponse.redirect(destino);
  }
  if (conSesion && enLogin) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/";
    destino.search = "";
    return NextResponse.redirect(destino);
  }
  return respuesta;
}
