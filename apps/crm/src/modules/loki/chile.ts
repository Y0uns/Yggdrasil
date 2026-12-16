/**
 * Catálogos y reglas para que los datos ficticios suenen a Chile: empresas, personas,
 * servicios B2B, teléfonos y RUT. Nada de esto es real: los RUT salen con dígito verificador
 * incorrecto a propósito, para que no puedan coincidir con ninguna empresa ni persona.
 */

export const RUBROS = [
  "Minería",
  "Retail",
  "Logística",
  "Construcción",
  "Alimentos",
  "Salud",
  "Educación",
  "Tecnología",
  "Agrícola",
  "Energía",
] as const;

export type Rubro = (typeof RUBROS)[number];

/** Cómo empieza el nombre de una empresa de cada rubro. */
export const PREFIJOS: Record<Rubro, string[]> = {
  Minería: ["Minera", "Servicios Mineros"],
  Retail: ["Comercial", "Distribuidora"],
  Logística: ["Transportes", "Logística"],
  Construcción: ["Constructora", "Ingeniería y Construcción"],
  Alimentos: ["Alimentos", "Procesadora"],
  Salud: ["Centro Médico", "Laboratorios"],
  Educación: ["Instituto", "Colegio"],
  Tecnología: ["Soluciones", "Sistemas"],
  Agrícola: ["Agrícola", "Frutícola"],
  Energía: ["Energía", "Generadora"],
};

/** Palabras genéricas de lugar o paisaje, sin marcas conocidas. */
export const SUFIJOS = [
  "Andes",
  "del Pacífico",
  "Valle Central",
  "Los Aromos",
  "del Maule",
  "Cerro Alto",
  "Puerto Sur",
  "Altos del Norte",
  "Santa Elena",
  "Los Lingues",
  "del Sur",
  "Cordillera",
  "Costa Verde",
  "Pampa Norte",
  "Los Cóndores",
  "Río Claro",
];

export const FORMAS_SOCIETARIAS = ["SpA", "Ltda.", "S.A.", "EIRL"];

export const CIUDADES = [
  "Santiago",
  "Valparaíso",
  "Concepción",
  "Antofagasta",
  "La Serena",
  "Temuco",
  "Puerto Montt",
  "Rancagua",
  "Iquique",
  "Talca",
  "Osorno",
];

export const NOMBRES_MASCULINOS = [
  "Matías",
  "Sebastián",
  "Felipe",
  "Cristián",
  "Rodrigo",
  "Pablo",
  "Francisco",
  "Andrés",
  "Claudio",
  "Mauricio",
  "Jorge",
  "Héctor",
  "Ignacio",
  "Nicolás",
  "Camilo",
];
export const NOMBRES_FEMENINOS = [
  "Camila",
  "Francisca",
  "Constanza",
  "Javiera",
  "Valentina",
  "Daniela",
  "Carolina",
  "Paola",
  "Macarena",
  "Fernanda",
  "Claudia",
  "Marcela",
  "Verónica",
  "Catalina",
  "Alejandra",
];
export const APELLIDOS = [
  "González",
  "Muñoz",
  "Rojas",
  "Díaz",
  "Pérez",
  "Soto",
  "Contreras",
  "Silva",
  "Martínez",
  "Sepúlveda",
  "Morales",
  "Rodríguez",
  "López",
  "Fuentes",
  "Hernández",
  "Torres",
  "Araya",
  "Flores",
  "Espinoza",
  "Valenzuela",
  "Castillo",
  "Tapia",
  "Reyes",
  "Gutiérrez",
  "Castro",
  "Pizarro",
  "Álvarez",
  "Vásquez",
  "Sánchez",
  "Fernández",
];

/** Cada cargo en su forma masculina y femenina, para que concuerde con el nombre. */
export const CARGOS = [
  { masculino: "Gerente General", femenino: "Gerente General" },
  { masculino: "Gerente de Operaciones", femenino: "Gerente de Operaciones" },
  { masculino: "Gerente Comercial", femenino: "Gerente Comercial" },
  { masculino: "Jefe de Compras", femenino: "Jefa de Compras" },
  { masculino: "Jefe de Proyectos", femenino: "Jefa de Proyectos" },
  { masculino: "Jefe de TI", femenino: "Jefa de TI" },
  {
    masculino: "Encargado de Abastecimiento",
    femenino: "Encargada de Abastecimiento",
  },
  { masculino: "Director de Finanzas", femenino: "Directora de Finanzas" },
  {
    masculino: "Subgerente de Operaciones",
    femenino: "Subgerente de Operaciones",
  },
];

/** Lo que vendemos: servicios B2B con un rango de monto en pesos, en múltiplos de 100.000. */
export const SERVICIOS = [
  { nombre: "Implementación ERP", min: 15_000_000, max: 60_000_000 },
  { nombre: "Implementación de CRM", min: 6_000_000, max: 35_000_000 },
  { nombre: "Licencias anuales de software", min: 2_000_000, max: 25_000_000 },
  {
    nombre: "Mantención preventiva de equipos",
    min: 1_000_000,
    max: 10_000_000,
  },
  { nombre: "Consultoría de procesos", min: 3_000_000, max: 30_000_000 },
  {
    nombre: "Capacitación para equipos de venta",
    min: 1_500_000,
    max: 12_000_000,
  },
  { nombre: "Soporte técnico mensual", min: 1_000_000, max: 6_000_000 },
  {
    nombre: "Auditoría de seguridad informática",
    min: 4_000_000,
    max: 20_000_000,
  },
  {
    nombre: "Desarrollo de portal para clientes",
    min: 10_000_000,
    max: 45_000_000,
  },
  {
    nombre: "Automatización de reportes gerenciales",
    min: 2_000_000,
    max: 15_000_000,
  },
];

export const NOTAS = [
  "Cliente referido por un contacto del rubro.",
  "Prefiere que lo contacten por correo.",
  "Compra por licitación interna; el ciclo es largo.",
  "Pide orden de compra antes de facturar.",
  "Evalúa renovar el contrato a fin de año.",
  "Decide el directorio; hay que llegar al gerente general.",
];

/** "Sepúlveda Muñoz" → "Sepulveda Munoz": para armar correos sin tildes ni eñes. */
export const sinTildes = (texto: string) =>
  texto.normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Dígito verificador de un RUT chileno (módulo 11). */
export function digitoVerificador(cuerpo: number): string {
  let suma = 0;
  let factor = 2;
  for (const digito of String(cuerpo).split("").reverse()) {
    suma += Number(digito) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const resto = 11 - (suma % 11);
  return resto === 11 ? "0" : resto === 10 ? "K" : String(resto);
}

export function formatearRut(cuerpo: number, dv: string): string {
  return `${String(cuerpo).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}-${dv}`;
}

export function esRutValido(rut: string): boolean {
  const limpio = rut.replace(/\./g, "").toUpperCase();
  const m = /^(\d{1,8})-([0-9K])$/.exec(limpio);
  return m !== null && digitoVerificador(Number(m[1])) === m[2];
}

/** RUT de empresa inventado, con el dígito verificador siempre equivocado. */
export function rutFicticio(azar: () => number): string {
  const cuerpo = 76_000_000 + Math.floor(azar() * 4_000_000);
  const correcto = digitoVerificador(cuerpo);
  const posibles = [..."0123456789K"].filter((d) => d !== correcto);
  const dv = posibles[Math.floor(azar() * posibles.length)];
  return formatearRut(cuerpo, dv);
}
