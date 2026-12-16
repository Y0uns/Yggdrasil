import Link from "next/link";
import { EncabezadoPagina } from "@/componentes/encabezado-pagina";
import { volver } from "@/componentes/estilos";
import { obtenerDb } from "@/db/client";
import { esDemo } from "@/modules/heimdall/entorno";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import { FormularioEmpresa } from "@/modules/bragi/componentes/formulario-empresa";
import { obtenerEmpresa } from "@/modules/bragi/operaciones";

export const metadata = { title: "Datos de tu empresa · Yggdrasil CRM" };

export default async function DatosEmpresa() {
  await requerirUsuario();
  const e = await obtenerEmpresa(obtenerDb());

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
      <Link href="/bragi" className={volver}>
        ← Bragi
      </Link>
      <EncabezadoPagina
        titulo="Datos de tu empresa"
        descripcion="Salen en el encabezado de cada cotización en PDF. Se guardan una sola vez."
      />
      <FormularioEmpresa
        permiteLogo={!esDemo()}
        tieneLogo={Boolean(e?.logoBase64)}
        iniciales={{
          nombre: e?.nombre ?? "",
          rut: e?.rut ?? "",
          direccion: e?.direccion ?? "",
          telefono: e?.telefono ?? "",
          correo: e?.correo ?? "",
        }}
      />
    </main>
  );
}
