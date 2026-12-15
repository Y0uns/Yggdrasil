/**
 * Devuelve a dónde llevar al usuario después de entrar. Solo acepta rutas
 * internas; cualquier otra cosa (otro sitio, la propia pantalla de login)
 * se reemplaza por la portada.
 */
export function destinoSeguro(destino: string | null | undefined): string {
  if (!destino || !destino.startsWith("/")) return "/";
  if (destino.startsWith("//") || destino.startsWith("/\\")) return "/";
  // Los navegadores ignoran tabulaciones y saltos de línea dentro de una URL.
  if (/[\u0000-\u001f\u007f]/.test(destino)) return "/";
  const ruta = destino.split(/[?#]/)[0];
  if (ruta === "/login" || ruta.startsWith("/login/")) return "/";
  return destino;
}
