CREATE TYPE "public"."estado_oportunidad" AS ENUM('abierta', 'ganada', 'perdida');--> statement-breakpoint
CREATE TYPE "public"."tipo_actividad" AS ENUM('llamada', 'reunion', 'correo', 'nota', 'tarea');--> statement-breakpoint
CREATE TABLE "actividades" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tipo" "tipo_actividad" NOT NULL,
	"fecha" timestamp with time zone DEFAULT now() NOT NULL,
	"descripcion" text NOT NULL,
	"cuenta_id" uuid NOT NULL,
	"contacto_id" uuid,
	"oportunidad_id" uuid,
	"fecha_seguimiento" date,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "actividades" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "contactos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cuenta_id" uuid NOT NULL,
	"nombre" text NOT NULL,
	"cargo" text,
	"correo" text,
	"telefono" text,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "contactos_id_cuenta" UNIQUE("id","cuenta_id")
);
--> statement-breakpoint
ALTER TABLE "contactos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "cuentas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text NOT NULL,
	"rut" text,
	"rubro" text,
	"ciudad" text,
	"notas" text,
	"dueno_id" uuid NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "cuentas" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "etapas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text NOT NULL,
	"orden" integer NOT NULL,
	"probabilidad" integer NOT NULL,
	CONSTRAINT "etapas_nombre_unique" UNIQUE("nombre"),
	CONSTRAINT "etapas_orden_unique" UNIQUE("orden"),
	CONSTRAINT "etapas_probabilidad" CHECK ("etapas"."probabilidad" between 0 and 100)
);
--> statement-breakpoint
ALTER TABLE "etapas" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "oportunidades" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cuenta_id" uuid NOT NULL,
	"contacto_id" uuid,
	"titulo" text NOT NULL,
	"monto" bigint DEFAULT 0 NOT NULL,
	"etapa_id" uuid NOT NULL,
	"probabilidad" integer NOT NULL,
	"fecha_cierre_estimada" date,
	"estado" "estado_oportunidad" DEFAULT 'abierta' NOT NULL,
	"motivo_perdida" text,
	"dueno_id" uuid NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "oportunidades_id_cuenta" UNIQUE("id","cuenta_id"),
	CONSTRAINT "oportunidades_monto" CHECK ("oportunidades"."monto" >= 0),
	CONSTRAINT "oportunidades_probabilidad" CHECK ("oportunidades"."probabilidad" between 0 and 100),
	CONSTRAINT "oportunidades_ganada" CHECK ("oportunidades"."estado" <> 'ganada' or "oportunidades"."probabilidad" = 100),
	CONSTRAINT "oportunidades_perdida" CHECK ("oportunidades"."estado" <> 'perdida' or ("oportunidades"."probabilidad" = 0 and coalesce(btrim("oportunidades"."motivo_perdida"), '') <> ''))
);
--> statement-breakpoint
ALTER TABLE "oportunidades" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "usuarios" (
	"id" uuid PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"correo" text NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "usuarios" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "actividades" ADD CONSTRAINT "actividades_cuenta_id_cuentas_id_fk" FOREIGN KEY ("cuenta_id") REFERENCES "public"."cuentas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "actividades" ADD CONSTRAINT "actividades_contacto_misma_cuenta" FOREIGN KEY ("contacto_id","cuenta_id") REFERENCES "public"."contactos"("id","cuenta_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "actividades" ADD CONSTRAINT "actividades_oportunidad_misma_cuenta" FOREIGN KEY ("oportunidad_id","cuenta_id") REFERENCES "public"."oportunidades"("id","cuenta_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contactos" ADD CONSTRAINT "contactos_cuenta_id_cuentas_id_fk" FOREIGN KEY ("cuenta_id") REFERENCES "public"."cuentas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cuentas" ADD CONSTRAINT "cuentas_dueno_id_usuarios_id_fk" FOREIGN KEY ("dueno_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "oportunidades" ADD CONSTRAINT "oportunidades_cuenta_id_cuentas_id_fk" FOREIGN KEY ("cuenta_id") REFERENCES "public"."cuentas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "oportunidades" ADD CONSTRAINT "oportunidades_etapa_id_etapas_id_fk" FOREIGN KEY ("etapa_id") REFERENCES "public"."etapas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "oportunidades" ADD CONSTRAINT "oportunidades_dueno_id_usuarios_id_fk" FOREIGN KEY ("dueno_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "oportunidades" ADD CONSTRAINT "oportunidades_contacto_misma_cuenta" FOREIGN KEY ("contacto_id","cuenta_id") REFERENCES "public"."contactos"("id","cuenta_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_auth_fk" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "actividades_cuenta_fecha" ON "actividades" USING btree ("cuenta_id","fecha");--> statement-breakpoint
CREATE INDEX "contactos_cuenta" ON "contactos" USING btree ("cuenta_id");--> statement-breakpoint
CREATE INDEX "oportunidades_cuenta" ON "oportunidades" USING btree ("cuenta_id");