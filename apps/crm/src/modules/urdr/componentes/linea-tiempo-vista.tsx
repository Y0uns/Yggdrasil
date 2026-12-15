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
      <p className="text-sm italic text-suave">
        Aún no hay nada que contar. Anota la primera actividad.
      </p>
    );
  }

  return (
    <ol className="flex flex-col">
      {eventos.map((evento) => {
        const venta = evento.tipo === "venta";
        const ganada = venta && evento.resultado === "ganada";
        const punto = !venta
          ? "bg-borde-fuerte"
          : ganada
            ? "bg-aurora"
            : "bg-brasa";
        return (
          <li
            key={`${evento.tipo}-${evento.id}`}
            className="relative flex flex-col gap-1 border-l border-borde-fuerte pb-5 pl-5 last:pb-0"
          >
            <span
              aria-hidden="true"
              className={`absolute -left-[5px] top-1.5 size-2.5 rounded-full ${punto}`}
            />
            <span className="text-xs text-suave">
              {fechaLarga(evento.fecha)}
            </span>
            {venta ? (
              <>
                <span
                  className={`font-titulo text-xl font-semibold ${
                    ganada ? "text-aurora" : "text-brasa"
                  }`}
                >
                  {ganada ? "Venta ganada" : "Venta perdida"}
                  {" · "}
                  <span className="cifras">{pesos(evento.monto)}</span>
                </span>
                <span className="text-sm text-texto">{evento.titulo}</span>
                {evento.motivoPerdida && (
                  <span className="text-sm text-suave">
                    Motivo: {evento.motivoPerdida}
                  </span>
                )}
              </>
            ) : (
              <>
                <span className="font-medium text-texto">
                  {ETIQUETAS[evento.actividad]}
                </span>
                <span className="text-sm text-texto">{evento.descripcion}</span>
                {(evento.contactoNombre || evento.oportunidadTitulo) && (
                  <span className="text-sm text-suave">
                    {[evento.contactoNombre, evento.oportunidadTitulo]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                )}
                {evento.fechaSeguimiento && (
                  <span className="w-fit rounded-full bg-borde px-2 py-0.5 text-xs text-suave">
                    Seguimiento: {fechaDeDia(evento.fechaSeguimiento)}
                  </span>
                )}
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
}
