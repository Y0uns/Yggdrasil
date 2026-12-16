/**
 * Las secciones del CRM, descritas una sola vez. El menú, la portada y la Guía leen de aquí:
 * al agregar una sección basta con sumarla a esta lista.
 */
export type Seccion = {
  href: string;
  /** Nombre que lee la persona: dice lo que hace la sección. */
  titulo: string;
  /** Personaje nórdico de la sección; va en segundo plano. */
  personaje: string;
  /** Frase corta del mito, sin repetir el nombre del personaje. */
  epigrafe: string;
  /** Qué hace, en una o dos frases. */
  descripcion: string;
  /** Quién es el personaje y por qué le corresponde esta función. */
  mito: string;
  /** Cuándo conviene entrar. */
  cuando: string;
  tono: string;
};

export const SECCIONES: Seccion[] = [
  {
    href: "/negocios",
    titulo: "Negocios",
    personaje: "Verðandi",
    epigrafe: "Lo que es",
    descripcion:
      "Lo que se está tejiendo ahora: lleva cada oportunidad de etapa en etapa hasta ganarla.",
    mito: "Verðandi es la norna del presente: teje lo que está ocurriendo hoy, igual que tus negocios abiertos.",
    cuando:
      "Cuando quieras ver en qué etapa está cada oportunidad, moverla, cerrarla como ganada o perdida, o crear una cotización.",
    tono: "hover:border-violeta",
  },
  {
    href: "/cuentas",
    titulo: "Clientes",
    personaje: "Urðr",
    epigrafe: "Lo que fue",
    descripcion:
      "La memoria de cada cliente: quién es, qué se habló y qué se vendió.",
    mito: "Urðr es la norna del pasado: guarda lo que ya sucedió, como la historia de cada cliente.",
    cuando:
      "Antes de llamar o visitar a un cliente, para recordar sus contactos, lo conversado y lo comprado.",
    tono: "hover:border-aurora",
  },
  {
    href: "/huginn",
    titulo: "Anotar",
    personaje: "Huginn",
    epigrafe: "Lo que pasó, antes de que se olvide",
    descripcion:
      "Anota una llamada o reunión en segundos, desde el celular, con la fecha del próximo paso.",
    mito: "Huginn es uno de los cuervos de Odín: vuela por el mundo y regresa con lo que vio, como tú al volver de una reunión.",
    cuando:
      "Justo después de hablar con un cliente, sobre todo desde el celular. Se puede instalar como aplicación en Android.",
    tono: "hover:border-violeta-claro",
  },
  {
    href: "/gjallarhorn",
    titulo: "Avisos",
    personaje: "Gjallarhorn",
    epigrafe: "Lo que no puede esperar",
    descripcion:
      "Los avisos del día: seguimientos vencidos, cierres atrasados, cuentas sin contacto y negocios estancados.",
    mito: "Gjallarhorn es el cuerno que da la alarma: suena cuando algo no puede esperar.",
    cuando:
      "Al empezar el día. El número junto a «Avisos» en el menú cuenta cuántos avisos tienes pendientes.",
    tono: "hover:border-brasa",
  },
  {
    href: "/skuld",
    titulo: "Pronóstico",
    personaje: "Skuld",
    epigrafe: "Lo que será",
    descripcion:
      "Cuánto esperas vender en el período que elijas, según la probabilidad de cada negocio, frente a tu meta.",
    mito: "Skuld es la norna del futuro: ve lo que vendrá, como el pronóstico de tus ventas.",
    cuando:
      "Para saber si llegas a la meta del período y cuánto falta. Tú defines la meta y sus fechas.",
    tono: "hover:border-violeta",
  },
  {
    href: "/odin",
    titulo: "Indicadores",
    personaje: "Odín",
    epigrafe: "Todo lo ve",
    descripcion:
      "Cómo van tus ventas: conversión, ciclo de venta y ticket promedio, en el período que elijas.",
    mito: "Odín vigila los nueve mundos desde su trono: aquí ves tus ventas de un vistazo.",
    cuando:
      "Para medir cómo va el negocio y compararlo con el período anterior. Eliges qué indicadores mostrar.",
    tono: "hover:border-aurora-fuerte",
  },
  {
    href: "/bragi",
    titulo: "Cotizaciones",
    personaje: "Bragi",
    epigrafe: "La palabra que cierra el trato",
    descripcion:
      "Cotizaciones en PDF con detalle e IVA, listas para enviar al cliente.",
    mito: "Bragi es el dios de la palabra y la poesía: pone en palabras la propuesta que le haces al cliente.",
    cuando:
      "Cuando un cliente pida precio. Parte desde el negocio; los datos de tu empresa y tu logo se cargan una sola vez.",
    tono: "hover:border-violeta-claro",
  },
  {
    href: "/ratatoskr",
    titulo: "Importar",
    personaje: "Ratatoskr",
    epigrafe: "Lleva los datos de un mundo a otro",
    descripcion:
      "Importa tus clientes desde Excel o CSV, con vista previa antes de guardar.",
    mito: "Ratatoskr es la ardilla que corre por Yggdrasil llevando mensajes: aquí lleva tus datos del Excel al CRM.",
    cuando:
      "Para cargar tu cartera de una vez desde un Excel. Las empresas y contactos que ya existen no se duplican ni se modifican.",
    tono: "hover:border-aurora-fuerte",
  },
];

/** Título y línea del mito de una sección, listos para el encabezado de su página. */
export function encabezadoDe(href: string) {
  const s = SECCIONES.find((x) => x.href === href);
  if (!s) throw new Error(`Sección desconocida: ${href}`);
  return { titulo: s.titulo, epigrafe: `${s.personaje} · ${s.epigrafe}` };
}
