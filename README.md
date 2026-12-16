# Yggdrasil

Una colección de aplicaciones pequeñas, cada una con nombre de la mitología nórdica y un
problema concreto que resolver. El tronco aporta lo común; cada rama hace una sola cosa.

El primer núcleo es un **CRM liviano para gestión comercial**: seguimiento de clientes,
oportunidades y pronóstico de ventas, pensado para un gerente comercial.

## Las ramas

| Rama        | Mito                           | Qué hace                                         | Estado |
| ----------- | ------------------------------ | ------------------------------------------------ | ------ |
| Heimdall    | Guardián del Bifröst           | Que solo entre quien corresponde                 | lista  |
| Urðr        | Norna de lo que fue            | La memoria de cada cliente: historial y ventas   | lista  |
| Verðandi    | Norna de lo que es             | Los negocios, de etapa en etapa                  | lista  |
| Loki        | Embaucador que cambia de forma | Inventa clientes ficticios para probar y mostrar | lista  |
| Huginn      | Cuervo del pensamiento         | Registro rápido de actividades desde el celular  | lista  |
| Gjallarhorn | Cuerno de alerta               | Avisos: sin contacto, oportunidad estancada      | lista  |
| Skuld       | Norna de lo que será           | Pronóstico de ventas contra la meta              | lista  |
| Odín        | El que todo lo ve              | Panel de indicadores                             | lista  |
| Bragi       | Dios de la palabra             | Cotizaciones y propuestas en PDF                 | lista  |
| Ratatoskr   | Ardilla mensajera              | Importación de clientes desde Excel o CSV        | lista  |

El registro completo está en [RAMAS.md](RAMAS.md) y el glosario de personajes en
[docs/mitologia.md](docs/mitologia.md).

## Qué hay construido

- **Heimdall:** acceso restringido con correo y contraseña.
- **Urðr:** lista de cuentas, ficha con contactos, actividades y una línea de tiempo que
  mezcla lo conversado con las ventas ganadas y perdidas.
- **Verðandi:** tablero kanban de negocios por etapas, con arrastre, creación y edición de
  oportunidades, cierre como ganada o perdida y reapertura.
- **Bragi:** cotizaciones con líneas de detalle e IVA, numeración correlativa, estados
  y descarga en PDF con los datos y el logo de la empresa.
- **Ratatoskr:** importación de empresas y contactos desde Excel o CSV, con elección de
  columnas y vista previa; no duplica ni modifica lo que ya existe.
- **Lenguaje llano:** el menú y los títulos usan nombres funcionales (Clientes, Avisos,
  Pronóstico…) y el personaje nórdico queda en segundo plano. La portada pregunta
  «¿Qué quieres hacer hoy?».
- **Guía:** una página dentro del CRM que explica qué es cada sección, cuándo usarla y
  por qué lleva el nombre de su personaje.
- **Identidad "Aurora":** paleta de bosque y noche boreal, tipografía de saga y textos
  con aire de mito, sin símbolos.

## Tecnología

Next.js · React · TypeScript · Tailwind · Supabase (Postgres y Auth) · Drizzle ORM ·
Vitest.

## Cómo correrlo

Necesitas Node 24 o superior, [pnpm](https://pnpm.io) y un proyecto gratuito de
[Supabase](https://supabase.com).

1. Instala las dependencias: `pnpm install`.
2. En `apps/crm`, copia `.env.example` como `.env` y completa los valores (cada variable
   está explicada en el archivo).
3. En Supabase, entra a Authentication y crea un usuario con el correo que pusiste en
   `CORREO_PERMITIDO`.
4. Crea las tablas, desde `apps/crm`: `pnpm db:migrate`.
5. Arranca el CRM desde la raíz: `pnpm dev` y abre <http://localhost:3000>.
6. Opcional, con `ENTORNO=desarrollo` en el `.env` y después de iniciar sesión una vez: desde
   `apps/crm`, `pnpm loki:sembrar` llena el CRM con clientes ficticios y `pnpm loki:limpiar`
   los borra.

Para comprobar el código: `pnpm lint`, `pnpm test` y `pnpm build`.

Todos los datos de ejemplo son ficticios.

## Licencia

[MIT](LICENSE).
