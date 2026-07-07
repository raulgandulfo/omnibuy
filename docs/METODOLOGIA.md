# Metodología de trabajo

Resumen operativo del circuito de compras y producción que implementa
OmniBuy, para que cada rol sepa qué hace y en qué pantalla lo ve. Es la
misma lógica del manual de arquitectura de negocio, ordenada por rol en
vez de por etapa.

## Roles y qué ve cada uno en el Dashboard

| Rol | Qué resuelve | Qué ve en `/dashboard` |
|---|---|---|
| **Solicitante** | Detecta la necesidad y da conformidad al retirar | Sus propias solicitudes y en qué estado están |
| **Compras / Almacén** | Verifica stock, cotiza, preselecciona, genera la OC, recibe la mercadería | Bandeja de solicitudes a verificar/cotizar + alerta de artículos bajo stock mínimo |
| **Jefatura de Sector** | Aprueba si hay saldo en su sector/proyecto | Solicitudes de su sector pendientes de su firma + presupuesto del mes por subfamilia |
| **Gerencia** | Autoriza por excepción (sin saldo o fuera de límite) y sigue los proyectos | Solicitudes escaladas + seguimiento de inversión por proyecto |
| **Administración** | Cruza factura contra ingreso físico y carga vencimiento | Solicitudes con mercadería ya ingresada a almacén, listas para facturar + alerta de "bienes huérfanos" |
| **Tesorería** | Planifica el pago según vencimientos | Flujo de fondos proyectado (compromisos con ciclo completo y vencimiento cargado) |
| **Admin** | Da de alta usuarios/roles/sectores y mira el conjunto | Panel general con conteos de todo el sistema |

## El circuito, paso a paso

**1. Disparador y destino del gasto**
Un artículo marcado `insumo_critico` cae bajo `stock_minimo` → se genera
una solicitud en `pendiente_stock` con `origen = 'automatico'`,
pre-imputada al sector operativo. O un jefe de sector carga una solicitud
manual (`origen = 'manual'`), indicando obligatoriamente **Sector** y,
opcionalmente, **Proyecto**.

**2. Verificación de stock y cotización**
Compras revisa el inventario local (`articulos.stock_actual`):
- **Ruta A** (había stock): el circuito de compra se salta. La solicitud
  pasa directo a "retiro por el sector" (equivalente al paso 11 del
  manual).
- **Ruta B** (quiebre de stock): pasa a `pendiente_cotizacion`. Compras
  carga la grilla en `cotizaciones` (proveedor, precio, forma de pago,
  observaciones) y marca `seleccionada = true` en la opción elegida, con
  `fundamento_seleccion`.

**3. Autorización y cruce presupuestario**
El sistema evalúa el saldo disponible:
- Si la solicitud tiene `proyecto_id`, se descuenta de
  `proyectos.presupuesto_consumido`.
- Si no, se descuenta de `presupuestos_subfamilia` del sector/subfamilia
  del mes en curso (y si además tiene proyecto asociado, se imputa a
  ambos para auditoría).
- Con saldo suficiente → queda en `pendiente_aprobacion_jefatura` y la
  aprueba la Jefatura del sector.
- Sin saldo suficiente, o por encima del límite definido → escala a
  `pendiente_aprobacion_gerencia`.

**4. Ejecución y sincronización con Libertya**
Aprobada la solicitud, Compras genera la OC en Libertya tipeando el
`numero` de OmniBuy (ej. `REQ-000105`) en el campo Referencia, y sube el
PDF. Este paso está modelado en `solicitudes.oc_referencia_libertya` /
`oc_pdf_url` y en el enchufe `src/lib/integrations/libertya/registrar-orden-compra.ts`
— hoy se completa a mano hasta que el encargado de sistemas conecte la
integración.

**5. Recepción y consumo**
- Ruta B: llega la mercadería, Almacén marca el ingreso físico
  (`fecha_ingreso_almacen`, estado `ingresada_almacen`) y sube el stock del
  artículo.
- Cualquier ruta: cuando el sector retira del pañol, se marca "Recibido
  Conforme" (`fecha_recibido_conforme`, estado `recibida_conforme`), baja
  el stock y el gasto queda imputado como consumido.

**6. Auditoría, facturación y vencimiento**
Administración solo puede cerrar la factura
(`factura_numero`/`factura_vencimiento`, estado `cerrada`) si la solicitud
ya tiene `fecha_ingreso_almacen` cargado — ese es el "Bloqueo Preventivo de
Facturación" del manual.

**7. Proyección de pagos**
Al cargarse `factura_vencimiento`, la solicitud aparece automáticamente en
el Dashboard de Tesorería, agrupada por semana de vencimiento.

## Controles de auditoría ya modelados

- **Alerta de Bienes Huérfanos**: solicitudes en `ingresada_almacen` con
  `fecha_ingreso_almacen` de más de 48hs sin `fecha_recibido_conforme`
  (vista de Administración).
- **Bloqueo Preventivo de Facturación**: descripto arriba, a nivel de
  regla de negocio (el trigger/validación de esta transición es el
  siguiente paso natural sobre este modelo).
- **Control de Desvío de Precio**: `registrar-orden-compra.ts` rechaza el
  registro si el importe de la OC supera lo autorizado.
- **Balance de Insumos / Eficiencia de Producción**: el dato base
  (`registro_faena.cabezas_procesadas` y `recetas_bom.cantidad_por_unidad`)
  ya está modelado; el reporte de desvío teórico vs. real es una pantalla
  a construir sobre esas dos tablas.
- **Seguimiento de Proyectos**: vista de Gerencia, filtrable por
  `proyectos.codigo`.

## Qué es responsabilidad de esta etapa vs. de la integración

- **Esta etapa** entrega el modelo de datos completo, los permisos por rol
  y el Dashboard de lectura para validar que la información y los roles
  están bien pensados antes de construir los formularios de carga.
- **La integración con Libertya** (sincronizar proveedores/subfamilias,
  automatizar la generación de OC, subir el PDF) es responsabilidad del
  encargado de sistemas, con los puntos de enchufe ya aislados en
  `src/lib/integrations/libertya/`.
