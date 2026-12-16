import Link from "next/link";
import { EncabezadoPagina } from "@/componentes/encabezado-pagina";
import { encabezadoDe } from "@/lib/secciones";
import { botonPrimario } from "@/componentes/estilos";
import { obtenerDb } from "@/db/client";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import { fechaLarga, hoyEnChile, pesos } from "@/modules/urdr/fechas";
import { reabrirOportunidad } from "@/modules/verdandi/acciones";
import { Tablero } from "@/modules/verdandi/componentes/tablero";
import {
  listarCerradasRecientes,
  listarEmbudo,
} from "@/modules/verdandi/operaciones";

export const metadata = { title: "Negocios · Yggdrasil CRM" };

export default async function Negocios() {
  await requerirUsuario();
  const db = obtenerDb();
  const [columnas, cerradas] = await Promise.all([
    listarEmbudo(db),
    listarCerradasRecientes(db),
  ]);
  const hoy = hoyEnChile();

  const abiertas = columnas.flatMap((c) => c.oportunidades);
  const resumen = [
    {
      valor: pesos(abiertas.reduce((suma, o) => suma + o.monto, 0)),
      etiqueta: "en juego",
      alerta: false,
    },
    {
      valor: String(abiertas.length),
      etiqueta:
        abiertas.length === 1
          ? "oportunidad abierta"
          : "oportunidades abiertas",
      alerta: false,
    },
    {
      valor: String(
        abiertas.filter(
          (o) => o.fechaCierreEstimada !== null && o.fechaCierreEstimada < hoy,
        ).length,
      ),
      etiqueta: "con cierre vencido",
      alerta: true,
    },
  ];

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 p-6">
      <EncabezadoPagina
        {...encabezadoDe("/negocios")}
        descripcion="Lo que se está tejiendo ahora. Arrastra cada oportunidad de etapa en etapa hasta ganarla."
        acciones={
          <Link href="/negocios/nueva" className={botonPrimario}>
            Nueva oportunidad
          </Link>
        }
      />

      <dl className="grid gap-3 sm:grid-cols-3">
        {resumen.map((dato) => (
          <div
            key={dato.etiqueta}
            className="rounded-xl border border-borde bg-superficie px-4 py-3"
          >
            <dd
              className={`cifras font-titulo text-3xl font-semibold ${
                dato.alerta && dato.valor !== "0" ? "text-brasa" : "text-texto"
              }`}
            >
              {dato.valor}
            </dd>
            <dt className="text-sm text-suave">{dato.etiqueta}</dt>
          </div>
        ))}
      </dl>

      <Tablero columnas={columnas} hoy={hoy} />

      <section className="flex flex-col gap-3">
        <div>
          <h2 className="font-titulo text-3xl font-semibold tracking-wide">
            Ya resueltas
          </h2>
          <p className="text-sm text-suave">
            Las últimas ventas ganadas y perdidas. Puedes reabrirlas.
          </p>
        </div>
        {cerradas.length === 0 ? (
          <p className="text-sm italic text-suave">
            Aún no has ganado ni perdido ninguna oportunidad.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {cerradas.map((o) => (
              <li
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-borde bg-superficie p-3 text-sm"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="font-medium text-texto">{o.titulo}</span>
                  <span className="text-suave">
                    {o.cuentaNombre} ·{" "}
                    <span className="cifras">{pesos(o.monto)}</span>
                  </span>
                  <span className="text-suave">
                    <span
                      className={
                        o.estado === "ganada" ? "text-aurora" : "text-brasa"
                      }
                    >
                      {o.estado === "ganada" ? "Ganada" : "Perdida"}
                    </span>{" "}
                    {fechaLarga(o.cerradaEn)}
                    {o.motivoPerdida && ` · Motivo: ${o.motivoPerdida}`}
                  </span>
                </div>
                <form action={reabrirOportunidad.bind(null, o.id)}>
                  <button
                    type="submit"
                    className="rounded-lg border border-borde-fuerte px-3 py-1 text-suave transition hover:border-aurora hover:text-aurora"
                  >
                    Reabrir
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
