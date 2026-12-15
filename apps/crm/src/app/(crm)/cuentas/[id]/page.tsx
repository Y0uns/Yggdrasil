import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerDb } from "@/db/client";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import {
  anotarActividad,
  crearContacto,
  editarContacto,
} from "@/modules/urdr/acciones";
import { FormularioActividad } from "@/modules/urdr/componentes/formulario-actividad";
import { FormularioContacto } from "@/modules/urdr/componentes/formulario-contacto";
import { LineaTiempoVista } from "@/modules/urdr/componentes/linea-tiempo-vista";
import { obtenerFicha } from "@/modules/urdr/consultas";
import { fechaDeDia, hoyEnChile, pesos } from "@/modules/urdr/fechas";
import { construirLineaTiempo } from "@/modules/urdr/linea-tiempo";

export default async function FichaCuenta({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requerirUsuario();
  const { id } = await params;
  const ficha = await obtenerFicha(obtenerDb(), id);
  if (!ficha) notFound();

  const { cuenta, contactos, oportunidades, actividades } = ficha;
  const abiertas = oportunidades.filter((o) => o.estado === "abierta");
  const lineaDeTiempo = construirLineaTiempo(actividades, oportunidades);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 p-6">
      <div className="flex flex-col gap-2">
        <Link href="/cuentas" className="text-sm underline">
          ← Cuentas
        </Link>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">{cuenta.nombre}</h1>
            <p className="text-zinc-500">
              {[cuenta.rubro, cuenta.ciudad, cuenta.rut]
                .filter(Boolean)
                .join(" · ") || "Sin más datos"}
            </p>
          </div>
          <Link
            href={`/cuentas/${id}/editar`}
            className="rounded border border-zinc-300 px-3 py-2 text-sm"
          >
            Editar
          </Link>
        </div>
        {cuenta.notas && <p className="text-sm">{cuenta.notas}</p>}
      </div>

      <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">Anotar actividad</h2>
            <FormularioActividad
              accion={anotarActividad.bind(null, id)}
              contactos={contactos.map((c) => ({ id: c.id, nombre: c.nombre }))}
              oportunidades={abiertas.map((o) => ({
                id: o.id,
                titulo: o.titulo,
              }))}
              hoy={hoyEnChile()}
            />
          </section>
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">Historial</h2>
            <LineaTiempoVista eventos={lineaDeTiempo} />
          </section>
        </div>

        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">Contactos</h2>
            {contactos.length === 0 && (
              <p className="text-sm text-zinc-500">Aún no hay contactos.</p>
            )}
            <ul className="flex flex-col gap-2">
              {contactos.map((c) => (
                <li key={c.id} className="rounded border border-zinc-200 p-3">
                  <details>
                    <summary className="cursor-pointer">
                      <span className="font-medium">{c.nombre}</span>
                      <span className="block text-sm text-zinc-500">
                        {[c.cargo, c.correo, c.telefono]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </summary>
                    <div className="pt-3">
                      <FormularioContacto
                        accion={editarContacto.bind(null, c.id)}
                        iniciales={{
                          nombre: c.nombre,
                          cargo: c.cargo ?? "",
                          correo: c.correo ?? "",
                          telefono: c.telefono ?? "",
                        }}
                        textoBoton="Guardar contacto"
                      />
                    </div>
                  </details>
                </li>
              ))}
            </ul>
            <details className="rounded border border-zinc-200 p-3">
              <summary className="cursor-pointer">Agregar contacto</summary>
              <div className="pt-3">
                <FormularioContacto
                  accion={crearContacto.bind(null, id)}
                  textoBoton="Agregar contacto"
                />
              </div>
            </details>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">Oportunidades abiertas</h2>
            {abiertas.length === 0 ? (
              <p className="text-sm text-zinc-500">
                No hay oportunidades abiertas.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {abiertas.map((o) => (
                  <li
                    key={o.id}
                    className="rounded border border-zinc-200 p-3 text-sm"
                  >
                    <span className="block font-medium">{o.titulo}</span>
                    <span className="text-zinc-500">
                      {o.etapa} · {o.probabilidad} % · {pesos(o.monto)}
                      {o.fechaCierreEstimada &&
                        ` · cierre ${fechaDeDia(o.fechaCierreEstimada)}`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
