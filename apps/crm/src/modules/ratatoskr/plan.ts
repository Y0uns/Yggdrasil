import { z } from "zod";
import { CAMPOS, type ClaveCampo } from "./columnas";

export type Existentes = {
  cuentas: { id: string; nombre: string; rut: string | null }[];
  contactos: { cuentaId: string; nombre: string; correo: string | null }[];
};

export type EmpresaNueva = {
  /** Identificador provisional; los contactos de una empresa nueva lo usan como `cuentaId`. */
  clave: string;
  nombre: string;
  rut: string | null;
  rubro: string | null;
  ciudad: string | null;
  notas: string | null;
};

export type ContactoNuevo = {
  cuentaId: string;
  nombre: string;
  cargo: string | null;
  correo: string | null;
  telefono: string | null;
};

export type Plan = {
  empresasNuevas: EmpresaNueva[];
  contactosNuevos: ContactoNuevo[];
  errores: { fila: number; motivo: string }[];
  resumen: {
    empresasNuevas: number;
    empresasExistentes: number;
    contactosNuevos: number;
    contactosOmitidos: number;
    filasConError: number;
  };
};

const LIMITES: Record<ClaveCampo, number> = {
  empresa: 200,
  rut: 20,
  rubro: 200,
  ciudad: 200,
  notas: 2000,
  contacto: 200,
  cargo: 200,
  correo: 200,
  telefono: 50,
};

const sinAdornos = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
const claveRut = (rut: string | null) =>
  rut ? rut.toLowerCase().replace(/[.\s-]/g, "") : "";

type Datos = Record<ClaveCampo, string>;

/** Primer problema de la fila, o null si se puede importar. */
function problema(d: Datos): string | null {
  if (d.empresa === "") return "Falta el nombre de la empresa.";
  const hayContacto = d.cargo !== "" || d.correo !== "" || d.telefono !== "";
  if (d.contacto === "" && hayContacto)
    return "Hay datos de contacto pero falta su nombre.";
  if (d.correo !== "" && !z.email().safeParse(d.correo).success) {
    return "El correo no parece válido.";
  }
  for (const campo of CAMPOS) {
    if (d[campo.clave].length > LIMITES[campo.clave]) {
      const nombre =
        campo.clave === "empresa"
          ? "El nombre de la empresa"
          : `El campo ${campo.etiqueta}`;
      return `${nombre} supera los ${LIMITES[campo.clave]} caracteres.`;
    }
  }
  return null;
}

/** Decide qué se crearía y qué se omitiría, sin tocar la base de datos. */
export function armarPlan(
  filas: { numero: number; celdas: string[] }[],
  mapeo: (ClaveCampo | "")[],
  existentes: Existentes,
): Plan {
  const porRut = new Map<string, string>();
  const porNombre = new Map<string, { id: string; rut: string | null }[]>();
  for (const c of existentes.cuentas) {
    if (c.rut) porRut.set(claveRut(c.rut), c.id);
    const k = sinAdornos(c.nombre);
    porNombre.set(k, [...(porNombre.get(k) ?? []), { id: c.id, rut: c.rut }]);
  }

  // Para cada empresa (existente o creada por este archivo): los contactos ya conocidos.
  const conocidos = new Map<string, Set<string>>();
  const marcar = (cuentaId: string, correo: string | null, nombre: string) => {
    const set = conocidos.get(cuentaId) ?? new Set<string>();
    set.add(correo ? `c:${correo.toLowerCase()}` : `n:${sinAdornos(nombre)}`);
    conocidos.set(cuentaId, set);
  };
  for (const c of existentes.contactos) {
    marcar(c.cuentaId, c.correo, c.nombre);
    // Un contacto sin correo también se reconoce por nombre.
    marcar(c.cuentaId, null, c.nombre);
  }

  const idsExistentesUsados = new Set<string>();
  const nuevasPorRut = new Map<string, string>();
  const nuevasPorNombre = new Map<string, string>();
  const empresasNuevas: EmpresaNueva[] = [];
  const contactosNuevos: ContactoNuevo[] = [];
  const errores: Plan["errores"] = [];
  let contactosOmitidos = 0;

  for (const fila of filas) {
    const d = Object.fromEntries(CAMPOS.map((c) => [c.clave, ""])) as Datos;
    mapeo.forEach((campo, i) => {
      if (campo) d[campo] = fila.celdas[i] ?? "";
    });
    if (Object.values(d).every((v) => v === "")) continue;

    const motivo = problema(d);
    if (motivo) {
      errores.push({ fila: fila.numero, motivo });
      continue;
    }

    const rut = claveRut(d.rut);
    const nombre = sinAdornos(d.empresa);
    let cuentaId: string | undefined =
      (rut && porRut.get(rut)) ||
      porNombre.get(nombre)?.find((c) => c.rut === null || rut === "")?.id;

    if (cuentaId && existentes.cuentas.some((c) => c.id === cuentaId)) {
      idsExistentesUsados.add(cuentaId);
    } else {
      cuentaId = (rut && nuevasPorRut.get(rut)) || nuevasPorNombre.get(nombre);
      if (!cuentaId) {
        cuentaId = `nueva-${empresasNuevas.length}`;
        empresasNuevas.push({
          clave: cuentaId,
          nombre: d.empresa,
          rut: d.rut || null,
          rubro: d.rubro || null,
          ciudad: d.ciudad || null,
          notas: d.notas || null,
        });
        if (rut) nuevasPorRut.set(rut, cuentaId);
        nuevasPorNombre.set(nombre, cuentaId);
      }
    }

    if (d.contacto === "") continue;
    const claves = d.correo
      ? [`c:${d.correo.toLowerCase()}`]
      : [`n:${sinAdornos(d.contacto)}`];
    if (claves.some((k) => conocidos.get(cuentaId)?.has(k))) {
      contactosOmitidos++;
      continue;
    }
    marcar(cuentaId, d.correo || null, d.contacto);
    contactosNuevos.push({
      cuentaId,
      nombre: d.contacto,
      cargo: d.cargo || null,
      correo: d.correo || null,
      telefono: d.telefono || null,
    });
  }

  return {
    empresasNuevas,
    contactosNuevos,
    errores,
    resumen: {
      empresasNuevas: empresasNuevas.length,
      empresasExistentes: idsExistentesUsados.size,
      contactosNuevos: contactosNuevos.length,
      contactosOmitidos,
      filasConError: errores.length,
    },
  };
}
