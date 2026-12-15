import { fechaDeDia, fechaLarga, pesos } from "../fechas";
import type { EventoLineaTiempo } from "../linea-tiempo";

const ETIQUETAS = {
  llamada: "Llamada",
  reunion: "Reunión",
  correo: "Correo",
  nota: "Nota",
  tarea: "Tarea",
} as const;

export function LineaTiempoVista({
  eventos,
}: {
  eventos: EventoLineaTiempo[];
}) {
  if (eventos.length === 0) {
    return (
      <p className="text-sm text-zinc-500">
        Aún no hay nada que mostrar. Anota la primera actividad.
      </p>
    );
  }

  return (
    <ol className="flex flex-col gap-3">
      {eventos.map((evento) => (
        <li
          key={`${evento.tipo}-${evento.id}`}
          className="flex flex-col gap-1 border-l-2 border-zinc-300 pl-4"
        >
          <span className="text-xs text-zinc-500">
            {fechaLarga(evento.fecha)}
          </span>
          {evento.tipo === "venta" ? (
            <>
              <span className="font-medium">
                {evento.resultado === "ganada"
                  ? "Venta ganada"
                  : "Venta perdida"}
                {" · "}
                {pesos(evento.monto)}
              </span>
              <span className="text-sm">{evento.titulo}</span>
              {evento.motivoPerdida && (
                <span className="text-sm text-zinc-500">
                  Motivo: {evento.motivoPerdida}
                </span>
              )}
            </>
          ) : (
            <>
              <span className="font-medium">{ETIQUETAS[evento.actividad]}</span>
              <span className="text-sm">{evento.descripcion}</span>
              {(evento.contactoNombre || evento.oportunidadTitulo) && (
                <span className="text-sm text-zinc-500">
                  {[evento.contactoNombre, evento.oportunidadTitulo]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              )}
              {evento.fechaSeguimiento && (
                <span className="text-sm text-zinc-500">
                  Seguimiento: {fechaDeDia(evento.fechaSeguimiento)}
                </span>
              )}
            </>
          )}
        </li>
      ))}
    </ol>
  );
}
