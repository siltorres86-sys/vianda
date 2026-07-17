# 🍲 ViandasPro

Plataforma de gestión para rotiserías y negocios de viandas: pedidos, clientes,
planes de viandas mensuales, stock (ingredientes y comidas preparadas), reportes
y administración de usuarios con roles (admin / staff).

## Stack

- Frontend: React 18 + TypeScript + Vite + Tailwind CSS
- Backend: Supabase (PostgreSQL + Auth + Row Level Security + Edge Functions)

---

## 1. Crear el proyecto en Supabase

1. Entrá a https://supabase.com y creá un proyecto nuevo (elegí una región cercana, ej. São Paulo).
2. Andá a **Project Settings > API** y copiá:
   - `Project URL`
   - `anon public key`
   - `service_role key` (¡no la compartas, no va en el frontend!)
3. Andá a **SQL Editor > New query**, pegá el contenido completo de `supabase/schema.sql`
   y ejecutalo. Esto crea las tablas, los roles, las políticas de seguridad (RLS) y carga
   datos de prueba.

## 2. Crear el primer usuario administrador (de forma segura)

No conviene poner el email/contraseña del primer admin dentro del código del frontend,
porque cualquiera podría verlo abriendo las herramientas de desarrollador del navegador.
En su lugar, lo creamos una sola vez desde tu computadora con la `service_role key`:

```bash
cd scripts
npm install @supabase/supabase-js

SUPABASE_URL=https://TU-PROYECTO.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=TU_SERVICE_ROLE_KEY \
ADMIN_EMAIL=torresbau2@gmail.com \
ADMIN_PASSWORD='Maximina13!' \
node bootstrap-admin.mjs
```

Esto crea el usuario `torresbau2@gmail.com` con esa contraseña y le asigna el rol `admin`.
Es seguro correrlo más de una vez (no lo duplica).

**Importante:** una vez que puedas entrar a la app, cambiá la contraseña desde
**Supabase Dashboard > Authentication > Users** (o agregá una pantalla de "cambiar contraseña"
más adelante) y borrá ese comando de tu historial de terminal si tiene la contraseña real.

## 3. Desplegar las Edge Functions

Estas funciones permiten que la pantalla "Usuarios y permisos" liste usuarios y les
asigne roles (esto requiere la service_role key, que solo puede usarse del lado servidor).

```bash
npm install -g supabase
supabase login
supabase link --project-ref TU_PROJECT_REF
supabase functions deploy list-users
supabase functions deploy update-role
```

Las funciones usan automáticamente las variables `SUPABASE_URL` y
`SUPABASE_SERVICE_ROLE_KEY` que Supabase inyecta solo; no hace falta configurarlas a mano.

## 4. Configurar el frontend

```bash
cp .env.example .env
```

Completá `.env` con tu `Project URL` y tu `anon public key` (nunca la service_role key acá):

```
VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-key
```

Instalar y correr en desarrollo:

```bash
npm install
npm run dev
```

Abrí http://localhost:5173, ingresá con `torresbau2@gmail.com` y la contraseña que
configuraste, y ya vas a ver el panel completo.

## 5. Desplegar a producción

La forma más simple es con **Vercel**:

1. Subí esta carpeta a un repositorio de GitHub.
2. Entrá a https://vercel.com, "Add New Project" y elegí el repo.
3. En "Environment Variables" agregá `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
4. Deploy. Vercel detecta Vite automáticamente (build: `npm run build`, output: `dist`).

También funciona igual en Netlify o Cloudflare Pages con los mismos pasos.

---

## Cómo funciona el sistema de roles

- Tabla `user_roles`: cada fila vincula un `user_id` con un rol (`admin` o `staff`).
- Un usuario **sin ninguna fila** en `user_roles` puede iniciar sesión pero no ve ni
  puede leer/escribir ninguna tabla de negocio (pedidos, clientes, stock, etc.) — las
  políticas RLS de Postgres lo bloquean directamente en la base de datos, no solo en
  el frontend.
- Solo un `admin` puede entrar a "Usuarios y permisos" y asignar/quitar roles.
- El primer admin se crea con el script `bootstrap-admin.mjs` (paso 2). Cualquier otro
  admin o staff se agrega después desde la propia app.

## Estructura del proyecto

```
viandaspro/
├── supabase/
│   ├── schema.sql              # tablas, roles, RLS, datos de prueba
│   └── functions/
│       ├── list-users/         # Edge Function: listar usuarios (solo admin)
│       └── update-role/        # Edge Function: asignar/quitar rol, borrar usuario
├── scripts/
│   └── bootstrap-admin.mjs     # crea el primer admin de forma segura
├── src/
│   ├── pages/                  # Dashboard, Pedidos, Clientes, Viandas, Stock, Reportes, Usuarios
│   ├── components/layout/      # Sidebar + Layout responsive
│   ├── contexts/AuthContext.tsx
│   ├── lib/supabaseClient.ts
│   └── types/
└── README.md
```

## Datos de prueba incluidos

El `schema.sql` carga automáticamente:
- 3 clientes de ejemplo
- 4 comidas preparadas (viandas, milanesa, tarta)
- 5 ingredientes con stock
- 1 pedido pendiente
- 1 plan de viandas mensual en curso (15/20 días consumidos)

Podés borrar estos datos desde la app en cualquier momento.
