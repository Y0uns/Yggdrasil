import Link from "next/link";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import { crearCuenta } from "@/modules/urdr/acciones";
import { FormularioCuenta } from "@/modules/urdr/componentes/formulario-cuenta";

export const metadata = { title: "Nueva cuenta · Yggdrasil CRM" };

export default async function NuevaCuenta() {
  await requerirUsuario();
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
      <Link href="/cuentas" className="text-sm underline">
        ← Cuentas
      </Link>
      <h1 className="text-2xl font-semibold">Nueva cuenta</h1>
      <FormularioCuenta accion={crearCuenta} textoBoton="Crear cuenta" />
    </main>
  );
}
