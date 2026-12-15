"use client";

import { useActionState } from "react";
import { estadoInicial, type EstadoForm } from "@/lib/estado";
import {
  AreaTexto,
  Campo,
  ErrorGeneral,
  Seleccion,
  estiloBoton,
} from "@/componentes/campo";

type Accion = (anterior: EstadoForm, datos: FormData) => Promise<EstadoForm>;

const TIPOS = [
  { valor: "llamada", texto: "Llamada" },
  { valor: "reunion", texto: "Reunión" },
  { valor: "correo", texto: "Correo" },
  { valor: "nota", texto: "Nota" },
  { valor: "tarea", texto: "Tarea" },
];

export function FormularioActividad({
  accion,
  contactos,
  oportunidades,
  hoy,
}: {
  accion: Accion;
  contactos: { id: string; nombre: string }[];
  oportunidades: { id: string; titulo: string }[];
  /** Día de hoy en Chile (AAAA-MM-DD), para proponerlo como fecha. */
  hoy: string;
}) {
  const [estado, enviar, enviando] = useActionState(accion, estadoInicial);
  const valor = (nombre: string, porDefecto = "") =>
    estado.valores[nombre] ?? porDefecto;

  return (
    <form
      key={estado.version}
      action={enviar}
      className="flex flex-col gap-3 rounded-xl border border-borde bg-superficie p-4"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Seleccion
          etiqueta="Tipo"
          nombre="tipo"
          valor={valor("tipo", "llamada")}
          error={estado.errores.tipo}
          opciones={TIPOS}
        />
        <Campo
          etiqueta="Fecha"
          nombre="fecha"
          tipo="date"
          valor={valor("fecha", hoy)}
          error={estado.errores.fecha}
          requerido
        />
      </div>
      <AreaTexto
        etiqueta="¿Qué pasó?"
        nombre="descripcion"
        valor={valor("descripcion")}
        error={estado.errores.descripcion}
        requerido
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Seleccion
          etiqueta="Con quién (opcional)"
          nombre="contactoId"
          valor={valor("contactoId")}
          error={estado.errores.contactoId}
          vacio="—"
          opciones={contactos.map((c) => ({ valor: c.id, texto: c.nombre }))}
        />
        <Seleccion
          etiqueta="Oportunidad (opcional)"
          nombre="oportunidadId"
          valor={valor("oportunidadId")}
          error={estado.errores.oportunidadId}
          vacio="—"
          opciones={oportunidades.map((o) => ({
            valor: o.id,
            texto: o.titulo,
          }))}
        />
      </div>
      <Campo
        etiqueta="Seguimiento (opcional)"
        nombre="fechaSeguimiento"
        tipo="date"
        valor={valor("fechaSeguimiento")}
        error={estado.errores.fechaSeguimiento}
      />
      <ErrorGeneral error={estado.error} />
      <button type="submit" disabled={enviando} className={estiloBoton}>
        {enviando ? "Guardando…" : "Anotar actividad"}
      </button>
    </form>
  );
}
