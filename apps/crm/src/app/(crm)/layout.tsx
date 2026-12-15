import Link from "next/link";
import { cerrarSesion } from "@/modules/heimdall/acciones";
import { requerirUsuario } from "@/modules/heimdall/servidor";

export default async function DisenoCrm({
  children,
}: {
  children: React.ReactNode;
}) {
  const { correo } = await requerirUsuario();

  return (
    <>
      <header className="flex items-center gap-6 border-b border-zinc-200 px-6 py-3">
        <Link href="/" className="font-semibold">
          Yggdrasil
        </Link>
        <nav className="flex flex-1 gap-4">
          {/* Verðandi (embudo) se activa cuando exista. */}
          <span
            aria-disabled="true"
            title="Próximamente"
            className="text-zinc-500"
          >
            Embudo
          </span>
          <Link href="/cuentas" className="underline-offset-4 hover:underline">
            Cuentas
          </Link>
        </nav>
        <span className="text-sm text-zinc-600">{correo}</span>
        <form action={cerrarSesion}>
          <button type="submit" className="text-sm underline">
            Salir
          </button>
        </form>
      </header>
      {children}
    </>
  );
}
