"use client";

import { useActionState } from "react";
import { estadoInicial, type EstadoForm } from "@/lib/estado";
import { Campo, ErrorGeneral, estiloBoton } from "@/componentes/campo";

type Accion = (anterior: EstadoForm, datos: FormData) => Promise<EstadoForm>;

export function FormularioContacto({
  accion,
  iniciales = {},
  textoBoton,
}: {
  accion: Accion;
  iniciales?: Record<string, string>;
  textoBoton: string;
}) {
  const [estado, enviar, enviando] = useActionState(accion, estadoInicial);
  const valor = (nombre: string) =>
    estado.valores[nombre] ?? iniciales[nombre] ?? "";

  return (
    <form
      // Al guardar con éxito, la clave cambia y el formulario se vacía.
      key={estado.version}
      action={enviar}
      className="flex flex-col gap-3"
    >
      <Campo
        etiqueta="Nombre"
        nombre="nombre"
        valor={valor("nombre")}
        error={estado.errores.nombre}
        requerido
      />
      <Campo
        etiqueta="Cargo"
        nombre="cargo"
        valor={valor("cargo")}
        error={estado.errores.cargo}
      />
      <Campo
        etiqueta="Correo"
        nombre="correo"
        tipo="email"
        valor={valor("correo")}
        error={estado.errores.correo}
      />
      <Campo
        etiqueta="Teléfono"
        nombre="telefono"
        tipo="tel"
        valor={valor("telefono")}
        error={estado.errores.telefono}
      />
      <ErrorGeneral error={estado.error} />
      <button type="submit" disabled={enviando} className={estiloBoton}>
        {enviando ? "Guardando…" : textoBoton}
      </button>
    </form>
  );
}
