"use client";

import { botonSecundario } from "@/componentes/estilos";

/** Pide confirmación antes de enviar el formulario que lo contiene. */
export function BotonBorrar({
  pregunta,
  texto = "Borrar esta meta",
}: {
  pregunta: string;
  texto?: string;
}) {
  return (
    <button
      type="submit"
      onClick={(e) => {
        if (!window.confirm(pregunta)) e.preventDefault();
      }}
      className={`${botonSecundario} hover:border-brasa hover:text-brasa`}
    >
      {texto}
    </button>
  );
}
