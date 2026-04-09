# OpCost — monorepo scaffold

Tech stack: Turborepo · Next.js 14 (App Router) · Expo + React Native · Supabase · Stripe

---

## Prerequisites

```bash
node --version   # 20+
npm --version    # 10+
# Install Supabase CLI
brew install supabase/tap/supabase   # macOS
# or: npm install -g supabase
```

---

## Step 1 — Root monorepo

```bash
mkdir opcost && cd opcost
git init
echo "node_modules\n.turbo\n.env*.local\n.env" > .gitignore
```

**`package.json`** (root)
```json
{
  "name": "opcost",
  "private": true,
  "workspaces": ["apps/*", "packages/*"],
  "scripts": {
    "dev": "turbo dev",
    "build": "turbo build",
    "type-check": "turbo type-check",
    "lint": "turbo lint"
  },
  "devDependencies": {
    "turbo": "^2.0.0",
    "typescript": "^5.4.0"
  }
}
```

**`turbo.json`**
```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".next/**", "dist/**", "!.next/cache/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "type-check": {
      "dependsOn": ["^build"]
    },
    "lint": {}
  }
}
```

**`tsconfig.base.json`**
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "exactOptionalPropertyTypes": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "noUncheckedIndexedAccess": true
  }
}
```

```bash
npm install
```

---

## Step 2 — Shared core package

```bash
mkdir -p packages/core/src/{types,lib,utils}
```

**`packages/core/package.json`**
```json
{
  "name": "@opcost/core",
  "version": "0.0.1",
  "private": true,
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "scripts": {
    "type-check": "tsc --noEmit"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.43.0",
    "stripe": "^16.0.0"
  },
  "devDependencies": {
    "typescript": "^5.4.0"
  }
}
```

**`packages/core/tsconfig.json`**
```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

Copy `packages/core/src/types/index.ts` from the types file (see second artifact).

**`packages/core/src/lib/supabase.server.ts`** — server-side client (service role)
```typescript
import { createClient } from '@supabase/supabase-js'

// Only use in Next.js API routes and cron jobs — never client-side
export function createSupabaseAdmin() {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('Missing Supabase server env vars')
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
}
```

**`packages/core/src/lib/supabase.client.ts`** — browser/RN client (anon key + session)
```typescript
import { createClient } from '@supabase/supabase-js'

export function createSupabaseBrowserClient(url: string, anonKey: string) {
  return createClient(url, anonKey, {
    auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
  })
}
```

**`packages/core/src/utils/money.ts`**
```typescript
// All monetary values stored in dollars (not cents) in our DB.
// Convert to cents only when calling Stripe.
export const toCents = (dollars: number): number => Math.round(dollars * 100)
export const toDollars = (cents: number): number => cents / 100
export const formatMoney = (dollars: number): string =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(dollars)
```

**`packages/core/src/index.ts`**
```typescript
export * from './types'
export * from './lib/supabase.client'
export * from './utils/money'
// Note: do NOT re-export supabase.server — it uses process.env and must stay server-side
```

---

## Step 3 — Next.js web app

```bash
cd apps
npx create-next-app@latest web \
  --typescript \
  --app \
  --tailwind \
  --src-dir \
  --import-alias "@/*" \
  --no-eslint
cd web
```

Add the core package:

**`apps/web/package.json`** — add to dependencies:
```json
{
  "dependencies": {
    "@opcost/core": "*",
    "@supabase/ssr": "^0.4.0",
    "stripe": "^16.0.0"
  }
}
```

**`apps/web/tsconfig.json`** — extend base:
```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

**`apps/web/src/lib/supabase/server.ts`**
```typescript
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export function createClient() {
  const cookieStore = cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {}
        },
      },
    }
  )
}
```

**`apps/web/src/lib/supabase/middleware.ts`**
```typescript
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Refresh session — do not remove this
  const { data: { user } } = await supabase.auth.getUser()

  // Protect all routes except auth pages
  if (!user && !request.nextUrl.pathname.startsWith('/auth')) {
    const url = request.nextUrl.clone()
    url.pathname = '/auth/login'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
```

**`apps/web/src/middleware.ts`**
```typescript
import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function middleware(request: NextRequest) {
  return updateSession(request)
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/cron|api/webhooks).*)'],
}
```

Note: `/api/cron` and `/api/webhooks` are excluded — they use their own auth (CRON_SECRET and Stripe signature).

---

## Step 4 — Expo mobile app

```bash
cd ../..   # back to monorepo root
npx create-expo-app@latest apps/mobile --template blank-typescript
cd apps/mobile
```

**`apps/mobile/package.json`** — add to dependencies:
```json
{
  "dependencies": {
    "@opcost/core": "*",
    "@supabase/supabase-js": "^2.43.0",
    "expo-secure-store": "~13.0.0"
  }
}
```

**`apps/mobile/metro.config.js`** — critical for monorepo resolution
```javascript
const { getDefaultConfig } = require('expo/metro-config')
const path = require('path')

const projectRoot = __dirname
const monorepoRoot = path.resolve(projectRoot, '../..')

const config = getDefaultConfig(projectRoot)

// Watch all files across the monorepo
config.watchFolders = [monorepoRoot]

// Resolve packages from both local and root node_modules
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
]

module.exports = config
```

Without this file, `import { Task } from '@opcost/core'` will throw a module resolution error on mobile.

**`apps/mobile/lib/supabase.ts`**
```typescript
import { createSupabaseBrowserClient } from '@opcost/core'
import * as SecureStore from 'expo-secure-store'

const ExpoSecureStoreAdapter = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
}

export const supabase = createSupabaseBrowserClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!,
)

// Override storage with SecureStore so auth tokens are encrypted at rest
// @ts-expect-error — patching internal storage post-init
supabase.auth.storage = ExpoSecureStoreAdapter
```

---

## Step 5 — Supabase local setup

```bash
cd ../..   # monorepo root
npx supabase init
npx supabase start   # starts local Postgres + Auth + Studio
```

Studio runs at http://localhost:54323 — use it to verify migrations.

Create your first migration:
```bash
npx supabase migration new initial_schema
# Edit the generated file in supabase/migrations/
# Paste the schema SQL from the database design
npx supabase db push   # applies to local
```

Generate TypeScript types from schema (run after every migration):
```bash
npx supabase gen types typescript \
  --local \
  > packages/core/src/types/database.generated.ts
```

Import the generated type in `packages/core/src/lib/supabase.client.ts`:
```typescript
import type { Database } from '../types/database.generated'
// pass as generic: createClient<Database>(url, key)
```

Link to your remote Supabase project when ready:
```bash
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push   # pushes migrations to remote
```

---

## Step 6 — Environment variables

**`.env.example`** (root — commit this)
```
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=        # server-side only — never expose to client

# Stripe
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_SECRET_KEY=                # server-side only
STRIPE_WEBHOOK_SECRET=            # from: stripe listen --print-secret

# Cron auth
CRON_SECRET=                      # random 32-char string — Vercel sets this automatically

# Expo — mirrors NEXT_PUBLIC_ vars with EXPO_PUBLIC_ prefix
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=
```

```bash
cp .env.example .env.local
# Fill in values from: Supabase dashboard → Settings → API
#                      Stripe dashboard → Developers → API keys
```

For the Stripe webhook secret during local development:
```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
# This prints the webhook secret — paste into STRIPE_WEBHOOK_SECRET
```

---

## Step 7 — Install and verify

```bash
# From monorepo root
npm install   # installs all workspaces

# Type-check everything
npm run type-check

# Start web dev server
npm run dev -- --filter=web

# Start mobile (separate terminal)
npm run dev -- --filter=mobile
# or: cd apps/mobile && npx expo start
```

If Metro throws a module resolution error on `@opcost/core`, double-check `metro.config.js` exists in `apps/mobile` and that `npm install` was run from the monorepo root (not inside `apps/mobile`).

---

## What's next

With the scaffold done, build in this order:

1. **Schema migration** — paste the 6-table SQL into `supabase/migrations/`, run `supabase db push`, generate types
2. **Auth** — Supabase Auth with Google + Apple on both web and mobile
3. **Stripe onboarding** — SetupIntent card collection during mobile onboarding
4. **Core task CRUD** — `POST/GET/PATCH /api/tasks` with RLS enforcing user isolation
5. **Charge engine** — hourly cron with Stripe PaymentIntent off_session charges
