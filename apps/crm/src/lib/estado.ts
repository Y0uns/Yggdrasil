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

/** Respuesta de una acción cuando algo falló: conserva lo escrito y muestra los errores. */
export const fallo = (
  anterior: EstadoForm,
  datos: FormData,
  errores: Record<string, string> = {},
  error: string | null = null,
): EstadoForm => ({
  errores,
  error,
  valores: valoresDe(datos),
  version: anterior.version,
});

/** Respuesta de una acción exitosa: vacía el formulario. */
export const exito = (anterior: EstadoForm): EstadoForm => ({
  errores: {},
  error: null,
  valores: {},
  version: anterior.version + 1,
});

/** Postgres avisa con el código 23503 cuando una llave foránea no se cumple. */
export function esViolacionDeLlave(error: unknown): boolean {
  for (let actual = error; actual && typeof actual === "object"; ) {
    if ((actual as { code?: unknown }).code === "23503") return true;
    actual = (actual as { cause?: unknown }).cause;
  }
  return false;
}
