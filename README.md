# OmniBuy / ProdControl

Control de compras y producción de planta. Espeja el maestro de proveedores
y subfamilias contables del ERP **Libertya** y agrega el control operativo
satélite descripto en `docs/ARQUITECTURA.md` (artículos con stock mínimo,
proyectos/centros de costo, presupuestos por subfamilia, BOM, registro de
faena y el circuito completo de solicitudes → cotizaciones → aprobación →
compra → recepción → facturación → pago).

**Estado de esta etapa**: pantallas funcionales con datos reales en
Supabase, sin conexión al ERP todavía. Los puntos donde se conecta Libertya
están aislados en `src/lib/integrations/libertya/` — ver ese README para el
detalle de qué falta.

## Stack

- Next.js 14 (App Router) + TypeScript + Tailwind
- Supabase (Postgres + Auth + Row Level Security)
- Deploy previsto en Vercel; el circuito completo también puede correr en
  un servidor local/on-prem (ver más abajo) mientras se conecta Libertya.

## Puesta en marcha

### 1. Crear el proyecto en Supabase

1. Crear un proyecto nuevo en [supabase.com](https://supabase.com) (o usar
   una instancia self-hosted).
2. En **Project Settings → API**, copiar `Project URL`, `anon public key` y
   `service_role key`.

### 2. Variables de entorno

```bash
cp .env.example .env.local
```

Completar `.env.local` con los valores del paso anterior. `SUPABASE_SERVICE_ROLE_KEY`
y `LIBERTYA_SYNC_TOKEN` son server-only: no llevan el prefijo `NEXT_PUBLIC_`
y no deben exponerse al browser.

### 3. Correr el schema SQL

Con la [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started)
ya instalada:

```bash
npx supabase login
npx supabase link --project-ref <tu-project-ref>
npx supabase db push
```

Esto aplica, en orden, todo lo que hay en `supabase/migrations/`. Si
preferís no instalar la CLI, se puede pegar el contenido de cada archivo de
`supabase/migrations/` (en orden) en el **SQL Editor** del panel de
Supabase.

Para cargar datos de ejemplo (sectores, subfamilias, proveedores,
artículos, un proyecto y presupuestos), correr también el contenido de
`supabase/seed.sql` en el SQL Editor.

### 4. Crear el primer usuario y asignarle rol

1. En **Authentication → Users** del panel de Supabase, crear un usuario
   (email + password). Un trigger (`handle_new_user`, ver migración 0002)
   le crea automáticamente una fila en `perfiles` con rol `solicitante`.
2. En **Table Editor → perfiles**, editar esa fila: poner `rol = 'admin'`
   y, si corresponde, un `sector_id`. Desde acá administrás el resto de
   los roles (`solicitante`, `compras`, `jefatura`, `gerencia`,
   `administracion`, `tesoreria`, `admin`) a medida que se cargan los
   usuarios reales.

### 5. Correr en local

```bash
npm install
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000) — redirige a
`/login` si no hay sesión, y a `/dashboard` una vez logueado, mostrando la
vista correspondiente al rol del usuario.

### 6. Deploy

- **Vercel**: importar el repo, cargar las mismas variables de entorno de
  `.env.local` en Project Settings → Environment Variables, y deployar.
- **Servidor local/on-prem** (para cuando se conecte Libertya en la red
  interna): `npm run build && npm run start` sirve la app en el puerto
  3000 de cualquier máquina con Node 18+; solo necesita alcanzar el
  proyecto Supabase (cloud o self-hosted) por HTTPS.

## Estructura del proyecto

```
src/
  app/
    login/                  Login (Server Action contra Supabase Auth)
    auth/signout/           Route handler de logout
    dashboard/              Layout + dispatcher de vistas por rol
      _views/                 Una vista por rol (solicitante, compras, jefatura, ...)
    api/integrations/libertya/  Endpoints HTTP del enchufe con el ERP
  components/dashboard/     Piezas de UI compartidas (StatCard, badges, etc.)
  lib/
    supabase/                Clientes (browser/server/middleware/admin) + tipos
    auth/                    Helper para leer el perfil (rol + sector) del usuario actual
    integrations/libertya/   Todo lo específico de la integración con el ERP
    estado-solicitud.ts      Labels/colores de estados y roles
    format.ts                Helpers de formato (moneda, fecha)
supabase/
  migrations/               Schema, funciones/triggers y RLS (en orden)
  seed.sql                  Datos de ejemplo
docs/
  ARQUITECTURA.md           Mapeo del modelo de datos y decisiones técnicas
  METODOLOGIA.md            El paso a paso del proceso de negocio, para el handoff
```

## Roles

`solicitante`, `compras`, `jefatura`, `gerencia`, `administracion`,
`tesoreria`, `admin`. El rol y el sector de cada usuario viven en
`public.perfiles` y determinan tanto qué ve el Dashboard como qué puede
leer/escribir cada uno vía Row Level Security (ver
`supabase/migrations/20260101000003_rls.sql`).
