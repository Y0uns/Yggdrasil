import { Faker, base, en, es } from "@faker-js/faker";
import type {
  actividades,
  contactos,
  cuentas,
  oportunidades,
} from "../../db/schema";

export type EtapaRef = { id: string; orden: number; probabilidad: number };

export type DatosLoki = {
  cuentas: (typeof cuentas.$inferInsert)[];
  contactos: (typeof contactos.$inferInsert)[];
  oportunidades: (typeof oportunidades.$inferInsert)[];
  actividades: (typeof actividades.$inferInsert)[];
};

export type OpcionesLoki = {
  semilla: number;
  cantidadCuentas: number;
  duenoId: string;
  etapas: EtapaRef[];
  /** "Hoy" para calcular fechas; se pasa para que el resultado sea repetible. */
  ahora: Date;
};

const RUBROS = [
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
];
const CIUDADES = [
  "Santiago",
  "Valparaíso",
  "Concepción",
  "Antofagasta",
  "La Serena",
  "Temuco",
  "Puerto Montt",
  "Rancagua",
];
const CARGOS = [
  "Gerente General",
  "Gerente de Operaciones",
  "Jefe de Compras",
  "Encargada de Abastecimiento",
  "Director de Finanzas",
  "Jefe de Proyectos",
];
const MOTIVOS_PERDIDA = [
  "Precio",
  "Eligió a la competencia",
  "Se postergó el proyecto",
  "Sin presupuesto",
  "Dejó de responder",
];
const DESCRIPCIONES = {
  llamada: ["Llamada de seguimiento", "Llamada para agendar reunión"],
  reunion: ["Reunión de levantamiento", "Presentación de la propuesta"],
  correo: ["Envío de información", "Respuesta a consultas del cliente"],
  nota: ["Nota interna sobre el cliente", "Cambió el encargado de compras"],
  tarea: ["Preparar cotización", "Revisar condiciones de pago"],
} as const;
const TIPOS = Object.keys(DESCRIPCIONES) as (keyof typeof DESCRIPCIONES)[];

const DIA_MS = 24 * 60 * 60 * 1000;
const fecha = (d: Date) => d.toISOString().slice(0, 10);

/** Inventa cuentas, contactos, oportunidades y actividades. No toca la base de datos. */
export function generarDatos(o: OpcionesLoki): DatosLoki {
  const f = new Faker({ locale: [es, en, base] });
  f.seed(o.semilla);
  const desde = (dias: number) => new Date(o.ahora.getTime() + dias * DIA_MS);
  const etapasOrdenadas = [...o.etapas].sort((a, b) => a.orden - b.orden);

  const datos: DatosLoki = {
    cuentas: [],
    contactos: [],
    oportunidades: [],
    actividades: [],
  };

  for (let i = 0; i < o.cantidadCuentas; i++) {
    const cuentaId = f.string.uuid();
    datos.cuentas.push({
      id: cuentaId,
      nombre: f.company.name(),
      rubro: f.helpers.arrayElement(RUBROS),
      ciudad: f.helpers.arrayElement(CIUDADES),
      notas: f.helpers.maybe(() => f.lorem.sentence(), { probability: 0.4 }),
      ficticio: true,
      duenoId: o.duenoId,
      creadoEn: desde(-f.number.int({ min: 30, max: 400 })),
    });

    const idsContactos: string[] = [];
    for (let c = f.number.int({ min: 1, max: 3 }); c > 0; c--) {
      const nombre = f.person.firstName();
      const apellido = f.person.lastName();
      const id = f.string.uuid();
      idsContactos.push(id);
      datos.contactos.push({
        id,
        cuentaId,
        nombre: `${nombre} ${apellido}`,
        cargo: f.helpers.arrayElement(CARGOS),
        correo: f.internet
          .email({
            firstName: nombre,
            lastName: apellido,
            provider: "example.com",
          })
          .toLowerCase(),
        telefono: f.phone.number(),
      });
    }

    const idsOportunidades: string[] = [];
    for (let p = f.number.int({ min: 0, max: 3 }); p > 0; p--) {
      const id = f.string.uuid();
      idsOportunidades.push(id);
      const etapa = f.helpers.arrayElement(etapasOrdenadas);
      const diasDesdeCreacion = f.number.int({ min: 5, max: 200 });
      const suerte = f.number.float();
      const estado =
        suerte < 0.7 ? "abierta" : suerte < 0.85 ? "ganada" : "perdida";
      datos.oportunidades.push({
        id,
        cuentaId,
        contactoId: f.helpers.arrayElement(idsContactos),
        titulo: `${f.commerce.productName()} para ${datos.cuentas[i].nombre}`,
        monto: f.number.int({ min: 5, max: 400 }) * 100_000,
        etapaId: etapa.id,
        probabilidad:
          estado === "ganada"
            ? 100
            : estado === "perdida"
              ? 0
              : etapa.probabilidad,
        fechaCierreEstimada: fecha(desde(f.number.int({ min: -60, max: 90 }))),
        estado,
        motivoPerdida:
          estado === "perdida" ? f.helpers.arrayElement(MOTIVOS_PERDIDA) : null,
        duenoId: o.duenoId,
        creadoEn: desde(-diasDesdeCreacion),
        // Se cierra en algún momento entre su creación y hoy.
        cerradaEn:
          estado === "abierta"
            ? null
            : desde(-f.number.int({ min: 0, max: diasDesdeCreacion })),
      });
    }

    for (let a = f.number.int({ min: 2, max: 8 }); a > 0; a--) {
      const tipo = f.helpers.arrayElement(TIPOS);
      datos.actividades.push({
        id: f.string.uuid(),
        tipo,
        fecha: desde(-f.number.int({ min: 0, max: 120 })),
        descripcion: f.helpers.arrayElement(DESCRIPCIONES[tipo]),
        cuentaId,
        contactoId: f.helpers.maybe(
          () => f.helpers.arrayElement(idsContactos),
          {
            probability: 0.7,
          },
        ),
        oportunidadId:
          idsOportunidades.length > 0
            ? f.helpers.maybe(() => f.helpers.arrayElement(idsOportunidades), {
                probability: 0.5,
              })
            : undefined,
        fechaSeguimiento: f.helpers.maybe(
          () => fecha(desde(f.number.int({ min: -10, max: 30 }))),
          { probability: 0.3 },
        ),
      });
    }
  }
  return datos;
}
