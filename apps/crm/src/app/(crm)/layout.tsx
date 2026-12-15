import Link from "next/link";
import { Navegacion } from "@/componentes/navegacion";
import { cerrarSesion } from "@/modules/heimdall/acciones";
import { requerirUsuario } from "@/modules/heimdall/servidor";

export default async function DisenoCrm({
  children,
}: {
  children: React.ReactNode;
}) {
  await requerirUsuario();

  return (
    <>
      <header className="sticky top-0 z-10 flex items-center gap-6 border-b border-borde bg-fondo/85 px-6 py-3 backdrop-blur">
        <Link
          href="/"
          className="font-titulo text-2xl font-semibold tracking-wide text-texto"
        >
          Yggdrasil
        </Link>
        <Navegacion />
        <form action={cerrarSesion}>
          <button
            type="submit"
            className="text-sm text-suave underline-offset-4 transition hover:text-aurora hover:underline"
          >
            Salir
          </button>
        </form>
      </header>
      {children}
    </>
  );
}
