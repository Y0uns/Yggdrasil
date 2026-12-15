import type { ReactNode } from "react";

/** Título de pantalla con su epígrafe de la mitología y una línea que explica para qué sirve. */
export function EncabezadoPagina({
  titulo,
  epigrafe,
  descripcion,
  acciones,
}: {
  titulo: string;
  epigrafe?: string;
  descripcion?: string;
  acciones?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="font-titulo text-4xl font-semibold tracking-wide text-texto">
          {titulo}
        </h1>
        {epigrafe && (
          <p className="font-titulo text-lg italic text-aurora">{epigrafe}</p>
        )}
        {descripcion && <p className="max-w-xl text-suave">{descripcion}</p>}
      </div>
      {acciones}
    </div>
  );
}
