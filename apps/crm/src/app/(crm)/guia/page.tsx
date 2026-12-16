import Link from "next/link";
import { EncabezadoPagina } from "@/componentes/encabezado-pagina";
import { panel } from "@/componentes/estilos";
import { SECCIONES } from "@/lib/secciones";
import { requerirUsuario } from "@/modules/heimdall/servidor";

export const metadata = { title: "Guía · Yggdrasil CRM" };

export default async function Guia() {
  await requerirUsuario();
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
      <EncabezadoPagina
        titulo="Guía"
        epigrafe="Para no perderse en el árbol"
        descripcion="Cada sección lleva el nombre de un personaje nórdico. Aquí está qué hace cada una y cuándo conviene entrar."
      />
      <ul className="grid gap-4 md:grid-cols-2">
        {SECCIONES.map((s) => (
          <li key={s.href}>
            <article className={`${panel} flex h-full flex-col gap-3`}>
              <header>
                <h2 className="font-titulo text-2xl font-semibold tracking-wide text-texto">
                  <Link href={s.href} className="transition hover:text-aurora">
                    {s.titulo}
                  </Link>
                </h2>
                <p className="font-titulo italic text-aurora">{s.epigrafe}</p>
              </header>
              <p>{s.descripcion}</p>
              <dl className="flex flex-col gap-2 text-sm">
                <div>
                  <dt className="text-suave">Cuándo usarla</dt>
                  <dd>{s.cuando}</dd>
                </div>
                <div>
                  <dt className="text-suave">El nombre</dt>
                  <dd>{s.mito}</dd>
                </div>
              </dl>
              <Link
                href={s.href}
                className="mt-auto text-sm text-aurora hover:underline"
              >
                Abrir {s.titulo} →
              </Link>
            </article>
          </li>
        ))}
      </ul>
    </main>
  );
}
