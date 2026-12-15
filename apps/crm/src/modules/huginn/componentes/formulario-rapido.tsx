"use client";

import { useActionState, useEffect, useState } from "react";
import { AreaTexto, ErrorGeneral, Seleccion } from "@/componentes/campo";
import { entrada } from "@/componentes/estilos";
import { estadoInicial, type EstadoForm } from "@/lib/estado";
import { sumarDias } from "@/modules/urdr/fechas";
import { registrarActividadRapida } from "../acciones";
import type { CuentaParaRegistro } from "../consultas";

const TIPOS = [
  { valor: "llamada", texto: "Llamada" },
  { valor: "reunion", texto: "Reunión" },
  { valor: "correo", texto: "Correo" },
  { valor: "nota", texto: "Nota" },
];

const ATAJOS = [
  { texto: "Mañana", dias: 1 },
  { texto: "En 3 días", dias: 3 },
  { texto: "En 1 semana", dias: 7 },
];

const chip =
  "min-h-12 rounded-xl border px-4 text-base transition active:scale-[0.98]";
const chipApagado =
  "border-borde-fuerte text-suave hover:border-aurora hover:text-texto";
const chipEncendido = "border-aurora bg-aurora/15 text-aurora";

export function FormularioRapido({
  cuentas,
  hoy,
}: {
  cuentas: CuentaParaRegistro[];
  /** Día de hoy en Chile (AAAA-MM-DD). */
  hoy: string;
}) {
  const [estado, enviar, enviando] = useActionState(
    registrarActividadRapida,
    estadoInicial,
  );
  // "Anotado" se ve tras guardar bien y se retira solo a los 5 segundos.
  const [retirado, setRetirado] = useState(0);
  const aviso = estado.version > 0 && estado.version !== retirado;
  useEffect(() => {
    if (estado.version === 0) return;
    const reloj = setTimeout(() => setRetirado(estado.version), 5000);
    return () => clearTimeout(reloj);
  }, [estado.version]);

  return (
    <div className="flex flex-col gap-4">
      {aviso && (
        <p
          role="status"
          className="rounded-xl border border-aurora bg-aurora/10 px-4 py-3 text-aurora"
        >
          Anotado. El formulario quedó listo para otra.
        </p>
      )}
      {/* Al guardar, la clave cambia y todo el formulario vuelve a empezar. */}
      <Cuerpo
        key={estado.version}
        cuentas={cuentas}
        hoy={hoy}
        estado={estado}
        enviar={enviar}
        enviando={enviando}
      />
    </div>
  );
}

function Cuerpo({
  cuentas,
  hoy,
  estado,
  enviar,
  enviando,
}: {
  cuentas: CuentaParaRegistro[];
  hoy: string;
  estado: EstadoForm;
  enviar: (datos: FormData) => void;
  enviando: boolean;
}) {
  const valor = (nombre: string, porDefecto = "") =>
    estado.valores[nombre] ?? porDefecto;

  const [cuentaId, setCuentaId] = useState(valor("cuentaId"));
  const [filtro, setFiltro] = useState("");
  const [tipo, setTipo] = useState(valor("tipo", "llamada"));
  const [seguimiento, setSeguimiento] = useState(valor("fechaSeguimiento"));

  const elegida = cuentas.find((c) => c.id === cuentaId);
  const coincidencias = cuentas
    .filter((c) => c.nombre.toLowerCase().includes(filtro.trim().toLowerCase()))
    .slice(0, 6);

  return (
    <form action={enviar} className="flex flex-col gap-5">
      <input type="hidden" name="cuentaId" value={cuentaId} />
      <input type="hidden" name="tipo" value={tipo} />
      <input type="hidden" name="fecha" value={hoy} />

      <section className="flex flex-col gap-2">
        <span className="text-sm text-suave">Empresa</span>
        {elegida ? (
          <div className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-aurora bg-aurora/10 px-4">
            <span className="font-medium text-texto">{elegida.nombre}</span>
            <button
              type="button"
              onClick={() => {
                setCuentaId("");
                setFiltro("");
              }}
              className="text-sm text-suave underline-offset-4 hover:text-aurora hover:underline"
            >
              Cambiar
            </button>
          </div>
        ) : (
          <>
            <input
              type="search"
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
              placeholder="Escribe las primeras letras"
              aria-label="Buscar empresa"
              className={`${entrada} min-h-12 text-base`}
            />
            <ul className="flex flex-col gap-1">
              {coincidencias.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setCuentaId(c.id)}
                    className="min-h-12 w-full rounded-xl border border-borde bg-superficie px-4 text-left text-texto transition hover:border-aurora"
                  >
                    {c.nombre}
                  </button>
                </li>
              ))}
              {coincidencias.length === 0 && (
                <li className="text-sm italic text-suave">
                  Ninguna empresa con ese nombre.
                </li>
              )}
            </ul>
          </>
        )}
        {estado.errores.cuentaId && (
          <span className="text-sm text-brasa">{estado.errores.cuentaId}</span>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <span className="text-sm text-suave">Tipo</span>
        <div className="grid grid-cols-2 gap-2" role="radiogroup">
          {TIPOS.map((t) => (
            <button
              key={t.valor}
              type="button"
              role="radio"
              aria-checked={tipo === t.valor}
              onClick={() => setTipo(t.valor)}
              className={`${chip} ${tipo === t.valor ? chipEncendido : chipApagado}`}
            >
              {t.texto}
            </button>
          ))}
        </div>
        {estado.errores.tipo && (
          <span className="text-sm text-brasa">{estado.errores.tipo}</span>
        )}
      </section>

      <AreaTexto
        etiqueta="Qué se conversó"
        nombre="descripcion"
        valor={valor("descripcion")}
        error={estado.errores.descripcion}
        requerido
      />

      <section className="flex flex-col gap-2">
        <span className="text-sm text-suave">Próximo paso (opcional)</span>
        <div className="grid grid-cols-3 gap-2">
          {ATAJOS.map((a) => {
            const dia = sumarDias(hoy, a.dias);
            return (
              <button
                key={a.dias}
                type="button"
                onClick={() => setSeguimiento(seguimiento === dia ? "" : dia)}
                aria-pressed={seguimiento === dia}
                className={`${chip} px-2 text-sm ${
                  seguimiento === dia ? chipEncendido : chipApagado
                }`}
              >
                {a.texto}
              </button>
            );
          })}
        </div>
        <input
          type="date"
          name="fechaSeguimiento"
          value={seguimiento}
          onChange={(e) => setSeguimiento(e.target.value)}
          aria-label="Fecha del próximo paso"
          className={`${entrada} min-h-12 text-base`}
        />
        {estado.errores.fechaSeguimiento && (
          <span className="text-sm text-brasa">
            {estado.errores.fechaSeguimiento}
          </span>
        )}
      </section>

      <details className="rounded-xl border border-borde bg-superficie p-3">
        <summary className="cursor-pointer text-suave">
          Más detalles (contacto y oportunidad)
        </summary>
        <div className="flex flex-col gap-3 pt-3">
          {elegida ? (
            <>
              <Seleccion
                etiqueta="Con quién"
                nombre="contactoId"
                valor={valor("contactoId")}
                error={estado.errores.contactoId}
                vacio="—"
                opciones={elegida.contactos.map((c) => ({
                  valor: c.id,
                  texto: c.nombre,
                }))}
              />
              <Seleccion
                etiqueta="Negocio"
                nombre="oportunidadId"
                valor={valor("oportunidadId")}
                error={estado.errores.oportunidadId}
                vacio="—"
                opciones={elegida.oportunidades.map((o) => ({
                  valor: o.id,
                  texto: o.titulo,
                }))}
              />
            </>
          ) : (
            <p className="text-sm italic text-suave">
              Elige primero la empresa.
            </p>
          )}
        </div>
      </details>

      <ErrorGeneral error={estado.error} />
      <button
        type="submit"
        disabled={enviando}
        className="min-h-14 rounded-xl bg-aurora text-lg font-medium text-fondo transition hover:bg-aurora-fuerte active:scale-[0.99] disabled:opacity-60"
      >
        {enviando ? "Guardando…" : "Anotar"}
      </button>
    </form>
  );
}
