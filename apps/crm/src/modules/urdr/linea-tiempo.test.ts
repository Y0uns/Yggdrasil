import { describe, expect, test } from "vitest";
import {
  construirLineaTiempo,
  type ActividadLinea,
  type OportunidadLinea,
} from "./linea-tiempo";

const actividad = (
  id: string,
  fecha: string,
  extra: Partial<ActividadLinea> = {},
): ActividadLinea => ({
  id,
  tipo: "nota",
  fecha: new Date(fecha),
  descripcion: "x",
  contactoNombre: null,
  oportunidadTitulo: null,
  fechaSeguimiento: null,
  ...extra,
});

const oportunidad = (
  id: string,
  extra: Partial<OportunidadLinea> = {},
): OportunidadLinea => ({
  id,
  titulo: "Venta",
  monto: 1_000_000,
  estado: "abierta",
  cerradaEn: null,
  motivoPerdida: null,
  ...extra,
});

describe("construirLineaTiempo", () => {
  test("mezcla actividades y ventas cerradas, de la más reciente a la más antigua", () => {
    const eventos = construirLineaTiempo(
      [
        actividad("a1", "2026-12-01T12:00:00Z"),
        actividad("a2", "2026-12-10T12:00:00Z"),
      ],
      [
        oportunidad("o1", {
          estado: "ganada",
          cerradaEn: new Date("2026-12-05T12:00:00Z"),
        }),
      ],
    );
    expect(eventos.map((e) => e.id)).toEqual(["a2", "o1", "a1"]);
    expect(eventos[1]).toMatchObject({
      tipo: "venta",
      resultado: "ganada",
      monto: 1_000_000,
    });
  });

  test("las oportunidades abiertas no aparecen", () => {
    expect(construirLineaTiempo([], [oportunidad("o1")])).toEqual([]);
  });

  test("una venta perdida lleva su motivo", () => {
    const [evento] = construirLineaTiempo(
      [],
      [
        oportunidad("o1", {
          estado: "perdida",
          cerradaEn: new Date("2026-12-05T12:00:00Z"),
          motivoPerdida: "Precio",
        }),
      ],
    );
    expect(evento).toMatchObject({
      tipo: "venta",
      resultado: "perdida",
      motivoPerdida: "Precio",
    });
  });

  test("con la misma fecha, la venta va antes que la actividad", () => {
    const fecha = "2026-12-05T12:00:00Z";
    const eventos = construirLineaTiempo(
      [actividad("a1", fecha)],
      [oportunidad("o1", { estado: "ganada", cerradaEn: new Date(fecha) })],
    );
    expect(eventos.map((e) => e.id)).toEqual(["o1", "a1"]);
  });

  test("sin nada devuelve una lista vacía", () => {
    expect(construirLineaTiempo([], [])).toEqual([]);
  });
});
