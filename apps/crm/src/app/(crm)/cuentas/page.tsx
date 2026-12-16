import Link from "next/link";
import { EncabezadoPagina } from "@/componentes/encabezado-pagina";
import { encabezadoDe } from "@/lib/secciones";
import { botonPrimario, botonSecundario, entrada } from "@/componentes/estilos";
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
      <EncabezadoPagina
        {...encabezadoDe("/cuentas")}
        descripcion="La memoria de cada cliente: quién es, qué se habló y qué se vendió."
        acciones={
          <Link href="/cuentas/nueva" className={botonPrimario}>
            Nueva cuenta
          </Link>
        }
      />

      <form action="/cuentas" className="flex gap-2">
        <input
          name="q"
          defaultValue={busqueda}
          placeholder="Buscar por nombre"
          aria-label="Buscar por nombre"
          className={`${entrada} max-w-sm`}
        />
        <button type="submit" className={botonSecundario}>
          Buscar
        </button>
      </form>

      {filas.length === 0 ? (
        <p className="italic text-suave">
          {busqueda
            ? "No hay cuentas con ese nombre."
            : "Aún no hay cuentas. Crea la primera."}
        </p>
      ) : (
        <>
          <p className="text-sm text-suave">
            Primero, las cuentas con las que llevas más tiempo sin hablar.
          </p>
          <div className="overflow-x-auto rounded-xl border border-borde bg-superficie">
            <table className="w-full text-left text-sm">
              <thead className="text-suave">
                <tr className="border-b border-borde">
                  <th className="px-4 py-3 font-normal">Empresa</th>
                  <th className="px-4 py-3 font-normal">Rubro</th>
                  <th className="px-4 py-3 font-normal">Ciudad</th>
                  <th className="px-4 py-3 font-normal">Oport. abiertas</th>
                  <th className="px-4 py-3 font-normal">Último contacto</th>
                </tr>
              </thead>
              <tbody>
                {filas.map((fila) => (
                  <tr
                    key={fila.id}
                    className="border-t border-borde transition first:border-t-0 hover:bg-tarjeta/50"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/cuentas/${fila.id}`}
                        className="font-medium text-texto underline-offset-4 hover:text-aurora hover:underline"
                      >
                        {fila.nombre}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-suave">
                      {fila.rubro ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-suave">
                      {fila.ciudad ?? "—"}
                    </td>
                    <td className="cifras px-4 py-3">
                      {fila.oportunidadesAbiertas}
                    </td>
                    <td className="px-4 py-3 text-suave">
                      {fila.ultimaActividad
                        ? textoHace(diasDesde(fila.ultimaActividad))
                        : "Nunca"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}
