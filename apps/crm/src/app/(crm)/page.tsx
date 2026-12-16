import Link from "next/link";
import { SECCIONES } from "@/lib/secciones";

const PRINCIPALES = [
  {
    href: "/negocios",
    texto: "Ver mis negocios",
    tono: "hover:border-violeta",
  },
  {
    href: "/bragi",
    texto: "Crear una cotización",
    tono: "hover:border-violeta-claro",
  },
  {
    href: "/huginn",
    texto: "Anotar lo que hablé",
    tono: "hover:border-aurora",
  },
  { href: "/gjallarhorn", texto: "Ver mis avisos", tono: "hover:border-brasa" },
];

const MAS = [
  ...SECCIONES.filter((s) =>
    ["/cuentas", "/skuld", "/odin", "/ratatoskr"].includes(s.href),
  ),
  {
    href: "/guia",
    titulo: "Guía",
    descripcion:
      "Qué es cada sección, para qué sirve y cuándo conviene usarla.",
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

      <section aria-labelledby="que-hacer" className="flex flex-col gap-4">
        <h2
          id="que-hacer"
          className="font-titulo text-3xl font-semibold text-texto"
        >
          ¿Qué quieres hacer hoy?
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {PRINCIPALES.map((p) => (
            <Link
              key={p.href}
              href={p.href}
              className={`rounded-2xl border border-borde bg-superficie p-6 font-titulo text-2xl font-semibold text-texto transition ${p.tono}`}
            >
              {p.texto}
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="mas" className="flex flex-col gap-3">
        <h2 id="mas" className="text-sm uppercase tracking-wide text-suave">
          Y también
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MAS.map((s) => (
            <li key={s.href}>
              <Link
                href={s.href}
                className="flex h-full flex-col gap-1 rounded-xl border border-borde bg-superficie p-4 transition hover:border-aurora"
              >
                <span className="font-medium text-texto">{s.titulo}</span>
                <span className="text-sm text-suave">{s.descripcion}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
