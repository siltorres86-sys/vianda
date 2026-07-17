/*
# Reintroducir función is_admin() SECURITY DEFINER sin exposición REST

1. Resumen
   Al reescribir las políticas con subqueries directas sobre `user_roles`,
   se produjo recursión infinita: la política de `user_roles` consultaba
   `user_roles`, que disparaba su propia política, y así infinitamente.
   La forma estándar de resolverlo en Supabase es tener una función
   `SECURITY DEFINER` que verifique el rol admin, y revocar EXECUTE de
   `anon`/`authenticated`/`PUBLIC` para que no sea invocable vía REST.

2. Cambios
   - Crear `public.is_admin()` SECURITY DEFINER que devuelve true si
     `auth.uid()` tiene rol 'admin' en `user_roles`.
   - Revocar EXECUTE de PUBLIC, anon y authenticated (no se puede llamar
     vía /rest/v1/rpc/is_admin).
   - Reescribir las políticas de `user_roles` para usar `is_admin()`.
   - Reescribir las políticas del resto de las tablas para usar un check
     directo de existencia de cualquier rol en `user_roles` (eso NO genera
     recursión porque esas tablas no son `user_roles`).
   - Para el check "tiene cualquier rol" en tablas que NO son user_roles,
     un subquery directo sobre user_roles funciona sin recursión.

3. Notas
   - La función `is_admin()` solo se invoca desde políticas RLS (no desde
     la API REST), por lo que la superficie de exposición queda cerrada.
   - Idempotente.
*/

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = 'admin'
  )
$$;

revoke execute on function public.is_admin() from public;
revoke execute on function public.is_admin() from anon;
revoke execute on function public.is_admin() from authenticated;

-- ---------- USER_ROLES (usa is_admin para evitar recursión) ----------
drop policy if exists "admins pueden ver roles" on public.user_roles;
create policy "admins pueden ver roles"
  on public.user_roles for select
  using (public.is_admin());

drop policy if exists "admins pueden asignar roles" on public.user_roles;
create policy "admins pueden asignar roles"
  on public.user_roles for insert
  with check (public.is_admin());

drop policy if exists "admins pueden actualizar roles" on public.user_roles;
create policy "admins pueden actualizar roles"
  on public.user_roles for update
  using (public.is_admin());

drop policy if exists "admins pueden borrar roles" on public.user_roles;
create policy "admins pueden borrar roles"
  on public.user_roles for delete
  using (public.is_admin());

-- ---------- Resto de tablas: subquery directo sobre user_roles ----------
-- (sin recursión porque estas tablas no son user_roles)
-- CLIENTES
drop policy if exists "usuarios con rol acceden a clientes" on public.clientes;
create policy "usuarios con rol acceden a clientes"
  on public.clientes for select using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol crean clientes" on public.clientes;
create policy "usuarios con rol crean clientes"
  on public.clientes for insert with check (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol editan clientes" on public.clientes;
create policy "usuarios con rol editan clientes"
  on public.clientes for update using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol borran clientes" on public.clientes;
create policy "usuarios con rol borran clientes"
  on public.clientes for delete using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));

-- PRODUCTOS
drop policy if exists "usuarios con rol acceden a productos" on public.productos;
create policy "usuarios con rol acceden a productos"
  on public.productos for select using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol crean productos" on public.productos;
create policy "usuarios con rol crean productos"
  on public.productos for insert with check (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol editan productos" on public.productos;
create policy "usuarios con rol editan productos"
  on public.productos for update using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol borran productos" on public.productos;
create policy "usuarios con rol borran productos"
  on public.productos for delete using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));

-- INGREDIENTES
drop policy if exists "usuarios con rol acceden a ingredientes" on public.ingredientes;
create policy "usuarios con rol acceden a ingredientes"
  on public.ingredientes for select using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol crean ingredientes" on public.ingredientes;
create policy "usuarios con rol crean ingredientes"
  on public.ingredientes for insert with check (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol editan ingredientes" on public.ingredientes;
create policy "usuarios con rol editan ingredientes"
  on public.ingredientes for update using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol borran ingredientes" on public.ingredientes;
create policy "usuarios con rol borran ingredientes"
  on public.ingredientes for delete using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));

-- PEDIDOS
drop policy if exists "usuarios con rol acceden a pedidos" on public.pedidos;
create policy "usuarios con rol acceden a pedidos"
  on public.pedidos for select using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol crean pedidos" on public.pedidos;
create policy "usuarios con rol crean pedidos"
  on public.pedidos for insert with check (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol editan pedidos" on public.pedidos;
create policy "usuarios con rol editan pedidos"
  on public.pedidos for update using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol borran pedidos" on public.pedidos;
create policy "usuarios con rol borran pedidos"
  on public.pedidos for delete using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));

-- PEDIDO_ITEMS
drop policy if exists "usuarios con rol acceden a items" on public.pedido_items;
create policy "usuarios con rol acceden a items"
  on public.pedido_items for select using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol crean items" on public.pedido_items;
create policy "usuarios con rol crean items"
  on public.pedido_items for insert with check (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol editan items" on public.pedido_items;
create policy "usuarios con rol editan items"
  on public.pedido_items for update using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol borran items" on public.pedido_items;
create policy "usuarios con rol borran items"
  on public.pedido_items for delete using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));

-- PLANES_VIANDAS
drop policy if exists "usuarios con rol acceden a planes" on public.planes_viandas;
create policy "usuarios con rol acceden a planes"
  on public.planes_viandas for select using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol crean planes" on public.planes_viandas;
create policy "usuarios con rol crean planes"
  on public.planes_viandas for insert with check (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol editan planes" on public.planes_viandas;
create policy "usuarios con rol editan planes"
  on public.planes_viandas for update using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol borran planes" on public.planes_viandas;
create policy "usuarios con rol borran planes"
  on public.planes_viandas for delete using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));

-- PLAN_CONSUMOS
drop policy if exists "usuarios con rol acceden a consumos" on public.plan_consumos;
create policy "usuarios con rol acceden a consumos"
  on public.plan_consumos for select using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol crean consumos" on public.plan_consumos;
create policy "usuarios con rol crean consumos"
  on public.plan_consumos for insert with check (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol borran consumos" on public.plan_consumos;
create policy "usuarios con rol borran consumos"
  on public.plan_consumos for delete using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
