"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  botonPrimario,
  botonSecundario,
  entrada,
  panel,
} from "@/componentes/estilos";
import {
  importar,
  leerArchivo,
  previsualizar,
  type RespuestaLectura,
  type RespuestaVistaPrevia,
} from "../acciones";
import { CAMPOS } from "../columnas";

type Lectura = Extract<RespuestaLectura, { ok: true }>;
type Vista = Extract<RespuestaVistaPrevia, { ok: true }>;

const cifra = (n: number) => n.toLocaleString("es-CL");

export function Importador() {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [lectura, setLectura] = useState<Lectura | null>(null);
  const [mapeo, setMapeo] = useState<string[]>([]);
  const [vista, setVista] = useState<Vista | null>(null);
  const [hecho, setHecho] = useState<{
    empresas: number;
    contactos: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, empezar] = useTransition();

  const datos = () => {
    const f = new FormData();
    if (archivo) f.set("archivo", archivo);
    f.set("mapeo", JSON.stringify(mapeo));
    return f;
  };
  const reiniciar = () => {
    setArchivo(null);
    setLectura(null);
    setVista(null);
    setHecho(null);
    setError(null);
    setMapeo([]);
  };

  const alLeer = () =>
    empezar(async () => {
      setError(null);
      const r = await leerArchivo(datos());
      if (!r.ok) return setError(r.error);
      setLectura(r);
      setMapeo(r.mapeo);
    });
  const alPrevisualizar = () =>
    empezar(async () => {
      setError(null);
      const r = await previsualizar(datos());
      if (!r.ok) return setError(r.error);
      setVista(r);
    });
  const alImportar = () =>
    empezar(async () => {
      setError(null);
      const r = await importar(datos());
      if (!r.ok) return setError(r.error);
      setHecho(r);
    });

  const mensajeError = error && (
    <p role="alert" className="text-sm text-brasa">
      {error}
    </p>
  );

  if (hecho) {
    return (
      <section className={`${panel} flex flex-col gap-3`}>
        <h2 className="font-titulo text-2xl font-semibold text-aurora">
          Importación lista
        </h2>
        <p>
          Se crearon <strong>{cifra(hecho.empresas)}</strong> empresas y{" "}
          <strong>{cifra(hecho.contactos)}</strong> contactos.
        </p>
        <div className="flex gap-2">
          <Link href="/cuentas" className={botonPrimario}>
            Ver las cuentas
          </Link>
          <button type="button" onClick={reiniciar} className={botonSecundario}>
            Importar otro archivo
          </button>
        </div>
      </section>
    );
  }

  if (lectura && vista) {
    const r = vista.resumen;
    const nada = r.empresasNuevas === 0 && r.contactosNuevos === 0;
    return (
      <section className="flex flex-col gap-4">
        <h2 className="font-titulo text-2xl font-semibold text-texto">
          Vista previa
        </h2>
        <p className="text-sm text-suave">
          Todavía no se guardó nada. Esto es lo que pasaría al importar.
        </p>
        <dl className="grid gap-3 sm:grid-cols-2">
          {[
            ["Empresas nuevas", r.empresasNuevas],
            ["Empresas que ya existen (no se tocan)", r.empresasExistentes],
            ["Contactos nuevos", r.contactosNuevos],
            ["Contactos repetidos (se omiten)", r.contactosOmitidos],
          ].map(([titulo, n]) => (
            <div key={titulo as string} className={panel}>
              <dt className="text-sm text-suave">{titulo}</dt>
              <dd className="cifras font-titulo text-3xl font-semibold text-aurora">
                {cifra(n as number)}
              </dd>
            </div>
          ))}
        </dl>
        {r.filasConError > 0 && (
          <div className={`${panel} border-brasa`}>
            <h3 className="text-brasa">
              {cifra(r.filasConError)} filas con problemas (no se importan)
            </h3>
            <ul className="mt-2 flex max-h-64 flex-col gap-1 overflow-y-auto text-sm">
              {vista.errores.map((e) => (
                <li key={e.fila}>
                  <span className="cifras text-suave">Fila {e.fila}:</span>{" "}
                  {e.motivo}
                </li>
              ))}
              {r.filasConError > vista.errores.length && (
                <li className="text-suave">
                  …y {cifra(r.filasConError - vista.errores.length)} más.
                </li>
              )}
            </ul>
          </div>
        )}
        {mensajeError}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={alImportar}
            disabled={ocupado || nada}
            className={botonPrimario}
          >
            {ocupado ? "Importando…" : "Importar"}
          </button>
          <button
            type="button"
            onClick={() => setVista(null)}
            disabled={ocupado}
            className={botonSecundario}
          >
            Volver a las columnas
          </button>
        </div>
        {nada && (
          <p className="text-sm text-suave">No hay nada nuevo que importar.</p>
        )}
      </section>
    );
  }

  if (lectura) {
    return (
      <section className="flex flex-col gap-4">
        <h2 className="font-titulo text-2xl font-semibold text-texto">
          ¿Qué trae cada columna?
        </h2>
        <p className="text-sm text-suave">
          {cifra(lectura.totalFilas)} filas en «{archivo?.name}». Elige el campo
          de cada columna; las que dejes en «No importar» se ignoran.
        </p>
        <ul className="flex flex-col gap-2">
          {lectura.encabezados.map((encabezado, i) => (
            <li
              key={i}
              className={`${panel} grid gap-2 sm:grid-cols-[1fr_16rem] sm:items-center`}
            >
              <span className="min-w-0">
                <span className="block font-medium text-texto">
                  {encabezado}
                </span>
                <span className="block truncate text-sm text-suave">
                  {lectura.muestra
                    .map((f) => f[i])
                    .filter(Boolean)
                    .join(" · ") || "—"}
                </span>
              </span>
              <select
                aria-label={`Campo para la columna ${encabezado}`}
                value={mapeo[i] ?? ""}
                onChange={(e) =>
                  setMapeo((m) =>
                    m.map((v, j) => (j === i ? e.target.value : v)),
                  )
                }
                className={entrada}
              >
                <option value="">No importar</option>
                {(["Empresa", "Contacto"] as const).map((grupo) => (
                  <optgroup key={grupo} label={grupo}>
                    {CAMPOS.filter((c) => c.grupo === grupo).map((c) => (
                      <option key={c.clave} value={c.clave}>
                        {c.etiqueta}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </li>
          ))}
        </ul>
        {mensajeError}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={alPrevisualizar}
            disabled={ocupado}
            className={botonPrimario}
          >
            {ocupado ? "Revisando…" : "Ver vista previa"}
          </button>
          <button
            type="button"
            onClick={reiniciar}
            disabled={ocupado}
            className={botonSecundario}
          >
            Elegir otro archivo
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="flex max-w-xl flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm text-suave">
        Archivo Excel (.xlsx) o CSV, de una sola hoja
        <input
          type="file"
          accept=".xlsx,.csv"
          onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
          className="text-texto file:mr-3 file:rounded-lg file:border file:border-borde-fuerte file:bg-superficie file:px-3 file:py-1.5 file:text-texto"
        />
      </label>
      <p className="text-sm text-suave">
        La primera fila debe traer los títulos de las columnas. Hasta 5 MB y
        5.000 filas.
      </p>
      {mensajeError}
      <div>
        <button
          type="button"
          onClick={alLeer}
          disabled={ocupado || !archivo}
          className={botonPrimario}
        >
          {ocupado ? "Leyendo…" : "Leer archivo"}
        </button>
      </div>
    </section>
  );
}
