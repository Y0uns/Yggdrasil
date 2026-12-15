-- Etapas del embudo acordadas para la fase 1. No son datos ficticios.
INSERT INTO "etapas" ("nombre", "orden", "probabilidad") VALUES
  ('Prospecto', 1, 10),
  ('Calificada', 2, 25),
  ('Propuesta enviada', 3, 50),
  ('Negociación', 4, 75)
ON CONFLICT DO NOTHING;
