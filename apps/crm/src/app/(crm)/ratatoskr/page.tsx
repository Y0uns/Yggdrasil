import { EncabezadoPagina } from "@/componentes/encabezado-pagina";
import { encabezadoDe } from "@/lib/secciones";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import { Importador } from "@/modules/ratatoskr/componentes/importador";

export const metadata = { title: "Ratatoskr · Yggdrasil CRM" };

export default async function Ratatoskr() {
  await requerirUsuario();
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
      <EncabezadoPagina
        {...encabezadoDe("/ratatoskr")}
        descripcion="Importa tus clientes desde Excel o CSV. Las empresas y contactos que ya tienes no se duplican ni se modifican."
      />
      <Importador />
    </main>
  );
}
