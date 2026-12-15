import Link from "next/link";
import { notFound } from "next/navigation";
import { EncabezadoPagina } from "@/componentes/encabezado-pagina";
import { volver } from "@/componentes/estilos";
import { obtenerDb } from "@/db/client";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import { editarCuenta } from "@/modules/urdr/acciones";
import { FormularioCuenta } from "@/modules/urdr/componentes/formulario-cuenta";
import { obtenerFicha } from "@/modules/urdr/consultas";

export default async function EditarCuenta({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requerirUsuario();
  const { id } = await params;
  const ficha = await obtenerFicha(obtenerDb(), id);
  if (!ficha) notFound();
  const { cuenta } = ficha;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
      <Link href={`/cuentas/${id}`} className="text-sm underline">
        ← {cuenta.nombre}
      </Link>
      <EncabezadoPagina titulo="Editar cuenta" />
      <FormularioCuenta
        accion={editarCuenta.bind(null, id)}
        iniciales={{
          nombre: cuenta.nombre,
          rut: cuenta.rut ?? "",
          rubro: cuenta.rubro ?? "",
          ciudad: cuenta.ciudad ?? "",
          notas: cuenta.notas ?? "",
        }}
        textoBoton="Guardar cambios"
      />
    </main>
  );
}
