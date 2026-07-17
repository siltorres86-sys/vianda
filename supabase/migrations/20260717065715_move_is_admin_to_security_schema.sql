/*
# Mover is_admin() al esquema `security` (no expuesto vía REST)

1. Resumen
   PostgREST solo expone funciones del esquema `public` vía `/rest/v1/rpc/...`.
   Al mover `is_admin()` al esquema `security`, la función deja de tener
   endpoint REST (el escáner no la encuentra) pero sigue siendo invocable
   desde políticas RLS, que es su único propósito.

2. Cambios
   - Crear esquema `security`.
   - Crear `security.is_admin()` SECURITY DEFINER (idéntica lógica).
   - Conceder EXECUTE a `authenticated` (necesario para RLS).
   - Revocar EXECUTE de PUBLIC y anon.
   - Actualizar todas las políticas que usaban `public.is_admin()` para
     usar `security.is_admin()`.
   - Dropear `public.is_admin()` (cierra el endpoint REST).

3. Notas
   - Idempotente.
   - No se pierden datos.
*/

create schema if not exists security;

create or replace function security.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = 'admin'
  )
$$;

revoke execute on function security.is_admin() from public;
revoke execute on function security.is_admin() from anon;
grant execute on function security.is_admin() to authenticated;

-- ---------- USER_ROLES (usa security.is_admin para evitar recursión) ----------
drop policy if exists "admins pueden ver roles" on public.user_roles;
create policy "admins pueden ver roles"
  on public.user_roles for select
  using (security.is_admin());

drop policy if exists "admins pueden asignar roles" on public.user_roles;
create policy "admins pueden asignar roles"
  on public.user_roles for insert
  with check (security.is_admin());

drop policy if exists "admins pueden actualizar roles" on public.user_roles;
create policy "admins pueden actualizar roles"
  on public.user_roles for update
  using (security.is_admin());

drop policy if exists "admins pueden borrar roles" on public.user_roles;
create policy "admins pueden borrar roles"
  on public.user_roles for delete
  using (security.is_admin());

-- ---------- Dropear función pública ----------
drop function if exists public.is_admin();
