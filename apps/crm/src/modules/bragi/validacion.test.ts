import { describe, expect, test } from "vitest";
import { validarCotizacion, validarEmpresa } from "./validacion";

const form = (campos: [string, string | File][]) => {
  const datos = new FormData();
  for (const [k, v] of campos) datos.append(k, v);
  return datos;
};

const PNG = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2,
]);
const JPG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const archivo = (bytes: Uint8Array, nombre = "logo.png") =>
  new File([bytes as BlobPart], nombre);

describe("validarEmpresa", () => {
  const base: [string, string][] = [
    ["nombre", "Comercial Demo SpA"],
    ["rut", "76.123.456-7"],
    ["direccion", "Av. Ejemplo 123, Santiago"],
    ["telefono", "+56 2 2345 6789"],
    ["correo", "ventas@example.com"],
  ];

  test("acepta los datos y deja el logo sin cambios si no se sube", async () => {
    expect(await validarEmpresa(form(base))).toEqual({
      ok: true,
      datos: {
        nombre: "Comercial Demo SpA",
        rut: "76.123.456-7",
        direccion: "Av. Ejemplo 123, Santiago",
        telefono: "+56 2 2345 6789",
        correo: "ventas@example.com",
        logo: { accion: "conservar" },
      },
    });
  });

  test("solo el nombre es obligatorio", async () => {
    expect(await validarEmpresa(form([["nombre", "X"]]))).toMatchObject({
      ok: true,
      datos: { rut: null, direccion: null, telefono: null, correo: null },
    });
    expect(await validarEmpresa(form([["nombre", " "]]))).toMatchObject({
      ok: false,
      errores: { nombre: "Escribe el nombre de tu empresa." },
    });
  });

  test("valida el correo", async () => {
    expect(
      await validarEmpresa(
        form([
          ["nombre", "X"],
          ["correo", "no-es-correo"],
        ]),
      ),
    ).toMatchObject({
      ok: false,
      errores: { correo: "Ese correo no parece válido." },
    });
  });

  test("acepta un logo PNG o JPG y lo guarda en base64", async () => {
    const png = await validarEmpresa(form([...base, ["logo", archivo(PNG)]]));
    expect(png).toMatchObject({
      ok: true,
      datos: { logo: { accion: "subir", tipo: "image/png" } },
    });
    const jpg = await validarEmpresa(
      form([...base, ["logo", archivo(JPG, "a.jpg")]]),
    );
    expect(jpg).toMatchObject({
      ok: true,
      datos: { logo: { accion: "subir", tipo: "image/jpeg" } },
    });
    if (png.ok && png.datos.logo.accion === "subir") {
      expect(Buffer.from(png.datos.logo.base64, "base64")).toEqual(
        Buffer.from(PNG),
      );
    }
  });

  test("rechaza lo que no es PNG ni JPG aunque el nombre lo diga", async () => {
    const falso = archivo(Uint8Array.from([1, 2, 3, 4, 5]), "logo.png");
    expect(
      await validarEmpresa(form([...base, ["logo", falso]])),
    ).toMatchObject({
      ok: false,
      errores: { logo: "El logo debe ser una imagen PNG o JPG." },
    });
  });

  test("rechaza logos de más de 500 KB", async () => {
    const grande = new Uint8Array(500 * 1024 + 1);
    grande.set(PNG);
    expect(
      await validarEmpresa(form([...base, ["logo", archivo(grande)]])),
    ).toMatchObject({
      ok: false,
      errores: { logo: "El logo pesa más de 500 KB." },
    });
  });

  test("permite quitar el logo", async () => {
    expect(
      await validarEmpresa(form([...base, ["quitarLogo", "on"]])),
    ).toMatchObject({
      ok: true,
      datos: { logo: { accion: "quitar" } },
    });
  });
});

describe("validarCotizacion", () => {
  const base: [string, string][] = [
    ["titulo", "Suministro de equipos"],
    ["fecha", "2026-12-16"],
    ["validezDias", "15"],
    ["condiciones", "50 % al aprobar, 50 % contra entrega"],
    ["notas", ""],
    ["contactoId", ""],
    ["descripcion", "Equipo A"],
    ["cantidad", "2"],
    ["precio", "1.500.000"],
    ["descripcion", "Instalación"],
    ["cantidad", "1"],
    ["precio", "300000"],
  ];

  test("acepta una cotización con sus líneas", () => {
    expect(validarCotizacion(form(base))).toEqual({
      ok: true,
      datos: {
        titulo: "Suministro de equipos",
        fecha: "2026-12-16",
        validezDias: 15,
        condiciones: "50 % al aprobar, 50 % contra entrega",
        notas: null,
        contactoId: null,
        lineas: [
          { descripcion: "Equipo A", cantidad: 2, precioUnitario: 1_500_000 },
          { descripcion: "Instalación", cantidad: 1, precioUnitario: 300_000 },
        ],
      },
    });
  });

  test("ignora las líneas completamente vacías", () => {
    const r = validarCotizacion(
      form([...base, ["descripcion", ""], ["cantidad", ""], ["precio", ""]]),
    );
    expect(r).toMatchObject({ ok: true });
    if (r.ok) expect(r.datos.lineas).toHaveLength(2);
  });

  test("exige al menos una línea", () => {
    const sinLineas = base.filter(
      ([k]) => !["descripcion", "cantidad", "precio"].includes(k),
    );
    expect(validarCotizacion(form(sinLineas))).toMatchObject({
      ok: false,
      errores: { lineas: "Agrega al menos una línea." },
    });
  });

  test("señala el error en la línea que corresponde", () => {
    const r = validarCotizacion(
      form([
        ["titulo", "T"],
        ["fecha", "2026-12-16"],
        ["validezDias", "15"],
        ["descripcion", "Bien"],
        ["cantidad", "1"],
        ["precio", "100"],
        ["descripcion", ""],
        ["cantidad", "0"],
        ["precio", "12,5"],
      ]),
    );
    expect(r).toEqual({
      ok: false,
      errores: {
        "linea-1-descripcion": "Describe el producto o servicio.",
        "linea-1-cantidad": "La cantidad es un entero desde 1.",
        "linea-1-precio":
          "El precio es un número entero de pesos, sin decimales.",
      },
    });
  });

  test("valida título, fecha y validez", () => {
    const r = validarCotizacion(
      form([
        ["titulo", ""],
        ["fecha", "2026-02-30"],
        ["validezDias", "0"],
        ["descripcion", "x"],
        ["cantidad", "1"],
        ["precio", "1"],
      ]),
    );
    expect(r).toEqual({
      ok: false,
      errores: {
        titulo: "Escribe un título para la cotización.",
        fecha: "Elige una fecha válida.",
        validezDias: "La validez es de 1 a 365 días.",
      },
    });
  });

  test("permite precio cero (línea de cortesía)", () => {
    expect(
      validarCotizacion(
        form([
          ["titulo", "T"],
          ["fecha", "2026-12-16"],
          ["validezDias", "15"],
          ["descripcion", "Capacitación"],
          ["cantidad", "1"],
          ["precio", "0"],
        ]),
      ),
    ).toMatchObject({ ok: true });
  });
});
