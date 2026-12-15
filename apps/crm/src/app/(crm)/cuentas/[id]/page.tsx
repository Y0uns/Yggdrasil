import Link from "next/link";
import { notFound } from "next/navigation";
import { botonSecundario, subtitulo, volver } from "@/componentes/estilos";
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
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 p-6">
      <div className="flex flex-col gap-3">
        <Link href="/cuentas" className={volver}>
          ← Cuentas
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-titulo text-4xl font-semibold tracking-wide text-texto">
              {cuenta.nombre}
            </h1>
            <p className="text-suave">
              {[cuenta.rubro, cuenta.ciudad, cuenta.rut]
                .filter(Boolean)
                .join(" · ") || "Sin más datos"}
            </p>
          </div>
          <Link href={`/cuentas/${id}/editar`} className={botonSecundario}>
            Editar
          </Link>
        </div>
        {cuenta.notas && (
          <p className="max-w-2xl text-sm text-texto">{cuenta.notas}</p>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
        <div className="flex flex-col gap-8">
          <section className="flex flex-col gap-3">
            <h2 className={subtitulo}>Anotar actividad</h2>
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
            <h2 className={subtitulo}>Historial</h2>
            <LineaTiempoVista eventos={lineaDeTiempo} />
          </section>
        </div>

        <div className="flex flex-col gap-8">
          <section className="flex flex-col gap-3">
            <h2 className={subtitulo}>Contactos</h2>
            {contactos.length === 0 && (
              <p className="text-sm italic text-suave">Aún no hay contactos.</p>
            )}
            <ul className="flex flex-col gap-2">
              {contactos.map((c) => (
                <li
                  key={c.id}
                  className="rounded-xl border border-borde bg-superficie p-3"
                >
                  <details>
                    <summary className="cursor-pointer">
                      <span className="font-medium text-texto">{c.nombre}</span>
                      <span className="block text-sm text-suave">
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
            <details className="rounded-xl border border-dashed border-borde-fuerte p-3">
              <summary className="cursor-pointer text-aurora">
                Agregar contacto
              </summary>
              <div className="pt-3">
                <FormularioContacto
                  accion={crearContacto.bind(null, id)}
                  textoBoton="Agregar contacto"
                />
              </div>
            </details>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className={subtitulo}>Oportunidades abiertas</h2>
            {abiertas.length === 0 ? (
              <p className="text-sm italic text-suave">
                No hay oportunidades abiertas.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {abiertas.map((o) => (
                  <li
                    key={o.id}
                    className="rounded-xl border border-borde bg-superficie p-3 text-sm"
                  >
                    <Link
                      href={`/negocios/${o.id}`}
                      className="block font-medium text-texto underline-offset-4 hover:text-aurora hover:underline"
                    >
                      {o.titulo}
                    </Link>
                    <span className="text-suave">
                      {o.etapa} · {o.probabilidad} % ·{" "}
                      <span className="cifras">{pesos(o.monto)}</span>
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
