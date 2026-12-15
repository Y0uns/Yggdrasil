import Link from "next/link";
import { obtenerDb } from "@/db/client";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import { listarCuentas } from "@/modules/urdr/consultas";
import { diasDesde, textoHace } from "@/modules/urdr/fechas";

export const metadata = { title: "Cuentas · Yggdrasil CRM" };

export default async function Cuentas({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  await requerirUsuario();
  const { q } = await searchParams;
  const busqueda = typeof q === "string" ? q : "";
  const filas = await listarCuentas(obtenerDb(), busqueda);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Cuentas</h1>
        <Link
          href="/cuentas/nueva"
          className="rounded bg-zinc-900 px-3 py-2 text-sm text-white"
        >
          Nueva cuenta
        </Link>
      </div>

      <form action="/cuentas" className="flex gap-2">
        <input
          name="q"
          defaultValue={busqueda}
          placeholder="Buscar por nombre"
          aria-label="Buscar por nombre"
          className="w-full max-w-sm rounded border border-zinc-300 px-3 py-2"
        />
        <button type="submit" className="rounded border border-zinc-300 px-3">
          Buscar
        </button>
      </form>

      {filas.length === 0 ? (
        <p className="text-zinc-500">
          {busqueda
            ? "No hay cuentas con ese nombre."
            : "Aún no hay cuentas. Crea la primera."}
        </p>
      ) : (
        <>
          <p className="text-sm text-zinc-500">
            Primero, las cuentas con las que llevas más tiempo sin hablar.
          </p>
          <table className="w-full text-left text-sm">
            <thead className="text-zinc-500">
              <tr>
                <th className="py-2 font-normal">Empresa</th>
                <th className="py-2 font-normal">Rubro</th>
                <th className="py-2 font-normal">Ciudad</th>
                <th className="py-2 font-normal">Oport. abiertas</th>
                <th className="py-2 font-normal">Último contacto</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((fila) => (
                <tr key={fila.id} className="border-t border-zinc-200">
                  <td className="py-2">
                    <Link
                      href={`/cuentas/${fila.id}`}
                      className="font-medium underline-offset-4 hover:underline"
                    >
                      {fila.nombre}
                    </Link>
                  </td>
                  <td className="py-2">{fila.rubro ?? "—"}</td>
                  <td className="py-2">{fila.ciudad ?? "—"}</td>
                  <td className="py-2">{fila.oportunidadesAbiertas}</td>
                  <td className="py-2">
                    {fila.ultimaActividad
                      ? textoHace(diasDesde(fila.ultimaActividad))
                      : "Nunca"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </main>
  );
}
