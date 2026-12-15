import type { NextRequest } from "next/server";
import { actualizarSesion } from "@/modules/heimdall/sesion";

export function proxy(request: NextRequest) {
  return actualizarSesion(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|iconos/).*)",
  ],
};
