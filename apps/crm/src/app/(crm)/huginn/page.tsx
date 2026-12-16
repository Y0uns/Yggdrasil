import { EncabezadoPagina } from "@/componentes/encabezado-pagina";
import { encabezadoDe } from "@/lib/secciones";
import { obtenerDb } from "@/db/client";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import { listarCuentasParaRegistro } from "@/modules/huginn/consultas";
import { FormularioRapido } from "@/modules/huginn/componentes/formulario-rapido";
import { hoyEnChile } from "@/modules/urdr/fechas";

export const metadata = { title: "Huginn · Yggdrasil CRM" };

export default async function Huginn() {
  await requerirUsuario();
  const cuentas = await listarCuentasParaRegistro(obtenerDb());

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 p-5">
      <EncabezadoPagina
        {...encabezadoDe("/huginn")}
        descripcion="Una frase y la fecha del próximo paso. El resto se llena solo."
      />
      <FormularioRapido cuentas={cuentas} hoy={hoyEnChile()} />
    </main>
  );
}
