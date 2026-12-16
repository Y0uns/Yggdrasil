"use client";

import { useActionState } from "react";
import { Campo, ErrorGeneral, estiloBoton } from "@/componentes/campo";
import { estadoInicial } from "@/lib/estado";
import { guardarDatosEmpresa } from "../acciones";

export function FormularioEmpresa({
  iniciales,
  tieneLogo,
  permiteLogo,
}: {
  iniciales: Record<string, string>;
  tieneLogo: boolean;
  permiteLogo: boolean;
}) {
  const [estado, enviar, enviando] = useActionState(
    guardarDatosEmpresa,
    estadoInicial,
  );
  const valor = (n: string) => estado.valores[n] ?? iniciales[n] ?? "";

  return (
    <form action={enviar} className="flex max-w-xl flex-col gap-4">
      {estado.version > 0 &&
        !estado.error &&
        Object.keys(estado.errores).length === 0 && (
          <p
            role="status"
            className="rounded-lg border border-aurora bg-aurora/10 px-3 py-2 text-aurora"
          >
            Datos guardados.
          </p>
        )}
      <Campo
        etiqueta="Nombre de la empresa"
        nombre="nombre"
        valor={valor("nombre")}
        error={estado.errores.nombre}
        requerido
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          etiqueta="RUT"
          nombre="rut"
          valor={valor("rut")}
          error={estado.errores.rut}
        />
        <Campo
          etiqueta="Teléfono"
          nombre="telefono"
          tipo="tel"
          valor={valor("telefono")}
          error={estado.errores.telefono}
        />
      </div>
      <Campo
        etiqueta="Dirección"
        nombre="direccion"
        valor={valor("direccion")}
        error={estado.errores.direccion}
      />
      <Campo
        etiqueta="Correo"
        nombre="correo"
        tipo="email"
        valor={valor("correo")}
        error={estado.errores.correo}
      />

      {permiteLogo && (
        <label className="flex flex-col gap-1 text-sm text-suave">
          Logo (PNG o JPG, hasta 500 KB)
          <input
            type="file"
            name="logo"
            accept="image/png,image/jpeg"
            className="text-texto file:mr-3 file:rounded-lg file:border file:border-borde-fuerte file:bg-superficie file:px-3 file:py-1.5 file:text-texto"
          />
          {estado.errores.logo && (
            <span className="text-brasa">{estado.errores.logo}</span>
          )}
        </label>
      )}
      {permiteLogo && tieneLogo && (
        <label className="flex items-center gap-2 text-sm text-suave">
          <input type="checkbox" name="quitarLogo" /> Quitar el logo actual
        </label>
      )}

      <ErrorGeneral error={estado.error} />
      <button type="submit" disabled={enviando} className={estiloBoton}>
        {enviando ? "Guardando…" : "Guardar datos"}
      </button>
    </form>
  );
}
