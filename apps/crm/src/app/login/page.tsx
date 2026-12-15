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
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8">
      <h1 className="text-3xl font-semibold">Yggdrasil CRM</h1>
      <FormularioLogin siguiente={siguiente} />
    </main>
  );
}
