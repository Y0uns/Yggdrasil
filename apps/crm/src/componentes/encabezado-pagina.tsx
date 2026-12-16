import type { ReactNode } from "react";

/** Título de pantalla con una línea que explica para qué sirve y, en segundo plano, el personaje de la mitología. */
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
        {descripcion && <p className="max-w-xl text-suave">{descripcion}</p>}
        {epigrafe && (
          <p className="font-titulo text-sm italic text-aurora/80">
            {epigrafe}
          </p>
        )}
      </div>
      {acciones}
    </div>
  );
}
