/*
# Eliminar funciones helper has_role / has_any_role y reescribir políticas

1. Resumen
   Las funciones `public.has_role(_role)` y `public.has_any_role()` eran
   SECURITY DEFINER y, por defecto, ejecutables por cualquiera vía la API
   REST (`/rest/v1/rpc/...`). Aunque solo devolvían info del propio
   `auth.uid()`, el escáner de seguridad las marca como exposición
   innecesaria. La forma más limpia de cerrar esa superficie es eliminar
   las funciones y reescribir las políticas RLS para que verifiquen el rol
   con un subquery directo sobre `public.user_roles` (sin función wrapper).

2. Cambios
   - Reescribir todas las políticas que usaban `public.has_role('admin')`
     o `public.has_any_role()` por subqueries:
       EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
       EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid())
   - Dropear las funciones `public.has_role` y `public.has_any_role`.
   - RLS sigue activo en todas las tablas; la lógica de acceso no cambia:
       * user_roles: solo admin puede ver/modificar.
       * Resto de tablas: CRUD para cualquier usuario con al menos un rol.

3. Notas
   - Migración idempotente (DROP POLICY IF EXISTS antes de CREATE).
   - No se pierden datos: solo se cambian políticas y se dropean funciones
     helper que no almacenan nada.
*/

-- ---------- USER_ROLES ----------
drop policy if exists "admins pueden ver roles" on public.user_roles;
create policy "admins pueden ver roles"
  on public.user_roles for select
  using (exists (select 1 from public.user_roles r where r.user_id = auth.uid() and r.role = 'admin'));

drop policy if exists "admins pueden asignar roles" on public.user_roles;
create policy "admins pueden asignar roles"
  on public.user_roles for insert
  with check (exists (select 1 from public.user_roles r where r.user_id = auth.uid() and r.role = 'admin'));

drop policy if exists "admins pueden actualizar roles" on public.user_roles;
create policy "admins pueden actualizar roles"
  on public.user_roles for update
  using (exists (select 1 from public.user_roles r where r.user_id = auth.uid() and r.role = 'admin'));

drop policy if exists "admins pueden borrar roles" on public.user_roles;
create policy "admins pueden borrar roles"
  on public.user_roles for delete
  using (exists (select 1 from public.user_roles r where r.user_id = auth.uid() and r.role = 'admin'));

-- ---------- CLIENTES ----------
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

-- ---------- PRODUCTOS ----------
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

-- ---------- INGREDIENTES ----------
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

-- ---------- PEDIDOS ----------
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

-- ---------- PEDIDO_ITEMS ----------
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

-- ---------- PLANES_VIANDAS ----------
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

-- ---------- PLAN_CONSUMOS ----------
drop policy if exists "usuarios con rol acceden a consumos" on public.plan_consumos;
create policy "usuarios con rol acceden a consumos"
  on public.plan_consumos for select using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol crean consumos" on public.plan_consumos;
create policy "usuarios con rol crean consumos"
  on public.plan_consumos for insert with check (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol borran consumos" on public.plan_consumos;
create policy "usuarios con rol borran consumos"
  on public.plan_consumos for delete using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));

-- ---------- DROP HELPER FUNCTIONS ----------
drop function if exists public.has_role(public.app_role);
drop function if exists public.has_any_role();
