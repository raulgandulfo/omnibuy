-- ============================================================================
-- OmniBuy / ProdControl — Funciones y triggers
-- ============================================================================

-- ----------------------------------------------------------------------------
-- updated_at genérico
-- ----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_updated_at before update on public.perfiles
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.proveedores
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.articulos
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.proyectos
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.presupuestos_subfamilia
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.recetas_bom
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.solicitudes
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.cotizaciones
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Numeración automática de solicitudes (REQ-000105)
-- ----------------------------------------------------------------------------

create or replace function public.set_solicitud_numero()
returns trigger
language plpgsql
as $$
begin
  if new.numero is null then
    new.numero := 'REQ-' || lpad(nextval('public.solicitudes_numero_seq')::text, 6, '0');
  end if;
  return new;
end;
$$;

create trigger set_solicitud_numero before insert on public.solicitudes
  for each row execute function public.set_solicitud_numero();

-- ----------------------------------------------------------------------------
-- Alta automática de perfil al crear un usuario en Supabase Auth
-- ----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.perfiles (id, nombre_completo, rol)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nombre_completo', new.email),
    coalesce((new.raw_user_meta_data ->> 'rol')::public.rol_usuario, 'solicitante')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- Helpers para políticas RLS
-- security definer + search_path fijo: corren con el owner de la función
-- (el rol usado en las migraciones, que no está sujeto a RLS), evitando así
-- la recursión de leer perfiles desde una policy sobre la propia tabla perfiles.
-- ----------------------------------------------------------------------------

create or replace function public.current_rol()
returns public.rol_usuario
language sql
stable
security definer
set search_path = public
as $$
  select rol from public.perfiles where id = auth.uid();
$$;

create or replace function public.current_sector()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select sector_id from public.perfiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select rol from public.perfiles where id = auth.uid()) = 'admin', false);
$$;

-- ----------------------------------------------------------------------------
-- Evita que un usuario no-admin se autoasigne otro rol, sector o se reactive
-- ----------------------------------------------------------------------------

create or replace function public.prevent_role_self_escalation()
returns trigger
language plpgsql
as $$
begin
  if public.is_admin() then
    return new;
  end if;

  if new.rol is distinct from old.rol
     or new.sector_id is distinct from old.sector_id
     or new.activo is distinct from old.activo then
    raise exception 'Solo un administrador puede modificar rol, sector o estado de un perfil';
  end if;

  return new;
end;
$$;

create trigger prevent_role_self_escalation before update on public.perfiles
  for each row execute function public.prevent_role_self_escalation();
