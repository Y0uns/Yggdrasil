"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SECCIONES } from "@/lib/secciones";

const ENLACES = [
  ...SECCIONES.map(({ href, titulo, personaje }) => ({
    href,
    texto: titulo,
    ayuda: personaje,
  })),
  { href: "/guia", texto: "Guía", ayuda: "Qué es cada sección" },
];

export function Navegacion({ alertas = 0 }: { alertas?: number }) {
  const ruta = usePathname();
  return (
    <nav
      className="flex min-w-0 flex-1 gap-1 overflow-x-auto"
      aria-label="Principal"
    >
      {ENLACES.map(({ href, texto, ayuda }) => {
        const activo = ruta === href || ruta.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            title={ayuda}
            aria-current={activo ? "page" : undefined}
            className={`shrink-0 rounded-lg px-2 py-1.5 text-sm sm:px-3 transition ${
              activo
                ? "bg-tarjeta text-aurora"
                : "text-suave hover:bg-superficie hover:text-texto"
            }`}
          >
            {texto}
            {href === "/gjallarhorn" && alertas > 0 && (
              <span
                className="cifras ml-1.5 rounded-full bg-brasa/20 px-1.5 text-xs text-brasa"
                aria-label={`${alertas} avisos`}
              >
                {alertas}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
