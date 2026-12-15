export type ActividadLinea = {
  id: string;
  tipo: "llamada" | "reunion" | "correo" | "nota" | "tarea";
  fecha: Date;
  descripcion: string;
  contactoNombre: string | null;
  oportunidadTitulo: string | null;
  fechaSeguimiento: string | null;
};

export type OportunidadLinea = {
  id: string;
  titulo: string;
  monto: number;
  estado: "abierta" | "ganada" | "perdida";
  cerradaEn: Date | null;
  motivoPerdida: string | null;
};

export type EventoLineaTiempo =
  | ({ tipo: "actividad"; fecha: Date } & Omit<
      ActividadLinea,
      "fecha" | "tipo"
    > & {
        actividad: ActividadLinea["tipo"];
      })
  | {
      tipo: "venta";
      id: string;
      fecha: Date;
      resultado: "ganada" | "perdida";
      titulo: string;
      monto: number;
      motivoPerdida: string | null;
    };

/** Actividades y ventas cerradas en una sola lista, de la más reciente a la más antigua. */
export function construirLineaTiempo(
  actividades: ActividadLinea[],
  oportunidades: OportunidadLinea[],
): EventoLineaTiempo[] {
  const eventos: EventoLineaTiempo[] = [];

  for (const { tipo, ...resto } of actividades) {
    eventos.push({ ...resto, tipo: "actividad", actividad: tipo });
  }
  for (const o of oportunidades) {
    if (o.estado === "abierta" || !o.cerradaEn) continue;
    eventos.push({
      tipo: "venta",
      id: o.id,
      fecha: o.cerradaEn,
      resultado: o.estado,
      titulo: o.titulo,
      monto: o.monto,
      motivoPerdida: o.motivoPerdida,
    });
  }

  return eventos.sort(
    (a, b) =>
      b.fecha.getTime() - a.fecha.getTime() ||
      Number(b.tipo === "venta") - Number(a.tipo === "venta"),
  );
}
