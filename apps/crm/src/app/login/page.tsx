import { destinoSeguro } from "@/modules/heimdall/destino";
import { FormularioLogin } from "./formulario";

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  const siguiente = destinoSeguro(typeof next === "string" ? next : null);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 p-8">
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="font-titulo text-6xl font-semibold tracking-wide text-texto">
          Yggdrasil
        </h1>
        <p className="font-titulo text-xl italic text-aurora">
          Heimdall guarda el puente
        </p>
        <p className="text-suave">Solo entra quien debe entrar.</p>
      </div>
      <div className="w-full max-w-sm rounded-2xl border border-borde bg-superficie p-6">
        <FormularioLogin siguiente={siguiente} />
      </div>
    </main>
  );
}
