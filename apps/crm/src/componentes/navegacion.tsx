"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ENLACES = [
  { href: "/negocios", texto: "Negocios" },
  { href: "/cuentas", texto: "Cuentas" },
  { href: "/huginn", texto: "Huginn" },
];

export function Navegacion() {
  const ruta = usePathname();
  return (
    <nav className="flex flex-1 gap-1" aria-label="Principal">
      {ENLACES.map(({ href, texto }) => {
        const activo = ruta === href || ruta.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={activo ? "page" : undefined}
            className={`rounded-lg px-2 py-1.5 text-sm sm:px-3 transition ${
              activo
                ? "bg-tarjeta text-aurora"
                : "text-suave hover:bg-superficie hover:text-texto"
            }`}
          >
            {texto}
          </Link>
        );
      })}
    </nav>
  );
}
