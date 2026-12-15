"use client";

import { useActionState } from "react";
import { botonPrimario, entrada } from "@/componentes/estilos";
import { iniciarSesion, type EstadoLogin } from "@/modules/heimdall/acciones";

const inicial: EstadoLogin = { error: null };
const campo = entrada;

export function FormularioLogin({ siguiente }: { siguiente: string }) {
  const [estado, accion, enviando] = useActionState(iniciarSesion, inicial);

  return (
    <form action={accion} className="flex w-full flex-col gap-4">
      <input type="hidden" name="next" value={siguiente} />
      <label className="flex flex-col gap-1 text-sm text-suave">
        Correo
        <input
          name="correo"
          type="email"
          autoComplete="username"
          required
          className={campo}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm text-suave">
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
        <p role="alert" className="text-sm text-brasa">
          {estado.error}
        </p>
      )}
      <button type="submit" disabled={enviando} className={botonPrimario}>
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
