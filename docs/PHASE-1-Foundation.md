# PHASE 1 — IDENTITY & FOUNDATION
## EBOS Commerce Platform — Development Specification

> **Version:** 1.0  
> **Status:** Ready for execution  
> **Estimated Duration:** 2–3 weeks  
> **Developer:** Thabo Mollo Mponya (System Architect)  
> **AI Agent Instruction:** Build phase-by-phase. Do not proceed to Phase 2 until all acceptance criteria in this document are met.

---

## 1. OBJECTIVE

Establish the core multi-tenant SaaS infrastructure. By the end of this phase, the platform must support:
- Multiple tenants (stores), each fully isolated
- Per-tenant branding configuration
- Role-based user authentication
- Secure session management
- Platform-owner super-admin access

This phase has zero customer-facing UI. It is purely infrastructure and admin scaffolding.

---

## 2. TECH STACK

| Layer | Technology | Version/Notes |
|---|---|---|
| Framework | Next.js (App Router) | v14+ |
| Language | TypeScript | Strict mode enabled |
| Styling | Tailwind CSS | v3+ |
| Database | PostgreSQL | v15+ via Supabase |
| ORM | Prisma | v5+ |
| Auth | NextAuth.js | v5 (Auth.js) |
| Email | Resend | Transactional emails |
| Validation | Zod | Schema validation everywhere |
| API Layer | tRPC | Type-safe API routes |
| Hosting | Vercel | Preview + Production |
| Storage | Cloudinary | Images (configured, not used until Phase 2) |
| Package Manager | pnpm | Required |

---

## 3. PROJECT SCAFFOLD

### 3.1 Folder Structure

```
/
├── app/
│   ├── (platform)/              # Platform owner routes
│   │   └── admin/
│   │       ├── page.tsx          # Platform dashboard
│   │       └── tenants/
│   ├── (tenant)/                # Tenant-scoped routes
│   │   ├── [tenant]/            # Dynamic tenant slug
│   │   │   ├── dashboard/       # Tenant admin dashboard
│   │   │   └── layout.tsx
│   ├── (auth)/                  # Auth routes
│   │   ├── login/
│   │   ├── register/
│   │   └── verify/
│   ├── api/
│   │   ├── auth/[...nextauth]/
│   │   └── trpc/[trpc]/
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── ui/                      # Base UI components (shadcn)
│   ├── platform/                # Platform admin components
│   └── tenant/                  # Tenant dashboard components
├── lib/
│   ├── prisma.ts                # Prisma client singleton
│   ├── auth.ts                  # NextAuth config
│   ├── trpc/                    # tRPC router setup
│   └── utils.ts
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
├── types/
│   └── index.ts
├── middleware.ts                 # Tenant routing + auth guard
├── .env.local
└── .env.example
```

### 3.2 Environment Variables

```env
# Database
DATABASE_URL=

# Auth
NEXTAUTH_SECRET=
NEXTAUTH_URL=

# Email
RESEND_API_KEY=

# Cloudinary (configure now, use in Phase 2)
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# Platform
PLATFORM_DOMAIN=yourdomain.co.za
PLATFORM_ADMIN_EMAIL=
```

---

## 4. DATABASE SCHEMA (Prisma)

Create the following in `prisma/schema.prisma`. This is the direct Prisma translation of the Phase 1 SQL schema.

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Tenant {
  id           String   @id @default(uuid())
  name         String
  slug         String   @unique
  customDomain String?  @unique @map("custom_domain")
  status       String   @default("active")
  tier         String   @default("starter")
  ownerId      String?  @map("owner_id")
  countryCode  String   @default("ZA") @map("country_code")
  currencyCode String   @default("ZAR") @map("currency_code")
  timezone     String   @default("Africa/Johannesburg")
  createdAt    DateTime @default(now()) @map("created_at")
  updatedAt    DateTime @updatedAt @map("updated_at")

  owner    User?          @relation("TenantOwner", fields: [ownerId], references: [id])
  branding TenantBranding?
  users    User[]         @relation("TenantUsers")
  roles    UserRole[]
  sessions Session[]

  @@map("tenants")
}

model TenantBranding {
  id              String  @id @default(uuid())
  tenantId        String  @unique @map("tenant_id")
  logoUrl         String? @map("logo_url")
  faviconUrl      String? @map("favicon_url")
  primaryColor    String  @default("#000000") @map("primary_color")
  secondaryColor  String  @default("#FFFFFF") @map("secondary_color")
  accentColor     String  @default("#FF0000") @map("accent_color")
  backgroundColor String  @default("#FFFFFF") @map("background_color")
  textColor       String  @default("#111111") @map("text_color")
  headingFont     String  @default("Inter") @map("heading_font")
  bodyFont        String  @default("Inter") @map("body_font")
  themeLayout     String  @default("modern") @map("theme_layout")
  metaTitle       String? @map("meta_title")
  metaDescription String? @map("meta_description")
  ogImageUrl      String? @map("og_image_url")
  storeEmail      String? @map("store_email")
  storePhone      String? @map("store_phone")
  storeAddress    String? @map("store_address")
  socialLinks     Json    @default("{}") @map("social_links")
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@map("tenant_branding")
}

model User {
  id            String    @id @default(uuid())
  tenantId      String?   @map("tenant_id")
  email         String    @unique
  passwordHash  String    @map("password_hash")
  fullName      String?   @map("full_name")
  avatarUrl     String?   @map("avatar_url")
  phone         String?
  emailVerified Boolean   @default(false) @map("email_verified")
  isActive      Boolean   @default(true) @map("is_active")
  lastLoginAt   DateTime? @map("last_login_at")
  createdAt     DateTime  @default(now()) @map("created_at")
  updatedAt     DateTime  @updatedAt @map("updated_at")

  tenant        Tenant?   @relation("TenantUsers", fields: [tenantId], references: [id], onDelete: Cascade)
  ownedTenants  Tenant[]  @relation("TenantOwner")
  roles         UserRole[]
  sessions      Session[]

  @@map("users")
}

model UserRole {
  id        String   @id @default(uuid())
  userId    String   @map("user_id")
  tenantId  String?  @map("tenant_id")
  role      String
  createdAt DateTime @default(now()) @map("created_at")

  user   User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  tenant Tenant? @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([userId, tenantId, role])
  @@map("user_roles")
}

model Session {
  id         String   @id @default(uuid())
  userId     String   @map("user_id")
  tenantId   String?  @map("tenant_id")
  token      String   @unique
  deviceInfo Json     @default("{}") @map("device_info")
  ipAddress  String?  @map("ip_address")
  expiresAt  DateTime @map("expires_at")
  createdAt  DateTime @default(now()) @map("created_at")

  user   User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  tenant Tenant? @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@map("sessions")
}
```

---

## 5. MIDDLEWARE — MULTI-TENANT ROUTING

This is the single most critical piece of Phase 1. All tenant resolution flows through here.

**File:** `middleware.ts`

### Logic:

```
Request comes in
  ↓
Is it a subdomain? (e.g. store1.platform.co.za)
  → YES: Extract slug "store1", attach to request headers
  → NO: Check custom domain in DB → resolve to tenant slug
  ↓
Is the route /dashboard/* ?
  → Check auth session
  → Check user has role for this tenant
  → Block if not authorized
  ↓
Is the route /admin/* ?
  → Check user has platform_admin role
  → Block if not
  ↓
Pass request through with tenant context in headers
```

### Implementation Spec:

```typescript
// middleware.ts
// Must handle:
// 1. Subdomain extraction from hostname
// 2. Custom domain lookup (cached, not DB call per request)
// 3. Attaching x-tenant-id and x-tenant-slug headers to request
// 4. Route protection for /dashboard and /admin
// 5. Redirect unauthenticated users to /login

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}
```

**Caching requirement:** Cache tenant domain→slug resolution in Vercel Edge Config or `next/cache` for 60 seconds. Do NOT make a DB call on every request.

---

## 6. AUTHENTICATION SYSTEM

### 6.1 Roles

| Role | Scope | Can Do |
|---|---|---|
| `platform_admin` | Platform-wide | Everything. Manage all tenants. |
| `tenant_admin` | Single tenant | Full dashboard access for their store |
| `tenant_manager` | Single tenant | Inventory, orders — no billing/settings |
| `tenant_staff` | Single tenant | View only + POS access |
| `pos_operator` | Single tenant | POS only |

### 6.2 Auth Flows to Build

1. **Platform Admin Login** → `/admin/login` → redirects to `/admin`
2. **Tenant Admin Login** → `/login` (on tenant subdomain) → redirects to `/dashboard`
3. **Tenant Registration** (new tenant sign up) → `/register` on main domain
4. **Email Verification** → token-based, sent via Resend
5. **Password Reset** → email link flow

### 6.3 Session Strategy

- Use JWT sessions (not DB sessions — DB sessions tracked separately in sessions table for audit)
- JWT contains: `userId`, `tenantId`, `role`, `email`
- Token expiry: 7 days
- Refresh: silent refresh if token is < 1 day from expiry

---

## 7. TENANT ONBOARDING FLOW

When a new tenant registers, the system must:

1. Create `User` record (hashed password)
2. Create `Tenant` record (slug auto-generated from store name)
3. Create `TenantBranding` record (with defaults)
4. Assign `tenant_admin` role to user
5. Send welcome + verification email
6. Redirect to `/[tenant-slug]/dashboard/setup` (branding wizard)

### Slug Generation Rules:
- Lowercase
- Replace spaces with hyphens
- Strip special characters
- Append `-2`, `-3` if slug already taken
- Max 50 characters

---

## 8. PLATFORM ADMIN DASHBOARD (Minimal — Phase 1)

**Route:** `/admin`  
**Access:** `platform_admin` role only

### Views to build:

| View | Route | Purpose |
|---|---|---|
| Dashboard | `/admin` | Tenant count, user count, system health |
| Tenants List | `/admin/tenants` | All tenants, status, tier, actions |
| Tenant Detail | `/admin/tenants/[id]` | Edit tenant, suspend, change tier |
| Create Tenant | `/admin/tenants/new` | Manually create a tenant |

### UI Requirements:
- Clean, minimal admin UI (not customer-facing, does not need tenant theming)
- Data table with sort + filter for tenants
- Status badge per tenant (active / trial / suspended)
- One-click suspend/activate

---

## 9. TENANT DASHBOARD — SETUP WIZARD (Phase 1 Scope)

**Route:** `/[tenant]/dashboard/setup`  
**Access:** `tenant_admin` only, shown on first login

### Steps:

1. **Store Info** — Store name, phone, email, address
2. **Branding** — Logo upload, primary/secondary/accent color pickers, font selection
3. **Theme** — Choose layout style (modern / minimal / bold / classic) with live preview
4. **Done** — Redirect to main dashboard

### Branding Preview:
- Show a live preview panel as user changes colors/fonts
- Preview shows: navbar with logo + colors, a sample product card, a sample button
- Preview updates in real-time without page reload

---

## 10. API ENDPOINTS (tRPC)

### Tenant Router (`tenant.router.ts`)
```
tenant.create           POST   Create new tenant + owner user
tenant.getBySlug        GET    Resolve tenant by slug
tenant.getByDomain      GET    Resolve tenant by custom domain
tenant.update           PATCH  Update tenant info
tenant.updateBranding   PATCH  Update branding config
tenant.suspend          POST   Platform admin: suspend tenant
tenant.list             GET    Platform admin: list all tenants
```

### Auth Router (`auth.router.ts`)
```
auth.register           POST   Register new tenant admin
auth.login              POST   Login (returns JWT)
auth.logout             POST   Invalidate session
auth.verifyEmail        POST   Verify email token
auth.forgotPassword     POST   Request reset email
auth.resetPassword      POST   Apply new password
auth.me                 GET    Current user + role
```

### User Router (`user.router.ts`)
```
user.invite             POST   Invite staff member to tenant
user.list               GET    List users for tenant
user.updateRole         PATCH  Change a user's role
user.deactivate         POST   Deactivate a user
```

---

## 11. ACCEPTANCE CRITERIA

The following must ALL pass before Phase 2 begins:

- [ ] `pnpm dev` runs with zero TypeScript errors
- [ ] Prisma schema migrates cleanly: `prisma migrate dev`
- [ ] Seed script creates: 1 platform admin, 2 test tenants with branding records
- [ ] Subdomain routing resolves correctly locally (using `/etc/hosts` or Vercel preview URLs)
- [ ] Platform admin can log in at `/admin`
- [ ] Tenant admin can log in at `/[slug]/dashboard`
- [ ] Unauthorized users are redirected to login
- [ ] Platform admin cannot be accessed by tenant admin and vice versa
- [ ] Tenant registration flow creates all 4 records (User, Tenant, TenantBranding, UserRole)
- [ ] Welcome email is sent on registration via Resend
- [ ] Branding setup wizard saves to DB and shows live preview
- [ ] All tRPC routes return correct data and proper error codes
- [ ] No raw SQL — all DB access through Prisma ORM
- [ ] `.env.example` is complete and documented

---

## 12. TESTING REQUIREMENTS

| Type | Tool | Coverage Requirement |
|---|---|---|
| Unit | Vitest | Auth helpers, slug generation, role checks |
| Integration | Vitest + Prisma test DB | All tRPC routes |
| E2E (optional Phase 1) | Playwright | Login, register, branding wizard |

---

## 13. DEFINITION OF DONE

Phase 1 is complete when:
1. All acceptance criteria are checked
2. Code is committed to `main` branch
3. Vercel preview deployment is live
4. Two test tenants are accessible at their subdomains
5. Platform admin dashboard is accessible and shows both tenants
6. No console errors in browser
7. Lighthouse performance score > 80 on all pages built

---

## NOTES FOR AI AGENT

- Always scope DB queries with `tenantId` — never query without it (except platform admin routes)
- The `platform_admin` role is identified by `tenantId === null` in UserRole
- Prisma client must be instantiated as a singleton (`lib/prisma.ts`) — do not create new instances
- All API inputs must be validated with Zod before touching the DB
- Use `bcrypt` with salt rounds of 12 for password hashing
- Slugs must be validated as URL-safe before saving
- Middleware must not block Next.js static assets (`_next/static`, `_next/image`, `favicon.ico`)
