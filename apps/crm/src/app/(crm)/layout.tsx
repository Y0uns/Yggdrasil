import Link from "next/link";
import { Navegacion } from "@/componentes/navegacion";
import { obtenerDb } from "@/db/client";
import { listarAlertas } from "@/modules/gjallarhorn/alertas";
import { cerrarSesion } from "@/modules/heimdall/acciones";
import { esDemo } from "@/modules/heimdall/entorno";
import { requerirUsuario } from "@/modules/heimdall/servidor";

export default async function DisenoCrm({
  children,
}: {
  children: React.ReactNode;
}) {
  await requerirUsuario();
  const { total } = await listarAlertas(obtenerDb());

  return (
    <>
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-borde bg-fondo/85 px-3 py-3 sm:gap-6 sm:px-6 backdrop-blur">
        <Link
          href="/"
          className="shrink-0 font-titulo text-xl font-semibold tracking-wide text-texto sm:text-2xl"
        >
          Yggdrasil
        </Link>
        <Navegacion alertas={total} />
        {!esDemo() && (
          <form action={cerrarSesion}>
            <button
              type="submit"
              className="text-sm text-suave underline-offset-4 transition hover:text-aurora hover:underline"
            >
              Salir
            </button>
          </form>
        )}
      </header>
      {esDemo() && (
        <p className="border-b border-borde bg-superficie px-4 py-2 text-center text-sm text-suave">
          <strong className="text-aurora">Demo con datos ficticios.</strong> Lo
          que escribas lo ven otras personas: no pongas datos reales.
        </p>
      )}
      {children}
    </>
  );
}
