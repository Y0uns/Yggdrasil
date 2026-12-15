import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerDb } from "@/db/client";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import { fechaLarga, pesos } from "@/modules/urdr/fechas";
import {
  editarOportunidad,
  ganarOportunidad,
  perderOportunidad,
  reabrirOportunidad,
} from "@/modules/verdandi/acciones";
import { FormularioOportunidad } from "@/modules/verdandi/componentes/formulario-oportunidad";
import { FormularioPerdida } from "@/modules/verdandi/componentes/formulario-perdida";
import { obtenerOportunidad } from "@/modules/verdandi/operaciones";

export default async function DetalleOportunidad({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requerirUsuario();
  const { id } = await params;
  const o = await obtenerOportunidad(obtenerDb(), id);
  if (!o) notFound();

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
      <Link href="/embudo" className="text-sm underline">
        ← Embudo
      </Link>
      <div>
        <h1 className="text-2xl font-semibold">{o.titulo}</h1>
        <p className="text-zinc-500">
          <Link href={`/cuentas/${o.cuentaId}`} className="underline">
            {o.cuentaNombre}
          </Link>{" "}
          · {o.etapaNombre}
        </p>
      </div>

      {o.estado === "abierta" ? (
        <>
          <FormularioOportunidad
            accion={editarOportunidad.bind(null, id)}
            textoBoton="Guardar cambios"
            contactos={o.contactosCuenta}
            iniciales={{
              titulo: o.titulo,
              monto: String(o.monto),
              fechaCierreEstimada: o.fechaCierreEstimada ?? "",
              contactoId: o.contactoId ?? "",
              probabilidad: String(o.probabilidad),
            }}
          />
          <section className="flex max-w-xl flex-col gap-4 border-t border-zinc-200 pt-6">
            <h2 className="text-lg font-semibold">Cerrar la oportunidad</h2>
            <form action={ganarOportunidad.bind(null, id)}>
              <button
                type="submit"
                className="rounded bg-zinc-900 px-3 py-2 text-sm text-white"
              >
                Marcar ganada
              </button>
            </form>
            <details className="rounded border border-zinc-200 p-3">
              <summary className="cursor-pointer">Marcar perdida</summary>
              <div className="pt-3">
                <FormularioPerdida accion={perderOportunidad.bind(null, id)} />
              </div>
            </details>
          </section>
        </>
      ) : (
        <section className="flex max-w-xl flex-col gap-3">
          <p>
            {o.estado === "ganada" ? "Ganada" : "Perdida"} por {pesos(o.monto)}
            {o.cerradaEn && ` el ${fechaLarga(o.cerradaEn)}`}.
          </p>
          {o.motivoPerdida && <p>Motivo: {o.motivoPerdida}</p>}
          <form action={reabrirOportunidad.bind(null, id)}>
            <button
              type="submit"
              className="rounded border border-zinc-300 px-3 py-2 text-sm"
            >
              Reabrir
            </button>
          </form>
        </section>
      )}
    </main>
  );
}
