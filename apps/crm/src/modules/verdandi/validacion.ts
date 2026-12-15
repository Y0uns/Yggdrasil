import { z } from "zod";
import { leerFecha, texto, type Resultado } from "@/lib/formularios";

export type DatosOportunidad = {
  titulo: string;
  monto: number;
  contactoId: string | null;
  fechaCierreEstimada: string | null;
  /** Vacío = "usa la de la etapa". */
  probabilidad: number | null;
};

const MONTO_MAXIMO = 9_999_999_999_999;
const esUuid = (valor: string) => z.uuid().safeParse(valor).success;

/** "1.500.000", "$ 1500000" → 1500000; null si no es un entero de pesos razonable. */
function leerMonto(valor: string): number | null {
  const limpio = valor.replace(/[.\s$]/g, "");
  if (!/^\d+$/.test(limpio)) return null;
  const monto = Number(limpio);
  return monto <= MONTO_MAXIMO ? monto : null;
}

/** Campos comunes a crear y editar. La empresa y la etapa solo se piden al crear. */
export function validarOportunidad(
  datos: FormData,
): Resultado<DatosOportunidad> {
  const errores: Record<string, string> = {};

  const titulo = texto(datos, "titulo");
  if (titulo === "") errores.titulo = "Escribe un título para la oportunidad.";
  else if (titulo.length > 200) errores.titulo = "Máximo 200 caracteres.";

  const textoMonto = texto(datos, "monto");
  let monto = 0;
  if (textoMonto === "") {
    errores.monto = "Escribe el monto en pesos.";
  } else {
    const leido = leerMonto(textoMonto);
    if (leido === null) {
      errores.monto = "El monto es un número entero de pesos, sin decimales.";
    } else {
      monto = leido;
    }
  }

  const textoContacto = texto(datos, "contactoId");
  if (textoContacto !== "" && !esUuid(textoContacto)) {
    errores.contactoId = "Elección no válida.";
  }

  const textoFecha = texto(datos, "fechaCierreEstimada");
  if (textoFecha !== "" && !leerFecha(textoFecha)) {
    errores.fechaCierreEstimada = "Elige una fecha válida.";
  }

  const textoProbabilidad = texto(datos, "probabilidad");
  let probabilidad: number | null = null;
  if (textoProbabilidad !== "") {
    const leida = /^\d+$/.test(textoProbabilidad)
      ? Number(textoProbabilidad)
      : NaN;
    if (!(leida >= 0 && leida <= 100)) {
      errores.probabilidad =
        "La probabilidad es un número entero entre 0 y 100.";
    } else {
      probabilidad = leida;
    }
  }

  if (Object.keys(errores).length > 0) return { ok: false, errores };
  return {
    ok: true,
    datos: {
      titulo,
      monto,
      contactoId: textoContacto === "" ? null : textoContacto,
      fechaCierreEstimada: textoFecha === "" ? null : textoFecha,
      probabilidad,
    },
  };
}

export type DatosOportunidadNueva = DatosOportunidad & {
  cuentaId: string;
  etapaId: string;
};

export function validarOportunidadNueva(
  datos: FormData,
): Resultado<DatosOportunidadNueva> {
  const base = validarOportunidad(datos);
  const errores = base.ok ? {} : { ...base.errores };

  const cuentaId = texto(datos, "cuentaId");
  if (!esUuid(cuentaId)) errores.cuentaId = "Elige la empresa.";
  const etapaId = texto(datos, "etapaId");
  if (!esUuid(etapaId)) errores.etapaId = "Elige la etapa.";

  if (!base.ok || Object.keys(errores).length > 0) {
    return { ok: false, errores };
  }
  return { ok: true, datos: { ...base.datos, cuentaId, etapaId } };
}

export function validarMotivoPerdida(
  datos: FormData,
): Resultado<{ motivo: string }> {
  const motivo = texto(datos, "motivo");
  if (motivo === "") {
    return { ok: false, errores: { motivo: "Cuenta por qué se perdió." } };
  }
  if (motivo.length > 500) {
    return { ok: false, errores: { motivo: "Máximo 500 caracteres." } };
  }
  return { ok: true, datos: { motivo } };
}
