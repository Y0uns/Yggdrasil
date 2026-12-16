"use client";

import { useActionState, useRef, useState } from "react";
import { ErrorGeneral, estiloBoton } from "@/componentes/campo";
import { botonSecundario, entrada } from "@/componentes/estilos";
import { estadoInicial } from "@/lib/estado";
import { leerMonto } from "@/lib/formularios";
import { pesos } from "@/modules/urdr/fechas";
import { editarCotizacion } from "../acciones";
import { IVA_TASA, calcularTotales } from "../calculo";

type Linea = {
  clave: number;
  descripcion: string;
  cantidad: string;
  precio: string;
};

export type InicialesCotizacion = {
  titulo: string;
  fecha: string;
  validezDias: string;
  condiciones: string;
  notas: string;
  contactoId: string;
  lineas: { descripcion: string; cantidad: string; precio: string }[];
};

const etiqueta = "flex flex-col gap-1 text-sm text-suave";

export function FormularioCotizacion({
  id,
  iniciales,
  contactos,
}: {
  id: string;
  iniciales: InicialesCotizacion;
  contactos: { id: string; nombre: string }[];
}) {
  const [estado, enviar, enviando] = useActionState(
    editarCotizacion.bind(null, id),
    estadoInicial,
  );

  // Todo el formulario vive en estado: así un error de validación no borra lo escrito.
  const [campos, setCampos] = useState({
    titulo: iniciales.titulo,
    fecha: iniciales.fecha,
    validezDias: iniciales.validezDias,
    condiciones: iniciales.condiciones,
    notas: iniciales.notas,
    contactoId: iniciales.contactoId,
  });
  const siguiente = useRef(iniciales.lineas.length);
  const [lineas, setLineas] = useState<Linea[]>(
    iniciales.lineas.map((l, i) => ({ clave: i, ...l })),
  );
  const poner = (nombre: keyof typeof campos, valor: string) =>
    setCampos((c) => ({ ...c, [nombre]: valor }));
  const cambiar = (clave: number, cambio: Partial<Linea>) =>
    setLineas((ls) =>
      ls.map((l) => (l.clave === clave ? { ...l, ...cambio } : l)),
    );

  const totales = calcularTotales(
    lineas.map((l) => ({
      cantidad: /^\d+$/.test(l.cantidad) ? Number(l.cantidad) : 0,
      precioUnitario: leerMonto(l.precio) ?? 0,
    })),
  );
  const err = estado.errores;
  const guardado =
    estado.version > 0 && !estado.error && Object.keys(err).length === 0;

  return (
    <form action={enviar} className="flex flex-col gap-5">
      {guardado && (
        <p
          role="status"
          className="rounded-lg border border-aurora bg-aurora/10 px-3 py-2 text-aurora"
        >
          Cotización guardada.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className={`${etiqueta} sm:col-span-2`}>
          Título
          <input
            name="titulo"
            value={campos.titulo}
            onChange={(e) => poner("titulo", e.target.value)}
            className={entrada}
            required
          />
          {err.titulo && <span className="text-brasa">{err.titulo}</span>}
        </label>
        <label className={etiqueta}>
          Fecha
          <input
            type="date"
            name="fecha"
            value={campos.fecha}
            onChange={(e) => poner("fecha", e.target.value)}
            className={entrada}
            required
          />
          {err.fecha && <span className="text-brasa">{err.fecha}</span>}
        </label>
        <label className={etiqueta}>
          Validez (días)
          <input
            name="validezDias"
            inputMode="numeric"
            value={campos.validezDias}
            onChange={(e) => poner("validezDias", e.target.value)}
            className={entrada}
            required
          />
          {err.validezDias && (
            <span className="text-brasa">{err.validezDias}</span>
          )}
        </label>
        <label className={`${etiqueta} sm:col-span-2`}>
          Atención a (opcional)
          <select
            name="contactoId"
            value={campos.contactoId}
            onChange={(e) => poner("contactoId", e.target.value)}
            className={entrada}
          >
            <option value="">—</option>
            {contactos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
          {err.contactoId && (
            <span className="text-brasa">{err.contactoId}</span>
          )}
        </label>
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="font-titulo text-2xl font-semibold tracking-wide text-texto">
          Detalle
        </h2>
        <p className="text-sm text-suave">
          Los precios son netos: el IVA ({Math.round(IVA_TASA * 100)} %) se suma
          al final.
        </p>
        <ul className="flex flex-col gap-3">
          {lineas.map((l, i) => (
            <li
              key={l.clave}
              className="grid gap-2 rounded-xl border border-borde bg-superficie p-3 sm:grid-cols-[1fr_6rem_9rem_auto]"
            >
              <label className={etiqueta}>
                Descripción
                <input
                  name="descripcion"
                  value={l.descripcion}
                  onChange={(e) =>
                    cambiar(l.clave, { descripcion: e.target.value })
                  }
                  className={entrada}
                />
                {err[`linea-${i}-descripcion`] && (
                  <span className="text-brasa">
                    {err[`linea-${i}-descripcion`]}
                  </span>
                )}
              </label>
              <label className={etiqueta}>
                Cantidad
                <input
                  name="cantidad"
                  inputMode="numeric"
                  value={l.cantidad}
                  onChange={(e) =>
                    cambiar(l.clave, { cantidad: e.target.value })
                  }
                  className={entrada}
                />
                {err[`linea-${i}-cantidad`] && (
                  <span className="text-brasa">
                    {err[`linea-${i}-cantidad`]}
                  </span>
                )}
              </label>
              <label className={etiqueta}>
                Precio unitario
                <input
                  name="precio"
                  inputMode="numeric"
                  value={l.precio}
                  onChange={(e) => cambiar(l.clave, { precio: e.target.value })}
                  className={entrada}
                />
                {err[`linea-${i}-precio`] && (
                  <span className="text-brasa">{err[`linea-${i}-precio`]}</span>
                )}
              </label>
              <button
                type="button"
                onClick={() =>
                  setLineas((ls) => ls.filter((x) => x.clave !== l.clave))
                }
                disabled={lineas.length === 1}
                aria-label={`Quitar la línea ${i + 1}`}
                className="self-end rounded-lg border border-borde-fuerte px-3 py-2 text-sm text-suave transition hover:border-brasa hover:text-brasa disabled:opacity-40"
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>
        {err.lineas && <span className="text-sm text-brasa">{err.lineas}</span>}
        <div>
          <button
            type="button"
            onClick={() =>
              setLineas((ls) => [
                ...ls,
                {
                  clave: siguiente.current++,
                  descripcion: "",
                  cantidad: "1",
                  precio: "",
                },
              ])
            }
            className={botonSecundario}
          >
            Agregar línea
          </button>
        </div>
      </section>

      <dl className="cifras ml-auto grid w-full max-w-xs grid-cols-2 gap-x-4 gap-y-1 text-right">
        <dt className="text-suave">Subtotal</dt>
        <dd className="text-texto">{pesos(totales.subtotal)}</dd>
        <dt className="text-suave">IVA {Math.round(IVA_TASA * 100)} %</dt>
        <dd className="text-texto">{pesos(totales.iva)}</dd>
        <dt className="font-medium text-aurora">Total</dt>
        <dd className="font-titulo text-2xl font-semibold text-aurora">
          {pesos(totales.total)}
        </dd>
      </dl>

      <label className={etiqueta}>
        Condiciones de pago (opcional)
        <textarea
          name="condiciones"
          rows={3}
          value={campos.condiciones}
          onChange={(e) => poner("condiciones", e.target.value)}
          className={entrada}
        />
        {err.condiciones && (
          <span className="text-brasa">{err.condiciones}</span>
        )}
      </label>
      <label className={etiqueta}>
        Notas (opcional)
        <textarea
          name="notas"
          rows={3}
          value={campos.notas}
          onChange={(e) => poner("notas", e.target.value)}
          className={entrada}
        />
        {err.notas && <span className="text-brasa">{err.notas}</span>}
      </label>

      <ErrorGeneral error={estado.error} />
      <div>
        <button type="submit" disabled={enviando} className={estiloBoton}>
          {enviando ? "Guardando…" : "Guardar cotización"}
        </button>
      </div>
    </form>
  );
}
