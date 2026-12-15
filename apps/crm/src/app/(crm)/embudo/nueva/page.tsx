import Link from "next/link";
import { asc } from "drizzle-orm";
import { obtenerDb } from "@/db/client";
import { etapas } from "@/db/schema";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import { crearOportunidad } from "@/modules/verdandi/acciones";
import { FormularioOportunidad } from "@/modules/verdandi/componentes/formulario-oportunidad";
import { listarCuentasConContactos } from "@/modules/verdandi/operaciones";

export const metadata = { title: "Nueva oportunidad · Yggdrasil CRM" };

export default async function NuevaOportunidad() {
  await requerirUsuario();
  const db = obtenerDb();
  const [cuentas, listaEtapas] = await Promise.all([
    listarCuentasConContactos(db),
    db
      .select({ id: etapas.id, nombre: etapas.nombre })
      .from(etapas)
      .orderBy(asc(etapas.orden)),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
      <Link href="/embudo" className="text-sm underline">
        ← Embudo
      </Link>
      <h1 className="text-2xl font-semibold">Nueva oportunidad</h1>
      {cuentas.length === 0 ? (
        <p className="text-zinc-500">
          Primero crea una empresa en{" "}
          <Link href="/cuentas/nueva" className="underline">
            Cuentas
          </Link>
          .
        </p>
      ) : (
        <FormularioOportunidad
          accion={crearOportunidad}
          textoBoton="Crear oportunidad"
          nueva={{ cuentas, etapas: listaEtapas }}
        />
      )}
    </main>
  );
}
