CREATE TYPE "public"."estado_cotizacion" AS ENUM('borrador', 'enviada', 'aceptada', 'rechazada');--> statement-breakpoint
CREATE TABLE "cotizaciones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"numero" integer GENERATED ALWAYS AS IDENTITY (sequence name "cotizaciones_numero_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"cuenta_id" uuid NOT NULL,
	"contacto_id" uuid,
	"oportunidad_id" uuid NOT NULL,
	"titulo" text NOT NULL,
	"fecha" date NOT NULL,
	"validez_dias" integer DEFAULT 15 NOT NULL,
	"condiciones" text,
	"notas" text,
	"estado" "estado_cotizacion" DEFAULT 'borrador' NOT NULL,
	"dueno_id" uuid NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cotizaciones_numero_unique" UNIQUE("numero"),
	CONSTRAINT "cotizaciones_validez" CHECK ("cotizaciones"."validez_dias" between 1 and 365)
);
--> statement-breakpoint
ALTER TABLE "cotizaciones" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "datos_empresa" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text NOT NULL,
	"rut" text,
	"direccion" text,
	"telefono" text,
	"correo" text,
	"logo_base64" text,
	"logo_tipo" text,
	"dueno_id" uuid NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "datos_empresa_dueno_id_unique" UNIQUE("dueno_id")
);
--> statement-breakpoint
ALTER TABLE "datos_empresa" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "lineas_cotizacion" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cotizacion_id" uuid NOT NULL,
	"orden" integer NOT NULL,
	"descripcion" text NOT NULL,
	"cantidad" integer NOT NULL,
	"precio_unitario" bigint NOT NULL,
	CONSTRAINT "lineas_cantidad" CHECK ("lineas_cotizacion"."cantidad" between 1 and 100000),
	CONSTRAINT "lineas_precio" CHECK ("lineas_cotizacion"."precio_unitario" >= 0)
);
--> statement-breakpoint
ALTER TABLE "lineas_cotizacion" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "cotizaciones" ADD CONSTRAINT "cotizaciones_cuenta_id_cuentas_id_fk" FOREIGN KEY ("cuenta_id") REFERENCES "public"."cuentas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cotizaciones" ADD CONSTRAINT "cotizaciones_dueno_id_usuarios_id_fk" FOREIGN KEY ("dueno_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cotizaciones" ADD CONSTRAINT "cotizaciones_contacto_misma_cuenta" FOREIGN KEY ("contacto_id","cuenta_id") REFERENCES "public"."contactos"("id","cuenta_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cotizaciones" ADD CONSTRAINT "cotizaciones_oportunidad_misma_cuenta" FOREIGN KEY ("oportunidad_id","cuenta_id") REFERENCES "public"."oportunidades"("id","cuenta_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "datos_empresa" ADD CONSTRAINT "datos_empresa_dueno_id_usuarios_id_fk" FOREIGN KEY ("dueno_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lineas_cotizacion" ADD CONSTRAINT "lineas_cotizacion_cotizacion_id_cotizaciones_id_fk" FOREIGN KEY ("cotizacion_id") REFERENCES "public"."cotizaciones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "cotizaciones_oportunidad" ON "cotizaciones" USING btree ("oportunidad_id");--> statement-breakpoint
CREATE INDEX "lineas_cotizacion_cotizacion" ON "lineas_cotizacion" USING btree ("cotizacion_id","orden");