CREATE TABLE "metas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text,
	"monto" bigint NOT NULL,
	"desde" date NOT NULL,
	"hasta" date NOT NULL,
	"dueno_id" uuid NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "metas_monto" CHECK ("metas"."monto" > 0),
	CONSTRAINT "metas_periodo" CHECK ("metas"."hasta" >= "metas"."desde")
);
--> statement-breakpoint
ALTER TABLE "metas" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "metas" ADD CONSTRAINT "metas_dueno_id_usuarios_id_fk" FOREIGN KEY ("dueno_id") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;