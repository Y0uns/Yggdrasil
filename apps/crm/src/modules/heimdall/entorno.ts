export function datosSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const clave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !clave) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY en apps/crm/.env",
    );
  }
  return { url, clave };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Modo demo: la app se abre sin login. Exige las dos variables, para que una sola puesta por
 * descuido no cambie nada.
 */
export function esDemo(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return env.MODO_DEMO === "1" && UUID.test(env.DEMO_USUARIO_ID ?? "");
}
