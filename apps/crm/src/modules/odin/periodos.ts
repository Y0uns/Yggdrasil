import { leerFecha } from "@/lib/formularios";
import { sumarDias } from "../urdr/fechas";

export type Clave = "mes" | "trimestre" | "anio" | "todo" | "propio";

export type Periodo = {
  clave: Clave;
  /** AAAA-MM-DD; vacío en "todo". */
  desde: string | null;
  hasta: string | null;
  etiqueta: string;
  /** El tramo inmediatamente anterior, de la misma duración; vacío en "todo". */
  anterior: { desde: string; hasta: string } | null;
};

export const ATAJOS: { clave: Exclude<Clave, "propio">; texto: string }[] = [
  { clave: "mes", texto: "Este mes" },
  { clave: "trimestre", texto: "Últimos 3 meses" },
  { clave: "anio", texto: "Este año" },
  { clave: "todo", texto: "Todo" },
];

const DIA_MS = 24 * 60 * 60 * 1000;
const dias = (dia: string) => Date.parse(`${dia}T12:00:00Z`);

/** Retrocede tres meses de calendario y suma un día, de modo que hoy quede incluido. */
function hace3Meses(hoy: string): string {
  const [anio, mes, dia] = hoy.split("-").map(Number);
  const destino = new Date(Date.UTC(anio, mes - 1 - 3, 1, 12));
  const ultimoDia = new Date(
    Date.UTC(destino.getUTCFullYear(), destino.getUTCMonth() + 1, 0, 12),
  ).getUTCDate();
  destino.setUTCDate(Math.min(dia, ultimoDia));
  return sumarDias(destino.toISOString().slice(0, 10), 1);
}

function conAnterior(
  clave: Clave,
  etiqueta: string,
  desde: string,
  hasta: string,
): Periodo {
  const duracion = Math.round((dias(hasta) - dias(desde)) / DIA_MS) + 1;
  return {
    clave,
    desde,
    hasta,
    etiqueta,
    anterior: {
      desde: sumarDias(desde, -duracion),
      hasta: sumarDias(desde, -1),
    },
  };
}

/** Interpreta lo que llega en la dirección; ante cualquier duda, los últimos 3 meses. */
export function resolverPeriodo(
  entrada: { periodo?: string; desde?: string; hasta?: string },
  hoy: string,
): Periodo {
  const { periodo, desde, hasta } = entrada;

  if (
    desde &&
    hasta &&
    leerFecha(desde) &&
    leerFecha(hasta) &&
    desde <= hasta
  ) {
    return conAnterior("propio", "Período elegido", desde, hasta);
  }
  if (periodo === "todo") {
    return {
      clave: "todo",
      desde: null,
      hasta: null,
      etiqueta: "Todo el historial",
      anterior: null,
    };
  }
  if (periodo === "mes") {
    return conAnterior("mes", "Este mes", `${hoy.slice(0, 8)}01`, hoy);
  }
  if (periodo === "anio") {
    return conAnterior("anio", "Este año", `${hoy.slice(0, 4)}-01-01`, hoy);
  }
  return conAnterior("trimestre", "Últimos 3 meses", hace3Meses(hoy), hoy);
}
