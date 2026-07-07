-- ============================================================================
-- OmniBuy / ProdControl — Schema inicial
-- ============================================================================
-- Convenciones:
--   * Nombres de tablas y columnas en español, alineados al documento de
--     arquitectura del negocio (facilita el handoff al equipo de sistemas
--     que luego conecta esto con el ERP Libertya).
--   * Las tablas "espejo" de Libertya (proveedores, subfamilias) tienen una
--     columna `libertya_id` y `origen` para que la futura sincronización
--     pueda hacer upsert sin pisar el resto del modelo. Ver docs/ARQUITECTURA.md
--     y src/lib/integrations/libertya para el punto de enchufe.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------

create type public.rol_usuario as enum (
  'solicitante',
  'compras',
  'jefatura',
  'gerencia',
  'administracion',
  'tesoreria',
  'admin'
);

create type public.origen_dato as enum (
  'local',      -- cargado a mano en OmniBuy (etapa actual, sin ERP conectado)
  'libertya'    -- sincronizado desde el ERP (a futuro)
);

create type public.estado_proyecto as enum (
  'abierto',
  'cerrado'
);

create type public.origen_solicitud as enum (
  'automatico',  -- disparado por stock por debajo del mínimo
  'manual'       -- cargado por un jefe de sector
);

create type public.ruta_solicitud as enum (
  'A',  -- entrega inmediata: había stock, no pasa por compras
  'B'   -- inicio de compra: hubo quiebre de stock
);

create type public.estado_solicitud as enum (
  'borrador',
  'pendiente_stock',                 -- esperando verificación de almacén
  'pendiente_cotizacion',             -- ruta B, compras debe cotizar
  'pendiente_aprobacion_jefatura',
  'pendiente_aprobacion_gerencia',    -- excepción: sin saldo o supera límite
  'rechazada',
  'aprobada',
  'en_compra',                        -- OC generada en Libertya
  'ingresada_almacen',                -- mercadería recibida físicamente
  'recibida_conforme',                -- retirada por el sector solicitante
  'cerrada'                           -- facturada y con vencimiento cargado
);

-- ----------------------------------------------------------------------------
-- Sectores (Planta / Mantenimiento / Compras / etc.)
-- ----------------------------------------------------------------------------

create table public.sectores (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  nombre text not null,
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

comment on table public.sectores is 'Sectores/áreas operativas de planta (Mantenimiento, Producción, etc.)';

-- ----------------------------------------------------------------------------
-- Perfiles (extiende auth.users con rol y sector)
-- ----------------------------------------------------------------------------

create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre_completo text not null,
  rol public.rol_usuario not null default 'solicitante',
  sector_id uuid references public.sectores (id),
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.perfiles is 'Perfil de negocio de cada usuario de Supabase Auth: rol y sector asignado.';

-- ----------------------------------------------------------------------------
-- Proveedores (espejo de Libertya)
-- ----------------------------------------------------------------------------

create table public.proveedores (
  id uuid primary key default gen_random_uuid(),
  libertya_id text unique,
  razon_social text not null,
  cuit text,
  condicion_pago text,
  email text,
  telefono text,
  origen public.origen_dato not null default 'local',
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.proveedores is 'Maestro de proveedores. En Libertya es la fuente de verdad; acá se refleja vía libertya_id.';
comment on column public.proveedores.libertya_id is 'ID del proveedor en Libertya. NULL hasta que exista la sincronización.';

-- ----------------------------------------------------------------------------
-- Subfamilias (espejo del plan de cuentas contable de Libertya)
-- ----------------------------------------------------------------------------

create table public.subfamilias (
  id uuid primary key default gen_random_uuid(),
  libertya_id text unique,
  codigo text not null unique,
  nombre text not null,
  origen public.origen_dato not null default 'local',
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

comment on table public.subfamilias is 'Categorías contables (Packing, Repuestos, Limpieza...) espejadas desde Libertya.';

-- ----------------------------------------------------------------------------
-- Artículos y servicios (base interna de OmniBuy)
-- ----------------------------------------------------------------------------

create table public.articulos (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  descripcion text not null,
  subfamilia_id uuid not null references public.subfamilias (id),
  unidad_medida text not null default 'unidad',
  stock_actual numeric(14, 2) not null default 0,
  stock_minimo numeric(14, 2) not null default 0,
  insumo_critico boolean not null default false,
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.articulos is 'Artículos/servicios de control interno. Cada artículo pertenece a una única subfamilia.';
comment on column public.articulos.insumo_critico is 'Marca insumos críticos de producción (dispara reposición automática por stock mínimo).';

create index articulos_subfamilia_id_idx on public.articulos (subfamilia_id);
create index articulos_stock_bajo_idx on public.articulos (id) where stock_actual < stock_minimo;

-- ----------------------------------------------------------------------------
-- Proyectos / Centros de costo
-- ----------------------------------------------------------------------------

create table public.proyectos (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  nombre text not null,
  presupuesto_total numeric(14, 2) not null default 0,
  presupuesto_consumido numeric(14, 2) not null default 0,
  fecha_inicio date,
  fecha_fin date,
  estado public.estado_proyecto not null default 'abierto',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.proyectos is 'Inversiones/obras con fondos propios, independientes del gasto operativo mensual de los sectores.';

-- ----------------------------------------------------------------------------
-- Presupuestos por Subfamilia (cupo mensual por sector)
-- ----------------------------------------------------------------------------

create table public.presupuestos_subfamilia (
  id uuid primary key default gen_random_uuid(),
  sector_id uuid not null references public.sectores (id),
  subfamilia_id uuid not null references public.subfamilias (id),
  periodo date not null, -- primer día del mes, ej. 2026-07-01
  monto_asignado numeric(14, 2) not null default 0,
  monto_consumido numeric(14, 2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (sector_id, subfamilia_id, periodo)
);

comment on table public.presupuestos_subfamilia is 'Cupo de dinero disponible por sector y subfamilia contable en un mes calendario.';

create index presupuestos_subfamilia_periodo_idx on public.presupuestos_subfamilia (periodo);

-- ----------------------------------------------------------------------------
-- Recetas de producción (BOM)
-- ----------------------------------------------------------------------------

create table public.recetas_bom (
  id uuid primary key default gen_random_uuid(),
  articulo_id uuid not null references public.articulos (id),
  unidad_producto text not null,
  cantidad_por_unidad numeric(14, 4) not null,
  descripcion text,
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.recetas_bom is 'Consumo teórico estándar de un insumo por unidad de producto terminado (ej. 1 caja cada 10 unidades).';

create index recetas_bom_articulo_id_idx on public.recetas_bom (articulo_id);

-- ----------------------------------------------------------------------------
-- Registro de Faena
-- ----------------------------------------------------------------------------

create table public.registro_faena (
  id uuid primary key default gen_random_uuid(),
  fecha date not null,
  turno text,
  cabezas_procesadas integer not null check (cabezas_procesadas >= 0),
  observaciones text,
  created_by uuid references public.perfiles (id),
  created_at timestamptz not null default now()
);

comment on table public.registro_faena is 'Cabezas procesadas por período, usado para el balance de eficiencia de insumos.';

create index registro_faena_fecha_idx on public.registro_faena (fecha);

-- ----------------------------------------------------------------------------
-- Solicitudes (requerimientos)
-- ----------------------------------------------------------------------------

create sequence public.solicitudes_numero_seq;

create table public.solicitudes (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique,
  solicitante_id uuid not null references public.perfiles (id),
  sector_id uuid not null references public.sectores (id),
  proyecto_id uuid references public.proyectos (id),
  origen public.origen_solicitud not null default 'manual',
  estado public.estado_solicitud not null default 'borrador',
  ruta public.ruta_solicitud,
  prioridad text not null default 'normal',
  fecha_necesidad date,
  observaciones text,
  monto_estimado numeric(14, 2),
  monto_autorizado numeric(14, 2),
  aprobado_por uuid references public.perfiles (id),
  fecha_aprobacion timestamptz,
  -- Etapa 4: sincronización con Libertya (se completa cuando exista la integración)
  oc_referencia_libertya text,
  oc_pdf_url text,
  -- Etapa 5-6: recepción, consumo y facturación
  fecha_ingreso_almacen timestamptz,
  fecha_recibido_conforme timestamptz,
  factura_numero text,
  factura_vencimiento date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.solicitudes is 'Historial transaccional: quién pidió, qué se imputó, quién autorizó y estado del circuito completo.';
comment on column public.solicitudes.oc_referencia_libertya is 'ID de OmniBuy (numero) tipeado en el campo Referencia de la OC en Libertya. Enchufe de integración.';

create index solicitudes_solicitante_id_idx on public.solicitudes (solicitante_id);
create index solicitudes_sector_id_idx on public.solicitudes (sector_id);
create index solicitudes_proyecto_id_idx on public.solicitudes (proyecto_id);
create index solicitudes_estado_idx on public.solicitudes (estado);

-- ----------------------------------------------------------------------------
-- Ítems de la solicitud
-- ----------------------------------------------------------------------------

create table public.solicitud_items (
  id uuid primary key default gen_random_uuid(),
  solicitud_id uuid not null references public.solicitudes (id) on delete cascade,
  articulo_id uuid not null references public.articulos (id),
  cantidad numeric(14, 2) not null check (cantidad > 0),
  cantidad_disponible_stock numeric(14, 2),
  created_at timestamptz not null default now()
);

create index solicitud_items_solicitud_id_idx on public.solicitud_items (solicitud_id);
create index solicitud_items_articulo_id_idx on public.solicitud_items (articulo_id);

-- ----------------------------------------------------------------------------
-- Cotizaciones
-- ----------------------------------------------------------------------------

create table public.cotizaciones (
  id uuid primary key default gen_random_uuid(),
  solicitud_id uuid not null references public.solicitudes (id) on delete cascade,
  proveedor_id uuid not null references public.proveedores (id),
  precio numeric(14, 2) not null check (precio >= 0),
  forma_pago text,
  observaciones text,
  seleccionada boolean not null default false,
  fundamento_seleccion text,
  creado_por uuid references public.perfiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.cotizaciones is 'Grilla de cotizaciones por solicitud: proveedor, precio, forma de pago y preselección técnica.';

create index cotizaciones_solicitud_id_idx on public.cotizaciones (solicitud_id);
create index cotizaciones_proveedor_id_idx on public.cotizaciones (proveedor_id);
