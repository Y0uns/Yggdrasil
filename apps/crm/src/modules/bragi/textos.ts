import type { Estado } from "./operaciones";

export const ESTADOS: { valor: Estado; texto: string; tono: string }[] = [
  { valor: "borrador", texto: "Borrador", tono: "bg-tarjeta text-suave" },
  {
    valor: "enviada",
    texto: "Enviada",
    tono: "bg-violeta/20 text-violeta-claro",
  },
  { valor: "aceptada", texto: "Aceptada", tono: "bg-aurora/20 text-aurora" },
  { valor: "rechazada", texto: "Rechazada", tono: "bg-brasa/20 text-brasa" },
];

export const textoEstado = (e: Estado) =>
  ESTADOS.find((x) => x.valor === e)?.texto ?? e;

/** COT-0007 */
export const numeroCotizacion = (n: number) =>
  `COT-${String(n).padStart(4, "0")}`;
