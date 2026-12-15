ALTER TABLE "oportunidades" ADD COLUMN "cerrada_en" timestamp with time zone;--> statement-breakpoint
-- Las ya cerradas no tenían fecha: se les asigna la de creación para cumplir la regla nueva.
UPDATE "oportunidades" SET "cerrada_en" = "creado_en" WHERE "estado" <> 'abierta';--> statement-breakpoint
ALTER TABLE "oportunidades" ADD CONSTRAINT "oportunidades_cerrada" CHECK (("oportunidades"."estado" = 'abierta') = ("oportunidades"."cerrada_en" is null));
