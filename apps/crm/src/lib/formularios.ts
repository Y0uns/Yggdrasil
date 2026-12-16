import { z } from "zod";

export type Resultado<T> =
  { ok: true; datos: T } | { ok: false; errores: Record<string, string> };

export const texto = (datos: FormData, campo: string) => {
  const valor = datos.get(campo);
  return typeof valor === "string" ? valor.trim() : "";
};

export const opcional = (maximo: number) =>
  z
    .string()
    .max(maximo, `Máximo ${maximo} caracteres.`)
    .transform((valor) => (valor === "" ? null : valor));

/** "2026-12-10" → Date al mediodía UTC, o null si no es una fecha real del calendario. */
export function leerFecha(valor: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return null;
  const fecha = new Date(`${valor}T12:00:00Z`);
  return Number.isNaN(fecha.getTime()) ||
    fecha.toISOString().slice(0, 10) !== valor
    ? null
    : fecha;
}

const MONTO_MAXIMO = 9_999_999_999_999;

/** "1.500.000", "$ 1500000" → 1500000; null si no es un entero de pesos razonable. */
export function leerMonto(valor: string): number | null {
  const limpio = valor.replace(/[.\s$]/g, "");
  if (!/^\d+$/.test(limpio)) return null;
  const monto = Number(limpio);
  return monto <= MONTO_MAXIMO ? monto : null;
}

export function resolver<T>(
  esquema: z.ZodType<T>,
  entrada: Record<string, string>,
  extra: Record<string, string> = {},
): Resultado<T> {
  const analisis = esquema.safeParse(entrada);
  const errores = { ...extra };
  if (!analisis.success) {
    const planos = z.flattenError(analisis.error).fieldErrors as Record<
      string,
      string[] | undefined
    >;
    for (const [campo, mensajes] of Object.entries(planos)) {
      if (mensajes?.[0] && !(campo in errores)) errores[campo] = mensajes[0];
    }
  }
  if (Object.keys(errores).length > 0 || !analisis.success) {
    return { ok: false, errores };
  }
  return { ok: true, datos: analisis.data };
}

export const idOpcional = z
  .string()
  .refine((valor) => valor === "" || z.uuid().safeParse(valor).success, {
    message: "Elección no válida.",
  })
  .transform((valor) => (valor === "" ? null : valor));
