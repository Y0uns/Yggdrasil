import Link from "next/link";
import { notFound } from "next/navigation";
import {
  botonPrimario,
  botonSecundario,
  subtitulo,
  volver,
} from "@/componentes/estilos";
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
import { nuevaCotizacion } from "@/modules/bragi/acciones";
import { cotizacionesDeOportunidad } from "@/modules/bragi/operaciones";
import { ESTADOS, numeroCotizacion } from "@/modules/bragi/textos";

export default async function DetalleOportunidad({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requerirUsuario();
  const { id } = await params;
  const o = await obtenerOportunidad(obtenerDb(), id);
  if (!o) notFound();
  const cotizaciones = await cotizacionesDeOportunidad(obtenerDb(), id);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
      <Link href="/negocios" className={volver}>
        ← Negocios
      </Link>
      <div>
        <h1 className="font-titulo text-4xl font-semibold tracking-wide text-texto">
          {o.titulo}
        </h1>
        <p className="text-suave">
          <Link
            href={`/cuentas/${o.cuentaId}`}
            className="text-aurora underline-offset-4 hover:underline"
          >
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
          <section className="flex max-w-xl flex-col gap-4 border-t border-borde pt-6">
            <h2 className={subtitulo}>Cerrar la oportunidad</h2>
            <form action={ganarOportunidad.bind(null, id)}>
              <button type="submit" className={botonPrimario}>
                Marcar ganada
              </button>
            </form>
            <details className="rounded-xl border border-borde bg-superficie p-3">
              <summary className="cursor-pointer text-brasa">
                Marcar perdida
              </summary>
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
            <button type="submit" className={botonSecundario}>
              Reabrir
            </button>
          </form>
        </section>
      )}

      <section className="flex max-w-xl flex-col gap-3 border-t border-borde pt-6">
        <h2 className={subtitulo}>Cotizaciones</h2>
        {cotizaciones.length === 0 ? (
          <p className="text-sm text-suave">
            Aún no hay cotizaciones de este negocio.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {cotizaciones.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/bragi/${c.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-borde bg-superficie p-3 transition hover:border-aurora"
                >
                  <span>
                    <span className="cifras text-suave">
                      {numeroCotizacion(c.numero)}
                    </span>{" "}
                    {c.titulo}
                  </span>
                  <span className="cifras text-sm text-suave">
                    {pesos(c.total)} ·{" "}
                    {ESTADOS.find((e) => e.valor === c.estado)?.texto}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <form action={nuevaCotizacion.bind(null, id)}>
          <button type="submit" className={botonSecundario}>
            Nueva cotización
          </button>
        </form>
      </section>
    </main>
  );
}
