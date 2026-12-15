"use client";

import { Fragment, useActionState, useState } from "react";
import {
  Campo,
  ErrorGeneral,
  Seleccion,
  estiloBoton,
} from "@/componentes/campo";
import { entrada } from "@/componentes/estilos";
import { estadoInicial, type EstadoForm } from "@/lib/estado";

type Accion = (anterior: EstadoForm, datos: FormData) => Promise<EstadoForm>;
type Contacto = { id: string; nombre: string };

type Props = {
  accion: Accion;
  textoBoton: string;
  iniciales?: Record<string, string>;
  /** Solo al crear: hay que elegir empresa y etapa. */
  nueva?: {
    cuentas: (Contacto & { contactos: Contacto[] })[];
    etapas: { id: string; nombre: string }[];
  };
  /** Solo al editar: los contactos de la empresa de la oportunidad. */
  contactos?: Contacto[];
};

export function FormularioOportunidad({
  accion,
  textoBoton,
  iniciales = {},
  nueva,
  contactos = [],
}: Props) {
  const [estado, enviar, enviando] = useActionState(accion, estadoInicial);
  const valor = (nombre: string) =>
    estado.valores[nombre] ?? iniciales[nombre] ?? "";
  const [cuentaId, setCuentaId] = useState(valor("cuentaId"));

  const contactosDisponibles = nueva
    ? (nueva.cuentas.find((c) => c.id === cuentaId)?.contactos ?? [])
    : contactos;

  return (
    <form action={enviar} className="flex max-w-xl flex-col gap-4">
      {nueva && (
        <label className="flex flex-col gap-1 text-sm text-suave">
          {/* Sin "value" y con "key": al fallar un envío React reinicia el formulario, y una lista controlada volvería a "Elige una empresa". */}
          Empresa
          <select
            name="cuentaId"
            key={estado.valores.cuentaId ?? ""}
            defaultValue={cuentaId}
            onChange={(e) => setCuentaId(e.target.value)}
            aria-invalid={estado.errores.cuentaId ? true : undefined}
            className={entrada}
          >
            <option value="">Elige una empresa</option>
            {nueva.cuentas.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
          {estado.errores.cuentaId && (
            <span className="text-brasa">{estado.errores.cuentaId}</span>
          )}
        </label>
      )}
      <Campo
        etiqueta="Título"
        nombre="titulo"
        valor={valor("titulo")}
        error={estado.errores.titulo}
        requerido
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          etiqueta="Monto (CLP)"
          nombre="monto"
          modoEntrada="numeric"
          marcador="1.500.000"
          valor={valor("monto")}
          error={estado.errores.monto}
          requerido
        />
        <Campo
          etiqueta="Cierre estimado (opcional)"
          nombre="fechaCierreEstimada"
          tipo="date"
          valor={valor("fechaCierreEstimada")}
          error={estado.errores.fechaCierreEstimada}
        />
      </div>
      {nueva && (
        <Seleccion
          etiqueta="Etapa"
          nombre="etapaId"
          valor={valor("etapaId") || nueva.etapas[0]?.id || ""}
          error={estado.errores.etapaId}
          opciones={nueva.etapas.map((e) => ({ valor: e.id, texto: e.nombre }))}
        />
      )}
      {/* Al cambiar de empresa se recrea la lista, para no arrastrar un contacto ajeno. */}
      <Fragment key={cuentaId}>
        <Seleccion
          etiqueta="Contacto principal (opcional)"
          nombre="contactoId"
          valor={
            contactosDisponibles.some((c) => c.id === valor("contactoId"))
              ? valor("contactoId")
              : ""
          }
          error={estado.errores.contactoId}
          vacio={
            nueva && !cuentaId ? "Primero elige la empresa" : "Sin contacto"
          }
          opciones={contactosDisponibles.map((c) => ({
            valor: c.id,
            texto: c.nombre,
          }))}
        />
      </Fragment>
      <Campo
        etiqueta={
          nueva ? "Probabilidad % (vacío = la de la etapa)" : "Probabilidad %"
        }
        nombre="probabilidad"
        tipo="number"
        modoEntrada="numeric"
        valor={valor("probabilidad")}
        error={estado.errores.probabilidad}
      />
      <ErrorGeneral error={estado.error} />
      <button type="submit" disabled={enviando} className={estiloBoton}>
        {enviando ? "Guardando…" : textoBoton}
      </button>
    </form>
  );
}
