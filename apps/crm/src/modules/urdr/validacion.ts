import { z } from "zod";

export type Resultado<T> =
  { ok: true; datos: T } | { ok: false; errores: Record<string, string> };

const TIPOS = ["llamada", "reunion", "correo", "nota", "tarea"] as const;

const texto = (datos: FormData, campo: string) => {
  const valor = datos.get(campo);
  return typeof valor === "string" ? valor.trim() : "";
};

const opcional = (maximo: number) =>
  z
    .string()
    .max(maximo, `Máximo ${maximo} caracteres.`)
    .transform((valor) => (valor === "" ? null : valor));

/** "2026-12-10" → Date al mediodía UTC, o null si no es una fecha real del calendario. */
function leerFecha(valor: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return null;
  const fecha = new Date(`${valor}T12:00:00Z`);
  return Number.isNaN(fecha.getTime()) ||
    fecha.toISOString().slice(0, 10) !== valor
    ? null
    : fecha;
}

function resolver<T>(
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

const esquemaCuenta = z.object({
  nombre: z
    .string()
    .min(1, "Escribe el nombre de la empresa.")
    .max(200, "Máximo 200 caracteres."),
  rut: opcional(20),
  rubro: opcional(100),
  ciudad: opcional(100),
  notas: opcional(5000),
});

export const validarCuenta = (datos: FormData) =>
  resolver(esquemaCuenta, {
    nombre: texto(datos, "nombre"),
    rut: texto(datos, "rut"),
    rubro: texto(datos, "rubro"),
    ciudad: texto(datos, "ciudad"),
    notas: texto(datos, "notas"),
  });

const esquemaContacto = z.object({
  nombre: z
    .string()
    .min(1, "Escribe el nombre del contacto.")
    .max(200, "Máximo 200 caracteres."),
  cargo: opcional(100),
  correo: z
    .string()
    .toLowerCase()
    .refine((valor) => valor === "" || z.email().safeParse(valor).success, {
      message: "Ese correo no parece válido.",
    })
    .transform((valor) => (valor === "" ? null : valor)),
  telefono: opcional(50),
});

export const validarContacto = (datos: FormData) =>
  resolver(esquemaContacto, {
    nombre: texto(datos, "nombre"),
    cargo: texto(datos, "cargo"),
    correo: texto(datos, "correo"),
    telefono: texto(datos, "telefono"),
  });

const idOpcional = z
  .string()
  .refine((valor) => valor === "" || z.uuid().safeParse(valor).success, {
    message: "Elección no válida.",
  })
  .transform((valor) => (valor === "" ? null : valor));

const esquemaActividad = z.object({
  tipo: z.enum(TIPOS, "Elige un tipo de actividad."),
  descripcion: z
    .string()
    .min(1, "Cuenta brevemente qué pasó.")
    .max(2000, "Máximo 2000 caracteres."),
  contactoId: idOpcional,
  oportunidadId: idOpcional,
});

export type DatosActividad = {
  tipo: (typeof TIPOS)[number];
  descripcion: string;
  fecha: Date;
  contactoId: string | null;
  oportunidadId: string | null;
  fechaSeguimiento: string | null;
};

export function validarActividad(datos: FormData): Resultado<DatosActividad> {
  const extra: Record<string, string> = {};
  const fecha = leerFecha(texto(datos, "fecha"));
  if (!fecha) extra.fecha = "Elige una fecha válida.";

  const textoSeguimiento = texto(datos, "fechaSeguimiento");
  let fechaSeguimiento: string | null = null;
  if (textoSeguimiento !== "") {
    const seguimiento = leerFecha(textoSeguimiento);
    if (!seguimiento) {
      extra.fechaSeguimiento = "Elige una fecha válida.";
    } else if (fecha && seguimiento < fecha) {
      extra.fechaSeguimiento =
        "El seguimiento no puede ser antes de la actividad.";
    } else {
      fechaSeguimiento = textoSeguimiento;
    }
  }

  const resultado = resolver(
    esquemaActividad,
    {
      tipo: texto(datos, "tipo"),
      descripcion: texto(datos, "descripcion"),
      contactoId: texto(datos, "contactoId"),
      oportunidadId: texto(datos, "oportunidadId"),
    },
    extra,
  );
  if (!resultado.ok || !fecha)
    return resultado.ok ? { ok: false, errores: extra } : resultado;
  return { ok: true, datos: { ...resultado.datos, fecha, fechaSeguimiento } };
}
