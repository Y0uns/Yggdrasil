import Link from "next/link";
import { notFound } from "next/navigation";
import { EncabezadoPagina } from "@/componentes/encabezado-pagina";
import { botonPrimario, botonSecundario, volver } from "@/componentes/estilos";
import { obtenerDb } from "@/db/client";
import {
  borrarCotizacionAccion,
  cambiarEstadoCotizacion,
} from "@/modules/bragi/acciones";
import { BotonBorrar } from "@/modules/skuld/componentes/boton-borrar";
import { FormularioCotizacion } from "@/modules/bragi/componentes/formulario-cotizacion";
import { obtenerCotizacion } from "@/modules/bragi/operaciones";
import { ESTADOS, numeroCotizacion } from "@/modules/bragi/textos";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import { listarContactos } from "@/modules/bragi/contactos";

export const metadata = { title: "Cotización · Yggdrasil CRM" };

export default async function Cotizacion({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requerirUsuario();
  const { id } = await params;
  const db = obtenerDb();
  const c = await obtenerCotizacion(db, id);
  if (!c) notFound();
  const contactos = await listarContactos(db, c.cuentaId);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
      <Link href="/bragi" className={volver}>
        ← Bragi
      </Link>
      <EncabezadoPagina
        titulo={numeroCotizacion(c.numero)}
        descripcion={`${c.cuentaNombre} · negocio vinculado`}
        acciones={
          <a href={`/bragi/${id}/pdf`} className={botonPrimario}>
            Descargar PDF
          </a>
        }
      />

      <div className="flex flex-wrap items-center gap-2" aria-label="Estado">
        <span className="text-sm text-suave">Estado:</span>
        {ESTADOS.map((e) => (
          <form
            key={e.valor}
            action={cambiarEstadoCotizacion.bind(null, id, e.valor)}
          >
            <button
              type="submit"
              aria-pressed={c.estado === e.valor}
              className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                c.estado === e.valor
                  ? "border-aurora bg-tarjeta text-aurora"
                  : "border-borde text-suave hover:border-aurora hover:text-texto"
              }`}
            >
              {e.texto}
            </button>
          </form>
        ))}
        <Link
          href={`/negocios/${c.oportunidadId}`}
          className={`${botonSecundario} ml-auto`}
        >
          Ver el negocio
        </Link>
      </div>

      <FormularioCotizacion
        id={id}
        contactos={contactos}
        iniciales={{
          titulo: c.titulo,
          fecha: c.fecha,
          validezDias: String(c.validezDias),
          condiciones: c.condiciones ?? "",
          notas: c.notas ?? "",
          contactoId: c.contactoId ?? "",
          lineas: c.lineas.map((l) => ({
            descripcion: l.descripcion,
            cantidad: String(l.cantidad),
            precio: String(l.precioUnitario),
          })),
        }}
      />

      {c.estado === "borrador" && (
        <form action={borrarCotizacionAccion.bind(null, id)}>
          <BotonBorrar
            pregunta="¿Borrar este borrador? No se puede deshacer."
            texto="Borrar este borrador"
          />
        </form>
      )}
    </main>
  );
}
