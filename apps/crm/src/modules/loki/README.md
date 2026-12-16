# Loki

Embaucador que cambia de forma: inventa clientes, negocios y actividades ficticios para
desarrollar, probar y mostrar el CRM sin datos reales.

## Cómo se usa

Desde `apps/crm`, con `ENTORNO=desarrollo` en el `.env` y habiendo iniciado sesión una vez:

- `pnpm loki:sembrar [cuentas]` reemplaza los datos ficticios por unos nuevos (12 cuentas
  por defecto, hasta 200).
- `pnpm loki:limpiar` borra todos los datos ficticios.

Loki marca todo lo que crea como ficticio, así que nunca toca datos reales, y se niega a
sembrar si la base ya tiene cuentas reales. Antes de cargar clientes de verdad, corre
`pnpm loki:limpiar`.

## Qué inventa

Los datos están pensados para sonar creíbles en Chile (`src/modules/loki/chile.ts`):

- **Empresas:** nombre por rubro con forma societaria chilena (SpA, Ltda., S.A., EIRL),
  por ejemplo «Constructora Andes SpA» o «Transportes del Pacífico Ltda.». Las palabras son
  genéricas y no apuntan a marcas conocidas, pero un parecido con una empresa real es posible.
- **Contactos:** nombre y dos apellidos comunes en Chile, con un cargo que concuerda en
  género («Jefe de Compras» o «Jefa de Compras»). Los correos son siempre `@example.com`.
- **Teléfonos:** formato chileno con bloques improbables de estar asignados
  (`+56 9 0000 NNNN` y `+56 2 2000 NNNN`).
- **Negocios:** servicios B2B (implementación de ERP, licencias de software, mantención
  preventiva, consultoría, capacitación…), cada uno con un rango de monto en pesos acorde. El título es «servicio – empresa»
  (por ejemplo «Implementación ERP – Constructora Andes SpA»).
- **Ciudades:** ciudades chilenas.

## RUT ficticios

Todos los RUT que genera Loki, y los de ejemplo de las pruebas y las capturas, tienen el
**dígito verificador incorrecto a propósito**. Un RUT real siempre cumple el cálculo de módulo
11, así que uno que no lo cumple no puede pertenecer a ninguna empresa ni persona: ni siquiera
por casualidad. Una prueba (`chile.test.ts`) lo comprueba calculando el dígito de cada RUT
generado.

El CRM no valida el dígito verificador al guardar un RUT, por eso estos datos entran sin
problema.

## Repetibilidad

`generarDatos` recibe una semilla: la misma semilla y la misma fecha producen exactamente los
mismos datos, lo que permite probar el generador con resultados fijos.
