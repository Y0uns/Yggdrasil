import { leerFecha, leerMonto, texto, type Resultado } from "@/lib/formularios";

export type DatosMeta = {
  nombre: string | null;
  monto: number;
  /** AAAA-MM-DD */
  desde: string;
  hasta: string;
};

export function validarMeta(datos: FormData): Resultado<DatosMeta> {
  const errores: Record<string, string> = {};

  const nombre = texto(datos, "nombre");
  if (nombre.length > 100) errores.nombre = "Máximo 100 caracteres.";

  const textoMonto = texto(datos, "monto");
  let monto = 0;
  if (textoMonto === "") {
    errores.monto = "Escribe el monto de la meta en pesos.";
  } else {
    const leido = leerMonto(textoMonto);
    if (leido === null) {
      errores.monto = "El monto es un número entero de pesos, sin decimales.";
    } else if (leido === 0) {
      errores.monto = "La meta debe ser mayor que cero.";
    } else {
      monto = leido;
    }
  }

  const desde = texto(datos, "desde");
  const hasta = texto(datos, "hasta");
  if (!leerFecha(desde)) errores.desde = "Elige la fecha de inicio.";
  if (!leerFecha(hasta)) errores.hasta = "Elige la fecha de fin.";
  if (!errores.desde && !errores.hasta && hasta < desde) {
    errores.hasta = "El fin no puede ser antes del inicio.";
  }

  if (Object.keys(errores).length > 0) return { ok: false, errores };
  return {
    ok: true,
    datos: { nombre: nombre === "" ? null : nombre, monto, desde, hasta },
  };
}
