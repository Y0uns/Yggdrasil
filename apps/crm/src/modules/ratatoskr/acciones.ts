"use server";

import { revalidatePath } from "next/cache";
import { obtenerDb } from "@/db/client";
import { esDemo } from "@/modules/heimdall/entorno";
import { requerirUsuario } from "@/modules/heimdall/servidor";
import { asegurarUsuario } from "@/modules/heimdall/usuarios";
import { ErrorArchivo, leerTabla, type Tabla } from "./archivo";
import { proponerMapeo, validarMapeo, type ClaveCampo } from "./columnas";
import { cargarExistentes, importarPlan } from "./operaciones";
import { armarPlan, type Plan } from "./plan";

type Fallo = { ok: false; error: string };

export type RespuestaLectura =
  | Fallo
  | {
      ok: true;
      encabezados: string[];
      mapeo: (ClaveCampo | "")[];
      /** Las primeras filas, para reconocer cada columna. */
      muestra: string[][];
      totalFilas: number;
    };

export type RespuestaVistaPrevia =
  Fallo | { ok: true; resumen: Plan["resumen"]; errores: Plan["errores"] };

export type RespuestaImportacion =
  Fallo | { ok: true; empresas: number; contactos: number };

async function tablaDe(datos: FormData): Promise<Tabla | Fallo> {
  if (esDemo()) {
    return { ok: false, error: "En la demo no se pueden subir archivos." };
  }
  const archivo = datos.get("archivo");
  if (!(archivo instanceof File) || archivo.size === 0) {
    return { ok: false, error: "Elige un archivo para importar." };
  }
  try {
    return await leerTabla(
      archivo.name,
      new Uint8Array(await archivo.arrayBuffer()),
    );
  } catch (e) {
    if (e instanceof ErrorArchivo) return { ok: false, error: e.message };
    throw e;
  }
}

function mapeoDe(
  datos: FormData,
  columnas: number,
): (ClaveCampo | "")[] | Fallo {
  let mapeo: unknown;
  try {
    mapeo = JSON.parse(String(datos.get("mapeo") ?? ""));
  } catch {
    mapeo = null;
  }
  if (
    !Array.isArray(mapeo) ||
    mapeo.length !== columnas ||
    mapeo.some((m) => typeof m !== "string")
  ) {
    return { ok: false, error: "No pude leer la elección de columnas." };
  }
  const problema = validarMapeo(mapeo);
  return problema
    ? { ok: false, error: problema }
    : (mapeo as (ClaveCampo | "")[]);
}

export async function leerArchivo(datos: FormData): Promise<RespuestaLectura> {
  await requerirUsuario();
  const tabla = await tablaDe(datos);
  if ("ok" in tabla) return tabla;
  return {
    ok: true,
    encabezados: tabla.encabezados,
    mapeo: proponerMapeo(tabla.encabezados),
    muestra: tabla.filas.slice(0, 3).map((f) => f.celdas),
    totalFilas: tabla.filas.length,
  };
}

async function planDe(datos: FormData): Promise<Plan | Fallo> {
  const tabla = await tablaDe(datos);
  if ("ok" in tabla) return tabla;
  const mapeo = mapeoDe(datos, tabla.encabezados.length);
  if ("ok" in mapeo) return mapeo;
  return armarPlan(tabla.filas, mapeo, await cargarExistentes(obtenerDb()));
}

export async function previsualizar(
  datos: FormData,
): Promise<RespuestaVistaPrevia> {
  await requerirUsuario();
  const plan = await planDe(datos);
  if ("ok" in plan) return plan;
  return {
    ok: true,
    resumen: plan.resumen,
    errores: plan.errores.slice(0, 50),
  };
}

/** Vuelve a leer y a armar el plan: lo que se guarda es lo que hay ahora, no lo que se vio antes. */
export async function importar(datos: FormData): Promise<RespuestaImportacion> {
  const usuario = await requerirUsuario();
  const plan = await planDe(datos);
  if ("ok" in plan) return plan;
  const db = obtenerDb();
  await asegurarUsuario(db, usuario);
  const hecho = await importarPlan(db, plan, usuario.id);
  revalidatePath("/cuentas");
  revalidatePath("/");
  return { ok: true, ...hecho };
}
