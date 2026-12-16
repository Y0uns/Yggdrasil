# CRM

El primer núcleo de Yggdrasil: clientes, oportunidades y actividades en un solo lugar.
Cada rama del CRM vive como un módulo aislado dentro de `src/modules/`:

- `heimdall`: acceso
- `urdr`: cuentas, contactos, actividades y línea de tiempo
- `verdandi`: negocios y oportunidades
- `loki`: datos ficticios
- `huginn`: registro rápido de actividades desde el celular
- `gjallarhorn`: panel de avisos y alertas
- `skuld`: metas y pronóstico de ventas
- `odin`: indicadores de ventas
- `bragi`: cotizaciones en PDF con detalle e IVA
- `ratatoskr`: importación de empresas y contactos desde Excel o CSV

Las secciones del menú, la portada y la Guía se leen de `src/lib/secciones.ts`: para sumar una
sección nueva, agrégala ahí.
