# Arquitectura técnica implementada

Este documento traduce el manual de arquitectura de negocio (compartido por
el área de compras) al modelo de datos y código real de esta etapa. Está
pensado para el encargado de sistemas que va a conectar Libertya y dejar
esto corriendo en el servidor.

## 1. Mapeo de entidades → tablas

| Entidad del manual | Tabla en Supabase | Origen de datos |
|---|---|---|
| Maestro de Proveedores | `proveedores` | Espejo de Libertya (`origen`, `libertya_id`) |
| Maestro de Subfamilias | `subfamilias` | Espejo de Libertya (`origen`, `libertya_id`) |
| Artículos y Servicios | `articulos` | Interno de OmniBuy |
| Sectores | `sectores` | Interno de OmniBuy |
| Proyectos / Centros de Costo | `proyectos` | Interno de OmniBuy |
| Presupuestos por Subfamilia | `presupuestos_subfamilia` | Interno de OmniBuy |
| Recetas de Producción (BOM) | `recetas_bom` | Interno de OmniBuy |
| Registro de Faena | `registro_faena` | Interno de OmniBuy |
| Solicitudes | `solicitudes` + `solicitud_items` | Interno de OmniBuy |
| Cotizaciones | `cotizaciones` | Interno de OmniBuy |
| Roles y sectores de usuario | `perfiles` (extiende `auth.users`) | Interno de OmniBuy |

Las migraciones están en `supabase/migrations/`, en orden:

1. `20260101000001_schema.sql` — tablas, enums, índices.
2. `20260101000002_functions_triggers.sql` — `updated_at` automático,
   numeración de solicitudes (`REQ-000105`), alta de perfil al crear un
   usuario de Auth, funciones helper para RLS.
3. `20260101000003_rls.sql` — políticas de Row Level Security por rol.

## 2. Por qué "espejo" y no lectura directa de Libertya

El manual pide que `proveedores` y `subfamilias` reflejen el ERP sin
duplicar la carga manual. En este modelo:

- Cada fila tiene `origen` (`'local'` | `'libertya'`) y `libertya_id`
  (nullable, `unique`).
- Hoy (`origen = 'local'`) se cargan a mano desde OmniBuy o por SQL.
- Cuando se conecte la integración, un proceso hace **upsert por
  `libertya_id`** (ver `src/lib/integrations/libertya/sync-proveedores.ts`
  y `sync-subfamilias.ts`) y pasa esas filas a `origen = 'libertya'`.
- El resto del sistema (artículos, presupuestos, solicitudes) siempre
  referencia el `id` interno de OmniBuy, nunca el `libertya_id`
  directamente — así el día que se conecta la sincronización no hay que
  tocar ninguna otra tabla ni FK.

## 3. Row Level Security por rol

RLS está habilitado en todas las tablas de negocio. La función helper
`public.current_rol()` (definida `security definer` para evitar
recursión al leer `perfiles` desde sus propias políticas) es la que
usan casi todas las políticas para decidir qué puede hacer cada rol.
Resumen:

| Tabla | Lectura | Escritura |
|---|---|---|
| `sectores`, `proveedores`, `subfamilias`, `articulos`, `proyectos`, `recetas_bom` | Todos los autenticados | `compras`/`admin` (o `gerencia`+`administracion`+`admin` para `proyectos`) |
| `perfiles` | Todos los autenticados | Cada uno su propia fila (nombre); rol/sector/activo solo `admin` (trigger `prevent_role_self_escalation`) |
| `presupuestos_subfamilia` | Su propio sector (`solicitante`/`jefatura`) o todos (`compras`/`gerencia`/`administracion`/`tesoreria`/`admin`) | `gerencia`/`administracion`/`admin` |
| `registro_faena` | Todos los autenticados | `jefatura`/`compras`/`admin` |
| `solicitudes`, `solicitud_items` | El dueño de la solicitud, la jefatura de su sector, o `compras`/`gerencia`/`administracion`/`tesoreria`/`admin` | El dueño, la jefatura de su sector, o `compras`/`gerencia`/`administracion`/`admin` |
| `cotizaciones` | `compras`/`gerencia`/`administracion`/`tesoreria`/`admin`, o el dueño/jefatura de la solicitud asociada | `compras`/`admin` |

**Importante**: RLS controla *qué filas* puede tocar cada rol, no *qué
transición de estado* es válida (ej. que una solicitud sólo pase de
`pendiente_aprobacion_jefatura` a `aprobada` si hay saldo). Esa validación
vive hoy en la capa de aplicación (los Server Actions que se vayan
agregando en las próximas pantallas). Si se necesita blindarlo también a
nivel de base, el siguiente paso natural es un trigger de máquina de
estados sobre `solicitudes.estado`.

## 4. Estados de una solicitud

`public.estado_solicitud` recorre el circuito completo del manual:

```
borrador
  → pendiente_stock (disparo automático o ruta B en verificación)
  → pendiente_cotizacion (ruta B: compras cotiza)
  → pendiente_aprobacion_jefatura
  → pendiente_aprobacion_gerencia (excepción: sin saldo o supera límite)
  → aprobada
  → en_compra (OC generada en Libertya, ver oc_referencia_libertya)
  → ingresada_almacen (recepción física)
  → recibida_conforme (retiro por el sector)
  → cerrada (factura + vencimiento cargados)

  → rechazada (en cualquier punto de aprobación)
```

`ruta` (`A`/`B`) registra si hubo stock inmediato (A, salta compras) o si
se inició el circuito de cotización (B).

## 5. Qué falta para el circuito completo

Esta etapa entrega **schema + RLS + Dashboard por rol**. Lo que el manual
describe en las Etapas 2-7 (grilla de cotizaciones, aprobación con
firma, carga de OC/factura, flujo de fondos interactivo) tiene el modelo de
datos listo pero las pantallas de carga/edición son la siguiente iteración
natural sobre esta base. El Dashboard ya lee esas tablas en modo
solo-lectura para que se pueda validar el modelo con datos reales antes de
construir los formularios.

## 6. Integración con Libertya

Ver `src/lib/integrations/libertya/README.md`. Resumen: tres funciones
server-only (`sync-proveedores`, `sync-subfamilias`,
`registrar-orden-compra`) con sus respectivos endpoints HTTP en
`src/app/api/integrations/libertya/`, protegidos por un token compartido
(`LIBERTYA_SYNC_TOKEN`). Es el único directorio del código que debería
conocer detalles de Libertya.
