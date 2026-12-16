import Link from "next/link";
import type { ReactNode } from "react";
import { EncabezadoPagina } from "@/componentes/encabezado-pagina";
import { encabezadoDe } from "@/lib/secciones";
import { panel, subtitulo } from "@/componentes/estilos";
import { obtenerDb } from "@/db/client";
import { listarAlertas } from "@/modules/gjallarhorn/alertas";
import {
  textoCierreVencido,
  textoEstancado,
  textoProximoPaso,
  textoSinContacto,
} from "@/modules/gjallarhorn/textos";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import { fechaDeDia } from "@/modules/urdr/fechas";

export const metadata = { title: "Gjallarhorn · Yggdrasil CRM" };

function Bloque({
  titulo,
  ayuda,
  cantidad,
  children,
}: {
  titulo: string;
  ayuda: string;
  cantidad: number;
  children: ReactNode;
}) {
  if (cantidad === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className={subtitulo}>
          {titulo} <span className="cifras text-brasa">{cantidad}</span>
        </h2>
        <p className="text-sm text-suave">{ayuda}</p>
      </div>
      <ul className="flex flex-col gap-2">{children}</ul>
    </section>
  );
}

function Fila({
  href,
  titulo,
  detalle,
  aviso,
}: {
  href: string;
  titulo: string;
  detalle: string;
  aviso: string;
}) {
  return (
    <li>
      <Link
        href={href}
        className={`${panel} flex flex-wrap items-center justify-between gap-2 transition hover:border-aurora`}
      >
        <span className="flex flex-col">
          <span className="font-medium text-texto">{titulo}</span>
          <span className="text-sm text-suave">{detalle}</span>
        </span>
        <span className="rounded-full bg-brasa/15 px-3 py-1 text-sm text-brasa">
          {aviso}
        </span>
      </Link>
    </li>
  );
}

export default async function Gjallarhorn() {
  await requerirUsuario();
  const a = await listarAlertas(obtenerDb());

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 p-6">
      <EncabezadoPagina
        {...encabezadoDe("/gjallarhorn")}
        descripcion="Cada aviso desaparece solo cuando resuelves su causa: anotas una actividad, mueves el negocio o cambias su fecha."
      />

      {a.total === 0 && (
        <p className={`${panel} font-titulo text-2xl italic text-aurora`}>
          Todo en orden.
        </p>
      )}

      <Bloque
        titulo="Próximos pasos"
        ayuda="Seguimientos que anotaste y ya les llegó el día."
        cantidad={a.proximosPasos.length}
      >
        {a.proximosPasos.map((p) => (
          <Fila
            key={p.actividadId}
            href={`/cuentas/${p.cuentaId}`}
            titulo={p.cuentaNombre}
            detalle={`${p.descripcion} · para el ${fechaDeDia(p.fechaSeguimiento)}`}
            aviso={textoProximoPaso(p.diasVencido)}
          />
        ))}
      </Bloque>

      <Bloque
        titulo="Cierres vencidos"
        ayuda="Negocios abiertos cuya fecha estimada de cierre ya pasó."
        cantidad={a.cierresVencidos.length}
      >
        {a.cierresVencidos.map((o) => (
          <Fila
            key={o.id}
            href={`/negocios/${o.id}`}
            titulo={o.titulo}
            detalle={`${o.cuentaNombre} · estimado el ${fechaDeDia(o.fechaCierreEstimada)}`}
            aviso={textoCierreVencido(o.diasAtraso)}
          />
        ))}
      </Bloque>

      <Bloque
        titulo="Sin contacto"
        ayuda="Cuentas con negocios abiertos que llevan más de 30 días sin actividad."
        cantidad={a.sinContacto.length}
      >
        {a.sinContacto.map((c) => (
          <Fila
            key={c.cuentaId}
            href={`/cuentas/${c.cuentaId}`}
            titulo={c.cuentaNombre}
            detalle="Anota una llamada, un correo o una nota."
            aviso={textoSinContacto(c.dias)}
          />
        ))}
      </Bloque>

      <Bloque
        titulo="Negocios estancados"
        ayuda="Llevan más de 21 días en la misma etapa."
        cantidad={a.estancados.length}
      >
        {a.estancados.map((o) => (
          <Fila
            key={o.id}
            href={`/negocios/${o.id}`}
            titulo={o.titulo}
            detalle={o.cuentaNombre}
            aviso={textoEstancado(o.dias, o.etapaNombre)}
          />
        ))}
      </Bloque>
    </main>
  );
}
