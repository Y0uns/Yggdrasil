# Yggdrasil

Colección de aplicaciones pequeñas ("ramas"), cada una con nombre de la mitología nórdica.
El tronco aporta la infraestructura común y cada rama resuelve un problema concreto.

## Mapa de ramas

El primer núcleo es un CRM liviano, en `apps/crm`. El detalle está en [RAMAS.md](RAMAS.md).

| Fase | Ramas                                               | Estado    |
| ---- | --------------------------------------------------- | --------- |
| 1    | Heimdall (login), Urðr (cuentas), Verðandi (embudo) | terminada |
| 2    | Huginn (registro móvil), Gjallarhorn (alertas)      | pendiente |
| 3    | Skuld (pronóstico), Odín (indicadores)              | pendiente |
| 4    | Bragi (cotizaciones), Ratatoskr (importación)       | pendiente |

Además, Loki genera datos ficticios para desarrollo y demostraciones.

## En producción

La fase 1 está publicada en (dirección omitida) (Vercel, plan Hobby;
base de datos y login en Supabase). El acceso está limitado a un único correo. Cómo se
publicó y qué revisar antes de cargar datos reales: [docs/despliegue.md](docs/despliegue.md).

## Qué hay construido

- **Heimdall:** login con correo y contraseña; solo entra el correo autorizado.
- **Urðr:** lista de cuentas (quién lleva más tiempo sin contacto, primero), ficha con
  contactos, actividades y línea de tiempo mezclada con ventas ganadas y perdidas.
- **Verðandi:** embudo kanban por etapas (arrastrar o "Mover a…"), crear y editar
  oportunidades, marcar ganada o perdida (con motivo) y reabrir.

El detalle técnico del CRM (rutas, datos, decisiones) está en [apps/crm/README.md](apps/crm/README.md).

## Cómo correrlo

Requiere Node 24 o superior y pnpm 12 (`npm install -g pnpm@12`).

```
pnpm install
pnpm dev
```

La app queda en http://localhost:3000. Antes de subir cambios:

```
pnpm format:check
pnpm lint
pnpm test
pnpm build
```

## Datos ficticios (Loki)

Para desarrollar y mostrar el CRM sin clientes reales, desde `apps/crm`:

```
pnpm loki:sembrar 12   # reemplaza los datos ficticios por 12 cuentas nuevas
pnpm loki:limpiar      # borra solo lo ficticio
```

Loki solo siembra si `apps/crm/.env` tiene `ENTORNO=desarrollo` y la base no tiene cuentas
reales. Antes de cargar clientes reales, corre `pnpm loki:limpiar`.
