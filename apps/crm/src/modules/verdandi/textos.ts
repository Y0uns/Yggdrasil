/** Frase corta bajo el nombre de cada etapa. Las etapas que no estén aquí se muestran sin frase. */
const EPIGRAFES: Record<string, string> = {
  Prospecto: "Primer contacto",
  Calificada: "Vale la pena avanzar",
  "Propuesta enviada": "La oferta, sobre la mesa",
  Negociación: "Se afinan los términos",
};

export const epigrafeDeEtapa = (nombre: string) => EPIGRAFES[nombre] ?? "";

/** Clases completas (Tailwind no detecta nombres armados a pedazos). Una por posición de etapa. */
export const TONOS_ETAPA = [
  {
    barra: "border-t-etapa-1",
    texto: "text-etapa-1-texto",
    relleno: "bg-etapa-1",
    borde: "border-l-etapa-1",
    anillo: "ring-etapa-1",
  },
  {
    barra: "border-t-etapa-2",
    texto: "text-etapa-2-texto",
    relleno: "bg-etapa-2",
    borde: "border-l-etapa-2",
    anillo: "ring-etapa-2",
  },
  {
    barra: "border-t-etapa-3",
    texto: "text-etapa-3-texto",
    relleno: "bg-etapa-3",
    borde: "border-l-etapa-3",
    anillo: "ring-etapa-3",
  },
  {
    barra: "border-t-etapa-4",
    texto: "text-etapa-4-texto",
    relleno: "bg-etapa-4",
    borde: "border-l-etapa-4",
    anillo: "ring-etapa-4",
  },
] as const;

export const tonoDeEtapa = (posicion: number) =>
  TONOS_ETAPA[posicion % TONOS_ETAPA.length];
