export type Cambio = {
  texto: string;
  /** "bueno" y "malo" dependen del indicador: menos días de ciclo es bueno. */
  tono: "bueno" | "malo" | "neutro";
};

const SIN_DATOS: Cambio = {
  texto: "Sin datos en el período anterior para comparar",
  tono: "neutro",
};
const IGUAL: Cambio = {
  texto: "Igual que el período anterior",
  tono: "neutro",
};

const signo = (n: number) => (n > 0 ? "+" : "−");
const plural = (n: number, uno: string, varios: string) =>
  `${n} ${n === 1 ? uno : varios}`;

/** Conversión en porcentaje (0–100): la diferencia se cuenta en puntos. */
export function cambioConversion(
  actual: number,
  anterior: number | null,
): Cambio {
  if (anterior === null) return SIN_DATOS;
  const diferencia = Math.round(actual - anterior);
  if (diferencia === 0) return IGUAL;
  return {
    texto: `${signo(diferencia)}${plural(Math.abs(diferencia), "punto", "puntos")} frente al período anterior`,
    tono: diferencia > 0 ? "bueno" : "malo",
  };
}

/** Ciclo en días: cerrar más rápido es mejor. */
export function cambioCiclo(actual: number, anterior: number | null): Cambio {
  if (anterior === null) return SIN_DATOS;
  const diferencia = Math.round(actual - anterior);
  if (diferencia === 0) return IGUAL;
  const dias = Math.abs(diferencia);
  return {
    texto: `${plural(dias, "día", "días")} ${diferencia < 0 ? "menos" : "más"} que el período anterior`,
    tono: diferencia < 0 ? "bueno" : "malo",
  };
}

/** Ticket en pesos: la variación se cuenta en porcentaje. */
export function cambioTicket(actual: number, anterior: number | null): Cambio {
  if (anterior === null || anterior === 0) return SIN_DATOS;
  const porcentaje = Math.round(((actual - anterior) / anterior) * 100);
  if (porcentaje === 0) return IGUAL;
  return {
    texto: `${signo(porcentaje)}${Math.abs(porcentaje)} % frente al período anterior`,
    tono: porcentaje > 0 ? "bueno" : "malo",
  };
}
