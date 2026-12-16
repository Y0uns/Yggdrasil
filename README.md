# Yggdrasil

[![CI](https://github.com/Y0uns/Yggdrasil/actions/workflows/ci.yml/badge.svg)](https://github.com/Y0uns/Yggdrasil/actions/workflows/ci.yml)

Una colección de aplicaciones pequeñas, cada una con nombre de la mitología nórdica y un
problema concreto que resolver. El tronco aporta lo común; cada rama hace una sola cosa.

El primer núcleo es un **CRM liviano para gestión comercial**: seguimiento de clientes,
oportunidades y pronóstico de ventas, pensado para un gerente comercial que quiere ver
cómo van sus ventas sin aprender un sistema enorme.

**[Probar la demo](https://yggdrasil-demo.vercel.app)**: se entra sin cuenta y todos los datos
son ficticios. Lo que escribas lo ven otras personas, así que no pongas datos reales.

## Cómo se ve

| Portada                                       | Negocios                                    |
| --------------------------------------------- | ------------------------------------------- |
| ![Portada](docs/capturas/portada.jpg)         | ![Negocios](docs/capturas/negocios.jpg)     |
| **Ficha de cliente**                          | **Pronóstico**                              |
| ![Cliente](docs/capturas/cliente.jpg)         | ![Pronóstico](docs/capturas/pronostico.jpg) |
| **Indicadores**                               | **Cotización en PDF**                       |
| ![Indicadores](docs/capturas/indicadores.jpg) | ![Cotización](docs/capturas/cotizacion.png) |

Todas las capturas usan datos ficticios.

## Cómo está pensado

- **Un problema por rama.** Primero se define qué problema resuelve y para quién; el
  personaje se elige después, según la función. Si el nombre no se puede explicar en una
  frase, está mal elegido.
- **Una sola base de datos.** Las ramas del CRM comparten los mismos clientes, negocios y
  actividades, así que son módulos de una misma aplicación (`apps/crm/src/modules/`) y no
  aplicaciones separadas con datos duplicados.
- **Lenguaje llano primero.** El menú y los títulos dicen lo que cada sección hace
  (Clientes, Avisos, Pronóstico…); el personaje nórdico queda en segundo plano y la
  página Guía explica por qué se llama así. La portada pregunta «¿Qué quieres hacer hoy?».
- **Una rama a la vez.** Cada rama se termina como un producto usable antes de empezar la
  siguiente, y los datos de ejemplo son siempre ficticios.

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
- **Urðr (Clientes):** lista de cuentas, ficha con contactos, actividades y una línea de
  tiempo que mezcla lo conversado con las ventas ganadas y perdidas.
- **Verðandi (Negocios):** tablero kanban por etapas, con arrastre, creación y edición de
  oportunidades, cierre como ganada o perdida y reapertura.
- **Huginn (Anotar):** registro de una llamada o reunión en segundos desde el celular, con
  la fecha del próximo paso. Se puede instalar como aplicación en Android.
- **Gjallarhorn (Avisos):** panel con lo que no puede esperar (seguimientos vencidos,
  cierres atrasados, clientes sin contacto, negocios estancados) y un contador en el menú.
  Cada aviso desaparece solo cuando se resuelve su causa.
- **Skuld (Pronóstico):** metas con período propio y pronóstico ponderado por la
  probabilidad de cada negocio.
- **Odín (Indicadores):** conversión, ciclo de venta y ticket promedio, con el período y
  los indicadores que elijas, comparados con el período anterior.
- **Bragi (Cotizaciones):** cotizaciones con líneas de detalle e IVA, numeración
  correlativa, estados y descarga en PDF con los datos y el logo de la empresa.
- **Ratatoskr (Importar):** importación de empresas y contactos desde Excel o CSV, con
  elección de columnas y vista previa; no duplica ni modifica lo que ya existe.
- **Loki:** generador de clientes, negocios y actividades ficticios para desarrollar y
  mostrar el CRM sin datos reales.
- **Guía:** una página dentro del CRM que explica qué es cada sección y cuándo usarla.
- **Identidad "Aurora":** paleta de bosque y noche boreal, tipografía de saga y textos con
  aire de mito, sin símbolos.

## Tecnología

Next.js · React · TypeScript · Tailwind · Supabase (Postgres y Auth) · Drizzle ORM ·
Vitest · react-pdf · ExcelJS. Pruebas, lint y build corren en cada cambio con GitHub
Actions.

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

### Demo pública sin login

Para que otras personas prueben el CRM sin cuenta, levanta una segunda instalación con su
propia base. **Nunca actives el modo demo sobre una base con datos reales.**

1. Crea otro proyecto de Supabase, desactiva el registro de usuarios y crea en Authentication
   el usuario `demo@example.com`. Copia su id.
2. En `apps/crm`, crea un archivo `.env.demo` (git lo ignora) con `DATABASE_URL` de ese
   proyecto, `MODO_DEMO=1`, `DEMO_USUARIO_ID` y `ENTORNO=desarrollo`.
3. Crea las tablas y abre la demo una vez en tu máquina, para que se registre el usuario:

   ```sh
   node --env-file=.env.demo node_modules/drizzle-kit/bin.cjs migrate
   node --env-file=.env.demo node_modules/next/dist/bin/next dev
   ```

4. Carga los datos ficticios: `pnpm exec tsx --env-file=.env.demo src/modules/loki/cli.ts sembrar 16`.
5. Despliega otro proyecto (por ejemplo en Vercel, con `apps/crm` como raíz) con
   `DATABASE_URL`, `MODO_DEMO` y `DEMO_USUARIO_ID`. En el despliegue, usa en `DATABASE_URL` la
   cadena de **Transaction pooler** (puerto 6543): con Session pooler, varias visitas a la vez
   agotan las conexiones.

En la demo no se pide login, no se pueden subir archivos (importar y logo), los buscadores no
la indexan y lo que escribe un visitante lo ven los demás.

Para comprobar el código: `pnpm lint`, `pnpm test` y `pnpm build`.

Todos los datos de ejemplo son ficticios.

## Licencia

[MIT](LICENSE).
