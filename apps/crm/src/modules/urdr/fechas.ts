const ZONA = "America/Santiago";
const DIA_MS = 24 * 60 * 60 * 1000;

/** Día de calendario de Chile en formato AAAA-MM-DD. */
const diaEnChile = (fecha: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(fecha);

export const hoyEnChile = (ahora = new Date()) => diaEnChile(ahora);

/** Días de calendario (en Chile) entre `fecha` y `ahora`; negativo si `fecha` es futura. */
export function diasDesde(fecha: Date, ahora = new Date()): number {
  return Math.round(
    (Date.parse(diaEnChile(ahora)) - Date.parse(diaEnChile(fecha))) / DIA_MS,
  );
}

export function textoHace(dias: number): string {
  if (dias < 0) return dias === -1 ? "mañana" : `en ${-dias} días`;
  if (dias === 0) return "hoy";
  if (dias === 1) return "ayer";
  if (dias < 60) return `hace ${dias} días`;
  return `hace ${Math.floor(dias / 30)} meses`;
}

const formatoFecha = new Intl.DateTimeFormat("es-CL", {
  dateStyle: "medium",
  timeZone: ZONA,
});
export const fechaLarga = (fecha: Date) => formatoFecha.format(fecha);

/** Para fechas guardadas como AAAA-MM-DD (sin hora). */
export const fechaDeDia = (dia: string) =>
  fechaLarga(new Date(`${dia}T12:00:00Z`));

const formatoPesos = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 0,
});
export const pesos = (monto: number) => formatoPesos.format(monto);

/** Suma días de calendario a un AAAA-MM-DD (sin zonas horarias de por medio). */
export function sumarDias(dia: string, dias: number): string {
  const fecha = new Date(`${dia}T12:00:00Z`);
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  return fecha.toISOString().slice(0, 10);
}
