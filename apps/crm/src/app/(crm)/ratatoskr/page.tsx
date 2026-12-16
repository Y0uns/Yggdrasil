import { EncabezadoPagina } from "@/componentes/encabezado-pagina";
import { encabezadoDe } from "@/lib/secciones";
import { esDemo } from "@/modules/heimdall/entorno";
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
      {esDemo() ? (
        <p className="rounded-xl border border-borde bg-superficie p-4 text-suave">
          En la demo no se pueden subir archivos. En tu propia instalación, aquí
          eliges el archivo, indicas qué es cada columna y revisas la vista
          previa antes de importar.
        </p>
      ) : (
        <Importador />
      )}
    </main>
  );
}
