/** IVA en Chile. Los precios de las líneas son netos: el IVA se suma al final. */
export const IVA_TASA = 0.19;

export type LineaMonto = { cantidad: number; precioUnitario: number };

export const totalLinea = (l: LineaMonto) => l.cantidad * l.precioUnitario;

export function calcularTotales(lineas: LineaMonto[]) {
  const subtotal = lineas.reduce((suma, l) => suma + totalLinea(l), 0);
  const iva = Math.round(subtotal * IVA_TASA);
  return { subtotal, iva, total: subtotal + iva };
}
