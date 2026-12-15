import Link from "next/link";
import { EncabezadoPagina } from "@/componentes/encabezado-pagina";
import { volver } from "@/componentes/estilos";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import { crearCuenta } from "@/modules/urdr/acciones";
import { FormularioCuenta } from "@/modules/urdr/componentes/formulario-cuenta";

export const metadata = { title: "Nueva cuenta · Yggdrasil CRM" };

export default async function NuevaCuenta() {
  await requerirUsuario();
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
      <Link href="/cuentas" className={volver}>
        ← Cuentas
      </Link>
      <EncabezadoPagina
        titulo="Nueva cuenta"
        descripcion="Una empresa cliente. Los contactos y la historia se agregan después, en su ficha."
      />
      <FormularioCuenta accion={crearCuenta} textoBoton="Crear cuenta" />
    </main>
  );
}
