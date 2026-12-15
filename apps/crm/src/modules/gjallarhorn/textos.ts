const dias = (n: number) => (n === 1 ? "1 día" : `${n} días`);

export const textoProximoPaso = (diasVencido: number) =>
  diasVencido <= 0
    ? "Para hoy"
    : diasVencido === 1
      ? "Venció ayer"
      : `Venció hace ${diasVencido} días`;

export const textoCierreVencido = (diasAtraso: number) =>
  `${dias(diasAtraso)} de atraso`;

export const textoSinContacto = (diasSin: number | null) =>
  diasSin === null
    ? "Sin actividad registrada"
    : `Sin contacto hace ${diasSin} días`;

export const textoEstancado = (diasEn: number, etapa: string) =>
  `${diasEn} días en ${etapa}`;
