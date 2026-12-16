import { z } from "zod";
import {
  idOpcional,
  leerFecha,
  leerMonto,
  texto,
  type Resultado,
} from "@/lib/formularios";

const LOGO_MAXIMO = 500 * 1024;

export type DatosEmpresa = {
  nombre: string;
  rut: string | null;
  direccion: string | null;
  telefono: string | null;
  correo: string | null;
  logo:
    | { accion: "conservar" }
    | { accion: "quitar" }
    | { accion: "subir"; base64: string; tipo: "image/png" | "image/jpeg" };
};

const empieza = (bytes: Uint8Array, firma: number[]) =>
  firma.every((b, i) => bytes[i] === b);

/** Reconoce el formato por los primeros bytes, no por el nombre del archivo. */
function tipoDeImagen(bytes: Uint8Array): "image/png" | "image/jpeg" | null {
  if (empieza(bytes, [0x89, 0x50, 0x4e, 0x47])) return "image/png";
  if (empieza(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  return null;
}

const opcional = (
  datos: FormData,
  campo: string,
  maximo: number,
  errores: Record<string, string>,
) => {
  const valor = texto(datos, campo);
  if (valor.length > maximo) errores[campo] = `Máximo ${maximo} caracteres.`;
  return valor === "" ? null : valor;
};

export async function validarEmpresa(
  datos: FormData,
): Promise<Resultado<DatosEmpresa>> {
  const errores: Record<string, string> = {};

  const nombre = texto(datos, "nombre");
  if (nombre === "") errores.nombre = "Escribe el nombre de tu empresa.";
  else if (nombre.length > 200) errores.nombre = "Máximo 200 caracteres.";

  const rut = opcional(datos, "rut", 20, errores);
  const direccion = opcional(datos, "direccion", 300, errores);
  const telefono = opcional(datos, "telefono", 50, errores);
  const correo = opcional(datos, "correo", 200, errores);
  if (correo && !z.email().safeParse(correo).success) {
    errores.correo = "Ese correo no parece válido.";
  }

  let logo: DatosEmpresa["logo"] = { accion: "conservar" };
  const archivo = datos.get("logo");
  if (archivo instanceof File && archivo.size > 0) {
    const bytes = new Uint8Array(await archivo.arrayBuffer());
    const tipo = tipoDeImagen(bytes);
    if (archivo.size > LOGO_MAXIMO)
      errores.logo = "El logo pesa más de 500 KB.";
    else if (!tipo) errores.logo = "El logo debe ser una imagen PNG o JPG.";
    else
      logo = {
        accion: "subir",
        base64: Buffer.from(bytes).toString("base64"),
        tipo,
      };
  } else if (datos.get("quitarLogo")) {
    logo = { accion: "quitar" };
  }

  if (Object.keys(errores).length > 0) return { ok: false, errores };
  return {
    ok: true,
    datos: { nombre, rut, direccion, telefono, correo, logo },
  };
}

export type LineaValidada = {
  descripcion: string;
  cantidad: number;
  precioUnitario: number;
};

export type DatosCotizacion = {
  titulo: string;
  fecha: string;
  validezDias: number;
  condiciones: string | null;
  notas: string | null;
  contactoId: string | null;
  lineas: LineaValidada[];
};

export function validarCotizacion(datos: FormData): Resultado<DatosCotizacion> {
  const errores: Record<string, string> = {};

  const titulo = texto(datos, "titulo");
  if (titulo === "") errores.titulo = "Escribe un título para la cotización.";
  else if (titulo.length > 200) errores.titulo = "Máximo 200 caracteres.";

  const fecha = texto(datos, "fecha");
  if (!leerFecha(fecha)) errores.fecha = "Elige una fecha válida.";

  const textoValidez = texto(datos, "validezDias");
  const validezDias = /^\d+$/.test(textoValidez) ? Number(textoValidez) : NaN;
  if (!(validezDias >= 1 && validezDias <= 365)) {
    errores.validezDias = "La validez es de 1 a 365 días.";
  }

  const condiciones = opcional(datos, "condiciones", 2000, errores);
  const notas = opcional(datos, "notas", 2000, errores);

  const contacto = texto(datos, "contactoId");
  const contactoId = idOpcional.safeParse(contacto);
  if (!contactoId.success) errores.contactoId = "Elección no válida.";

  const descripciones = datos
    .getAll("descripcion")
    .map((v) => String(v).trim());
  const cantidades = datos.getAll("cantidad").map((v) => String(v).trim());
  const precios = datos.getAll("precio").map((v) => String(v).trim());

  const lineas: LineaValidada[] = [];
  descripciones.forEach((descripcion, i) => {
    const cantidad = cantidades[i] ?? "";
    const precio = precios[i] ?? "";
    // Una línea sin nada escrito es solo un renglón libre del formulario.
    if (descripcion === "" && cantidad === "" && precio === "") return;

    let ok = true;
    if (descripcion === "") {
      errores[`linea-${i}-descripcion`] = "Describe el producto o servicio.";
      ok = false;
    } else if (descripcion.length > 500) {
      errores[`linea-${i}-descripcion`] = "Máximo 500 caracteres.";
      ok = false;
    }
    const cant = /^\d+$/.test(cantidad) ? Number(cantidad) : NaN;
    if (!(cant >= 1 && cant <= 100_000)) {
      errores[`linea-${i}-cantidad`] = "La cantidad es un entero desde 1.";
      ok = false;
    }
    const monto = precio === "" ? null : leerMonto(precio);
    if (monto === null) {
      errores[`linea-${i}-precio`] =
        precio === ""
          ? "Escribe el precio unitario."
          : "El precio es un número entero de pesos, sin decimales.";
      ok = false;
    }
    if (ok)
      lineas.push({ descripcion, cantidad: cant, precioUnitario: monto! });
  });

  if (
    lineas.length === 0 &&
    !Object.keys(errores).some((k) => k.startsWith("linea-"))
  ) {
    errores.lineas = "Agrega al menos una línea.";
  }

  if (Object.keys(errores).length > 0) return { ok: false, errores };
  return {
    ok: true,
    datos: {
      titulo,
      fecha,
      validezDias,
      condiciones,
      notas,
      contactoId: contactoId.success ? contactoId.data : null,
      lineas,
    },
  };
}
