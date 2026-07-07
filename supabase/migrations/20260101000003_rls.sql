-- ============================================================================
-- OmniBuy / ProdControl — Row Level Security por rol
-- ============================================================================
-- Roles de negocio (public.rol_usuario): solicitante, compras, jefatura,
-- gerencia, administracion, tesoreria, admin.
--
-- Regla general: todo el modelo es de solo-lectura amplia para los roles de
-- control (compras, gerencia, administracion, tesoreria, admin), porque
-- necesitan visibilidad transversal para auditar el circuito completo. La
-- escritura se restringe al rol dueño de cada paso del proceso documentado
-- en el manual de arquitectura (Etapas 1-7).
--
-- La validación fina de transiciones de estado (ej. que una solicitud sólo
-- pase de 'pendiente_aprobacion_jefatura' a 'aprobada' cuando hay saldo) se
-- hace en la capa de aplicación; RLS acá garantiza que cada rol solo pueda
-- tocar las filas que le corresponden.
-- ============================================================================

alter table public.sectores enable row level security;
alter table public.perfiles enable row level security;
alter table public.proveedores enable row level security;
alter table public.subfamilias enable row level security;
alter table public.articulos enable row level security;
alter table public.proyectos enable row level security;
alter table public.presupuestos_subfamilia enable row level security;
alter table public.recetas_bom enable row level security;
alter table public.registro_faena enable row level security;
alter table public.solicitudes enable row level security;
alter table public.solicitud_items enable row level security;
alter table public.cotizaciones enable row level security;

-- ----------------------------------------------------------------------------
-- sectores
-- ----------------------------------------------------------------------------

create policy sectores_select on public.sectores
  for select to authenticated
  using (true);

create policy sectores_write on public.sectores
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- perfiles
-- ----------------------------------------------------------------------------

create policy perfiles_select on public.perfiles
  for select to authenticated
  using (true);

create policy perfiles_update on public.perfiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

create policy perfiles_insert_admin on public.perfiles
  for insert to authenticated
  with check (public.is_admin());

create policy perfiles_delete_admin on public.perfiles
  for delete to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- proveedores (espejo Libertya, mantenido por Compras)
-- ----------------------------------------------------------------------------

create policy proveedores_select on public.proveedores
  for select to authenticated
  using (true);

create policy proveedores_write on public.proveedores
  for all to authenticated
  using (public.current_rol() in ('compras', 'admin'))
  with check (public.current_rol() in ('compras', 'admin'));

-- ----------------------------------------------------------------------------
-- subfamilias (espejo Libertya)
-- ----------------------------------------------------------------------------

create policy subfamilias_select on public.subfamilias
  for select to authenticated
  using (true);

create policy subfamilias_write on public.subfamilias
  for all to authenticated
  using (public.current_rol() in ('compras', 'admin'))
  with check (public.current_rol() in ('compras', 'admin'));

-- ----------------------------------------------------------------------------
-- articulos (maestro interno de almacén)
-- ----------------------------------------------------------------------------

create policy articulos_select on public.articulos
  for select to authenticated
  using (true);

create policy articulos_write on public.articulos
  for all to authenticated
  using (public.current_rol() in ('compras', 'admin'))
  with check (public.current_rol() in ('compras', 'admin'));

-- ----------------------------------------------------------------------------
-- proyectos (centros de costo)
-- ----------------------------------------------------------------------------

create policy proyectos_select on public.proyectos
  for select to authenticated
  using (true);

create policy proyectos_write on public.proyectos
  for all to authenticated
  using (public.current_rol() in ('gerencia', 'administracion', 'admin'))
  with check (public.current_rol() in ('gerencia', 'administracion', 'admin'));

-- ----------------------------------------------------------------------------
-- presupuestos_subfamilia
-- Solicitante/jefatura solo ven el presupuesto de su propio sector; el resto
-- de roles de control necesita visibilidad completa.
-- ----------------------------------------------------------------------------

create policy presupuestos_subfamilia_select on public.presupuestos_subfamilia
  for select to authenticated
  using (
    public.current_rol() in ('compras', 'gerencia', 'administracion', 'tesoreria', 'admin')
    or sector_id = public.current_sector()
  );

create policy presupuestos_subfamilia_write on public.presupuestos_subfamilia
  for all to authenticated
  using (public.current_rol() in ('gerencia', 'administracion', 'admin'))
  with check (public.current_rol() in ('gerencia', 'administracion', 'admin'));

-- ----------------------------------------------------------------------------
-- recetas_bom
-- ----------------------------------------------------------------------------

create policy recetas_bom_select on public.recetas_bom
  for select to authenticated
  using (true);

create policy recetas_bom_write on public.recetas_bom
  for all to authenticated
  using (public.current_rol() in ('compras', 'jefatura', 'admin'))
  with check (public.current_rol() in ('compras', 'jefatura', 'admin'));

-- ----------------------------------------------------------------------------
-- registro_faena
-- ----------------------------------------------------------------------------

create policy registro_faena_select on public.registro_faena
  for select to authenticated
  using (true);

create policy registro_faena_insert on public.registro_faena
  for insert to authenticated
  with check (public.current_rol() in ('jefatura', 'compras', 'admin'));

create policy registro_faena_update on public.registro_faena
  for update to authenticated
  using (created_by = auth.uid() or public.is_admin())
  with check (created_by = auth.uid() or public.is_admin());

create policy registro_faena_delete on public.registro_faena
  for delete to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- solicitudes
-- ----------------------------------------------------------------------------

create policy solicitudes_select on public.solicitudes
  for select to authenticated
  using (
    solicitante_id = auth.uid()
    or (public.current_rol() = 'jefatura' and sector_id = public.current_sector())
    or public.current_rol() in ('compras', 'gerencia', 'administracion', 'tesoreria', 'admin')
  );

create policy solicitudes_insert on public.solicitudes
  for insert to authenticated
  with check (
    solicitante_id = auth.uid()
    and public.current_rol() in ('solicitante', 'jefatura', 'compras', 'admin')
  );

create policy solicitudes_update on public.solicitudes
  for update to authenticated
  using (
    solicitante_id = auth.uid()
    or (public.current_rol() = 'jefatura' and sector_id = public.current_sector())
    or public.current_rol() in ('compras', 'gerencia', 'administracion', 'admin')
  )
  with check (
    solicitante_id = auth.uid()
    or (public.current_rol() = 'jefatura' and sector_id = public.current_sector())
    or public.current_rol() in ('compras', 'gerencia', 'administracion', 'admin')
  );

create policy solicitudes_delete on public.solicitudes
  for delete to authenticated
  using (
    (solicitante_id = auth.uid() and estado = 'borrador')
    or public.is_admin()
  );

-- ----------------------------------------------------------------------------
-- solicitud_items (hereda la visibilidad de la solicitud padre)
-- ----------------------------------------------------------------------------

create policy solicitud_items_select on public.solicitud_items
  for select to authenticated
  using (
    exists (
      select 1 from public.solicitudes s
      where s.id = solicitud_items.solicitud_id
    )
  );

create policy solicitud_items_write on public.solicitud_items
  for all to authenticated
  using (
    exists (
      select 1 from public.solicitudes s
      where s.id = solicitud_items.solicitud_id
        and (
          s.solicitante_id = auth.uid()
          or (public.current_rol() = 'jefatura' and s.sector_id = public.current_sector())
          or public.current_rol() in ('compras', 'gerencia', 'administracion', 'admin')
        )
    )
  )
  with check (
    exists (
      select 1 from public.solicitudes s
      where s.id = solicitud_items.solicitud_id
        and (
          s.solicitante_id = auth.uid()
          or (public.current_rol() = 'jefatura' and s.sector_id = public.current_sector())
          or public.current_rol() in ('compras', 'gerencia', 'administracion', 'admin')
        )
    )
  );

-- ----------------------------------------------------------------------------
-- cotizaciones
-- Compras carga/edita; jefatura/gerencia/administracion/tesoreria/el
-- solicitante dueño del pedido pueden ver la grilla para auditar la
-- preselección.
-- ----------------------------------------------------------------------------

create policy cotizaciones_select on public.cotizaciones
  for select to authenticated
  using (
    public.current_rol() in ('compras', 'gerencia', 'administracion', 'tesoreria', 'admin')
    or exists (
      select 1 from public.solicitudes s
      where s.id = cotizaciones.solicitud_id
        and (
          s.solicitante_id = auth.uid()
          or (public.current_rol() = 'jefatura' and s.sector_id = public.current_sector())
        )
    )
  );

create policy cotizaciones_write on public.cotizaciones
  for all to authenticated
  using (public.current_rol() in ('compras', 'admin'))
  with check (public.current_rol() in ('compras', 'admin'));
