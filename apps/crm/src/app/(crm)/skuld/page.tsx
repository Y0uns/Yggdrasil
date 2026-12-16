import { desc } from "drizzle-orm";
import Link from "next/link";
import { EncabezadoPagina } from "@/componentes/encabezado-pagina";
import { encabezadoDe } from "@/lib/secciones";
import {
  botonPrimario,
  botonSecundario,
  panel,
  subtitulo,
} from "@/componentes/estilos";
import { obtenerDb } from "@/db/client";
import { metas } from "@/db/schema";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import {
  calcularPronostico,
  type NegocioPronosticado,
} from "@/modules/skuld/pronostico";
import { metaVigente } from "@/modules/skuld/vigente";
import { fechaDeDia, hoyEnChile, pesos } from "@/modules/urdr/fechas";

export const metadata = { title: "Skuld · Yggdrasil CRM" };

const nombreDe = (m: { nombre: string | null; desde: string; hasta: string }) =>
  m.nombre ?? `${fechaDeDia(m.desde)} – ${fechaDeDia(m.hasta)}`;

function Cifra({
  etiqueta,
  valor,
  nota,
  tono = "text-texto",
}: {
  etiqueta: string;
  valor: string;
  nota?: string;
  tono?: string;
}) {
  return (
    <div className="rounded-xl border border-borde bg-superficie p-4">
      <p className="text-sm text-suave">{etiqueta}</p>
      <p className={`cifras font-titulo text-3xl font-semibold ${tono}`}>
        {valor}
      </p>
      {nota && <p className="text-sm text-suave">{nota}</p>}
    </div>
  );
}

function ListaNegocios({ negocios }: { negocios: NegocioPronosticado[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {negocios.map((n) => (
        <li key={n.id}>
          <Link
            href={`/negocios/${n.id}`}
            className={`${panel} flex flex-wrap items-center justify-between gap-2 transition hover:border-aurora`}
          >
            <span className="flex flex-col">
              <span className="font-medium text-texto">{n.titulo}</span>
              <span className="text-sm text-suave">
                {n.cuentaNombre}
                {n.fechaCierreEstimada &&
                  ` · cierre ${fechaDeDia(n.fechaCierreEstimada)}`}
              </span>
            </span>
            <span className="cifras flex flex-col items-end text-right">
              <span className="text-violeta-claro">{pesos(n.aporte)}</span>
              <span className="text-sm text-suave">
                {pesos(n.monto)} × {n.probabilidad} %
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function Skuld({
  searchParams,
}: {
  searchParams: Promise<{ meta?: string | string[] }>;
}) {
  await requerirUsuario();
  const db = obtenerDb();
  const { meta: pedida } = await searchParams;
  const lista = await db.select().from(metas).orderBy(desc(metas.desde));

  const elegida =
    lista.find((m) => m.id === pedida) ?? metaVigente(lista, hoyEnChile());

  const encabezado = (
    <EncabezadoPagina
      {...encabezadoDe("/skuld")}
      descripcion="Cuánto esperas vender en el período que elijas, según la probabilidad de cada negocio, frente a tu meta."
      acciones={
        <Link href="/skuld/nueva" className={botonPrimario}>
          Nueva meta
        </Link>
      }
    />
  );

  if (!elegida) {
    return (
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
        {encabezado}
        <p className={`${panel} text-suave`}>
          Aún no hay metas. Crea la primera con el monto y el período que
          quieras.
        </p>
      </main>
    );
  }

  const p = await calcularPronostico(db, elegida);
  const ganadoPct = Math.min(p.porcentajeGanado, 100);
  const pronosticoPct = Math.max(
    Math.min(p.porcentajeProyectado, 100) - ganadoPct,
    0,
  );

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 p-6">
      {encabezado}

      <nav aria-label="Metas" className="flex flex-wrap gap-2">
        {lista.map((m) => (
          <Link
            key={m.id}
            href={`/skuld?meta=${m.id}`}
            aria-current={m.id === elegida.id ? "page" : undefined}
            className={`rounded-lg border px-3 py-1.5 text-sm transition ${
              m.id === elegida.id
                ? "border-aurora bg-tarjeta text-aurora"
                : "border-borde text-suave hover:border-aurora hover:text-texto"
            }`}
          >
            {nombreDe(m)}
          </Link>
        ))}
      </nav>

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className={subtitulo}>{nombreDe(elegida)}</h2>
            <p className="text-sm text-suave">
              {fechaDeDia(elegida.desde)} – {fechaDeDia(elegida.hasta)}
            </p>
          </div>
          <Link
            href={`/skuld/${elegida.id}/editar`}
            className={botonSecundario}
          >
            Editar meta
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Cifra etiqueta="Meta" valor={pesos(elegida.monto)} />
          <Cifra
            etiqueta="Ya ganado"
            valor={pesos(p.ganado)}
            nota={`${Math.round(p.porcentajeGanado)} % de la meta`}
            tono="text-aurora"
          />
          <Cifra
            etiqueta="Pronóstico"
            valor={pesos(p.pronostico)}
            nota="Lo que se espera ganar"
            tono="text-violeta-claro"
          />
          <Cifra
            etiqueta="Proyectado"
            valor={pesos(p.proyectado)}
            nota={
              p.faltante === 0 ? "Meta cubierta" : `Faltan ${pesos(p.faltante)}`
            }
          />
        </div>

        <div
          role="img"
          aria-label={`Ganado ${Math.round(p.porcentajeGanado)} % y pronóstico ${Math.round(
            p.porcentajeProyectado - p.porcentajeGanado,
          )} % de la meta`}
          className="flex h-4 overflow-hidden rounded-full bg-tarjeta"
        >
          <div className="bg-aurora" style={{ width: `${ganadoPct}%` }} />
          <div className="bg-violeta" style={{ width: `${pronosticoPct}%` }} />
        </div>
        <p className="cifras text-sm text-suave">
          El proyectado cubre el {Math.round(p.porcentajeProyectado)} % de la
          meta.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <div>
          <h2 className={subtitulo}>Lo que compone el pronóstico</h2>
          <p className="text-sm text-suave">
            Negocios abiertos con cierre estimado dentro del período, de mayor a
            menor aporte (monto × probabilidad).
          </p>
        </div>
        {p.negocios.length === 0 ? (
          <p className="italic text-suave">
            Ningún negocio abierto cierra en este período.
          </p>
        ) : (
          <ListaNegocios negocios={p.negocios} />
        )}
      </section>

      {p.sinFecha.negocios.length > 0 && (
        <section className="flex flex-col gap-3">
          <div>
            <h2 className={subtitulo}>
              Sin fecha de cierre{" "}
              <span className="cifras text-brasa">
                {p.sinFecha.negocios.length}
              </span>
            </h2>
            <p className="text-sm text-suave">
              No entran en el pronóstico porque no se sabe cuándo cerrarían.
              Valen {pesos(p.sinFecha.ponderado)} ponderados; ponles una fecha
              para contarlos.
            </p>
          </div>
          <ListaNegocios negocios={p.sinFecha.negocios} />
        </section>
      )}
    </main>
  );
}
