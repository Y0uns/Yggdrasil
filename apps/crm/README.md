# CRM

El primer núcleo de Yggdrasil: clientes, oportunidades y actividades en un solo lugar.
Cada rama del CRM es un módulo dentro de `src/modules/`, con su lógica aislada.

Cómo correrlo: ver el [README raíz](../../README.md). Cómo se publica:
[docs/despliegue.md](../../docs/despliegue.md).

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind 4 · Supabase (Postgres + Auth) ·
Drizzle ORM · zod · Vitest (con PGlite para probar la base en memoria) · pnpm.

## Rutas

| Ruta                   | Módulo   | Qué muestra                                     |
| ---------------------- | -------- | ----------------------------------------------- |
| `/login`               | Heimdall | Ingreso con correo y contraseña                 |
| `/embudo`              | Verðandi | Tablero por etapas y oportunidades cerradas     |
| `/embudo/nueva`        | Verðandi | Crear oportunidad                               |
| `/embudo/[id]`         | Verðandi | Editar, ganar, perder o reabrir                 |
| `/cuentas`             | Urðr     | Lista y búsqueda de cuentas                     |
| `/cuentas/nueva`       | Urðr     | Crear cuenta                                    |
| `/cuentas/[id]`        | Urðr     | Ficha: contactos, actividades y línea de tiempo |
| `/cuentas/[id]/editar` | Urðr     | Editar cuenta                                   |

Todas, salvo `/login`, exigen sesión (el proxy la revisa y cada acción la vuelve a revisar).

## Datos

Tablas: `usuarios`, `etapas`, `cuentas`, `contactos`, `oportunidades`, `actividades`.
Las migraciones están en `drizzle/` y se aplican con `pnpm db:migrate`.

Reglas que garantiza la propia base:

- Un contacto, o la oportunidad de una actividad, debe ser de la misma cuenta.
- Una oportunidad ganada vale 100 % y una perdida 0 % con motivo no vacío.
- Una oportunidad cerrada tiene fecha de cierre; una abierta no.
- Todas las tablas tienen RLS activado sin políticas: la API pública de Supabase no lee nada;
  la app entra por la conexión directa del servidor.

## Decisiones de producto

- Etapas del embudo: Prospecto 10 %, Calificada 25 %, Propuesta enviada 50 %, Negociación 75 %.
  Ganada y Perdida son resultados, no columnas.
- Al mover una oportunidad de etapa, su probabilidad pasa a ser la de la etapa nueva.
- Las oportunidades no se borran: si no resultó, se marca perdida y queda el motivo.
- Las fechas se muestran en la zona `America/Santiago`; los montos son pesos chilenos enteros.
- Un solo usuario: solo entra el correo de `CORREO_PERMITIDO`.

## Variables de entorno

Ver `.env.example`. Nunca se commitea `.env`.

## Scripts

| Comando                           | Qué hace                                      |
| --------------------------------- | --------------------------------------------- |
| `pnpm dev`                        | Servidor de desarrollo                        |
| `pnpm test`                       | Pruebas                                       |
| `pnpm db:generate` / `db:migrate` | Genera y aplica migraciones                   |
| `pnpm loki:sembrar [n]`           | Reemplaza los datos ficticios por `n` cuentas |
| `pnpm loki:limpiar`               | Borra solo los datos ficticios                |
