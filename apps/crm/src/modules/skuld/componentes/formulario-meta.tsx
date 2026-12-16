"use client";

import { useActionState } from "react";
import { Campo, ErrorGeneral, estiloBoton } from "@/componentes/campo";
import { estadoInicial, type EstadoForm } from "@/lib/estado";

type Accion = (anterior: EstadoForm, datos: FormData) => Promise<EstadoForm>;

export function FormularioMeta({
  accion,
  textoBoton,
  iniciales = {},
}: {
  accion: Accion;
  textoBoton: string;
  iniciales?: Record<string, string>;
}) {
  const [estado, enviar, enviando] = useActionState(accion, estadoInicial);
  const valor = (nombre: string) =>
    estado.valores[nombre] ?? iniciales[nombre] ?? "";

  return (
    <form action={enviar} className="flex max-w-xl flex-col gap-4">
      <Campo
        etiqueta="Nombre (opcional)"
        nombre="nombre"
        marcador="Diciembre, Campaña invierno…"
        valor={valor("nombre")}
        error={estado.errores.nombre}
      />
      <Campo
        etiqueta="Meta (CLP)"
        nombre="monto"
        modoEntrada="numeric"
        marcador="50.000.000"
        valor={valor("monto")}
        error={estado.errores.monto}
        requerido
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          etiqueta="Desde"
          nombre="desde"
          tipo="date"
          valor={valor("desde")}
          error={estado.errores.desde}
          requerido
        />
        <Campo
          etiqueta="Hasta"
          nombre="hasta"
          tipo="date"
          valor={valor("hasta")}
          error={estado.errores.hasta}
          requerido
        />
      </div>
      <ErrorGeneral error={estado.error} />
      <button type="submit" disabled={enviando} className={estiloBoton}>
        {enviando ? "Guardando…" : textoBoton}
      </button>
    </form>
  );
}
