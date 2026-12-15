"use client";

import Link from "next/link";
import { startTransition, useOptimistic, useState } from "react";
import { fechaDeDia, pesos } from "@/modules/urdr/fechas";
import { moverOportunidad } from "../acciones";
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
        <p role="alert" className="text-sm text-red-700">
          {aviso}
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {vista.map((columna) => (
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
                setEncima((actual) => (actual === columna.id ? null : actual));
              }
            }}
            onDrop={(e) => {
              e.preventDefault();
              const id = e.dataTransfer.getData("text/plain");
              setEncima(null);
              setArrastrando(null);
              if (id) pasar(id, columna.id);
            }}
            className={`flex min-h-40 flex-col gap-3 rounded border p-3 ${
              encima === columna.id
                ? "border-zinc-900 bg-zinc-100/10"
                : "border-zinc-200"
            }`}
          >
            <header>
              <h2 className="font-semibold">{columna.nombre}</h2>
              <p className="text-sm text-zinc-500">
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
                  className={`flex cursor-grab flex-col gap-1 rounded border border-zinc-300 p-3 text-sm ${
                    arrastrando === o.id ? "opacity-50" : ""
                  }`}
                >
                  <Link
                    href={`/embudo/${o.id}`}
                    className="font-medium underline-offset-4 hover:underline"
                  >
                    {o.titulo}
                  </Link>
                  <Link
                    href={`/cuentas/${o.cuentaId}`}
                    className="text-zinc-500 underline-offset-4 hover:underline"
                  >
                    {o.cuentaNombre}
                  </Link>
                  <span>
                    {pesos(o.monto)} · {o.probabilidad} %
                  </span>
                  {o.fechaCierreEstimada && (
                    <span
                      className={vencida ? "text-red-700" : "text-zinc-500"}
                    >
                      Cierre {fechaDeDia(o.fechaCierreEstimada)}
                      {vencida && " (vencida)"}
                    </span>
                  )}
                  <select
                    aria-label={`Mover ${o.titulo} a otra etapa`}
                    value={columna.id}
                    onChange={(e) => pasar(o.id, e.target.value)}
                    className="mt-1 rounded border border-zinc-300 px-2 py-1 text-xs"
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
              <p className="text-sm text-zinc-500">Nada en esta etapa.</p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
