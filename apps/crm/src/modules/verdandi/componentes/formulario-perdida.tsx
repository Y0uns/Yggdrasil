"use client";

import { useActionState } from "react";
import { AreaTexto, ErrorGeneral, estiloBoton } from "@/componentes/campo";
import { estadoInicial, type EstadoForm } from "@/lib/estado";

type Accion = (anterior: EstadoForm, datos: FormData) => Promise<EstadoForm>;

export function FormularioPerdida({ accion }: { accion: Accion }) {
  const [estado, enviar, enviando] = useActionState(accion, estadoInicial);
  return (
    <form action={enviar} className="flex flex-col gap-3">
      <AreaTexto
        etiqueta="¿Por qué se perdió?"
        nombre="motivo"
        valor={estado.valores.motivo ?? ""}
        error={estado.errores.motivo}
        requerido
      />
      <ErrorGeneral error={estado.error} />
      <button type="submit" disabled={enviando} className={estiloBoton}>
        {enviando ? "Guardando…" : "Marcar perdida"}
      </button>
    </form>
  );
}
