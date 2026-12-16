import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { authUsers } from "drizzle-orm/supabase";

// Todas las tablas llevan RLS sin políticas: la app entra por la conexión
// directa del servidor y la API pública de Supabase no puede leer nada.

const id = () => uuid("id").primaryKey().defaultRandom();
const momento = (nombre: string) => timestamp(nombre, { withTimezone: true });
const creadoEn = () => momento("creado_en").notNull().defaultNow();

export const estadoOportunidad = pgEnum("estado_oportunidad", [
  "abierta",
  "ganada",
  "perdida",
]);

export const tipoActividad = pgEnum("tipo_actividad", [
  "llamada",
  "reunion",
  "correo",
  "nota",
  "tarea",
]);

export const usuarios = pgTable(
  "usuarios",
  {
    id: uuid("id").primaryKey(),
    nombre: text("nombre").notNull(),
    correo: text("correo").notNull(),
    creadoEn: creadoEn(),
  },
  (t) => [
    foreignKey({
      name: "usuarios_auth_fk",
      columns: [t.id],
      foreignColumns: [authUsers.id],
    }).onDelete("cascade"),
  ],
).enableRLS();

export const etapas = pgTable(
  "etapas",
  {
    id: id(),
    nombre: text("nombre").notNull().unique(),
    orden: integer("orden").notNull().unique(),
    probabilidad: integer("probabilidad").notNull(),
  },
  (t) => [
    check("etapas_probabilidad", sql`${t.probabilidad} between 0 and 100`),
  ],
).enableRLS();

export const cuentas = pgTable("cuentas", {
  id: id(),
  nombre: text("nombre").notNull(),
  rut: text("rut"),
  rubro: text("rubro"),
  ciudad: text("ciudad"),
  notas: text("notas"),
  // Las cuentas inventadas por Loki se marcan para poder borrarlas sin tocar datos reales.
  ficticio: boolean("ficticio").notNull().default(false),
  duenoId: uuid("dueno_id")
    .notNull()
    .references(() => usuarios.id),
  creadoEn: creadoEn(),
}).enableRLS();

export const contactos = pgTable(
  "contactos",
  {
    id: id(),
    cuentaId: uuid("cuenta_id")
      .notNull()
      .references(() => cuentas.id, { onDelete: "cascade" }),
    nombre: text("nombre").notNull(),
    cargo: text("cargo"),
    correo: text("correo"),
    telefono: text("telefono"),
    creadoEn: creadoEn(),
  },
  (t) => [
    // Permite exigir que un contacto referenciado sea de la misma cuenta.
    unique("contactos_id_cuenta").on(t.id, t.cuentaId),
    index("contactos_cuenta").on(t.cuentaId),
  ],
).enableRLS();

export const oportunidades = pgTable(
  "oportunidades",
  {
    id: id(),
    cuentaId: uuid("cuenta_id")
      .notNull()
      .references(() => cuentas.id),
    contactoId: uuid("contacto_id"),
    titulo: text("titulo").notNull(),
    monto: bigint("monto", { mode: "number" }).notNull().default(0),
    etapaId: uuid("etapa_id")
      .notNull()
      .references(() => etapas.id),
    probabilidad: integer("probabilidad").notNull(),
    fechaCierreEstimada: date("fecha_cierre_estimada"),
    estado: estadoOportunidad("estado").notNull().default("abierta"),
    motivoPerdida: text("motivo_perdida"),
    // Cuándo se ganó o se perdió; vacío mientras está abierta.
    cerradaEn: momento("cerrada_en"),
    // Desde cuándo está en su etapa actual; se reinicia al cambiar de etapa.
    etapaDesde: momento("etapa_desde").notNull().defaultNow(),
    duenoId: uuid("dueno_id")
      .notNull()
      .references(() => usuarios.id),
    creadoEn: creadoEn(),
  },
  (t) => [
    foreignKey({
      name: "oportunidades_contacto_misma_cuenta",
      columns: [t.contactoId, t.cuentaId],
      foreignColumns: [contactos.id, contactos.cuentaId],
    }),
    unique("oportunidades_id_cuenta").on(t.id, t.cuentaId),
    index("oportunidades_cuenta").on(t.cuentaId),
    check("oportunidades_monto", sql`${t.monto} >= 0`),
    check(
      "oportunidades_probabilidad",
      sql`${t.probabilidad} between 0 and 100`,
    ),
    check(
      "oportunidades_cerrada",
      sql`(${t.estado} = 'abierta') = (${t.cerradaEn} is null)`,
    ),
    check(
      "oportunidades_ganada",
      sql`${t.estado} <> 'ganada' or ${t.probabilidad} = 100`,
    ),
    check(
      "oportunidades_perdida",
      sql`${t.estado} <> 'perdida' or (${t.probabilidad} = 0 and coalesce(btrim(${t.motivoPerdida}), '') <> '')`,
    ),
  ],
).enableRLS();

export const actividades = pgTable(
  "actividades",
  {
    id: id(),
    tipo: tipoActividad("tipo").notNull(),
    fecha: momento("fecha").notNull().defaultNow(),
    descripcion: text("descripcion").notNull(),
    cuentaId: uuid("cuenta_id")
      .notNull()
      .references(() => cuentas.id, { onDelete: "cascade" }),
    contactoId: uuid("contacto_id"),
    oportunidadId: uuid("oportunidad_id"),
    fechaSeguimiento: date("fecha_seguimiento"),
    creadoEn: creadoEn(),
  },
  (t) => [
    foreignKey({
      name: "actividades_contacto_misma_cuenta",
      columns: [t.contactoId, t.cuentaId],
      foreignColumns: [contactos.id, contactos.cuentaId],
    }),
    foreignKey({
      name: "actividades_oportunidad_misma_cuenta",
      columns: [t.oportunidadId, t.cuentaId],
      foreignColumns: [oportunidades.id, oportunidades.cuentaId],
    }),
    index("actividades_cuenta_fecha").on(t.cuentaId, t.fecha),
  ],
).enableRLS();

/** Meta de ventas de un período elegido por el usuario (un mes, un trimestre, lo que quiera). */
export const metas = pgTable(
  "metas",
  {
    id: id(),
    nombre: text("nombre"),
    monto: bigint("monto", { mode: "number" }).notNull(),
    desde: date("desde").notNull(),
    hasta: date("hasta").notNull(),
    duenoId: uuid("dueno_id")
      .notNull()
      .references(() => usuarios.id),
    creadoEn: creadoEn(),
  },
  (t) => [
    check("metas_monto", sql`${t.monto} > 0`),
    check("metas_periodo", sql`${t.hasta} >= ${t.desde}`),
  ],
).enableRLS();

export const estadoCotizacion = pgEnum("estado_cotizacion", [
  "borrador",
  "enviada",
  "aceptada",
  "rechazada",
]);

/** Los datos de la empresa que emite las cotizaciones (una fila por usuario). */
export const datosEmpresa = pgTable("datos_empresa", {
  id: id(),
  nombre: text("nombre").notNull(),
  rut: text("rut"),
  direccion: text("direccion"),
  telefono: text("telefono"),
  correo: text("correo"),
  // Logo en base64 (PNG o JPG, hasta 500 KB): evita sumar un servicio de archivos.
  logoBase64: text("logo_base64"),
  logoTipo: text("logo_tipo"),
  duenoId: uuid("dueno_id")
    .notNull()
    .unique()
    .references(() => usuarios.id),
  creadoEn: creadoEn(),
}).enableRLS();

export const cotizaciones = pgTable(
  "cotizaciones",
  {
    id: id(),
    // Correlativo COT-0001, COT-0002…
    numero: integer("numero").notNull().generatedAlwaysAsIdentity().unique(),
    cuentaId: uuid("cuenta_id")
      .notNull()
      .references(() => cuentas.id),
    contactoId: uuid("contacto_id"),
    oportunidadId: uuid("oportunidad_id").notNull(),
    titulo: text("titulo").notNull(),
    fecha: date("fecha").notNull(),
    validezDias: integer("validez_dias").notNull().default(15),
    condiciones: text("condiciones"),
    notas: text("notas"),
    estado: estadoCotizacion("estado").notNull().default("borrador"),
    duenoId: uuid("dueno_id")
      .notNull()
      .references(() => usuarios.id),
    creadoEn: creadoEn(),
  },
  (t) => [
    foreignKey({
      name: "cotizaciones_contacto_misma_cuenta",
      columns: [t.contactoId, t.cuentaId],
      foreignColumns: [contactos.id, contactos.cuentaId],
    }),
    foreignKey({
      name: "cotizaciones_oportunidad_misma_cuenta",
      columns: [t.oportunidadId, t.cuentaId],
      foreignColumns: [oportunidades.id, oportunidades.cuentaId],
    }),
    index("cotizaciones_oportunidad").on(t.oportunidadId),
    check("cotizaciones_validez", sql`${t.validezDias} between 1 and 365`),
  ],
).enableRLS();

export const lineasCotizacion = pgTable(
  "lineas_cotizacion",
  {
    id: id(),
    cotizacionId: uuid("cotizacion_id")
      .notNull()
      .references(() => cotizaciones.id, { onDelete: "cascade" }),
    orden: integer("orden").notNull(),
    descripcion: text("descripcion").notNull(),
    cantidad: integer("cantidad").notNull(),
    // Precio unitario neto, en pesos enteros.
    precioUnitario: bigint("precio_unitario", { mode: "number" }).notNull(),
  },
  (t) => [
    index("lineas_cotizacion_cotizacion").on(t.cotizacionId, t.orden),
    check("lineas_cantidad", sql`${t.cantidad} between 1 and 100000`),
    check("lineas_precio", sql`${t.precioUnitario} >= 0`),
  ],
).enableRLS();
