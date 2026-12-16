import Link from "next/link";
import { EncabezadoPagina } from "@/componentes/encabezado-pagina";
import { volver } from "@/componentes/estilos";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import { crearMeta } from "@/modules/skuld/acciones";
import { FormularioMeta } from "@/modules/skuld/componentes/formulario-meta";

export const metadata = { title: "Nueva meta · Yggdrasil CRM" };

export default async function NuevaMeta() {
  await requerirUsuario();
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
      <Link href="/skuld" className={volver}>
        ← Skuld
      </Link>
      <EncabezadoPagina
        titulo="Nueva meta"
        descripcion="El monto que quieres vender y el período que tú elijas: un mes, un trimestre, una campaña."
      />
      <FormularioMeta accion={crearMeta} textoBoton="Crear meta" />
    </main>
  );
}
