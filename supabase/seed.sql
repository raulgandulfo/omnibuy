-- ============================================================================
-- OmniBuy / ProdControl — Datos de ejemplo
-- ============================================================================
-- Se ejecuta automáticamente con `supabase db reset` (después de las
-- migraciones) y puede correrse a mano en el SQL Editor de Supabase.
-- Es idempotente: usa ON CONFLICT DO NOTHING sobre columnas únicas, así que
-- se puede volver a ejecutar sin duplicar filas.
--
-- Las solicitudes de ejemplo necesitan un perfil real (creado a partir de un
-- usuario de Supabase Auth). Si todavía no creaste ningún usuario, ese bloque
-- se salta solo y el resto de los datos maestros queda cargado igual.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Sectores
-- ----------------------------------------------------------------------------

insert into public.sectores (codigo, nombre) values
  ('MTTO', 'Mantenimiento'),
  ('PROD', 'Producción / Faena'),
  ('PACK', 'Packing'),
  ('COMP', 'Compras'),
  ('ADM',  'Administración')
on conflict (codigo) do nothing;

-- ----------------------------------------------------------------------------
-- Subfamilias (plan de cuentas contable espejado de Libertya)
-- ----------------------------------------------------------------------------

insert into public.subfamilias (codigo, nombre) values
  ('PACK', 'Packing'),
  ('REP',  'Repuestos'),
  ('LIMP', 'Limpieza'),
  ('COMB', 'Combustibles y Lubricantes'),
  ('INDU', 'Indumentaria y EPP'),
  ('SERV', 'Servicios Generales')
on conflict (codigo) do nothing;

-- ----------------------------------------------------------------------------
-- Proveedores
-- ----------------------------------------------------------------------------

insert into public.proveedores (razon_social, cuit, condicion_pago, email)
select v.razon_social, v.cuit, v.condicion_pago, v.email
from (values
  ('Insumos del Sur S.A.',        '30-11111111-1', '30 días',  'ventas@insumosdelsur.com'),
  ('Repuestos Industriales SRL',  '30-22222222-2', 'Contado',  'contacto@repuindustriales.com'),
  ('Packing Norte S.A.',          '30-33333333-3', '45 días',  'comercial@packingnorte.com'),
  ('Limpieza Total SRL',          '30-44444444-4', '30 días',  'info@limpiezatotal.com')
) as v(razon_social, cuit, condicion_pago, email)
where not exists (
  select 1 from public.proveedores p where p.cuit = v.cuit
);

-- ----------------------------------------------------------------------------
-- Artículos
-- ----------------------------------------------------------------------------

insert into public.articulos (codigo, descripcion, subfamilia_id, unidad_medida, stock_actual, stock_minimo, insumo_critico)
select v.codigo, v.descripcion, sf.id, v.unidad_medida, v.stock_actual, v.stock_minimo, v.insumo_critico
from (values
  ('ART-0001', 'Bolsas de Menudencias',        'PACK', 'unidad', 400,  1000, true),
  ('ART-0002', 'Cajas de Cartón 10kg',          'PACK', 'unidad', 2500, 800,  true),
  ('ART-0003', 'Rodamiento 6205',               'REP',  'unidad', 12,   4,    false),
  ('ART-0004', 'Correa Transportadora 2m',      'REP',  'unidad', 3,    2,    false),
  ('ART-0005', 'Detergente Industrial 20L',     'LIMP', 'bidón',  8,    5,    false),
  ('ART-0006', 'Guantes de Corte Nivel 5',      'INDU', 'par',    60,   50,   false)
) as v(codigo, descripcion, subfamilia, unidad_medida, stock_actual, stock_minimo, insumo_critico)
join public.subfamilias sf on sf.codigo = v.subfamilia
on conflict (codigo) do nothing;

-- ----------------------------------------------------------------------------
-- Proyectos
-- ----------------------------------------------------------------------------

insert into public.proyectos (codigo, nombre, presupuesto_total, presupuesto_consumido, fecha_inicio, estado) values
  ('PRY-001', 'Mejora Efluentes', 15000000, 2350000, '2026-03-01', 'abierto')
on conflict (codigo) do nothing;

-- ----------------------------------------------------------------------------
-- Presupuestos por Subfamilia (mes actual)
-- ----------------------------------------------------------------------------

insert into public.presupuestos_subfamilia (sector_id, subfamilia_id, periodo, monto_asignado, monto_consumido)
select s.id, sf.id, date_trunc('month', current_date)::date, v.monto_asignado, v.monto_consumido
from (values
  ('MTTO', 'REP',  1200000, 430000),
  ('MTTO', 'LIMP', 300000,  95000),
  ('PROD', 'PACK', 4500000, 3100000),
  ('PACK', 'PACK', 2000000, 1200000)
) as v(sector, subfamilia, monto_asignado, monto_consumido)
join public.sectores s on s.codigo = v.sector
join public.subfamilias sf on sf.codigo = v.subfamilia
on conflict (sector_id, subfamilia_id, periodo) do nothing;

-- ----------------------------------------------------------------------------
-- Recetas BOM
-- ----------------------------------------------------------------------------

insert into public.recetas_bom (articulo_id, unidad_producto, cantidad_por_unidad, descripcion)
select a.id, v.unidad_producto, v.cantidad_por_unidad, v.descripcion
from (values
  ('ART-0001', 'caja de menudencias', 1,   'Una bolsa por caja de menudencias procesada'),
  ('ART-0002', 'res faenada',         0.1, '1 caja cada 10 unidades de producto terminado')
) as v(codigo, unidad_producto, cantidad_por_unidad, descripcion)
join public.articulos a on a.codigo = v.codigo
where not exists (
  select 1 from public.recetas_bom rb
  where rb.articulo_id = a.id and rb.unidad_producto = v.unidad_producto
);

-- ----------------------------------------------------------------------------
-- Registro de Faena (últimos 7 días)
-- ----------------------------------------------------------------------------

insert into public.registro_faena (fecha, turno, cabezas_procesadas, observaciones)
select v.fecha, v.turno, v.cabezas_procesadas, null
from (
  select
    (current_date - (n || ' days')::interval)::date as fecha,
    'Mañana' as turno,
    800 + (n * 17) % 120 as cabezas_procesadas
  from generate_series(0, 6) as n
) as v
where not exists (
  select 1 from public.registro_faena rf
  where rf.fecha = v.fecha and rf.turno = v.turno
);

-- ----------------------------------------------------------------------------
-- Solicitudes de ejemplo (requiere al menos un perfil ya creado)
-- ----------------------------------------------------------------------------

do $$
declare
  v_solicitante uuid;
  v_sector uuid;
  v_proyecto uuid;
  v_solicitud_1 uuid;
  v_solicitud_2 uuid;
  v_proveedor uuid;
  v_articulo uuid;
begin
  if exists (select 1 from public.solicitudes) then
    raise notice 'Ya hay solicitudes cargadas: se omiten las solicitudes de ejemplo.';
    return;
  end if;

  select id into v_solicitante from public.perfiles order by created_at limit 1;

  if v_solicitante is null then
    raise notice 'Sin perfiles todavía: se omiten las solicitudes de ejemplo. Creá un usuario y volvé a correr este seed si querés verlas.';
    return;
  end if;

  select id into v_sector from public.sectores where codigo = 'MTTO';
  select id into v_proyecto from public.proyectos where codigo = 'PRY-001';
  select id into v_proveedor from public.proveedores limit 1;
  select id into v_articulo from public.articulos where codigo = 'ART-0003';

  insert into public.solicitudes (solicitante_id, sector_id, proyecto_id, origen, estado, ruta, prioridad, fecha_necesidad, observaciones, monto_estimado)
  values (v_solicitante, v_sector, v_proyecto, 'manual', 'pendiente_aprobacion_jefatura', 'B', 'normal', current_date + 5, 'Repuestos para reparación de cinta transportadora', 185000)
  returning id into v_solicitud_1;

  insert into public.solicitud_items (solicitud_id, articulo_id, cantidad, cantidad_disponible_stock)
  values (v_solicitud_1, v_articulo, 4, 12);

  insert into public.cotizaciones (solicitud_id, proveedor_id, precio, forma_pago, seleccionada, fundamento_seleccion, creado_por)
  values (v_solicitud_1, v_proveedor, 185000, 'Contado', true, 'Único proveedor con stock inmediato', v_solicitante);

  select id into v_sector from public.sectores where codigo = 'PROD';

  insert into public.solicitudes (solicitante_id, sector_id, origen, estado, prioridad, fecha_necesidad, observaciones)
  values (v_solicitante, v_sector, 'automatico', 'pendiente_stock', 'alta', current_date + 1, 'Stock de Bolsas de Menudencias por debajo del mínimo')
  returning id into v_solicitud_2;

  insert into public.solicitud_items (solicitud_id, articulo_id, cantidad, cantidad_disponible_stock)
  select v_solicitud_2, id, 2000, stock_actual from public.articulos where codigo = 'ART-0001';

  raise notice 'Solicitudes de ejemplo creadas para el perfil %', v_solicitante;
end $$;
