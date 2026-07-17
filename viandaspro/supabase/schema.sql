-- =========================================================
-- ViandasPro - Schema completo (Supabase / PostgreSQL)
-- =========================================================
-- Cómo usarlo: pegar en el SQL Editor de tu proyecto Supabase
-- y ejecutar una sola vez (Database > SQL Editor > New query).
-- Idempotente: seguro de re-ejecutar.
-- =========================================================

-- ---------- EXTENSIONES ----------
create extension if not exists "pgcrypto";

-- ---------- ROLES ----------
do $$ begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type public.app_role as enum ('admin', 'staff');
  end if;
end $$;

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

-- Función helper: ¿el usuario actual es admin?
-- SECURITY DEFINER para poder leer user_roles desde las políticas RLS
-- sin que el usuario necesite SELECT directo sobre user_roles.
-- EXECUTE se revoca de anon/public para que no sea invocable vía REST
-- sin sesión; se concede a authenticated para que las políticas funcionen.
-- La función solo devuelve info del propio auth.uid(), no filtra datos
-- de otros usuarios.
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
grant execute on function public.is_admin() to authenticated;

alter table public.user_roles enable row level security;

-- Solo admins pueden ver/modificar la tabla de roles (usa is_admin para
-- evitar recursión infinita: las políticas de user_roles no pueden
-- consultar user_roles directamente).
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

-- ---------- CLIENTES ----------
create table if not exists public.clientes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  telefono text,
  direccion text,
  observaciones text,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id)
);

alter table public.clientes enable row level security;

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

-- ---------- PRODUCTOS (comidas preparadas / menú) ----------
create table if not exists public.productos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  categoria text not null default 'General',
  precio numeric(10,2) not null default 0,
  stock_actual numeric(10,2) not null default 0,
  stock_minimo numeric(10,2) not null default 0,
  unidad text not null default 'unidad',
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.productos enable row level security;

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

-- ---------- INGREDIENTES (stock de materia prima) ----------
create table if not exists public.ingredientes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  cantidad_disponible numeric(10,2) not null default 0,
  unidad text not null default 'kg',
  stock_minimo numeric(10,2) not null default 0,
  created_at timestamptz not null default now()
);

alter table public.ingredientes enable row level security;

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
do $$ begin
  if not exists (select 1 from pg_type where typname = 'estado_pedido') then
    create type public.estado_pedido as enum ('pendiente', 'en_preparacion', 'listo', 'entregado', 'cancelado');
  end if;
end $$;

create table if not exists public.pedidos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid references public.clientes(id) on delete set null,
  estado public.estado_pedido not null default 'pendiente',
  total numeric(10,2) not null default 0,
  notas text,
  fecha_entrega timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id)
);

create table if not exists public.pedido_items (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references public.pedidos(id) on delete cascade,
  producto_id uuid references public.productos(id) on delete set null,
  nombre_producto text not null,
  cantidad numeric(10,2) not null default 1,
  precio_unitario numeric(10,2) not null default 0
);

alter table public.pedidos enable row level security;
alter table public.pedido_items enable row level security;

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

-- ---------- PLANES DE VIANDAS MENSUALES ----------
create table if not exists public.planes_viandas (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  dias_totales integer not null default 20,
  dias_consumidos integer not null default 0,
  precio_plan numeric(10,2) not null default 0,
  monto_pagado numeric(10,2) not null default 0,
  fecha_inicio date not null default current_date,
  fecha_fin date,
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.planes_viandas enable row level security;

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

-- Registro de cada consumo diario dentro de un plan
create table if not exists public.plan_consumos (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.planes_viandas(id) on delete cascade,
  fecha date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.plan_consumos enable row level security;

drop policy if exists "usuarios con rol acceden a consumos" on public.plan_consumos;
create policy "usuarios con rol acceden a consumos"
  on public.plan_consumos for select using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol crean consumos" on public.plan_consumos;
create policy "usuarios con rol crean consumos"
  on public.plan_consumos for insert with check (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));
drop policy if exists "usuarios con rol borran consumos" on public.plan_consumos;
create policy "usuarios con rol borran consumos"
  on public.plan_consumos for delete using (exists (select 1 from public.user_roles r where r.user_id = auth.uid()));

-- ---------- ÍNDICES ----------
create index if not exists idx_pedidos_estado on public.pedidos(estado);
create index if not exists idx_pedidos_created_at on public.pedidos(created_at);
create index if not exists idx_pedido_items_pedido on public.pedido_items(pedido_id);
create index if not exists idx_planes_cliente on public.planes_viandas(cliente_id);
create index if not exists idx_plan_consumos_plan on public.plan_consumos(plan_id);

-- ---------- MIGRACIÓN DE USUARIOS EXISTENTES ----------
-- Si ya tenías usuarios creados antes de este esquema, se les asigna
-- rol admin automáticamente para no perder acceso. Los usuarios NUEVOS
-- que se registren después NO obtienen rol hasta que un admin se lo asigne.
insert into public.user_roles (user_id, role)
select id, 'admin'::public.app_role
from auth.users
on conflict (user_id, role) do nothing;

-- ---------- DATOS DE PRUEBA ----------
insert into public.clientes (nombre, telefono, direccion, observaciones)
select * from (values
  ('María Gómez', '3834111222', 'San Martín 450, Catamarca', 'Sin cebolla'),
  ('Carlos Pérez', '3834222333', 'Av. Belgrano 1200', 'Cliente frecuente'),
  ('Lucía Fernández', '3834333444', 'Sarmiento 88', null)
) as v(nombre, telefono, direccion, observaciones)
where not exists (select 1 from public.clientes limit 1);

insert into public.productos (nombre, categoria, precio, stock_actual, stock_minimo, unidad)
select * from (values
  ('Vianda pollo con puré', 'Viandas', 3500, 12, 5, 'unidad'),
  ('Vianda carne con arroz', 'Viandas', 3800, 8, 5, 'unidad'),
  ('Milanesa con ensalada', 'Platos', 4200, 6, 3, 'unidad'),
  ('Tarta de verdura', 'Tartas', 3000, 2, 4, 'unidad')
) as v(nombre, categoria, precio, stock_actual, stock_minimo, unidad)
where not exists (select 1 from public.productos limit 1);

insert into public.ingredientes (nombre, cantidad_disponible, unidad, stock_minimo)
select * from (values
  ('Pechuga de pollo', 8, 'kg', 5),
  ('Carne picada', 4, 'kg', 5),
  ('Papa', 15, 'kg', 10),
  ('Arroz', 20, 'kg', 8),
  ('Aceite', 3, 'litro', 5)
) as v(nombre, cantidad_disponible, unidad, stock_minimo)
where not exists (select 1 from public.ingredientes limit 1);

insert into public.pedidos (cliente_id, estado, total, notas, created_by)
select c.id, 'pendiente'::public.estado_pedido, 3500, 'Entregar a la tarde', null
from public.clientes c
where c.nombre = 'María Gómez'
  and not exists (select 1 from public.pedidos limit 1);

insert into public.planes_viandas (cliente_id, dias_totales, dias_consumidos, precio_plan, monto_pagado, fecha_inicio, fecha_fin)
select c.id, 20, 15, 60000, 60000, current_date - interval '15 days', current_date + interval '5 days'
from public.clientes c
where c.nombre = 'Carlos Pérez'
  and not exists (select 1 from public.planes_viandas limit 1);
