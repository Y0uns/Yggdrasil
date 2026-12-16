import Link from "next/link";

const ACCESOS = [
  {
    href: "/negocios",
    titulo: "Negocios",
    epigrafe: "Verðandi, lo que es",
    descripcion:
      "Lo que se está tejiendo ahora: lleva cada oportunidad de etapa en etapa hasta ganarla.",
    tono: "hover:border-violeta",
  },
  {
    href: "/cuentas",
    titulo: "Cuentas",
    epigrafe: "Urðr, lo que fue",
    descripcion:
      "La memoria de cada cliente: quién es, qué se habló y qué se vendió.",
    tono: "hover:border-aurora",
  },
  {
    href: "/huginn",
    titulo: "Huginn",
    epigrafe: "Lo que pasó, antes de que se olvide",
    descripcion:
      "Anota una llamada o reunión en segundos, desde el celular, con la fecha del próximo paso.",
    tono: "hover:border-violeta-claro",
  },
  {
    href: "/gjallarhorn",
    titulo: "Gjallarhorn",
    epigrafe: "Lo que no puede esperar",
    descripcion:
      "Los avisos del día: seguimientos vencidos, cierres atrasados, cuentas sin contacto y negocios estancados.",
    tono: "hover:border-brasa",
  },
  {
    href: "/skuld",
    titulo: "Skuld",
    epigrafe: "Lo que será",
    descripcion:
      "Cuánto esperas vender en el período que elijas, según la probabilidad de cada negocio, frente a tu meta.",
    tono: "hover:border-violeta",
  },
  {
    href: "/odin",
    titulo: "Odín",
    epigrafe: "Todo lo ve",
    descripcion:
      "Cómo van tus ventas: conversión, ciclo de venta y ticket promedio, en el período que elijas.",
    tono: "hover:border-aurora-fuerte",
  },
  {
    href: "/bragi",
    titulo: "Bragi",
    epigrafe: "La palabra que cierra el trato",
    descripcion:
      "Cotizaciones en PDF con detalle e IVA, listas para enviar al cliente.",
    tono: "hover:border-violeta-claro",
  },
  {
    href: "/ratatoskr",
    titulo: "Ratatoskr",
    epigrafe: "Lleva los datos de un mundo a otro",
    descripcion:
      "Importa tus clientes desde Excel o CSV, con vista previa antes de guardar.",
    tono: "hover:border-aurora-fuerte",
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
