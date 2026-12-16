/**
 * Cómo se conecta la app a Postgres. El pooler de Supabase en modo sesión (puerto 5432) admite
 * 15 clientes; en modo transacción (puerto 6543), muchos más, y es el que conviene en Vercel.
 */
export function opcionesConexion(
  url: string,
  env: Record<string, string | undefined> = process.env,
) {
  const esSupabase = /\.supabase\.(com|co)$/.test(new URL(url).hostname);
  return {
    connectionString: url,
    max: env.VERCEL ? 3 : 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 15_000,
    // Cifrada. No se verifica el certificado porque Supabase usa su propia autoridad.
    ssl: esSupabase ? { rejectUnauthorized: false } : false,
  };
}
