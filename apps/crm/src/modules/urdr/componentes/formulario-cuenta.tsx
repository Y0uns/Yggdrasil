"use client";

import { useActionState } from "react";
import { estadoInicial, type EstadoForm } from "@/lib/estado";
import {
  AreaTexto,
  Campo,
  ErrorGeneral,
  estiloBoton,
} from "@/componentes/campo";

type Accion = (anterior: EstadoForm, datos: FormData) => Promise<EstadoForm>;

export function FormularioCuenta({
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
    <form action={enviar} className="flex max-w-xl flex-col gap-4">
      <Campo
        etiqueta="Nombre de la empresa"
        nombre="nombre"
        valor={valor("nombre")}
        error={estado.errores.nombre}
        requerido
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Campo
          etiqueta="RUT (opcional)"
          nombre="rut"
          valor={valor("rut")}
          error={estado.errores.rut}
        />
        <Campo
          etiqueta="Rubro"
          nombre="rubro"
          valor={valor("rubro")}
          error={estado.errores.rubro}
        />
        <Campo
          etiqueta="Ciudad"
          nombre="ciudad"
          valor={valor("ciudad")}
          error={estado.errores.ciudad}
        />
      </div>
      <AreaTexto
        etiqueta="Notas"
        nombre="notas"
        valor={valor("notas")}
        error={estado.errores.notas}
      />
      <ErrorGeneral error={estado.error} />
      <button type="submit" disabled={enviando} className={estiloBoton}>
        {enviando ? "Guardando…" : textoBoton}
      </button>
    </form>
  );
}
