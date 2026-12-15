const normalizar = (correo: string) => correo.trim().toLowerCase();

/** Solo puede entrar el correo configurado; sin configuración, nadie. */
export function esCorreoPermitido(
  correo: string | null | undefined,
  permitido: string | null | undefined,
): boolean {
  if (!correo || !permitido) return false;
  const esperado = normalizar(permitido);
  return esperado !== "" && normalizar(correo) === esperado;
}

export function leerCredenciales(
  datos: FormData,
): { correo: string; clave: string } | null {
  const correo = datos.get("correo");
  const clave = datos.get("clave");
  if (typeof correo !== "string" || typeof clave !== "string") return null;
  const limpio = correo.trim();
  if (!limpio.includes("@") || clave === "") return null;
  return { correo: limpio, clave };
}
