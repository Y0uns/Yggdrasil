"use client";

import { useActionState } from "react";
import { iniciarSesion, type EstadoLogin } from "@/modules/heimdall/acciones";

const inicial: EstadoLogin = { error: null };
const campo = "w-full rounded border border-zinc-300 px-3 py-2";

export function FormularioLogin({ siguiente }: { siguiente: string }) {
  const [estado, accion, enviando] = useActionState(iniciarSesion, inicial);

  return (
    <form action={accion} className="flex w-full max-w-sm flex-col gap-4">
      <input type="hidden" name="next" value={siguiente} />
      <label className="flex flex-col gap-1">
        Correo
        <input
          name="correo"
          type="email"
          autoComplete="username"
          required
          className={campo}
        />
      </label>
      <label className="flex flex-col gap-1">
        Contraseña
        <input
          name="clave"
          type="password"
          autoComplete="current-password"
          required
          className={campo}
        />
      </label>
      {estado.error && (
        <p role="alert" className="text-sm text-red-700">
          {estado.error}
        </p>
      )}
      <button
        type="submit"
        disabled={enviando}
        className="rounded bg-zinc-900 px-3 py-2 text-white disabled:opacity-60"
      >
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
