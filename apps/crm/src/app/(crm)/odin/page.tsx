import Link from "next/link";
import type { ReactNode } from "react";
import { EncabezadoPagina } from "@/componentes/encabezado-pagina";
import { encabezadoDe } from "@/lib/secciones";
import { botonSecundario, entrada, panel } from "@/componentes/estilos";
import { obtenerDb } from "@/db/client";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import {
  cambioCiclo,
  cambioConversion,
  cambioTicket,
  type Cambio,
} from "@/modules/odin/cambios";
import { calcularIndicadores } from "@/modules/odin/indicadores";
import { ATAJOS, resolverPeriodo } from "@/modules/odin/periodos";
import { fechaDeDia, hoyEnChile, pesos } from "@/modules/urdr/fechas";

export const metadata = { title: "Odín · Yggdrasil CRM" };

const INDICADORES = [
  { id: "conversion", texto: "Conversión" },
  { id: "ciclo", texto: "Ciclo de venta" },
  { id: "ticket", texto: "Ticket promedio" },
] as const;
type Id = (typeof INDICADORES)[number]["id"];

type Parametros = {
  periodo?: string | string[];
  desde?: string | string[];
  hasta?: string | string[];
  ver?: string | string[];
};
const uno = (v: string | string[] | undefined) =>
  typeof v === "string" ? v : undefined;

const dias = (n: number) => (n === 1 ? "1 día" : `${n} días`);

const TONOS: Record<Cambio["tono"], string> = {
  bueno: "text-aurora",
  malo: "text-brasa",
  neutro: "text-suave",
};

function Tarjeta({
  titulo,
  ayuda,
  vacio,
  children,
  cambio,
}: {
  titulo: string;
  ayuda: string;
  /** Texto cuando no hay datos que mostrar. */
  vacio: string | null;
  children: ReactNode;
  cambio: Cambio | null;
}) {
  return (
    <section className={`${panel} flex flex-col gap-2`}>
      <h2 className="font-titulo text-2xl font-semibold tracking-wide text-texto">
        {titulo}
      </h2>
      <p className="text-sm text-suave">{ayuda}</p>
      {vacio ? (
        <p className="py-4 italic text-suave">{vacio}</p>
      ) : (
        <>
          {children}
          {cambio && (
            <p className={`text-sm ${TONOS[cambio.tono]}`}>{cambio.texto}</p>
          )}
        </>
      )}
    </section>
  );
}

const Grande = ({ children }: { children: ReactNode }) => (
  <p className="cifras font-titulo text-5xl font-semibold text-texto">
    {children}
  </p>
);

export default async function Odin({
  searchParams,
}: {
  searchParams: Promise<Parametros>;
}) {
  await requerirUsuario();
  const params = await searchParams;
  const periodo = resolverPeriodo(
    {
      periodo: uno(params.periodo),
      desde: uno(params.desde),
      hasta: uno(params.hasta),
    },
    hoyEnChile(),
  );

  // Sin "ver" se muestran los tres; con "ver", solo los que vengan en la lista.
  const pedidos = uno(params.ver);
  const activos: Id[] =
    pedidos === undefined
      ? INDICADORES.map((i) => i.id)
      : INDICADORES.map((i) => i.id).filter((id) =>
          pedidos.split(",").includes(id),
        );

  const db = obtenerDb();
  const [actual, anterior] = await Promise.all([
    calcularIndicadores(
      db,
      periodo.desde && periodo.hasta
        ? { desde: periodo.desde, hasta: periodo.hasta }
        : null,
    ),
    periodo.anterior ? calcularIndicadores(db, periodo.anterior) : null,
  ]);

  /** Dirección de esta misma pantalla con otras opciones. */
  const url = (cambios: { periodo?: string; ver?: Id[] }) => {
    const q = new URLSearchParams();
    if (periodo.clave === "propio" && cambios.periodo === undefined) {
      q.set("desde", periodo.desde!);
      q.set("hasta", periodo.hasta!);
    } else {
      q.set("periodo", cambios.periodo ?? periodo.clave);
    }
    q.set("ver", (cambios.ver ?? activos).join(","));
    return `/odin?${q.toString()}`;
  };

  const sinCerradas =
    actual.cerradas === 0 ? "Sin negocios cerrados en este período." : null;
  const sinGanadas =
    sinCerradas ??
    (actual.ganadas === 0 ? "Ningún negocio ganado en este período." : null);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
      <EncabezadoPagina
        {...encabezadoDe("/odin")}
        descripcion="Cómo van tus ventas. Elige qué indicadores mirar y de qué período."
      />

      <div className="flex flex-col gap-3">
        <nav
          aria-label="Indicadores"
          className="flex flex-wrap items-center gap-2"
        >
          <span className="text-sm text-suave">Ver:</span>
          {INDICADORES.map(({ id, texto }) => {
            const activo = activos.includes(id);
            return (
              <Link
                key={id}
                href={url({
                  ver: activo
                    ? activos.filter((a) => a !== id)
                    : INDICADORES.map((i) => i.id).filter(
                        (i) => i === id || activos.includes(i),
                      ),
                })}
                aria-pressed={activo}
                className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                  activo
                    ? "border-aurora bg-tarjeta text-aurora"
                    : "border-borde text-suave hover:border-aurora hover:text-texto"
                }`}
              >
                {texto}
              </Link>
            );
          })}
        </nav>

        <nav aria-label="Período" className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-suave">Período:</span>
          {ATAJOS.map(({ clave, texto }) => (
            <Link
              key={clave}
              href={url({ periodo: clave })}
              aria-current={periodo.clave === clave ? "true" : undefined}
              className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                periodo.clave === clave
                  ? "border-violeta bg-tarjeta text-violeta-claro"
                  : "border-borde text-suave hover:border-violeta hover:text-texto"
              }`}
            >
              {texto}
            </Link>
          ))}
        </nav>

        <form action="/odin" className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="ver" value={activos.join(",")} />
          <label className="flex flex-col gap-1 text-sm text-suave">
            Desde
            <input
              type="date"
              name="desde"
              required
              defaultValue={periodo.clave === "propio" ? periodo.desde! : ""}
              className={`${entrada} w-auto`}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-suave">
            Hasta
            <input
              type="date"
              name="hasta"
              required
              defaultValue={periodo.clave === "propio" ? periodo.hasta! : ""}
              className={`${entrada} w-auto`}
            />
          </label>
          <button type="submit" className={botonSecundario}>
            Aplicar fechas
          </button>
        </form>

        <p className="text-sm text-suave">
          {periodo.etiqueta}
          {periodo.desde &&
            periodo.hasta &&
            `: ${fechaDeDia(periodo.desde)} – ${fechaDeDia(periodo.hasta)}`}
          . Cada negocio cuenta en el día en que se cerró.
        </p>
      </div>

      {activos.length === 0 && (
        <p className={`${panel} text-suave`}>
          No hay indicadores activos. Enciende uno arriba para verlo.
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {activos.includes("conversion") && (
          <Tarjeta
            titulo="Conversión"
            ayuda="De los negocios que se cerraron, cuántos se ganaron."
            vacio={sinCerradas}
            cambio={
              anterior &&
              anterior.conversion !== null &&
              actual.conversion !== null
                ? cambioConversion(actual.conversion, anterior.conversion)
                : anterior
                  ? cambioConversion(0, null)
                  : null
            }
          >
            <Grande>{Math.round(actual.conversion ?? 0)} %</Grande>
            <p className="cifras text-suave">
              {actual.ganadas} {actual.ganadas === 1 ? "ganado" : "ganados"} de{" "}
              {actual.cerradas} {actual.cerradas === 1 ? "cerrado" : "cerrados"}{" "}
              ({actual.perdidas}{" "}
              {actual.perdidas === 1 ? "perdido" : "perdidos"})
            </p>
            <p className="cifras text-sm text-suave">
              En monto: {Math.round(actual.conversionMonto ?? 0)} % ·{" "}
              {pesos(actual.montoGanado)} de{" "}
              {pesos(actual.montoGanado + actual.montoPerdido)}
            </p>
          </Tarjeta>
        )}

        {activos.includes("ciclo") && (
          <Tarjeta
            titulo="Ciclo de venta"
            ayuda="Los días que pasan entre crear un negocio y ganarlo."
            vacio={sinGanadas}
            cambio={
              anterior &&
              anterior.cicloPromedio !== null &&
              actual.cicloPromedio !== null
                ? cambioCiclo(actual.cicloPromedio, anterior.cicloPromedio)
                : anterior
                  ? cambioCiclo(0, null)
                  : null
            }
          >
            <Grande>{dias(Math.round(actual.cicloPromedio ?? 0))}</Grande>
            <p className="cifras text-suave">
              Promedio de {actual.ganadas}{" "}
              {actual.ganadas === 1 ? "negocio ganado" : "negocios ganados"}
            </p>
            <p className="cifras text-sm text-suave">
              Mediana: {dias(Math.round(actual.cicloMediana ?? 0))} (la mitad se
              cerró en ese tiempo o menos)
            </p>
          </Tarjeta>
        )}

        {activos.includes("ticket") && (
          <Tarjeta
            titulo="Ticket promedio"
            ayuda="Cuánto vale, en promedio, cada negocio ganado."
            vacio={sinGanadas}
            cambio={
              anterior &&
              anterior.ticketPromedio !== null &&
              actual.ticketPromedio !== null
                ? cambioTicket(actual.ticketPromedio, anterior.ticketPromedio)
                : anterior
                  ? cambioTicket(0, null)
                  : null
            }
          >
            <Grande>{pesos(actual.ticketPromedio ?? 0)}</Grande>
            <p className="cifras text-suave">
              {pesos(actual.montoGanado)} en {actual.ganadas}{" "}
              {actual.ganadas === 1 ? "negocio ganado" : "negocios ganados"}
            </p>
          </Tarjeta>
        )}
      </div>
    </main>
  );
}
