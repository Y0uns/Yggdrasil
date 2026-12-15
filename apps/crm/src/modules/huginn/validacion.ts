import { z } from "zod";
import { texto, type Resultado } from "@/lib/formularios";
import { validarActividad, type DatosActividad } from "../urdr/validacion";

export type DatosRegistroRapido = DatosActividad & { cuentaId: string };

/** Lo mismo que anotar una actividad en la ficha, pero eligiendo la empresa en el mismo formulario. */
export function validarRegistroRapido(
  datos: FormData,
): Resultado<DatosRegistroRapido> {
  const actividad = validarActividad(datos);
  const errores = actividad.ok ? {} : { ...actividad.errores };

  const cuentaId = texto(datos, "cuentaId");
  if (!z.uuid().safeParse(cuentaId).success) {
    errores.cuentaId = "Elige la empresa.";
  }

  if (!actividad.ok || Object.keys(errores).length > 0) {
    return { ok: false, errores };
  }
  return { ok: true, datos: { ...actividad.datos, cuentaId } };
}
