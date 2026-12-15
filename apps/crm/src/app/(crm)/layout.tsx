import { redirect } from "next/navigation";
import { cerrarSesion } from "@/modules/heimdall/acciones";
import { esCorreoPermitido } from "@/modules/heimdall/acceso";
import { crearClienteServidor } from "@/modules/heimdall/servidor";

// Se irán activando a medida que existan: Verðandi (embudo) y Urðr (cuentas).
const secciones = ["Embudo", "Cuentas"];

export default async function DisenoCrm({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getUser();
  const correo = data.user?.email;
  if (!correo || !esCorreoPermitido(correo, process.env.CORREO_PERMITIDO)) {
    redirect("/login");
  }

  return (
    <>
      <header className="flex items-center gap-6 border-b border-zinc-200 px-6 py-3">
        <span className="font-semibold">Yggdrasil</span>
        <nav className="flex flex-1 gap-4 text-zinc-500">
          {secciones.map((nombre) => (
            <span key={nombre} aria-disabled="true" title="Próximamente">
              {nombre}
            </span>
          ))}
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
