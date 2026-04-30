# Phase 1 — Identity & Foundation: Design & Implementation Spec

**Date:** 2026-04-30
**Owner:** Thabo Mponya
**Status:** Approved
**Scope:** Phase 1 only. Do not proceed to Phase 2 until all acceptance criteria in `docs/PHASE-1-Foundation.md` are met.

---

## 1. What We're Building

Phase 1 establishes the multi-tenant SaaS foundation for the EBOS Commerce Platform: authentication, tenant isolation, branding configuration, a platform admin dashboard, and a tenant onboarding wizard. Zero customer-facing storefront in this phase — purely infrastructure and admin UI.

---

## 2. Design System

These decisions were made through visual brainstorming and are locked for all phases. All UI must conform to these tokens.

### 2.1 Direction

**Clean & Professional** — Shopify/Stripe aesthetic. Light content areas, functional density, strong visual hierarchy. Not flashy; built for daily use by store owners.

### 2.2 Colour Tokens

| Token | Value | Usage |
|---|---|---|
| `--sidebar-bg` | `#1e293b` | Left sidebar background |
| `--sidebar-text` | `#94a3b8` | Inactive nav items |
| `--sidebar-active-bg` | `rgba(59,130,246,0.15)` | Active nav item background |
| `--sidebar-active-text` | `#93c5fd` | Active nav item text |
| `--sidebar-label` | `#475569` | Sidebar section labels |
| `--accent` | `#3b82f6` | Primary buttons, active states, links |
| `--accent-hover` | `#2563eb` | Button hover state |
| `--accent-subtle` | `#eff6ff` | Accent backgrounds (badge, highlight) |
| `--content-bg` | `#f8fafc` | Main content area background |
| `--card-bg` | `#ffffff` | Card / panel background |
| `--border` | `#e2e8f0` | Card borders, table dividers |
| `--text-primary` | `#0f172a` | Headings, strong values |
| `--text-secondary` | `#64748b` | Labels, descriptions |
| `--text-muted` | `#94a3b8` | Timestamps, secondary info |
| `--success` | `#10b981` | Positive deltas, paid badges |
| `--warning` | `#f59e0b` | Low stock, trial badges |
| `--danger` | `#ef4444` | Errors, past-due, delete actions |

### 2.3 Typography

Both heading and body font are **Inter** (already specified as defaults in `TenantBranding`).

| Element | Size | Weight | Colour |
|---|---|---|---|
| Page title | `15px` | `700` | `--text-primary` |
| Section heading | `13px` | `600` | `--text-primary` |
| Body / table | `13px` | `400` | `#374151` |
| Labels / caps | `10–11px` | `700` | `--text-secondary` (uppercase, tracked) |
| Stat value | `20–22px` | `700` | `--text-primary` |

### 2.4 Navigation

**Left sidebar, icon + label.** Width: `200px`. Split into labelled sections (`STORE`, `OPERATIONS`, `ACCOUNT`). Active item has blue-tinted background and blue icon. Section labels are small-caps, muted.

### 2.5 Platform Admin Distinction

The platform admin (`/admin`) uses the same design system but signals its elevated context with:
- Logo mark background: `#ef4444` (red) instead of `#3b82f6`
- A persistent `ADMIN` badge in red next to the wordmark
- Avatar ring colour: red

This prevents a tenant admin accidentally thinking they're in the platform admin (and vice versa).

### 2.6 Component Library

**shadcn/ui** is the component library. All shadcn components are initialised with CSS variable overrides in `globals.css` to match the tokens in Section 2.2. No raw HTML components — every interactive element comes from shadcn.

---

## 3. Implementation Approach

### 3.1 Bootstrap

Use **create-t3-app** (Approach A):

```bash
pnpm create t3-app@latest ebos \
  --nextAuth \
  --prisma \
  --trpc \
  --tailwind \
  --appRouter \
  --noGit
```

This scaffolds: Next.js 14+ App Router, TypeScript strict, Tailwind CSS, tRPC, Prisma, NextAuth.js v5.

After bootstrap, add:

```bash
pnpm add resend @react-email/components zod cloudinary
pnpm dlx shadcn@latest init
```

### 3.2 Post-Bootstrap Folder Restructure

Align with the Phase 1 spec folder structure (`docs/PHASE-1-Foundation.md` Section 3.1):

```
app/
  (platform)/admin/         ← platform admin routes
  (tenant)/[tenant]/        ← tenant-scoped routes
  (auth)/login|register/    ← auth routes
  api/auth/[...nextauth]/
  api/trpc/[trpc]/
components/
  ui/                       ← shadcn base components
  platform/                 ← platform admin components
  tenant/                   ← tenant dashboard components
lib/
  prisma.ts                 ← Prisma singleton
  auth.ts                   ← NextAuth config
  trpc/                     ← tRPC router setup
  gates.ts                  ← Feature gate helpers (stub for Phase 5)
  audit.ts                  ← Audit log helper (stub for Phase 5)
  email/send.ts             ← Resend wrapper
prisma/
  schema.prisma
  seed.ts
middleware.ts
```

### 3.3 Design System Wiring

**Step 1 — Tailwind config** (`tailwind.config.ts`): extend the theme with all tokens from Section 2.2 as named colours (`sidebar`, `accent`, `content`, etc.).

**Step 2 — CSS variables** (`globals.css`): declare all tokens as `:root` CSS variables. shadcn components reference these automatically.

**Step 3 — shadcn init**: run `pnpm dlx shadcn@latest init` with `slate` as the base colour scheme (closest to our palette). Override with our exact tokens after init.

**Step 4 — sidebar layout component**: `components/tenant/DashboardLayout.tsx` and `components/platform/AdminLayout.tsx` — both implement the dark sidebar shell. This is the first component to build and review before any feature work begins.

---

## 4. Architecture

### 4.1 Tenant Resolution (Middleware)

`middleware.ts` is the most critical file in Phase 1. Every request passes through it:

```
Request → Extract hostname
  → Subdomain? (e.g. urban-edge.ebos.co.za)
      → slug = "urban-edge"
      → attach x-tenant-slug header
  → Custom domain?
      → Lookup in Edge Config cache (60s TTL)
      → resolve to slug, attach x-tenant-id header
  → Route = /admin/* ?
      → Check platform_admin role → block if missing
  → Route = /[tenant]/dashboard/* ?
      → Check auth session + tenant membership → redirect to login if missing
  → Pass through with tenant context in headers
```

**Caching:** Tenant domain→slug resolution is cached via Vercel Edge Config. No DB call per request. Cache TTL: 60 seconds.

### 4.2 Auth Strategy

- NextAuth.js v5 with **credentials provider** (email + bcrypt password)
- JWT sessions: payload contains `{ userId, tenantId, role, email }`
- Token expiry: 7 days; silent refresh when < 1 day remaining
- Separate `sessions` Prisma table tracks active sessions for audit (written on login, updated on refresh)
- `platform_admin` role identified by `tenantId === null` in `UserRole`

### 4.3 tRPC Context

The tRPC context (`lib/trpc/context.ts`) injects:
- `session` — from NextAuth `getServerSession`
- `prisma` — singleton Prisma client
- `tenantId` — resolved from session or request headers
- `userRole` — resolved from `UserRole` table for the current tenant

Every tRPC procedure that touches tenant data must call `ctx.assertTenantMember()` — a helper that throws `UNAUTHORIZED` if the requesting user's `tenantId` doesn't match the queried resource.

### 4.4 Database

Supabase (PostgreSQL) with Prisma ORM. The full schema for Phase 1 is defined in `docs/PHASE-1-Foundation.md` Section 4. Key tables: `Tenant`, `TenantBranding`, `User`, `UserRole`, `Session`.

Prisma client is instantiated as a singleton in `lib/prisma.ts` to prevent connection exhaustion on Vercel's serverless functions.

---

## 5. Key Phase 1 Screens

### 5.1 Tenant Dashboard Shell

`app/(tenant)/[tenant]/dashboard/layout.tsx`

- Dark sidebar (`#1e293b`) — 200px wide
- Nav sections: Store (Dashboard, Products*, Orders*, Inventory*, Customers*), Operations (POS*, Analytics*), Account (Settings, Billing*)
- Items marked `*` render as disabled with a lock icon in Phase 1 — built in later phases
- Sidebar footer: user avatar, name, store name
- Content area: `#f8fafc` background

### 5.2 Tenant Dashboard Home

`app/(tenant)/[tenant]/dashboard/page.tsx`

- 4 stat cards: Revenue, Orders, Active Products, Low Stock
- Recent Orders table (last 5)
- Low Stock Alerts table (top 5 by urgency)
- All data stubbed/empty in Phase 1 — real data in Phase 2+

### 5.3 Branding Setup Wizard

`app/(tenant)/[tenant]/dashboard/setup/page.tsx`

4-step wizard shown on first login:

| Step | Fields |
|---|---|
| 1 — Store Info | Store name, phone, email, address |
| 2 — Branding | Logo upload (Cloudinary), primary/secondary/accent colour pickers, font selection |
| 3 — Theme | Layout selector: `modern` / `minimal` (Phase 2 themes, previewed here) |
| 4 — Done | Redirect to dashboard |

**Live preview panel** (Step 2 and 3): Renders a mock storefront navbar + sample product card using the currently selected colours/fonts. Updates in real time via React state — no API calls until "Continue" is pressed.

### 5.4 Platform Admin Dashboard

`app/(platform)/admin/page.tsx`

- Red logo mark + `ADMIN` badge in sidebar
- 4 stat cards: Total Tenants, Active, MRR, Past Due
- Tenants table: Name, Slug, Plan, Status, MRR, Actions
- Actions: View detail, Suspend/Activate, Change tier

### 5.5 Auth Pages

`app/(auth)/login/page.tsx` — tenant admin login (on tenant subdomain)  
`app/(platform)/admin/login/page.tsx` — platform admin login (on main domain)  
`app/(auth)/register/page.tsx` — new tenant signup  
`app/(auth)/verify/page.tsx` — email verification  

All auth pages: centered card layout, white background, EBOS wordmark top-left.

---

## 6. Email Templates (Phase 1 Scope)

Built with `@react-email/components`, sent via Resend:

| Template | Trigger |
|---|---|
| `welcome.tsx` | After tenant registration |
| `email-verification.tsx` | Email verification link |
| `password-reset.tsx` | Password reset link |

From address: `noreply@ebos.co.za`

---

## 7. Environment Variables

```env
# Database
DATABASE_URL=

# Auth
NEXTAUTH_SECRET=
# Set to the main platform domain (e.g. https://ebos.co.za).
# Middleware resolves subdomain tenant callbacks at runtime — do not set per-tenant.
NEXTAUTH_URL=

# Email
RESEND_API_KEY=

# Cloudinary
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# Platform
PLATFORM_DOMAIN=ebos.co.za
PLATFORM_ADMIN_EMAIL=

# Vercel Edge Config — stores tenant custom_domain→slug mapping for middleware cache.
# Provision via Vercel dashboard → Storage → Edge Config → connect project.
EDGE_CONFIG=
```

---

## 8. Build Order

Build in this sequence within Phase 1. Each step depends on the previous:

1. **Bootstrap** — create-t3-app, folder restructure, shadcn init
2. **Design system** — Tailwind tokens, CSS variables, shadcn overrides
3. **Prisma schema** — Phase 1 models, `prisma migrate dev`, seed script
4. **Middleware** — Subdomain extraction, auth guards, tenant header injection
5. **Auth** — NextAuth config, login/register/verify pages, email templates
6. **Dashboard shell** — `DashboardLayout`, `AdminLayout` with dark sidebar
7. **Tenant registration flow** — Creates User + Tenant + TenantBranding + UserRole records
8. **Branding wizard** — 4-step setup wizard with live preview
9. **Platform admin** — Tenant list, detail, suspend/activate, create
10. **Seed script** — 1 platform admin, 2 test tenants
11. **Acceptance criteria verification** — All items in `docs/PHASE-1-Foundation.md` Section 11

---

## 9. What's Explicitly Out of Scope

- Product catalog, inventory, orders (Phase 2)
- Matching engine (Phase 3)
- POS (Phase 4)
- Subscription billing, feature gates, analytics (Phase 5)
- Customer-facing storefront (Phase 2)
- Discount codes, PayFast, Yoco (Phase 2+)
- SMS receipts, Africa's Talking (Phase 5)

Nav items for out-of-scope features render in Phase 1 as **disabled placeholders** — the sidebar structure is complete, but locked items show a lock icon and tooltip: _"Available in [plan name]"_.

---

## 10. Acceptance Criteria

All items from `docs/PHASE-1-Foundation.md` Section 11 apply. Additionally:

- [ ] Design system tokens match Section 2.2 exactly — no hardcoded hex values in components
- [ ] Dark sidebar renders correctly at `200px` width on all Phase 1 screens
- [ ] Platform admin sidebar shows red logo mark and `ADMIN` badge
- [ ] shadcn components use CSS variable tokens — not Tailwind utility overrides
- [ ] Branding wizard live preview updates on every colour/font change without API call
- [ ] Disabled nav items show lock icon with tooltip — not 404s
- [ ] `lib/prisma.ts` exports a singleton — no `new PrismaClient()` anywhere else
- [ ] All tRPC procedures scoped with tenant context — no cross-tenant data leakage possible
