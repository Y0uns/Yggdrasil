# Yggdrasil

Colección de aplicaciones pequeñas ("ramas"), cada una con nombre de la mitología nórdica.
El tronco aporta la infraestructura común y cada rama resuelve un problema concreto.

## Mapa de ramas

El primer núcleo es un CRM liviano, en `apps/crm`. El detalle está en [RAMAS.md](RAMAS.md).

| Fase | Ramas                                               |
| ---- | --------------------------------------------------- |
| 1    | Heimdall (login), Urðr (cuentas), Verðandi (embudo) |
| 2    | Huginn (registro móvil), Gjallarhorn (alertas)      |
| 3    | Skuld (pronóstico), Odín (indicadores)              |
| 4    | Bragi (cotizaciones), Ratatoskr (importación)       |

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
