import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { EncabezadoPagina } from "@/componentes/encabezado-pagina";
import { volver } from "@/componentes/estilos";
import { obtenerDb } from "@/db/client";
import { metas } from "@/db/schema";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import { borrarMeta, editarMeta } from "@/modules/skuld/acciones";
import { BotonBorrar } from "@/modules/skuld/componentes/boton-borrar";
import { FormularioMeta } from "@/modules/skuld/componentes/formulario-meta";

export const metadata = { title: "Editar meta · Yggdrasil CRM" };

export default async function EditarMeta({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requerirUsuario();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [meta] = await obtenerDb().select().from(metas).where(eq(metas.id, id));
  if (!meta) notFound();

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
      <Link href={`/skuld?meta=${id}`} className={volver}>
        ← Skuld
      </Link>
      <EncabezadoPagina titulo="Editar meta" />
      <FormularioMeta
        accion={editarMeta.bind(null, id)}
        textoBoton="Guardar cambios"
        iniciales={{
          nombre: meta.nombre ?? "",
          monto: String(meta.monto),
          desde: meta.desde,
          hasta: meta.hasta,
        }}
      />
      <form action={borrarMeta.bind(null, id)}>
        <BotonBorrar pregunta="¿Borrar esta meta? No se puede deshacer." />
      </form>
    </main>
  );
}
