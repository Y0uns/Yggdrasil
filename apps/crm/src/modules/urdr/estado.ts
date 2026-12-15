/** Lo que una acción de formulario devuelve a la pantalla. */
export type EstadoForm = {
  /** Mensaje de error por campo. */
  errores: Record<string, string>;
  /** Error general (por ejemplo, que la base rechazó algo). */
  error: string | null;
  /** Lo que el usuario escribió, para no perderlo si algo falla. */
  valores: Record<string, string>;
  /** Cambia en cada envío exitoso; sirve para vaciar el formulario. */
  version: number;
};

export const estadoInicial: EstadoForm = {
  errores: {},
  error: null,
  valores: {},
  version: 0,
};

export function valoresDe(datos: FormData): Record<string, string> {
  const valores: Record<string, string> = {};
  for (const [nombre, valor] of datos.entries()) {
    if (typeof valor === "string") valores[nombre] = valor;
  }
  return valores;
}
