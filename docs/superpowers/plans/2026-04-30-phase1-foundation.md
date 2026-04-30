# Phase 1 — Identity & Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Scaffold the EBOS multi-tenant SaaS foundation with auth, tenant isolation, branding wizard, and admin dashboards — zero storefront, purely infrastructure and admin UI.

**Architecture:** create-t3-app bootstrap in `ebos/` subdirectory of the repo root; dark sidebar design system with slate blue accent via shadcn/ui + Tailwind tokens; Prisma + Supabase PostgreSQL with NextAuth v5 JWT auth and tRPC for all API routes; Vercel Edge Config for zero-latency tenant domain resolution.

**Tech Stack:** Next.js 14+ App Router, TypeScript strict, Tailwind CSS v3, Prisma v5+, NextAuth.js v5, tRPC v11, shadcn/ui, Resend + React Email, Zod, Cloudinary, pnpm, Vercel

**Spec:** `docs/superpowers/specs/2026-04-30-phase1-foundation-design.md`

---

## File Map

Files to create (all paths relative to `ebos/`):

```
ebos/
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   └── verify/page.tsx
│   │   ├── (platform)/
│   │   │   └── admin/
│   │   │       ├── login/page.tsx
│   │   │       ├── page.tsx
│   │   │       ├── tenants/page.tsx
│   │   │       └── tenants/[id]/page.tsx
│   │   ├── (tenant)/
│   │   │   └── [tenant]/
│   │   │       └── dashboard/
│   │   │           ├── layout.tsx
│   │   │           ├── page.tsx
│   │   │           └── setup/page.tsx
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/route.ts
│   │   │   └── trpc/[trpc]/route.ts
│   │   ├── globals.css
│   │   └── layout.tsx
│   ├── components/
│   │   ├── ui/              ← shadcn base components
│   │   ├── platform/
│   │   │   └── AdminLayout.tsx
│   │   └── tenant/
│   │       └── DashboardLayout.tsx
│   ├── lib/
│   │   ├── prisma.ts
│   │   ├── auth.ts
│   │   ├── utils/
│   │   │   └── slug.ts
│   │   ├── email/
│   │   │   └── send.ts
│   │   ├── gates.ts
│   │   ├── audit.ts
│   │   └── trpc/
│   │       ├── context.ts
│   │       ├── router.ts
│   │       └── routers/
│   │           ├── auth.ts
│   │           ├── tenant.ts
│   │           └── user.ts
│   └── emails/
│       ├── welcome.tsx
│       ├── email-verification.tsx
│       └── password-reset.tsx
├── middleware.ts
├── tailwind.config.ts
└── .env.local
```

---

## Task 1: Bootstrap

**Files:**
- Create: `ebos/` (entire project via create-t3-app)
- Modify: `ebos/package.json` (add extra deps)

- [ ] **Step 1: Run create-t3-app**

Run from the repo root (`/Users/thabomollomponya/Dev/shipa`):

```bash
pnpm create t3-app@latest ebos \
  --nextAuth \
  --prisma \
  --trpc \
  --tailwind \
  --appRouter \
  --noGit
```

When prompted:
- TypeScript: **Yes**
- Import alias: **Yes** (default `~/`)

- [ ] **Step 2: Install extra dependencies**

```bash
cd ebos
pnpm add resend @react-email/components zod cloudinary bcryptjs
pnpm add -D @types/bcryptjs
```

- [ ] **Step 3: Initialize shadcn/ui**

```bash
pnpm dlx shadcn@latest init
```

When prompted:
- Style: **Default**
- Base color: **Slate**
- CSS variables: **Yes**

- [ ] **Step 4: Add required shadcn components**

```bash
pnpm dlx shadcn@latest add button input label card badge separator avatar tooltip
pnpm dlx shadcn@latest add dropdown-menu dialog alert-dialog form
pnpm dlx shadcn@latest add table tabs progress
```

- [ ] **Step 5: Verify dev server starts**

```bash
pnpm dev
```

Expected: Server running at `http://localhost:3000` with default T3 page.

- [ ] **Step 6: Commit**

```bash
git add ebos/
git commit -m "feat: bootstrap Phase 1 with create-t3-app, shadcn/ui"
```

---

## Task 2: Folder Restructure

**Files:**
- Move/create: `ebos/src/app/` subdirectories
- Delete: default T3 page content

- [ ] **Step 1: Create route group directories**

```bash
cd ebos/src/app
mkdir -p "(auth)/login" "(auth)/register" "(auth)/verify"
mkdir -p "(platform)/admin/login" "(platform)/admin/tenants"
mkdir -p "(tenant)/[tenant]/dashboard/setup"
```

- [ ] **Step 2: Create component directories**

```bash
mkdir -p src/components/platform
mkdir -p src/components/tenant
mkdir -p src/lib/utils src/lib/email src/lib/trpc/routers
mkdir -p src/emails
```

- [ ] **Step 3: Create placeholder page files**

```bash
# Auth pages
touch src/app/"(auth)"/login/page.tsx
touch src/app/"(auth)"/register/page.tsx
touch src/app/"(auth)"/verify/page.tsx

# Platform admin pages
touch src/app/"(platform)"/admin/page.tsx
touch src/app/"(platform)"/admin/login/page.tsx
touch src/app/"(platform)"/admin/tenants/page.tsx
mkdir -p src/app/"(platform)"/admin/tenants/\[id\]
touch src/app/"(platform)"/admin/tenants/\[id\]/page.tsx

# Tenant dashboard pages
touch src/app/"(tenant)"/\[tenant\]/dashboard/layout.tsx
touch src/app/"(tenant)"/\[tenant\]/dashboard/page.tsx
touch src/app/"(tenant)"/\[tenant\]/dashboard/setup/page.tsx
```

- [ ] **Step 4: Add placeholder exports to each page**

For each page created above, add the minimum export so Next.js doesn't error:

```typescript
// Example — repeat for each page with appropriate name
export default function LoginPage() {
  return <div>Login</div>
}
```

- [ ] **Step 5: Verify build still passes**

```bash
pnpm build
```

Expected: Build completes without errors.

- [ ] **Step 6: Commit**

```bash
git add .
git commit -m "feat: restructure app directory for multi-tenant route groups"
```

---

## Task 3: Design System

**Files:**
- Modify: `ebos/src/app/globals.css`
- Modify: `ebos/tailwind.config.ts`

- [ ] **Step 1: Replace globals.css with design tokens**

Replace the entire contents of `src/app/globals.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    /* Sidebar */
    --sidebar-bg: #1e293b;
    --sidebar-text: #94a3b8;
    --sidebar-active-bg: rgba(59, 130, 246, 0.15);
    --sidebar-active-text: #93c5fd;
    --sidebar-label: #475569;

    /* Accent */
    --accent: #3b82f6;
    --accent-hover: #2563eb;
    --accent-subtle: #eff6ff;

    /* Layout */
    --content-bg: #f8fafc;
    --card-bg: #ffffff;
    --border: #e2e8f0;

    /* Text */
    --text-primary: #0f172a;
    --text-secondary: #64748b;
    --text-muted: #94a3b8;

    /* Status */
    --success: #10b981;
    --warning: #f59e0b;
    --danger: #ef4444;

    /* shadcn overrides */
    --background: 248 250 252;
    --foreground: 15 23 42;
    --card: 255 255 255;
    --card-foreground: 15 23 42;
    --primary: 59 130 246;
    --primary-foreground: 255 255 255;
    --secondary: 239 246 255;
    --secondary-foreground: 37 99 235;
    --muted: 226 232 240;
    --muted-foreground: 100 116 139;
    --accent-shadcn: 239 246 255;
    --accent-foreground: 37 99 235;
    --destructive: 239 68 68;
    --destructive-foreground: 255 255 255;
    --border-shadcn: 226 232 240;
    --input: 226 232 240;
    --ring: 59 130 246;
    --radius: 0.5rem;
  }
}

@layer base {
  * {
    @apply border-border;
  }
  body {
    @apply bg-background text-foreground;
    font-family: 'Inter', system-ui, sans-serif;
    font-size: 13px;
  }
}
```

- [ ] **Step 2: Extend tailwind.config.ts with design tokens**

Replace the colors section inside `tailwind.config.ts`:

```typescript
import { type Config } from "tailwindcss";
import { fontFamily } from "tailwindcss/defaultTheme";

export default {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", ...fontFamily.sans],
      },
      colors: {
        sidebar: {
          bg: "#1e293b",
          text: "#94a3b8",
          "active-text": "#93c5fd",
          label: "#475569",
        },
        accent: {
          DEFAULT: "#3b82f6",
          hover: "#2563eb",
          subtle: "#eff6ff",
        },
        content: {
          bg: "#f8fafc",
        },
        card: {
          bg: "#ffffff",
        },
        text: {
          primary: "#0f172a",
          secondary: "#64748b",
          muted: "#94a3b8",
        },
        status: {
          success: "#10b981",
          warning: "#f59e0b",
          danger: "#ef4444",
        },
        border: {
          DEFAULT: "#e2e8f0",
        },
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        radius: "var(--radius)",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
```

- [ ] **Step 3: Install tailwindcss-animate (required by shadcn)**

```bash
pnpm add -D tailwindcss-animate
```

- [ ] **Step 4: Add Inter font to root layout**

Open `src/app/layout.tsx` and add the Inter import:

```typescript
import { Inter } from "next/font/google";
import "~/app/globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: "EBOS Commerce Platform",
  description: "Multi-tenant e-commerce for South African fashion retail",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  );
}
```

- [ ] **Step 5: Verify no hardcoded hex values remain in components**

```bash
grep -r "#[0-9a-fA-F]\{3,6\}" src/components/ui/ | grep -v "globals.css"
```

Expected: No output (shadcn components use CSS variables, not hardcoded hex).

- [ ] **Step 6: Commit**

```bash
git add .
git commit -m "feat: design system — Tailwind tokens, CSS variables, shadcn overrides"
```

---

## Task 4: Prisma Schema

**Files:**
- Modify: `ebos/prisma/schema.prisma`

- [ ] **Step 1: Write the full Phase 1 schema**

Replace `prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}

model Tenant {
  id        String   @id @default(cuid())
  name      String
  slug      String   @unique
  status    TenantStatus @default(ACTIVE)
  plan      TenantPlan   @default(STARTER)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  branding  TenantBranding?
  userRoles UserRole[]

  @@index([slug])
}

model TenantBranding {
  id              String  @id @default(cuid())
  tenantId        String  @unique
  logoUrl         String?
  primaryColor    String  @default("#0f172a")
  secondaryColor  String  @default("#64748b")
  accentColor     String  @default("#3b82f6")
  headingFont     String  @default("Inter")
  bodyFont        String  @default("Inter")
  themeLayout     ThemeLayout @default(MODERN)
  setupComplete   Boolean @default(false)

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)
}

model User {
  id            String    @id @default(cuid())
  email         String    @unique
  passwordHash  String
  name          String
  emailVerified DateTime?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  roles    UserRole[]
  sessions Session[]

  @@index([email])
}

model UserRole {
  id       String   @id @default(cuid())
  userId   String
  tenantId String?
  role     Role

  user   User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  tenant Tenant? @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([userId, tenantId])
  @@index([tenantId])
}

model Session {
  id           String   @id @default(cuid())
  userId       String
  expiresAt    DateTime
  createdAt    DateTime @default(now())
  lastActiveAt DateTime @default(now())

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
}

model VerificationToken {
  id        String   @id @default(cuid())
  email     String
  token     String   @unique
  type      TokenType
  expiresAt DateTime
  createdAt DateTime @default(now())

  @@index([token])
  @@index([email])
}

enum TenantStatus {
  ACTIVE
  SUSPENDED
  TRIAL
}

enum TenantPlan {
  STARTER
  GROWTH
  ENTERPRISE
}

enum Role {
  PLATFORM_ADMIN
  TENANT_ADMIN
  TENANT_STAFF
}

enum ThemeLayout {
  MODERN
  MINIMAL
}

enum TokenType {
  EMAIL_VERIFICATION
  PASSWORD_RESET
}
```

- [ ] **Step 2: Set up database environment variables**

Create `ebos/.env.local`:

```env
# Supabase connection pooling (for Prisma)
DATABASE_URL="postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true"
# Direct connection (for migrations)
DIRECT_URL="postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres"

NEXTAUTH_SECRET="generate-with-openssl-rand-base64-32"
NEXTAUTH_URL="https://ebos.co.za"

RESEND_API_KEY=""
CLOUDINARY_CLOUD_NAME=""
CLOUDINARY_API_KEY=""
CLOUDINARY_API_SECRET=""
PLATFORM_DOMAIN="ebos.co.za"
PLATFORM_ADMIN_EMAIL="admin@ebos.co.za"
EDGE_CONFIG=""
```

- [ ] **Step 3: Run migration**

```bash
pnpm prisma migrate dev --name init-phase1
```

Expected output:
```
✔ Generated Prisma Client
✔ Database is now in sync with your schema.
```

- [ ] **Step 4: Verify Prisma client generates cleanly**

```bash
pnpm prisma generate
```

Expected: `✔ Generated Prisma Client` with no type errors.

- [ ] **Step 5: Commit**

```bash
git add prisma/ .env.example
git commit -m "schema: Phase 1 Prisma models — Tenant, User, UserRole, Session, VerificationToken"
```

---

## Task 5: Core Lib Utilities

**Files:**
- Create: `ebos/src/lib/prisma.ts`
- Create: `ebos/src/lib/utils/slug.ts`
- Create: `ebos/src/lib/email/send.ts`
- Create: `ebos/src/lib/gates.ts`
- Create: `ebos/src/lib/audit.ts`

- [ ] **Step 1: Write Prisma singleton**

Create `src/lib/prisma.ts`:

```typescript
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
```

- [ ] **Step 2: Write slug utility**

Create `src/lib/utils/slug.ts`:

```typescript
export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 63);
}

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(slug);
}
```

- [ ] **Step 3: Write email send wrapper**

Create `src/lib/email/send.ts`:

```typescript
import { Resend } from "resend";
import { type ReactElement } from "react";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendEmail({
  to,
  subject,
  react,
}: {
  to: string;
  subject: string;
  react: ReactElement;
}) {
  const { data, error } = await resend.emails.send({
    from: "EBOS <noreply@ebos.co.za>",
    to,
    subject,
    react,
  });

  if (error) {
    throw new Error(`Failed to send email: ${error.message}`);
  }

  return data;
}
```

- [ ] **Step 4: Write stub gates and audit helpers**

Create `src/lib/gates.ts`:

```typescript
// Feature gate stubs — full implementation in Phase 5
export type Feature =
  | "pos"
  | "analytics"
  | "advanced_matching"
  | "custom_domain"
  | "api_access";

export function isFeatureEnabled(_tenantId: string, _feature: Feature): boolean {
  // Phase 5: query FeatureGate table per tenant plan
  return false;
}
```

Create `src/lib/audit.ts`:

```typescript
// Audit log stub — full implementation in Phase 5
export async function logAuditEvent(_params: {
  tenantId: string | null;
  userId: string;
  action: string;
  resource: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  // Phase 5: write to AuditLog table
  if (process.env.NODE_ENV === "development") {
    console.log("[audit]", _params.action, _params.resource);
  }
}
```

- [ ] **Step 5: Verify TypeScript compiles**

```bash
pnpm tsc --noEmit
```

Expected: No errors.

- [ ] **Step 6: Commit**

```bash
git add src/lib/
git commit -m "feat: core lib utilities — Prisma singleton, slug helper, email wrapper, gate/audit stubs"
```

---

## Task 6: tRPC Setup

**Files:**
- Modify: `ebos/src/server/api/trpc.ts` (T3 generates this)
- Create: `ebos/src/lib/trpc/context.ts`
- Create: `ebos/src/lib/trpc/router.ts`
- Create: `ebos/src/lib/trpc/routers/auth.ts` (stub)
- Create: `ebos/src/lib/trpc/routers/tenant.ts` (stub)
- Create: `ebos/src/lib/trpc/routers/user.ts` (stub)

T3 app generates `src/server/api/trpc.ts` and `src/server/api/root.ts`. We'll extend them rather than replace.

- [ ] **Step 1: Update tRPC context to include tenant context**

Open `src/server/api/trpc.ts` (T3 generated). Add tenant context helpers after the existing `createTRPCContext`:

```typescript
import { getServerAuthSession } from "~/server/auth";
import { prisma } from "~/lib/prisma";
import { TRPCError } from "@trpc/server";
import { type Role } from "@prisma/client";

export const createTRPCContext = async (opts: { headers: Headers }) => {
  const session = await getServerAuthSession();
  const tenantSlug = opts.headers.get("x-tenant-slug");

  let tenantId: string | null = null;
  let userRole: Role | null = null;

  if (session?.user?.id && tenantSlug) {
    const tenant = await prisma.tenant.findUnique({ where: { slug: tenantSlug } });
    if (tenant) {
      tenantId = tenant.id;
      const roleRecord = await prisma.userRole.findUnique({
        where: { userId_tenantId: { userId: session.user.id, tenantId: tenant.id } },
      });
      userRole = roleRecord?.role ?? null;
    }
  }

  return {
    session,
    prisma,
    tenantId,
    userRole,
    assertTenantMember: () => {
      if (!session?.user) throw new TRPCError({ code: "UNAUTHORIZED" });
      if (!tenantId) throw new TRPCError({ code: "UNAUTHORIZED", message: "No tenant context" });
      if (!userRole) throw new TRPCError({ code: "FORBIDDEN", message: "Not a member of this tenant" });
    },
    assertPlatformAdmin: () => {
      if (!session?.user) throw new TRPCError({ code: "UNAUTHORIZED" });
      if (userRole !== "PLATFORM_ADMIN" && session.user.role !== "PLATFORM_ADMIN") {
        throw new TRPCError({ code: "FORBIDDEN" });
      }
    },
  };
};

export type Context = Awaited<ReturnType<typeof createTRPCContext>>;
```

- [ ] **Step 2: Verify tRPC API route exists**

T3 creates `src/app/api/trpc/[trpc]/route.ts`. Open it and confirm it uses `createTRPCContext`. If not, update it:

```typescript
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { type NextRequest } from "next/server";
import { appRouter } from "~/server/api/root";
import { createTRPCContext } from "~/server/api/trpc";

const handler = (req: NextRequest) =>
  fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext: () => createTRPCContext({ headers: req.headers }),
    onError: ({ path, error }) => {
      if (process.env.NODE_ENV === "development") {
        console.error(`tRPC error on ${path ?? "<no-path>"}:`, error);
      }
    },
  });

export { handler as GET, handler as POST };
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
pnpm tsc --noEmit
```

Expected: No errors.

- [ ] **Step 4: Commit**

```bash
git add src/server/ src/app/api/trpc/
git commit -m "feat: tRPC context with tenant isolation and assertTenantMember helper"
```

---

## Task 7: NextAuth v5 Config

**Files:**
- Modify: `ebos/src/server/auth.ts` (T3 generates this)
- Create: `ebos/src/app/api/auth/[...nextauth]/route.ts`

- [ ] **Step 1: Replace auth.ts with NextAuth v5 credentials provider**

Replace `src/server/auth.ts`:

```typescript
import NextAuth, { type DefaultSession } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "~/lib/prisma";
import { type Role } from "@prisma/client";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      role: Role | null;
      tenantId: string | null;
    } & DefaultSession["user"];
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const user = await prisma.user.findUnique({
          where: { email: credentials.email as string },
          include: { roles: true },
        });

        if (!user) return null;

        const valid = await bcrypt.compare(
          credentials.password as string,
          user.passwordHash,
        );
        if (!valid) return null;
        if (!user.emailVerified) return null;

        const platformRole = user.roles.find((r) => r.tenantId === null);

        await prisma.session.create({
          data: {
            userId: user.id,
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          },
        });

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: platformRole?.role ?? null,
          tenantId: null,
        };
      },
    }),
  ],
  session: { strategy: "jwt", maxAge: 7 * 24 * 60 * 60 },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role: Role | null }).role;
      }
      return token;
    },
    session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as Role | null;
        session.user.tenantId = null;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
});

export const getServerAuthSession = () => auth();
```

- [ ] **Step 2: Create NextAuth API route**

Create `src/app/api/auth/[...nextauth]/route.ts`:

```typescript
import { handlers } from "~/server/auth";
export const { GET, POST } = handlers;
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
pnpm tsc --noEmit
```

Expected: No errors.

- [ ] **Step 4: Commit**

```bash
git add src/server/auth.ts src/app/api/auth/
git commit -m "feat: NextAuth v5 credentials provider with JWT sessions and platform admin role"
```

---

## Task 8: Auth tRPC Router

**Files:**
- Create: `ebos/src/server/api/routers/auth.ts`
- Modify: `ebos/src/server/api/root.ts`

- [ ] **Step 1: Write the auth router**

Create `src/server/api/routers/auth.ts`:

```typescript
import { z } from "zod";
import bcrypt from "bcryptjs";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";
import { prisma } from "~/lib/prisma";
import { sendEmail } from "~/lib/email/send";
import { generateSlug } from "~/lib/utils/slug";
import { EmailVerificationEmail } from "~/emails/email-verification";
import { WelcomeEmail } from "~/emails/welcome";
import { PasswordResetEmail } from "~/emails/password-reset";
import { TRPCError } from "@trpc/server";
import crypto from "crypto";

export const authRouter = createTRPCRouter({
  register: publicProcedure
    .input(
      z.object({
        name: z.string().min(2),
        email: z.string().email(),
        password: z.string().min(8),
        storeName: z.string().min(2),
      }),
    )
    .mutation(async ({ input }) => {
      const existing = await prisma.user.findUnique({ where: { email: input.email } });
      if (existing) throw new TRPCError({ code: "CONFLICT", message: "Email already registered" });

      const passwordHash = await bcrypt.hash(input.password, 12);
      const slug = generateSlug(input.storeName);

      const slugExists = await prisma.tenant.findUnique({ where: { slug } });
      if (slugExists) throw new TRPCError({ code: "CONFLICT", message: "Store name already taken" });

      const [user, tenant] = await prisma.$transaction(async (tx) => {
        const u = await tx.user.create({
          data: { name: input.name, email: input.email, passwordHash },
        });
        const t = await tx.tenant.create({
          data: {
            name: input.storeName,
            slug,
            branding: { create: {} },
            userRoles: { create: { userId: u.id, role: "TENANT_ADMIN" } },
          },
        });
        return [u, t] as const;
      });

      const token = crypto.randomBytes(32).toString("hex");
      await prisma.verificationToken.create({
        data: {
          email: user.email,
          token,
          type: "EMAIL_VERIFICATION",
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });

      const verifyUrl = `${process.env.NEXTAUTH_URL}/verify?token=${token}`;
      await sendEmail({
        to: user.email,
        subject: "Verify your EBOS account",
        react: EmailVerificationEmail({ name: user.name, verifyUrl }),
      });

      return { success: true, tenantSlug: tenant.slug };
    }),

  verifyEmail: publicProcedure
    .input(z.object({ token: z.string() }))
    .mutation(async ({ input }) => {
      const record = await prisma.verificationToken.findUnique({
        where: { token: input.token },
      });

      if (!record || record.type !== "EMAIL_VERIFICATION") {
        throw new TRPCError({ code: "NOT_FOUND", message: "Invalid token" });
      }
      if (record.expiresAt < new Date()) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Token expired" });
      }

      const user = await prisma.user.update({
        where: { email: record.email },
        data: { emailVerified: new Date() },
      });

      await prisma.verificationToken.delete({ where: { token: input.token } });

      await sendEmail({
        to: user.email,
        subject: "Welcome to EBOS!",
        react: WelcomeEmail({ name: user.name }),
      });

      return { success: true };
    }),

  requestPasswordReset: publicProcedure
    .input(z.object({ email: z.string().email() }))
    .mutation(async ({ input }) => {
      const user = await prisma.user.findUnique({ where: { email: input.email } });
      if (!user) return { success: true }; // Don't reveal existence

      await prisma.verificationToken.deleteMany({
        where: { email: input.email, type: "PASSWORD_RESET" },
      });

      const token = crypto.randomBytes(32).toString("hex");
      await prisma.verificationToken.create({
        data: {
          email: input.email,
          token,
          type: "PASSWORD_RESET",
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });

      const resetUrl = `${process.env.NEXTAUTH_URL}/login?reset=${token}`;
      await sendEmail({
        to: input.email,
        subject: "Reset your EBOS password",
        react: PasswordResetEmail({ name: user.name, resetUrl }),
      });

      return { success: true };
    }),

  resetPassword: publicProcedure
    .input(z.object({ token: z.string(), password: z.string().min(8) }))
    .mutation(async ({ input }) => {
      const record = await prisma.verificationToken.findUnique({
        where: { token: input.token },
      });

      if (!record || record.type !== "PASSWORD_RESET") {
        throw new TRPCError({ code: "NOT_FOUND", message: "Invalid token" });
      }
      if (record.expiresAt < new Date()) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Token expired" });
      }

      const passwordHash = await bcrypt.hash(input.password, 12);
      await prisma.user.update({
        where: { email: record.email },
        data: { passwordHash },
      });
      await prisma.verificationToken.delete({ where: { token: input.token } });

      return { success: true };
    }),
});
```

- [ ] **Step 2: Add auth router to root**

Open `src/server/api/root.ts` and add the auth router:

```typescript
import { createTRPCRouter } from "~/server/api/trpc";
import { authRouter } from "~/server/api/routers/auth";
import { tenantRouter } from "~/server/api/routers/tenant";
import { userRouter } from "~/server/api/routers/user";

export const appRouter = createTRPCRouter({
  auth: authRouter,
  tenant: tenantRouter,
  user: userRouter,
});

export type AppRouter = typeof appRouter;
```

- [ ] **Step 3: Create stub routers so root compiles**

Create `src/server/api/routers/tenant.ts`:

```typescript
import { createTRPCRouter } from "~/server/api/trpc";
export const tenantRouter = createTRPCRouter({});
```

Create `src/server/api/routers/user.ts`:

```typescript
import { createTRPCRouter } from "~/server/api/trpc";
export const userRouter = createTRPCRouter({});
```

- [ ] **Step 4: Verify TypeScript compiles**

```bash
pnpm tsc --noEmit
```

Expected: No errors.

- [ ] **Step 5: Commit**

```bash
git add src/server/api/
git commit -m "feat: auth tRPC router — register, verifyEmail, requestPasswordReset, resetPassword"
```

---

## Task 9: Tenant & User tRPC Routers

**Files:**
- Modify: `ebos/src/server/api/routers/tenant.ts`
- Modify: `ebos/src/server/api/routers/user.ts`

- [ ] **Step 1: Write tenant router**

Replace `src/server/api/routers/tenant.ts`:

```typescript
import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";
import { TRPCError } from "@trpc/server";
import { generateSlug } from "~/lib/utils/slug";

export const tenantRouter = createTRPCRouter({
  // Platform admin: list all tenants
  list: protectedProcedure.query(async ({ ctx }) => {
    ctx.assertPlatformAdmin();
    return ctx.prisma.tenant.findMany({
      include: { branding: true, _count: { select: { userRoles: true } } },
      orderBy: { createdAt: "desc" },
    });
  }),

  // Platform admin: get one tenant
  get: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      ctx.assertPlatformAdmin();
      const tenant = await ctx.prisma.tenant.findUnique({
        where: { id: input.id },
        include: { branding: true, userRoles: { include: { user: true } } },
      });
      if (!tenant) throw new TRPCError({ code: "NOT_FOUND" });
      return tenant;
    }),

  // Platform admin: suspend or activate
  setStatus: protectedProcedure
    .input(z.object({ id: z.string(), status: z.enum(["ACTIVE", "SUSPENDED"]) }))
    .mutation(async ({ ctx, input }) => {
      ctx.assertPlatformAdmin();
      return ctx.prisma.tenant.update({
        where: { id: input.id },
        data: { status: input.status },
      });
    }),

  // Platform admin: create tenant directly
  create: protectedProcedure
    .input(z.object({ name: z.string().min(2), plan: z.enum(["STARTER", "GROWTH", "ENTERPRISE"]) }))
    .mutation(async ({ ctx, input }) => {
      ctx.assertPlatformAdmin();
      const slug = generateSlug(input.name);
      return ctx.prisma.tenant.create({
        data: { name: input.name, slug, plan: input.plan, branding: { create: {} } },
      });
    }),

  // Tenant member: get current tenant
  getCurrent: protectedProcedure.query(async ({ ctx }) => {
    ctx.assertTenantMember();
    return ctx.prisma.tenant.findUnique({
      where: { id: ctx.tenantId! },
      include: { branding: true },
    });
  }),

  // Tenant admin: update branding
  updateBranding: protectedProcedure
    .input(
      z.object({
        logoUrl: z.string().url().optional(),
        primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
        secondaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
        accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
        headingFont: z.string().optional(),
        bodyFont: z.string().optional(),
        themeLayout: z.enum(["MODERN", "MINIMAL"]).optional(),
        setupComplete: z.boolean().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      ctx.assertTenantMember();
      return ctx.prisma.tenantBranding.update({
        where: { tenantId: ctx.tenantId! },
        data: input,
      });
    }),
});
```

- [ ] **Step 2: Write user router**

Replace `src/server/api/routers/user.ts`:

```typescript
import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";

export const userRouter = createTRPCRouter({
  me: protectedProcedure.query(async ({ ctx }) => {
    return ctx.prisma.user.findUnique({
      where: { id: ctx.session.user.id },
      select: { id: true, name: true, email: true, emailVerified: true, createdAt: true },
    });
  }),

  updateProfile: protectedProcedure
    .input(z.object({ name: z.string().min(2) }))
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.user.update({
        where: { id: ctx.session.user.id },
        data: { name: input.name },
        select: { id: true, name: true, email: true },
      });
    }),
});
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
pnpm tsc --noEmit
```

Expected: No errors.

- [ ] **Step 4: Commit**

```bash
git add src/server/api/routers/
git commit -m "feat: tenant and user tRPC routers with tenant isolation and platform admin guards"
```

---

## Task 10: Email Templates

**Files:**
- Create: `ebos/src/emails/welcome.tsx`
- Create: `ebos/src/emails/email-verification.tsx`
- Create: `ebos/src/emails/password-reset.tsx`

- [ ] **Step 1: Write welcome email**

Create `src/emails/welcome.tsx`:

```tsx
import {
  Body, Container, Head, Heading, Hr, Html, Link, Preview, Section, Text,
} from "@react-email/components";

export function WelcomeEmail({ name }: { name: string }) {
  return (
    <Html>
      <Head />
      <Preview>Welcome to EBOS — your store is ready</Preview>
      <Body style={{ backgroundColor: "#f8fafc", fontFamily: "Inter, sans-serif" }}>
        <Container style={{ maxWidth: "560px", margin: "40px auto", backgroundColor: "#ffffff", borderRadius: "8px", border: "1px solid #e2e8f0", padding: "40px" }}>
          <Text style={{ fontSize: "13px", fontWeight: "700", color: "#3b82f6", marginBottom: "24px" }}>EBOS</Text>
          <Heading style={{ fontSize: "20px", fontWeight: "700", color: "#0f172a", margin: "0 0 16px" }}>
            Welcome, {name}
          </Heading>
          <Text style={{ fontSize: "13px", color: "#374151", lineHeight: "1.6" }}>
            Your EBOS store is set up and ready. Log in to complete your store branding and start adding products.
          </Text>
          <Section style={{ marginTop: "24px" }}>
            <Link href={`${process.env.NEXTAUTH_URL}`} style={{ backgroundColor: "#3b82f6", color: "#ffffff", padding: "10px 20px", borderRadius: "6px", fontSize: "13px", fontWeight: "600", textDecoration: "none" }}>
              Go to dashboard
            </Link>
          </Section>
          <Hr style={{ borderColor: "#e2e8f0", margin: "32px 0 16px" }} />
          <Text style={{ fontSize: "11px", color: "#94a3b8" }}>EBOS Commerce Platform · noreply@ebos.co.za</Text>
        </Container>
      </Body>
    </Html>
  );
}

export default WelcomeEmail;
```

- [ ] **Step 2: Write email verification template**

Create `src/emails/email-verification.tsx`:

```tsx
import {
  Body, Container, Head, Heading, Hr, Html, Link, Preview, Section, Text,
} from "@react-email/components";

export function EmailVerificationEmail({ name, verifyUrl }: { name: string; verifyUrl: string }) {
  return (
    <Html>
      <Head />
      <Preview>Verify your EBOS account email</Preview>
      <Body style={{ backgroundColor: "#f8fafc", fontFamily: "Inter, sans-serif" }}>
        <Container style={{ maxWidth: "560px", margin: "40px auto", backgroundColor: "#ffffff", borderRadius: "8px", border: "1px solid #e2e8f0", padding: "40px" }}>
          <Text style={{ fontSize: "13px", fontWeight: "700", color: "#3b82f6", marginBottom: "24px" }}>EBOS</Text>
          <Heading style={{ fontSize: "20px", fontWeight: "700", color: "#0f172a", margin: "0 0 16px" }}>
            Verify your email, {name}
          </Heading>
          <Text style={{ fontSize: "13px", color: "#374151", lineHeight: "1.6" }}>
            Click the button below to verify your email address and activate your EBOS account. This link expires in 24 hours.
          </Text>
          <Section style={{ marginTop: "24px" }}>
            <Link href={verifyUrl} style={{ backgroundColor: "#3b82f6", color: "#ffffff", padding: "10px 20px", borderRadius: "6px", fontSize: "13px", fontWeight: "600", textDecoration: "none" }}>
              Verify email
            </Link>
          </Section>
          <Text style={{ fontSize: "11px", color: "#94a3b8", marginTop: "24px" }}>
            If you did not create an EBOS account, you can safely ignore this email.
          </Text>
          <Hr style={{ borderColor: "#e2e8f0", margin: "24px 0 16px" }} />
          <Text style={{ fontSize: "11px", color: "#94a3b8" }}>EBOS Commerce Platform · noreply@ebos.co.za</Text>
        </Container>
      </Body>
    </Html>
  );
}

export default EmailVerificationEmail;
```

- [ ] **Step 3: Write password reset template**

Create `src/emails/password-reset.tsx`:

```tsx
import {
  Body, Container, Head, Heading, Hr, Html, Link, Preview, Section, Text,
} from "@react-email/components";

export function PasswordResetEmail({ name, resetUrl }: { name: string; resetUrl: string }) {
  return (
    <Html>
      <Head />
      <Preview>Reset your EBOS password</Preview>
      <Body style={{ backgroundColor: "#f8fafc", fontFamily: "Inter, sans-serif" }}>
        <Container style={{ maxWidth: "560px", margin: "40px auto", backgroundColor: "#ffffff", borderRadius: "8px", border: "1px solid #e2e8f0", padding: "40px" }}>
          <Text style={{ fontSize: "13px", fontWeight: "700", color: "#3b82f6", marginBottom: "24px" }}>EBOS</Text>
          <Heading style={{ fontSize: "20px", fontWeight: "700", color: "#0f172a", margin: "0 0 16px" }}>
            Reset your password, {name}
          </Heading>
          <Text style={{ fontSize: "13px", color: "#374151", lineHeight: "1.6" }}>
            We received a request to reset your EBOS password. Click below to set a new password. This link expires in 1 hour.
          </Text>
          <Section style={{ marginTop: "24px" }}>
            <Link href={resetUrl} style={{ backgroundColor: "#3b82f6", color: "#ffffff", padding: "10px 20px", borderRadius: "6px", fontSize: "13px", fontWeight: "600", textDecoration: "none" }}>
              Reset password
            </Link>
          </Section>
          <Text style={{ fontSize: "11px", color: "#94a3b8", marginTop: "24px" }}>
            If you did not request a password reset, you can safely ignore this email.
          </Text>
          <Hr style={{ borderColor: "#e2e8f0", margin: "24px 0 16px" }} />
          <Text style={{ fontSize: "11px", color: "#94a3b8" }}>EBOS Commerce Platform · noreply@ebos.co.za</Text>
        </Container>
      </Body>
    </Html>
  );
}

export default PasswordResetEmail;
```

- [ ] **Step 4: Verify TypeScript compiles**

```bash
pnpm tsc --noEmit
```

Expected: No errors.

- [ ] **Step 5: Commit**

```bash
git add src/emails/
git commit -m "feat: React Email templates — welcome, email-verification, password-reset"
```

---

## Task 11: Middleware

**Files:**
- Create: `ebos/middleware.ts`

- [ ] **Step 1: Write the middleware**

Create `middleware.ts` at the project root (next to `src/`):

```typescript
import { NextResponse, type NextRequest } from "next/server";
import { auth } from "~/server/auth";

const PLATFORM_DOMAIN = process.env.PLATFORM_DOMAIN ?? "ebos.co.za";

function getSubdomain(hostname: string): string | null {
  const withoutPort = hostname.split(":")[0] ?? hostname;
  if (!withoutPort.endsWith(`.${PLATFORM_DOMAIN}`)) return null;
  const subdomain = withoutPort.slice(0, -`.${PLATFORM_DOMAIN}`.length);
  return subdomain.length > 0 && subdomain !== "www" ? subdomain : null;
}

function isOnMainDomain(hostname: string): boolean {
  const withoutPort = hostname.split(":")[0] ?? hostname;
  return (
    withoutPort === PLATFORM_DOMAIN ||
    withoutPort === `www.${PLATFORM_DOMAIN}` ||
    withoutPort === "localhost" ||
    withoutPort.includes("vercel.app")
  );
}

export default auth(async (req) => {
  const { pathname } = req.nextUrl;
  const hostname = req.headers.get("host") ?? "";
  const session = req.auth;

  // Pass through Next.js internals and static assets
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const tenantSlug = getSubdomain(hostname);
  const onMainDomain = isOnMainDomain(hostname);

  // Platform admin routes — main domain only
  if (pathname.startsWith("/admin")) {
    if (!onMainDomain) {
      return NextResponse.redirect(new URL(`https://${PLATFORM_DOMAIN}/admin`, req.url));
    }
    if (pathname === "/admin/login") return NextResponse.next();
    if (!session?.user || session.user.role !== "PLATFORM_ADMIN") {
      return NextResponse.redirect(new URL("/admin/login", req.url));
    }
    return NextResponse.next();
  }

  // Tenant dashboard routes — require subdomain or rewrite
  if (tenantSlug) {
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set("x-tenant-slug", tenantSlug);

    if (pathname.startsWith(`/${tenantSlug}/dashboard`) || pathname === "/") {
      if (!session?.user) {
        return NextResponse.redirect(new URL("/login", req.url));
      }
    }

    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
```

- [ ] **Step 2: Verify middleware compiles**

```bash
pnpm tsc --noEmit
```

Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add middleware.ts
git commit -m "feat: middleware — subdomain tenant resolution, auth guards for admin and dashboard routes"
```

---

## Task 12: Dashboard Shell Components

**Files:**
- Create: `ebos/src/components/tenant/DashboardLayout.tsx`
- Create: `ebos/src/components/platform/AdminLayout.tsx`

- [ ] **Step 1: Write DashboardLayout**

Create `src/components/tenant/DashboardLayout.tsx`:

```tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Package, ShoppingCart, Warehouse, Users,
  CreditCard, BarChart2, Settings, Lock,
} from "lucide-react";
import { Avatar, AvatarFallback } from "~/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "~/components/ui/tooltip";
import { cn } from "~/lib/utils";

type NavItem = {
  label: string;
  href?: string;
  icon: React.ElementType;
  disabled?: boolean;
};

type NavSection = {
  title: string;
  items: NavItem[];
};

function buildNav(tenantSlug: string): NavSection[] {
  const base = `/${tenantSlug}/dashboard`;
  return [
    {
      title: "STORE",
      items: [
        { label: "Dashboard", href: base, icon: LayoutDashboard },
        { label: "Products", icon: Package, disabled: true },
        { label: "Orders", icon: ShoppingCart, disabled: true },
        { label: "Inventory", icon: Warehouse, disabled: true },
        { label: "Customers", icon: Users, disabled: true },
      ],
    },
    {
      title: "OPERATIONS",
      items: [
        { label: "POS", icon: CreditCard, disabled: true },
        { label: "Analytics", icon: BarChart2, disabled: true },
      ],
    },
    {
      title: "ACCOUNT",
      items: [
        { label: "Settings", href: `${base}/settings`, icon: Settings },
        { label: "Billing", icon: CreditCard, disabled: true },
      ],
    },
  ];
}

export function DashboardLayout({
  children,
  tenantSlug,
  tenantName,
  userName,
}: {
  children: React.ReactNode;
  tenantSlug: string;
  tenantName: string;
  userName: string;
}) {
  const pathname = usePathname();
  const nav = buildNav(tenantSlug);

  return (
    <TooltipProvider>
      <div className="flex h-screen overflow-hidden">
        {/* Sidebar */}
        <aside className="flex w-[200px] flex-shrink-0 flex-col" style={{ backgroundColor: "var(--sidebar-bg)" }}>
          {/* Logo */}
          <div className="px-4 py-5">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md text-xs font-black text-white" style={{ backgroundColor: "var(--accent)" }}>
                E
              </div>
              <span className="text-sm font-bold text-white tracking-tight">EBOS</span>
            </div>
            <p className="mt-1 truncate text-[10px]" style={{ color: "var(--sidebar-label)" }}>
              {tenantName}
            </p>
          </div>

          {/* Nav */}
          <nav className="flex-1 overflow-y-auto px-2 pb-4">
            {nav.map((section) => (
              <div key={section.title} className="mb-4">
                <p className="mb-1 px-2 text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--sidebar-label)" }}>
                  {section.title}
                </p>
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.href ? pathname === item.href : false;

                  if (item.disabled) {
                    return (
                      <Tooltip key={item.label}>
                        <TooltipTrigger asChild>
                          <div className="flex cursor-not-allowed items-center gap-2.5 rounded-md px-2.5 py-[7px] opacity-50">
                            <Icon size={14} style={{ color: "var(--sidebar-text)" }} />
                            <span className="text-[12px]" style={{ color: "var(--sidebar-text)" }}>
                              {item.label}
                            </span>
                            <Lock size={10} className="ml-auto" style={{ color: "var(--sidebar-label)" }} />
                          </div>
                        </TooltipTrigger>
                        <TooltipContent side="right">
                          <p>Available in Growth plan</p>
                        </TooltipContent>
                      </Tooltip>
                    );
                  }

                  return (
                    <Link
                      key={item.label}
                      href={item.href!}
                      className={cn(
                        "flex items-center gap-2.5 rounded-md px-2.5 py-[7px] transition-colors",
                        isActive ? "font-semibold" : "hover:bg-white/5",
                      )}
                      style={
                        isActive
                          ? { backgroundColor: "var(--sidebar-active-bg)", color: "var(--sidebar-active-text)" }
                          : { color: "var(--sidebar-text)" }
                      }
                    >
                      <Icon size={14} />
                      <span className="text-[12px]">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* Footer */}
          <div className="border-t px-3 py-3" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
            <div className="flex items-center gap-2.5">
              <Avatar className="h-7 w-7 ring-2" style={{ "--tw-ring-color": "var(--accent)" } as React.CSSProperties}>
                <AvatarFallback className="text-[10px] font-bold text-white" style={{ backgroundColor: "#334155" }}>
                  {userName.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold text-white">{userName}</p>
                <p className="truncate text-[10px]" style={{ color: "var(--sidebar-text)" }}>{tenantName}</p>
              </div>
            </div>
          </div>
        </aside>

        {/* Content */}
        <main className="flex-1 overflow-y-auto" style={{ backgroundColor: "var(--content-bg)" }}>
          {children}
        </main>
      </div>
    </TooltipProvider>
  );
}
```

- [ ] **Step 2: Write AdminLayout**

Create `src/components/platform/AdminLayout.tsx`:

```tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Building2, Settings } from "lucide-react";
import { Avatar, AvatarFallback } from "~/components/ui/avatar";
import { Badge } from "~/components/ui/badge";
import { cn } from "~/lib/utils";

const NAV = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard },
  { label: "Tenants", href: "/admin/tenants", icon: Building2 },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

export function AdminLayout({ children, userName }: { children: React.ReactNode; userName: string }) {
  const pathname = usePathname();

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Admin Sidebar */}
      <aside className="flex w-[200px] flex-shrink-0 flex-col" style={{ backgroundColor: "var(--sidebar-bg)" }}>
        {/* Logo — red to signal elevated context */}
        <div className="px-4 py-5">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md text-xs font-black text-white" style={{ backgroundColor: "#ef4444" }}>
              E
            </div>
            <span className="text-sm font-bold text-white tracking-tight">EBOS</span>
            <Badge className="ml-1 h-4 px-1 text-[9px] font-bold" style={{ backgroundColor: "#ef4444", color: "#fff", border: "none" }}>
              ADMIN
            </Badge>
          </div>
          <p className="mt-1 text-[10px]" style={{ color: "var(--sidebar-label)" }}>Platform Administration</p>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2">
          <p className="mb-1 px-2 text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--sidebar-label)" }}>
            PLATFORM
          </p>
          {NAV.map((item) => {
            const Icon = item.icon;
            const isActive = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.label}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-2.5 py-[7px] transition-colors",
                  isActive ? "font-semibold" : "hover:bg-white/5",
                )}
                style={
                  isActive
                    ? { backgroundColor: "rgba(239,68,68,0.15)", color: "#fca5a5" }
                    : { color: "var(--sidebar-text)" }
                }
              >
                <Icon size={14} />
                <span className="text-[12px]">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t px-3 py-3" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
          <div className="flex items-center gap-2.5">
            <Avatar className="h-7 w-7 ring-2" style={{ "--tw-ring-color": "#ef4444" } as React.CSSProperties}>
              <AvatarFallback className="text-[10px] font-bold text-white" style={{ backgroundColor: "#334155" }}>
                {userName.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold text-white">{userName}</p>
              <p className="truncate text-[10px]" style={{ color: "var(--sidebar-text)" }}>Platform Admin</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Content */}
      <main className="flex-1 overflow-y-auto" style={{ backgroundColor: "var(--content-bg)" }}>
        {children}
      </main>
    </div>
  );
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
pnpm tsc --noEmit
```

Expected: No errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/
git commit -m "feat: DashboardLayout and AdminLayout — dark sidebar shell with lock icons for disabled nav items"
```

---

## Task 13: Auth Pages

**Files:**
- Modify: `ebos/src/app/(auth)/login/page.tsx`
- Modify: `ebos/src/app/(auth)/register/page.tsx`
- Modify: `ebos/src/app/(auth)/verify/page.tsx`
- Modify: `ebos/src/app/(platform)/admin/login/page.tsx`

- [ ] **Step 1: Write tenant login page**

Replace `src/app/(auth)/login/page.tsx`:

```tsx
"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";

export default function LoginPage() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (result?.error) {
      setError("Invalid email or password.");
      setLoading(false);
      return;
    }

    const callbackUrl = params.get("callbackUrl") ?? "/";
    router.push(callbackUrl);
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center" style={{ backgroundColor: "var(--content-bg)" }}>
      <div className="mb-8 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-md text-sm font-black text-white" style={{ backgroundColor: "var(--accent)" }}>E</div>
        <span className="text-base font-bold" style={{ color: "var(--text-primary)" }}>EBOS</span>
      </div>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-[15px]">Sign in to your store</CardTitle>
          <CardDescription className="text-[13px]">Enter your email and password to continue.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
            </div>
            {error && <p className="text-[12px]" style={{ color: "var(--danger)" }}>{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Signing in…" : "Sign in"}
            </Button>
          </form>
          <p className="mt-4 text-center text-[12px]" style={{ color: "var(--text-secondary)" }}>
            Don&apos;t have a store?{" "}
            <a href="/register" style={{ color: "var(--accent)" }}>Create one</a>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 2: Write register page**

Replace `src/app/(auth)/register/page.tsx`:

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "~/trpc/react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", storeName: "" });
  const [error, setError] = useState("");

  const register = api.auth.register.useMutation({
    onSuccess: () => router.push("/verify?pending=true"),
    onError: (e) => setError(e.message),
  });

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center" style={{ backgroundColor: "var(--content-bg)" }}>
      <div className="mb-8 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-md text-sm font-black text-white" style={{ backgroundColor: "var(--accent)" }}>E</div>
        <span className="text-base font-bold" style={{ color: "var(--text-primary)" }}>EBOS</span>
      </div>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-[15px]">Create your store</CardTitle>
          <CardDescription className="text-[13px]">Start your EBOS free trial — no card required.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => { e.preventDefault(); register.mutate(form); }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="name">Your name</Label>
              <Input id="name" name="name" value={form.name} onChange={handleChange} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="storeName">Store name</Label>
              <Input id="storeName" name="storeName" value={form.storeName} onChange={handleChange} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" value={form.email} onChange={handleChange} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input id="password" name="password" type="password" value={form.password} onChange={handleChange} required minLength={8} />
            </div>
            {error && <p className="text-[12px]" style={{ color: "var(--danger)" }}>{error}</p>}
            <Button type="submit" className="w-full" disabled={register.isPending}>
              {register.isPending ? "Creating store…" : "Create store"}
            </Button>
          </form>
          <p className="mt-4 text-center text-[12px]" style={{ color: "var(--text-secondary)" }}>
            Already have a store?{" "}
            <a href="/login" style={{ color: "var(--accent)" }}>Sign in</a>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 3: Write verify page**

Replace `src/app/(auth)/verify/page.tsx`:

```tsx
"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { api } from "~/trpc/react";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";

export default function VerifyPage() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("token");
  const pending = params.get("pending");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  const verify = api.auth.verifyEmail.useMutation({
    onSuccess: () => {
      setStatus("success");
      setTimeout(() => router.push("/login"), 2000);
    },
    onError: () => setStatus("error"),
  });

  useEffect(() => {
    if (token && status === "idle") {
      setStatus("loading");
      verify.mutate({ token });
    }
  }, [token]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center" style={{ backgroundColor: "var(--content-bg)" }}>
      <div className="mb-8 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-md text-sm font-black text-white" style={{ backgroundColor: "var(--accent)" }}>E</div>
        <span className="text-base font-bold" style={{ color: "var(--text-primary)" }}>EBOS</span>
      </div>
      <Card className="w-full max-w-sm text-center">
        <CardHeader>
          <CardTitle className="text-[15px]">
            {pending ? "Check your email" : status === "success" ? "Email verified!" : status === "error" ? "Verification failed" : "Verifying…"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
            {pending && "We sent a verification link to your email. Click it to activate your account."}
            {status === "success" && "Your email is verified. Redirecting to login…"}
            {status === "error" && "This link is invalid or has expired. Please register again."}
            {status === "loading" && "Verifying your email…"}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 4: Write platform admin login page**

Replace `src/app/(platform)/admin/login/page.tsx`:

```tsx
"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Badge } from "~/components/ui/badge";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const result = await signIn("credentials", { email, password, redirect: false });
    if (result?.error) {
      setError("Invalid credentials.");
      setLoading(false);
      return;
    }
    router.push("/admin");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center" style={{ backgroundColor: "var(--content-bg)" }}>
      <div className="mb-8 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-md text-sm font-black text-white" style={{ backgroundColor: "#ef4444" }}>E</div>
        <span className="text-base font-bold" style={{ color: "var(--text-primary)" }}>EBOS</span>
        <Badge style={{ backgroundColor: "#ef4444", color: "#fff", border: "none" }} className="text-[9px] font-bold">ADMIN</Badge>
      </div>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-[15px]">Platform Administration</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            {error && <p className="text-[12px]" style={{ color: "var(--danger)" }}>{error}</p>}
            <Button type="submit" className="w-full" disabled={loading} style={{ backgroundColor: "#ef4444" }}>
              {loading ? "Signing in…" : "Sign in"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 5: Verify TypeScript compiles**

```bash
pnpm tsc --noEmit
```

Expected: No errors.

- [ ] **Step 6: Commit**

```bash
git add src/app/
git commit -m "feat: auth pages — tenant login, register, verify, platform admin login"
```

---

## Task 14: Tenant Dashboard Home

**Files:**
- Modify: `ebos/src/app/(tenant)/[tenant]/dashboard/layout.tsx`
- Modify: `ebos/src/app/(tenant)/[tenant]/dashboard/page.tsx`

- [ ] **Step 1: Write dashboard layout**

Replace `src/app/(tenant)/[tenant]/dashboard/layout.tsx`:

```tsx
import { notFound, redirect } from "next/navigation";
import { getServerAuthSession } from "~/server/auth";
import { prisma } from "~/lib/prisma";
import { DashboardLayout } from "~/components/tenant/DashboardLayout";

export default async function TenantDashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { tenant: string };
}) {
  const session = await getServerAuthSession();
  if (!session?.user) redirect("/login");

  const tenant = await prisma.tenant.findUnique({ where: { slug: params.tenant } });
  if (!tenant) notFound();

  const role = await prisma.userRole.findUnique({
    where: { userId_tenantId: { userId: session.user.id, tenantId: tenant.id } },
  });
  if (!role) redirect("/login");

  return (
    <DashboardLayout
      tenantSlug={params.tenant}
      tenantName={tenant.name}
      userName={session.user.name ?? ""}
    >
      {children}
    </DashboardLayout>
  );
}
```

- [ ] **Step 2: Write dashboard home page**

Replace `src/app/(tenant)/[tenant]/dashboard/page.tsx`:

```tsx
import { Card, CardContent } from "~/components/ui/card";
import { TrendingUp, ShoppingCart, Package, AlertTriangle } from "lucide-react";

const STAT_CARDS = [
  { label: "Revenue today", value: "—", icon: TrendingUp, note: "Live data in Phase 2" },
  { label: "Orders today", value: "—", icon: ShoppingCart, note: "Live data in Phase 2" },
  { label: "Active products", value: "—", icon: Package, note: "Live data in Phase 2" },
  { label: "Low stock alerts", value: "—", icon: AlertTriangle, note: "Live data in Phase 2" },
];

export default function DashboardPage() {
  return (
    <div className="p-6">
      <h1 className="mb-6 text-[15px] font-bold" style={{ color: "var(--text-primary)" }}>
        Dashboard
      </h1>

      {/* Stat Cards */}
      <div className="mb-8 grid grid-cols-4 gap-4">
        {STAT_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label} className="border" style={{ borderColor: "var(--border)", backgroundColor: "var(--card-bg)" }}>
              <CardContent className="pt-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[22px] font-bold" style={{ color: "var(--text-primary)" }}>{card.value}</p>
                    <p className="mt-0.5 text-[11px]" style={{ color: "var(--text-secondary)" }}>{card.label}</p>
                  </div>
                  <Icon size={16} style={{ color: "var(--text-muted)" }} />
                </div>
                <p className="mt-3 text-[10px]" style={{ color: "var(--text-muted)" }}>{card.note}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Recent Orders placeholder */}
      <Card className="mb-4 border" style={{ borderColor: "var(--border)" }}>
        <CardContent className="p-0">
          <div className="border-b px-4 py-3" style={{ borderColor: "var(--border)" }}>
            <h2 className="text-[13px] font-semibold" style={{ color: "var(--text-primary)" }}>Recent Orders</h2>
          </div>
          <div className="flex h-32 items-center justify-center">
            <p className="text-[12px]" style={{ color: "var(--text-muted)" }}>Orders will appear here in Phase 2</p>
          </div>
        </CardContent>
      </Card>

      {/* Low Stock placeholder */}
      <Card className="border" style={{ borderColor: "var(--border)" }}>
        <CardContent className="p-0">
          <div className="border-b px-4 py-3" style={{ borderColor: "var(--border)" }}>
            <h2 className="text-[13px] font-semibold" style={{ color: "var(--text-primary)" }}>Low Stock Alerts</h2>
          </div>
          <div className="flex h-32 items-center justify-center">
            <p className="text-[12px]" style={{ color: "var(--text-muted)" }}>Stock alerts will appear here in Phase 2</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
pnpm tsc --noEmit
```

Expected: No errors.

- [ ] **Step 4: Commit**

```bash
git add src/app/"(tenant)"/
git commit -m "feat: tenant dashboard layout and home page with stubbed stat cards"
```

---

## Task 15: Branding Setup Wizard

**Files:**
- Modify: `ebos/src/app/(tenant)/[tenant]/dashboard/setup/page.tsx`

- [ ] **Step 1: Write the 4-step branding wizard**

Replace `src/app/(tenant)/[tenant]/dashboard/setup/page.tsx`:

```tsx
"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { api } from "~/trpc/react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Card, CardContent } from "~/components/ui/card";
import { Progress } from "~/components/ui/progress";

type Step = 1 | 2 | 3 | 4;

type BrandingState = {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  headingFont: string;
  bodyFont: string;
  themeLayout: "MODERN" | "MINIMAL";
  logoUrl: string;
};

const FONTS = ["Inter", "Poppins", "Lato", "Raleway", "Nunito"];

function LivePreview({ branding }: { branding: BrandingState }) {
  return (
    <div className="rounded-lg border overflow-hidden" style={{ borderColor: "#e2e8f0" }}>
      <div
        className="flex items-center justify-between px-4 py-3"
        style={{ backgroundColor: branding.primaryColor, fontFamily: branding.headingFont }}
      >
        <span className="text-sm font-bold text-white">My Store</span>
        <div className="flex gap-3 text-[11px] text-white/80">
          <span>Products</span>
          <span>Collections</span>
          <span>About</span>
        </div>
      </div>
      <div className="p-4" style={{ backgroundColor: "#fff" }}>
        <div className="mb-3 rounded-lg border p-3" style={{ borderColor: "#e2e8f0" }}>
          <div className="mb-1 h-20 rounded" style={{ backgroundColor: "#f1f5f9" }} />
          <p className="mt-2 text-[12px] font-semibold" style={{ color: branding.primaryColor, fontFamily: branding.headingFont }}>
            Sample Product
          </p>
          <p className="text-[11px]" style={{ color: "#64748b" }}>R299.00</p>
          <button
            className="mt-2 w-full rounded py-1.5 text-[11px] font-semibold text-white"
            style={{ backgroundColor: branding.accentColor }}
          >
            Add to cart
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SetupWizardPage() {
  const router = useRouter();
  const params = useParams<{ tenant: string }>();
  const [step, setStep] = useState<Step>(1);
  const [branding, setBranding] = useState<BrandingState>({
    primaryColor: "#0f172a",
    secondaryColor: "#64748b",
    accentColor: "#3b82f6",
    headingFont: "Inter",
    bodyFont: "Inter",
    themeLayout: "MODERN",
    logoUrl: "",
  });

  const updateBranding = api.tenant.updateBranding.useMutation({
    onSuccess: () => router.push(`/${params.tenant}/dashboard`),
  });

  function handleComplete() {
    updateBranding.mutate({ ...branding, setupComplete: true });
  }

  const steps = ["Store Info", "Branding", "Theme", "Done"];

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-8" style={{ backgroundColor: "var(--content-bg)" }}>
      <div className="w-full max-w-2xl">
        {/* Progress */}
        <div className="mb-8">
          <div className="mb-2 flex justify-between text-[11px]" style={{ color: "var(--text-secondary)" }}>
            {steps.map((s, i) => (
              <span key={s} className={i + 1 <= step ? "font-semibold" : ""} style={{ color: i + 1 <= step ? "var(--accent)" : undefined }}>
                {s}
              </span>
            ))}
          </div>
          <Progress value={(step / 4) * 100} className="h-1.5" />
        </div>

        <div className={step >= 2 && step <= 3 ? "grid grid-cols-2 gap-6" : ""}>
          {/* Form */}
          <Card>
            <CardContent className="pt-6">
              {step === 1 && (
                <div className="space-y-4">
                  <h2 className="text-[15px] font-bold" style={{ color: "var(--text-primary)" }}>Store Info</h2>
                  <div className="space-y-1.5">
                    <Label>Store phone</Label>
                    <Input placeholder="+27 XX XXX XXXX" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Store email</Label>
                    <Input type="email" placeholder="hello@mystore.co.za" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Store address</Label>
                    <Input placeholder="123 Main Street, Cape Town" />
                  </div>
                  <Button className="w-full" onClick={() => setStep(2)}>Continue</Button>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <h2 className="text-[15px] font-bold" style={{ color: "var(--text-primary)" }}>Branding</h2>
                  <div className="space-y-1.5">
                    <Label>Primary colour</Label>
                    <div className="flex items-center gap-2">
                      <input type="color" value={branding.primaryColor} onChange={(e) => setBranding((p) => ({ ...p, primaryColor: e.target.value }))} className="h-8 w-8 cursor-pointer rounded border" style={{ borderColor: "var(--border)" }} />
                      <Input value={branding.primaryColor} onChange={(e) => setBranding((p) => ({ ...p, primaryColor: e.target.value }))} className="font-mono text-[12px]" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Accent colour</Label>
                    <div className="flex items-center gap-2">
                      <input type="color" value={branding.accentColor} onChange={(e) => setBranding((p) => ({ ...p, accentColor: e.target.value }))} className="h-8 w-8 cursor-pointer rounded border" style={{ borderColor: "var(--border)" }} />
                      <Input value={branding.accentColor} onChange={(e) => setBranding((p) => ({ ...p, accentColor: e.target.value }))} className="font-mono text-[12px]" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Font</Label>
                    <select
                      value={branding.headingFont}
                      onChange={(e) => setBranding((p) => ({ ...p, headingFont: e.target.value, bodyFont: e.target.value }))}
                      className="w-full rounded-md border px-3 py-2 text-[13px]"
                      style={{ borderColor: "var(--border)" }}
                    >
                      {FONTS.map((f) => <option key={f}>{f}</option>)}
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setStep(1)} className="flex-1">Back</Button>
                    <Button onClick={() => setStep(3)} className="flex-1">Continue</Button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <h2 className="text-[15px] font-bold" style={{ color: "var(--text-primary)" }}>Theme</h2>
                  <p className="text-[12px]" style={{ color: "var(--text-secondary)" }}>Choose your storefront layout (full themes available in Phase 2).</p>
                  <div className="grid grid-cols-2 gap-3">
                    {(["MODERN", "MINIMAL"] as const).map((layout) => (
                      <button
                        key={layout}
                        onClick={() => setBranding((p) => ({ ...p, themeLayout: layout }))}
                        className="rounded-lg border-2 p-3 text-left transition-colors"
                        style={{
                          borderColor: branding.themeLayout === layout ? "var(--accent)" : "var(--border)",
                          backgroundColor: branding.themeLayout === layout ? "var(--accent-subtle)" : "var(--card-bg)",
                        }}
                      >
                        <p className="text-[12px] font-semibold" style={{ color: "var(--text-primary)" }}>{layout.charAt(0) + layout.slice(1).toLowerCase()}</p>
                        <p className="mt-0.5 text-[11px]" style={{ color: "var(--text-secondary)" }}>
                          {layout === "MODERN" ? "Bold hero, featured collections" : "Clean grid, minimal UI"}
                        </p>
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setStep(2)} className="flex-1">Back</Button>
                    <Button onClick={handleComplete} disabled={updateBranding.isPending} className="flex-1">
                      {updateBranding.isPending ? "Saving…" : "Finish setup"}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Live Preview (steps 2 + 3 only) */}
          {(step === 2 || step === 3) && (
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>Preview</p>
              <LivePreview branding={branding} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
pnpm tsc --noEmit
```

Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add src/app/"(tenant)"/
git commit -m "feat: 4-step branding setup wizard with live storefront preview"
```

---

## Task 16: Platform Admin Pages

**Files:**
- Modify: `ebos/src/app/(platform)/admin/page.tsx`
- Modify: `ebos/src/app/(platform)/admin/tenants/page.tsx`
- Modify: `ebos/src/app/(platform)/admin/tenants/[id]/page.tsx`
- Create: `ebos/src/app/(platform)/admin/layout.tsx`

- [ ] **Step 1: Write admin layout**

Create `src/app/(platform)/admin/layout.tsx`:

```tsx
import { redirect } from "next/navigation";
import { getServerAuthSession } from "~/server/auth";
import { AdminLayout } from "~/components/platform/AdminLayout";

export default async function PlatformAdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerAuthSession();
  if (!session?.user || session.user.role !== "PLATFORM_ADMIN") {
    redirect("/admin/login");
  }
  return <AdminLayout userName={session.user.name ?? "Admin"}>{children}</AdminLayout>;
}
```

- [ ] **Step 2: Write admin overview page**

Replace `src/app/(platform)/admin/page.tsx`:

```tsx
import { prisma } from "~/lib/prisma";
import { Card, CardContent } from "~/components/ui/card";
import { Building2, CheckCircle, DollarSign, AlertCircle } from "lucide-react";

export default async function AdminOverviewPage() {
  const [total, active, suspended] = await Promise.all([
    prisma.tenant.count(),
    prisma.tenant.count({ where: { status: "ACTIVE" } }),
    prisma.tenant.count({ where: { status: "SUSPENDED" } }),
  ]);

  const stats = [
    { label: "Total Tenants", value: total.toString(), icon: Building2 },
    { label: "Active", value: active.toString(), icon: CheckCircle },
    { label: "MRR", value: "—", icon: DollarSign, note: "Phase 5" },
    { label: "Suspended", value: suspended.toString(), icon: AlertCircle },
  ];

  return (
    <div className="p-6">
      <h1 className="mb-6 text-[15px] font-bold" style={{ color: "var(--text-primary)" }}>Platform Overview</h1>
      <div className="grid grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="border" style={{ borderColor: "var(--border)" }}>
              <CardContent className="pt-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[22px] font-bold" style={{ color: "var(--text-primary)" }}>{s.value}</p>
                    <p className="mt-0.5 text-[11px]" style={{ color: "var(--text-secondary)" }}>{s.label}</p>
                  </div>
                  <Icon size={16} style={{ color: "var(--text-muted)" }} />
                </div>
                {s.note && <p className="mt-2 text-[10px]" style={{ color: "var(--text-muted)" }}>{s.note}</p>}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Write tenants list page**

Replace `src/app/(platform)/admin/tenants/page.tsx`:

```tsx
import Link from "next/link";
import { prisma } from "~/lib/prisma";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";

const STATUS_STYLES: Record<string, { bg: string; text: string }> = {
  ACTIVE: { bg: "#d1fae5", text: "#065f46" },
  SUSPENDED: { bg: "#fee2e2", text: "#991b1b" },
  TRIAL: { bg: "#fef3c7", text: "#92400e" },
};

export default async function TenantsPage() {
  const tenants = await prisma.tenant.findMany({
    include: { _count: { select: { userRoles: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-[15px] font-bold" style={{ color: "var(--text-primary)" }}>Tenants</h1>
        <Button size="sm" asChild>
          <Link href="/admin/tenants/new">Add tenant</Link>
        </Button>
      </div>
      <Card className="border" style={{ borderColor: "var(--border)" }}>
        <CardContent className="p-0">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b text-left" style={{ borderColor: "var(--border)" }}>
                {["Name", "Slug", "Plan", "Status", "Members", ""].map((h) => (
                  <th key={h} className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tenants.map((t) => {
                const style = STATUS_STYLES[t.status] ?? { bg: "#e2e8f0", text: "#374151" };
                return (
                  <tr key={t.id} className="border-b last:border-0 hover:bg-slate-50" style={{ borderColor: "var(--border)" }}>
                    <td className="px-4 py-3 font-medium" style={{ color: "var(--text-primary)" }}>{t.name}</td>
                    <td className="px-4 py-3 font-mono text-[12px]" style={{ color: "var(--text-secondary)" }}>{t.slug}</td>
                    <td className="px-4 py-3" style={{ color: "var(--text-secondary)" }}>{t.plan}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ backgroundColor: style.bg, color: style.text }}>
                        {t.status}
                      </span>
                    </td>
                    <td className="px-4 py-3" style={{ color: "var(--text-secondary)" }}>{t._count.userRoles}</td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/admin/tenants/${t.id}`} className="text-[12px] font-medium" style={{ color: "var(--accent)" }}>
                        View
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 4: Write tenant detail page**

Replace `src/app/(platform)/admin/tenants/[id]/page.tsx`:

```tsx
import { notFound } from "next/navigation";
import { prisma } from "~/lib/prisma";
import { Card, CardContent } from "~/components/ui/card";
import { Badge } from "~/components/ui/badge";

export default async function TenantDetailPage({ params }: { params: { id: string } }) {
  const tenant = await prisma.tenant.findUnique({
    where: { id: params.id },
    include: { branding: true, userRoles: { include: { user: { select: { name: true, email: true } } } } },
  });

  if (!tenant) notFound();

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center gap-3">
        <h1 className="text-[15px] font-bold" style={{ color: "var(--text-primary)" }}>{tenant.name}</h1>
        <span className="font-mono text-[12px]" style={{ color: "var(--text-secondary)" }}>{tenant.slug}</span>
        <Badge style={{ backgroundColor: tenant.status === "ACTIVE" ? "#d1fae5" : "#fee2e2", color: tenant.status === "ACTIVE" ? "#065f46" : "#991b1b", border: "none" }}>
          {tenant.status}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card className="border" style={{ borderColor: "var(--border)" }}>
          <CardContent className="pt-4">
            <h2 className="mb-3 text-[13px] font-semibold" style={{ color: "var(--text-primary)" }}>Details</h2>
            <dl className="space-y-2 text-[12px]">
              <div className="flex justify-between">
                <dt style={{ color: "var(--text-secondary)" }}>Plan</dt>
                <dd style={{ color: "var(--text-primary)" }}>{tenant.plan}</dd>
              </div>
              <div className="flex justify-between">
                <dt style={{ color: "var(--text-secondary)" }}>Created</dt>
                <dd style={{ color: "var(--text-primary)" }}>{tenant.createdAt.toLocaleDateString("en-ZA")}</dd>
              </div>
              <div className="flex justify-between">
                <dt style={{ color: "var(--text-secondary)" }}>Setup complete</dt>
                <dd style={{ color: "var(--text-primary)" }}>{tenant.branding?.setupComplete ? "Yes" : "No"}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card className="border" style={{ borderColor: "var(--border)" }}>
          <CardContent className="pt-4">
            <h2 className="mb-3 text-[13px] font-semibold" style={{ color: "var(--text-primary)" }}>Members</h2>
            <div className="space-y-2">
              {tenant.userRoles.map((ur) => (
                <div key={ur.id} className="flex items-center justify-between text-[12px]">
                  <div>
                    <p style={{ color: "var(--text-primary)" }}>{ur.user.name}</p>
                    <p style={{ color: "var(--text-secondary)" }}>{ur.user.email}</p>
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>{ur.role}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Verify TypeScript compiles**

```bash
pnpm tsc --noEmit
```

Expected: No errors.

- [ ] **Step 6: Commit**

```bash
git add src/app/"(platform)"/
git commit -m "feat: platform admin — overview, tenant list, tenant detail pages"
```

---

## Task 17: Seed Script

**Files:**
- Modify: `ebos/prisma/seed.ts`

- [ ] **Step 1: Write the seed script**

Replace `prisma/seed.ts`:

```typescript
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database…");

  // Platform admin
  const adminHash = await bcrypt.hash("admin123!", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@ebos.co.za" },
    update: {},
    create: {
      email: "admin@ebos.co.za",
      name: "EBOS Admin",
      passwordHash: adminHash,
      emailVerified: new Date(),
      roles: { create: { role: "PLATFORM_ADMIN", tenantId: null } },
    },
  });
  console.log("✓ Platform admin:", admin.email);

  // Tenant 1 — Urban Edge
  const tenant1Hash = await bcrypt.hash("password123", 12);
  const user1 = await prisma.user.upsert({
    where: { email: "owner@urbanedge.co.za" },
    update: {},
    create: {
      email: "owner@urbanedge.co.za",
      name: "Aisha Mokoena",
      passwordHash: tenant1Hash,
      emailVerified: new Date(),
    },
  });

  const tenant1 = await prisma.tenant.upsert({
    where: { slug: "urban-edge" },
    update: {},
    create: {
      name: "Urban Edge",
      slug: "urban-edge",
      status: "ACTIVE",
      plan: "GROWTH",
      branding: {
        create: {
          primaryColor: "#1a1a2e",
          accentColor: "#e94560",
          themeLayout: "MODERN",
          setupComplete: true,
        },
      },
      userRoles: { create: { userId: user1.id, role: "TENANT_ADMIN" } },
    },
  });
  console.log("✓ Tenant:", tenant1.name, `(${tenant1.slug})`);

  // Tenant 2 — Zara Style
  const tenant2Hash = await bcrypt.hash("password123", 12);
  const user2 = await prisma.user.upsert({
    where: { email: "owner@zarastyle.co.za" },
    update: {},
    create: {
      email: "owner@zarastyle.co.za",
      name: "Sipho Dlamini",
      passwordHash: tenant2Hash,
      emailVerified: new Date(),
    },
  });

  const tenant2 = await prisma.tenant.upsert({
    where: { slug: "zara-style" },
    update: {},
    create: {
      name: "Zara Style",
      slug: "zara-style",
      status: "TRIAL",
      plan: "STARTER",
      branding: { create: { setupComplete: false } },
      userRoles: { create: { userId: user2.id, role: "TENANT_ADMIN" } },
    },
  });
  console.log("✓ Tenant:", tenant2.name, `(${tenant2.slug})`);

  console.log("\nSeed complete.");
  console.log("  Platform admin:  admin@ebos.co.za / admin123!");
  console.log("  Tenant admin 1:  owner@urbanedge.co.za / password123");
  console.log("  Tenant admin 2:  owner@zarastyle.co.za / password123");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
```

- [ ] **Step 2: Add seed script to package.json**

In `package.json`, ensure the `prisma` section has:

```json
"prisma": {
  "seed": "ts-node --compiler-options {\"module\":\"CommonJS\"} prisma/seed.ts"
}
```

- [ ] **Step 3: Run seed**

```bash
pnpm prisma db seed
```

Expected output:
```
✓ Platform admin: admin@ebos.co.za
✓ Tenant: Urban Edge (urban-edge)
✓ Tenant: Zara Style (zara-style)
Seed complete.
```

- [ ] **Step 4: Commit**

```bash
git add prisma/seed.ts package.json
git commit -m "feat: seed script — 1 platform admin, 2 test tenants"
```

---

## Task 18: Acceptance Criteria Verification

**No new files — verification only.**

Run each check and confirm it passes before marking Phase 1 complete.

- [ ] **Design system tokens — no hardcoded hex in components**

```bash
grep -rn "#[0-9a-fA-F]\{3,6\}" src/components/ | grep -v "globals.css"
```

Expected: No results (all colors reference CSS variables).

- [ ] **Sidebar renders at 200px**

Start dev server and open `http://localhost:3000/urban-edge/dashboard`:

```bash
pnpm dev
```

Inspect sidebar in DevTools → computed width must be `200px`.

- [ ] **Platform admin sidebar shows red logo + ADMIN badge**

Open `http://localhost:3000/admin/login`, log in as `admin@ebos.co.za`. Verify:
- Logo mark background is `#ef4444` (red)
- ADMIN badge is visible in red next to wordmark
- Avatar ring is red

- [ ] **shadcn components use CSS variables**

```bash
grep -r "className.*bg-\[#" src/components/ui/
```

Expected: No results.

- [ ] **Branding wizard live preview updates without API call**

Monitor Network tab while changing colors in setup wizard Step 2. Confirm no API requests fire until "Continue" is pressed.

- [ ] **Disabled nav items show lock icon with tooltip**

Hover over "Products" in tenant dashboard sidebar. Confirm lock icon visible and tooltip reads "Available in Growth plan". Confirm clicking does NOT navigate (no 404).

- [ ] **Prisma singleton — no duplicate PrismaClient**

```bash
grep -rn "new PrismaClient" src/ | grep -v "lib/prisma.ts"
```

Expected: No results.

- [ ] **Cross-tenant isolation — assertTenantMember in all procedures**

```bash
grep -rn "ctx.prisma\." src/server/api/routers/ | grep -v "assertTenantMember\|assertPlatformAdmin\|publicProcedure"
```

Review any results — every procedure that queries tenant data must call a guard first.

- [ ] **TypeScript strict — no errors**

```bash
pnpm tsc --noEmit
```

Expected: `0 errors`.

- [ ] **Production build passes**

```bash
pnpm build
```

Expected: Build completes with no errors. Note any warnings for follow-up.

- [ ] **Final commit**

```bash
git add .
git commit -m "feat: Phase 1 complete — identity, auth, tenant isolation, branding wizard, admin dashboard"
```
