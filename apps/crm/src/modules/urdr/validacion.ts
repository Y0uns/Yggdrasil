import { z } from "zod";
import {
  idOpcional,
  leerFecha,
  opcional,
  resolver,
  texto,
  type Resultado,
} from "@/lib/formularios";

export type { Resultado };

const TIPOS = ["llamada", "reunion", "correo", "nota", "tarea"] as const;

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
