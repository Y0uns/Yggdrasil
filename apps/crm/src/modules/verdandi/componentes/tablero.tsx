"use client";

import Link from "next/link";
import { startTransition, useOptimistic, useState } from "react";
import { fechaDeDia, pesos } from "@/modules/urdr/fechas";
import { moverOportunidad } from "../acciones";
import { epigrafeDeEtapa, tonoDeEtapa } from "../textos";
import type { ColumnaEmbudo } from "../operaciones";

type Movimiento = { id: string; etapaId: string };

/** Lo que se ve al instante mientras el servidor confirma el cambio. */
function aplicarMovimiento(
  columnas: ColumnaEmbudo[],
  { id, etapaId }: Movimiento,
): ColumnaEmbudo[] {
  const destino = columnas.find((c) => c.id === etapaId);
  const tarjeta = columnas
    .flatMap((c) => c.oportunidades)
    .find((o) => o.id === id);
  if (!destino || !tarjeta) return columnas;
  const movida = { ...tarjeta, probabilidad: destino.probabilidad };
  return columnas.map((columna) => {
    const oportunidades =
      columna.id === etapaId
        ? [...columna.oportunidades.filter((o) => o.id !== id), movida]
        : columna.oportunidades.filter((o) => o.id !== id);
    return {
      ...columna,
      oportunidades,
      cantidad: oportunidades.length,
      total: oportunidades.reduce((suma, o) => suma + o.monto, 0),
    };
  });
}

export function Tablero({
  columnas,
  hoy,
}: {
  columnas: ColumnaEmbudo[];
  /** Día de hoy en Chile (AAAA-MM-DD), para marcar las fechas vencidas. */
  hoy: string;
}) {
  const [vista, moverEnPantalla] = useOptimistic(columnas, aplicarMovimiento);
  const [arrastrando, setArrastrando] = useState<string | null>(null);
  const [encima, setEncima] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  function pasar(id: string, etapaId: string) {
    const origen = vista.find((c) => c.oportunidades.some((o) => o.id === id));
    if (!origen || origen.id === etapaId) return;
    setAviso(null);
    startTransition(async () => {
      moverEnPantalla({ id, etapaId });
      const { ok } = await moverOportunidad(id, etapaId);
      if (!ok) setAviso("No se pudo mover la oportunidad. Intenta de nuevo.");
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {aviso && (
        <p role="alert" className="text-sm text-brasa">
          {aviso}
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {vista.map((columna, posicion) => {
          const tono = tonoDeEtapa(posicion);
          return (
            <section
              key={columna.id}
              aria-label={columna.nombre}
              onDragOver={(e) => {
                if (arrastrando) {
                  e.preventDefault();
                  setEncima(columna.id);
                }
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setEncima((actual) =>
                    actual === columna.id ? null : actual,
                  );
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain");
                setEncima(null);
                setArrastrando(null);
                if (id) pasar(id, columna.id);
              }}
              className={`flex min-h-48 flex-col gap-3 rounded-xl border border-t-4 border-borde bg-superficie p-3 transition ${tono.barra} ${
                encima === columna.id
                  ? `ring-2 ${tono.anillo} bg-tarjeta/40`
                  : ""
              }`}
            >
              <header className="flex flex-col gap-0.5">
                <h2 className="font-titulo text-2xl font-semibold tracking-wide text-texto">
                  {columna.nombre}
                </h2>
                {epigrafeDeEtapa(columna.nombre) && (
                  <p className="text-xs italic text-suave">
                    {epigrafeDeEtapa(columna.nombre)}
                  </p>
                )}
                <p className={`cifras mt-1 text-sm ${tono.texto}`}>
                  {columna.cantidad}{" "}
                  {columna.cantidad === 1 ? "oportunidad" : "oportunidades"} ·{" "}
                  {pesos(columna.total)}
                </p>
              </header>
              {columna.oportunidades.map((o) => {
                const vencida =
                  o.fechaCierreEstimada !== null && o.fechaCierreEstimada < hoy;
                return (
                  <article
                    key={o.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", o.id);
                      e.dataTransfer.effectAllowed = "move";
                      setArrastrando(o.id);
                    }}
                    onDragEnd={() => {
                      setArrastrando(null);
                      setEncima(null);
                    }}
                    className={`flex cursor-grab flex-col gap-1 rounded-lg border border-l-4 border-borde-fuerte bg-tarjeta p-3 text-sm transition hover:bg-tarjeta-alta ${tono.borde} ${
                      arrastrando === o.id ? "opacity-50" : ""
                    }`}
                  >
                    <Link
                      href={`/negocios/${o.id}`}
                      className="font-medium text-texto underline-offset-4 hover:text-aurora hover:underline"
                    >
                      {o.titulo}
                    </Link>
                    <Link
                      href={`/cuentas/${o.cuentaId}`}
                      className="text-xs text-suave underline-offset-4 hover:text-aurora hover:underline"
                    >
                      {o.cuentaNombre}
                    </Link>
                    <span className="cifras mt-1 text-lg font-semibold text-texto">
                      {pesos(o.monto)}
                    </span>
                    <div className="flex items-center gap-2">
                      <div
                        role="progressbar"
                        aria-label="Probabilidad de cierre"
                        aria-valuenow={o.probabilidad}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="h-1 flex-1 rounded-full bg-borde-fuerte"
                      >
                        <div
                          className={`h-1 rounded-full ${tono.relleno}`}
                          style={{ width: `${o.probabilidad}%` }}
                        />
                      </div>
                      <span className="cifras text-xs text-suave">
                        {o.probabilidad} %
                      </span>
                    </div>
                    {o.fechaCierreEstimada && (
                      <span
                        className={`mt-0.5 w-fit rounded-full px-2 py-0.5 text-xs ${
                          vencida
                            ? "bg-brasa/15 text-brasa"
                            : "bg-borde text-suave"
                        }`}
                      >
                        Cierre {fechaDeDia(o.fechaCierreEstimada)}
                        {vencida && " · vencida"}
                      </span>
                    )}
                    <select
                      aria-label={`Mover ${o.titulo} a otra etapa`}
                      value={columna.id}
                      onChange={(e) => pasar(o.id, e.target.value)}
                      className="mt-1 rounded-md border border-borde-fuerte bg-superficie px-2 py-1 text-xs text-suave"
                    >
                      {vista.map((destino) => (
                        <option key={destino.id} value={destino.id}>
                          Mover a: {destino.nombre}
                        </option>
                      ))}
                    </select>
                  </article>
                );
              })}
              {columna.oportunidades.length === 0 && (
                <p className="text-sm italic text-suave">Nada aquí, todavía.</p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
