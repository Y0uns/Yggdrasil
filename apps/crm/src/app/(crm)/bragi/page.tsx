import Link from "next/link";
import { EncabezadoPagina } from "@/componentes/encabezado-pagina";
import { encabezadoDe } from "@/lib/secciones";
import { botonSecundario, panel } from "@/componentes/estilos";
import { obtenerDb } from "@/db/client";
import { listarCotizaciones } from "@/modules/bragi/operaciones";
import { ESTADOS, numeroCotizacion } from "@/modules/bragi/textos";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import { fechaDeDia, pesos } from "@/modules/urdr/fechas";

export const metadata = { title: "Bragi · Yggdrasil CRM" };

export default async function Bragi() {
  await requerirUsuario();
  const lista = await listarCotizaciones(obtenerDb());

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
      <EncabezadoPagina
        {...encabezadoDe("/bragi")}
        descripcion="Cotizaciones en PDF con detalle e IVA. Se crean desde un negocio."
        acciones={
          <div className="flex gap-2">
            <Link href="/bragi/empresa" className={botonSecundario}>
              Datos de tu empresa
            </Link>
            <Link href="/negocios" className={botonSecundario}>
              Elegir un negocio
            </Link>
          </div>
        }
      />

      {lista.length === 0 ? (
        <p className={`${panel} text-suave`}>
          Aún no hay cotizaciones. Abre un negocio y toca «Nueva cotización».
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {lista.map((c) => {
            const e = ESTADOS.find((x) => x.valor === c.estado)!;
            return (
              <li key={c.id}>
                <Link
                  href={`/bragi/${c.id}`}
                  className={`${panel} flex flex-wrap items-center justify-between gap-3 transition hover:border-aurora`}
                >
                  <span className="flex flex-col">
                    <span className="font-medium text-texto">
                      <span className="cifras text-suave">
                        {numeroCotizacion(c.numero)}
                      </span>{" "}
                      {c.titulo}
                    </span>
                    <span className="text-sm text-suave">
                      {c.cuentaNombre} · {fechaDeDia(c.fecha)}
                    </span>
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="cifras text-texto">{pesos(c.total)}</span>
                    <span
                      className={`rounded-full px-3 py-1 text-sm ${e.tono}`}
                    >
                      {e.texto}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
