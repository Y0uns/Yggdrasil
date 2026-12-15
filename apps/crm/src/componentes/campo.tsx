import { botonPrimario, entrada } from "./estilos";

const estiloEntrada = entrada;

type Props = {
  etiqueta: string;
  nombre: string;
  valor: string;
  error?: string;
  tipo?: "text" | "email" | "tel" | "date" | "number";
  requerido?: boolean;
  modoEntrada?: "numeric" | "text";
  marcador?: string;
};

export function Campo({
  etiqueta,
  nombre,
  valor,
  error,
  tipo = "text",
  requerido,
  modoEntrada,
  marcador,
}: Props) {
  return (
    <label className="flex flex-col gap-1 text-sm text-suave">
      {etiqueta}
      <input
        name={nombre}
        type={tipo}
        inputMode={modoEntrada}
        placeholder={marcador}
        min={tipo === "number" ? 0 : undefined}
        max={tipo === "number" ? 100 : undefined}
        defaultValue={valor}
        required={requerido}
        aria-invalid={error ? true : undefined}
        className={estiloEntrada}
      />
      {error && <span className="text-brasa">{error}</span>}
    </label>
  );
}

export function AreaTexto({
  etiqueta,
  nombre,
  valor,
  error,
  requerido,
}: Omit<Props, "tipo">) {
  return (
    <label className="flex flex-col gap-1 text-sm text-suave">
      {etiqueta}
      <textarea
        name={nombre}
        defaultValue={valor}
        required={requerido}
        rows={3}
        aria-invalid={error ? true : undefined}
        className={estiloEntrada}
      />
      {error && <span className="text-brasa">{error}</span>}
    </label>
  );
}

export function Seleccion({
  etiqueta,
  nombre,
  valor,
  error,
  opciones,
  vacio,
}: {
  etiqueta: string;
  nombre: string;
  valor: string;
  error?: string;
  opciones: { valor: string; texto: string }[];
  /** Texto de la opción en blanco; sin él, hay que elegir una. */
  vacio?: string;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm text-suave">
      {etiqueta}
      {/* La clave fuerza a recrear la lista cuando cambia el valor: sin ella, React
          la devuelve a su opción inicial al terminar el envío y se pierde lo elegido. */}
      <select
        key={valor}
        name={nombre}
        defaultValue={valor}
        className={estiloEntrada}
      >
        {vacio !== undefined && <option value="">{vacio}</option>}
        {opciones.map((opcion) => (
          <option key={opcion.valor} value={opcion.valor}>
            {opcion.texto}
          </option>
        ))}
      </select>
      {error && <span className="text-brasa">{error}</span>}
    </label>
  );
}

export function ErrorGeneral({ error }: { error: string | null }) {
  return error ? (
    <p role="alert" className="text-sm text-brasa">
      {error}
    </p>
  ) : null;
}

export const estiloBoton = botonPrimario;
