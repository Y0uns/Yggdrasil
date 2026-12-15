import Link from "next/link";
import { obtenerDb } from "@/db/client";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import { fechaLarga, hoyEnChile, pesos } from "@/modules/urdr/fechas";
import { reabrirOportunidad } from "@/modules/verdandi/acciones";
import { Tablero } from "@/modules/verdandi/componentes/tablero";
import {
  listarCerradasRecientes,
  listarEmbudo,
} from "@/modules/verdandi/operaciones";

export const metadata = { title: "Embudo · Yggdrasil CRM" };

export default async function Embudo() {
  await requerirUsuario();
  const db = obtenerDb();
  const [columnas, cerradas] = await Promise.all([
    listarEmbudo(db),
    listarCerradasRecientes(db),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 p-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Embudo</h1>
        <Link
          href="/embudo/nueva"
          className="rounded bg-zinc-900 px-3 py-2 text-sm text-white"
        >
          Nueva oportunidad
        </Link>
      </div>

      <Tablero columnas={columnas} hoy={hoyEnChile()} />

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Cerradas recientemente</h2>
        {cerradas.length === 0 ? (
          <p className="text-sm text-zinc-500">
            Aún no has ganado ni perdido ninguna oportunidad.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {cerradas.map((o) => (
              <li
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded border border-zinc-200 p-3 text-sm"
              >
                <div>
                  <span className="font-medium">{o.titulo}</span>
                  <span className="block text-zinc-500">
                    {o.cuentaNombre} · {pesos(o.monto)} ·{" "}
                    {o.estado === "ganada" ? "Ganada" : "Perdida"}{" "}
                    {fechaLarga(o.cerradaEn)}
                    {o.motivoPerdida && ` · Motivo: ${o.motivoPerdida}`}
                  </span>
                </div>
                <form action={reabrirOportunidad.bind(null, o.id)}>
                  <button
                    type="submit"
                    className="rounded border border-zinc-300 px-3 py-1"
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
