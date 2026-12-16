export type ClaveCampo =
  | "empresa"
  | "rut"
  | "rubro"
  | "ciudad"
  | "notas"
  | "contacto"
  | "cargo"
  | "correo"
  | "telefono";

export const CAMPOS: {
  clave: ClaveCampo;
  etiqueta: string;
  grupo: "Empresa" | "Contacto";
  sinonimos: string[];
}[] = [
  {
    clave: "empresa",
    etiqueta: "Nombre de la empresa",
    grupo: "Empresa",
    sinonimos: [
      "empresa",
      "razonsocial",
      "nombreempresa",
      "cliente",
      "nombrecliente",
      "cuenta",
      "organizacion",
    ],
  },
  {
    clave: "rut",
    etiqueta: "RUT",
    grupo: "Empresa",
    sinonimos: ["rut", "rutempresa", "rutcliente"],
  },
  {
    clave: "rubro",
    etiqueta: "Rubro",
    grupo: "Empresa",
    sinonimos: ["rubro", "giro", "industria", "sector"],
  },
  {
    clave: "ciudad",
    etiqueta: "Ciudad",
    grupo: "Empresa",
    sinonimos: ["ciudad", "comuna", "localidad"],
  },
  {
    clave: "notas",
    etiqueta: "Notas",
    grupo: "Empresa",
    sinonimos: ["notas", "nota", "observaciones", "comentarios"],
  },
  {
    clave: "contacto",
    etiqueta: "Nombre del contacto",
    grupo: "Contacto",
    sinonimos: [
      "contacto",
      "nombre",
      "nombrecontacto",
      "persona",
      "nombrecompleto",
    ],
  },
  {
    clave: "cargo",
    etiqueta: "Cargo",
    grupo: "Contacto",
    sinonimos: ["cargo", "puesto"],
  },
  {
    clave: "correo",
    etiqueta: "Correo",
    grupo: "Contacto",
    sinonimos: [
      "correo",
      "email",
      "mail",
      "correoelectronico",
      "emailcontacto",
    ],
  },
  {
    clave: "telefono",
    etiqueta: "Teléfono",
    grupo: "Contacto",
    sinonimos: ["telefono", "fono", "celular", "movil", "telefonocontacto"],
  },
];

/** "Razón Social" → "razonsocial": sin tildes, mayúsculas ni signos. */
const compactar = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");

/** Sugiere un campo para cada columna; cada campo se usa una sola vez. */
export function proponerMapeo(encabezados: string[]): (ClaveCampo | "")[] {
  const usados = new Set<ClaveCampo>();
  return encabezados.map((encabezado) => {
    const clave = compactar(encabezado);
    const campo = CAMPOS.find(
      (c) => !usados.has(c.clave) && c.sinonimos.includes(clave),
    );
    if (!campo) return "";
    usados.add(campo.clave);
    return campo.clave;
  });
}

/** Devuelve el motivo si el mapeo no sirve, o null si está bien. */
export function validarMapeo(mapeo: string[]): string | null {
  const elegidos = mapeo.filter((m) => m !== "");
  if (elegidos.some((m) => !CAMPOS.some((c) => c.clave === m))) {
    return "Hay un campo que no existe.";
  }
  if (new Set(elegidos).size !== elegidos.length) {
    return "Cada campo se puede usar en una sola columna.";
  }
  if (!elegidos.includes("empresa")) {
    return "Elige qué columna trae el nombre de la empresa.";
  }
  return null;
}
