import Link from "next/link";
import { SECCIONES } from "@/lib/secciones";

const ACCESOS = [
  ...SECCIONES,
  {
    href: "/guia",
    titulo: "Guía",
    epigrafe: "Para no perderse en el árbol",
    descripcion:
      "Qué es cada sección, para qué sirve y cuándo conviene usarla.",
    tono: "hover:border-violeta",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-10 p-8">
      <div className="flex flex-col gap-3">
        <h1 className="font-titulo text-6xl font-semibold tracking-wide text-texto sm:text-7xl">
          Yggdrasil
        </h1>
        <p className="font-titulo text-2xl italic text-aurora">
          El árbol donde se ordenan tus ventas.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {ACCESOS.map((acceso) => (
          <Link
            key={acceso.href}
            href={acceso.href}
            className={`group flex flex-col gap-2 rounded-2xl border border-borde bg-superficie p-6 transition ${acceso.tono}`}
          >
            <span className="font-titulo text-3xl font-semibold text-texto">
              {acceso.titulo}
            </span>
            <span className="font-titulo text-lg italic text-aurora">
              {acceso.epigrafe}
            </span>
            <span className="text-suave">{acceso.descripcion}</span>
          </Link>
        ))}
      </div>
    </main>
  );
}
