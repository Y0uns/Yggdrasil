type Periodo = { id: string; desde: string; hasta: string };

const dias = (dia: string) => Date.parse(`${dia}T12:00:00Z`);

/**
 * La meta que se muestra por defecto: la que incluye hoy (si se solapan, la más
 * corta); si no hay, la próxima a empezar; si tampoco, la más reciente.
 */
export function metaVigente<T extends Periodo>(
  metas: T[],
  hoy: string,
): T | null {
  const duracion = (m: T) => dias(m.hasta) - dias(m.desde);
  const vigentes = metas
    .filter((m) => m.desde <= hoy && hoy <= m.hasta)
    .sort((a, b) => duracion(a) - duracion(b));
  if (vigentes.length > 0) return vigentes[0];

  const proximas = metas
    .filter((m) => m.desde > hoy)
    .sort((a, b) => a.desde.localeCompare(b.desde));
  if (proximas.length > 0) return proximas[0];

  return [...metas].sort((a, b) => b.hasta.localeCompare(a.hasta))[0] ?? null;
}
