# PHASE 5 — MONETIZATION & PLATFORM LAYER
## EBOS Commerce Platform — Development Specification

> **Version:** 1.0  
> **Status:** Ready for execution  
> **Estimated Duration:** 2 weeks  
> **Prerequisite:** Phases 1–4 fully complete. The full platform is operational. This phase makes it a business.  
> **AI Agent Instruction:** This phase transforms the platform into a revenue-generating SaaS product. Build in sprint order. Billing is the highest priority sprint — it gates the business model.

---

## 1. OBJECTIVE

By the end of this phase:
- The platform has defined subscription tiers with feature gates
- Tenants can subscribe, upgrade, downgrade, and cancel
- Payments are processed via PayFast (recurring billing in ZAR)
- Feature flags control access to premium features per tenant
- The platform admin has a full operational dashboard across all tenants
- An audit log captures every significant system event
- Tenants can be onboarded via a self-serve flow

---

## 2. BUSINESS MODEL — TIER DEFINITIONS

| Tier | Monthly Price | Annual Price | Products | Users | Registers | Custom Domain | POS | Matching | Analytics |
|---|---|---|---|---|---|---|---|---|---|
| **Starter** | R499 | R4,990 | 500 | 2 | 1 | ✗ | ✗ | Basic (Layer 1 only) | ✗ |
| **Growth** | R1,299 | R12,990 | 5,000 | 10 | 3 | ✓ | ✓ | Full (All 3 layers) | Basic |
| **Pro** | R2,999 | R29,990 | Unlimited | Unlimited | Unlimited | ✓ | ✓ | Full + Priority | Full |

**Trial:** All new tenants get 14 days of Growth tier features, no card required.

---

## 3. DATABASE ADDITIONS (Prisma)

Append to `prisma/schema.prisma`.

```prisma
model SubscriptionPlan {
  id                  String   @id @default(uuid())
  name                String
  slug                String   @unique
  description         String?
  priceMonthyCents    Int      @map("price_monthly_cents")
  priceAnnualCents    Int?     @map("price_annual_cents")
  maxProducts         Int      @default(500)
  maxUsers            Int      @default(2)
  maxRegisters        Int      @default(1)
  allowsCustomDomain  Boolean  @default(false) @map("allows_custom_domain")
  allowsPos           Boolean  @default(false) @map("allows_pos")
  allowsAnalytics     Boolean  @default(false) @map("allows_analytics")
  allowsApiAccess     Boolean  @default(false) @map("allows_api_access")
  allowsFullMatching  Boolean  @default(false) @map("allows_full_matching")
  isActive            Boolean  @default(true) @map("is_active")
  displayOrder        Int      @default(0) @map("display_order")
  createdAt           DateTime @default(now()) @map("created_at")
  updatedAt           DateTime @updatedAt @map("updated_at")

  subscriptions TenantSubscription[]

  @@map("subscription_plans")
}

model TenantSubscription {
  id                    String    @id @default(uuid())
  tenantId              String    @unique @map("tenant_id")
  planId                String    @map("plan_id")
  status                String    @default("trialing")
  // trialing | active | past_due | cancelled | expired
  billingCycle          String    @default("monthly") @map("billing_cycle")
  // monthly | annual
  trialStartsAt         DateTime? @map("trial_starts_at")
  trialEndsAt           DateTime? @map("trial_ends_at")
  currentPeriodStart    DateTime? @map("current_period_start")
  currentPeriodEnd      DateTime? @map("current_period_end")
  provider              String?
  // payfast | manual
  providerCustomerId    String?   @map("provider_customer_id")
  providerSubId         String?   @map("provider_subscription_id")
  cancelledAt           DateTime? @map("cancelled_at")
  cancelReason          String?   @map("cancel_reason")
  createdAt             DateTime  @default(now()) @map("created_at")
  updatedAt             DateTime  @updatedAt @map("updated_at")

  tenant   Tenant            @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  plan     SubscriptionPlan  @relation(fields: [planId], references: [id])
  invoices Invoice[]

  @@map("tenant_subscriptions")
}

model Invoice {
  id                 String    @id @default(uuid())
  tenantId           String    @map("tenant_id")
  subscriptionId     String?   @map("subscription_id")
  invoiceNumber      String    @unique @map("invoice_number")
  status             String    @default("pending")
  // pending | paid | failed | void | refunded
  amountCents        Int       @map("amount_cents")
  currency           String    @default("ZAR")
  taxAmountCents     Int       @default(0) @map("tax_amount_cents")
  dueDate            DateTime? @map("due_date")
  paidAt             DateTime? @map("paid_at")
  providerInvoiceId  String?   @map("provider_invoice_id")
  paymentReference   String?   @map("payment_reference")
  pdfUrl             String?   @map("pdf_url")
  notes              String?
  createdAt          DateTime  @default(now()) @map("created_at")
  updatedAt          DateTime  @updatedAt @map("updated_at")

  tenant       Tenant              @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  subscription TenantSubscription? @relation(fields: [subscriptionId], references: [id])

  @@map("invoices")
}

model FeatureFlag {
  id        String   @id @default(uuid())
  tenantId  String?  @map("tenant_id")
  flagKey   String   @map("flag_key")
  isEnabled Boolean  @default(false) @map("is_enabled")
  config    Json     @default("{}") @map("config")
  notes     String?
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  tenant Tenant? @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@unique([tenantId, flagKey])
  @@map("feature_flags")
}

model PlatformAuditLog {
  id         String   @id @default(uuid())
  tenantId   String?  @map("tenant_id")
  userId     String?  @map("user_id")
  action     String
  entityType String?  @map("entity_type")
  entityId   String?  @map("entity_id")
  beforeState Json?   @map("before_state")
  afterState  Json?   @map("after_state")
  ipAddress  String?  @map("ip_address")
  userAgent  String?  @map("user_agent")
  createdAt  DateTime @default(now()) @map("created_at")

  tenant Tenant? @relation(fields: [tenantId], references: [id], onDelete: SetNull)
  user   User?   @relation(fields: [userId], references: [id], onDelete: SetNull)

  @@map("platform_audit_log")
}
```

---

## 4. SPRINT 5.1 — SUBSCRIPTION BILLING (PAYFAST)

### 4.1 PayFast Integration Overview

PayFast is the primary payment provider for SaaS billing (ZAR, South African merchants).

**Use PayFast Subscriptions API:**
- Tenant subscribes → redirected to PayFast hosted page
- PayFast handles card storage and recurring billing
- PayFast sends ITN (Instant Transaction Notification) webhooks to your server
- Your server updates subscription status based on webhooks

**Documentation:** https://developers.payfast.co.za/docs#subscriptions

### 4.2 Subscription Flows

#### New Subscription Flow:
```
1. Tenant selects plan on /pricing or /dashboard/billing
2. System creates a pending TenantSubscription record
3. Generate PayFast payment URL with subscription parameters:
   - m_payment_id: tenantSubscriptionId
   - amount: plan price in ZAR
   - item_name: "EBOS Commerce — Growth Plan"
   - subscription_type: 1 (recurring)
   - billing_date: today
   - recurring_amount: plan price
   - frequency: 3 (monthly) or 6 (annual)
   - cycles: 0 (indefinite)
4. Redirect tenant to PayFast hosted page
5. PayFast processes first payment
6. PayFast sends ITN webhook to /api/webhooks/payfast
7. Your server validates webhook signature
8. If valid + paid: activate subscription, update TenantSubscription.status = 'active'
9. Create Invoice record (paid)
10. Send confirmation email via Resend
```

#### Webhook Handler (`/api/webhooks/payfast`):
```typescript
// app/api/webhooks/payfast/route.ts

export async function POST(req: Request) {
  const body = await req.formData()
  const data = Object.fromEntries(body)

  // 1. Validate PayFast signature
  const isValid = validatePayFastSignature(data, process.env.PAYFAST_PASSPHRASE)
  if (!isValid) return new Response('Invalid signature', { status: 400 })

  // 2. Validate payment status
  const paymentStatus = data.payment_status as string
  const subscriptionId = data.m_payment_id as string

  if (paymentStatus === 'COMPLETE') {
    await activateSubscription(subscriptionId, data)
  } else if (paymentStatus === 'FAILED') {
    await markSubscriptionPastDue(subscriptionId)
  } else if (paymentStatus === 'CANCELLED') {
    await cancelSubscription(subscriptionId)
  }

  return new Response('OK', { status: 200 })
}
```

#### ITN Events to Handle:
| PayFast Event | Action |
|---|---|
| `COMPLETE` | Activate/renew subscription, create paid invoice |
| `FAILED` | Set status `past_due`, email tenant |
| `CANCELLED` | Set status `cancelled`, record cancellation date |
| `REFUNDED` | Create refund invoice record |

### 4.3 Trial Period Logic

On tenant registration:
```typescript
await prisma.tenantSubscription.create({
  data: {
    tenantId,
    planId: growthPlanId,      // Trial uses Growth features
    status: 'trialing',
    billingCycle: 'monthly',
    trialStartsAt: new Date(),
    trialEndsAt: addDays(new Date(), 14)
  }
})
```

A cron job (Vercel Cron or Supabase scheduled function) runs daily:
```typescript
// Check for expiring trials
async function processExpiringTrials() {
  const expiredTrials = await prisma.tenantSubscription.findMany({
    where: {
      status: 'trialing',
      trialEndsAt: { lte: new Date() }
    }
  })

  for (const sub of expiredTrials) {
    // Downgrade to starter (limited) or suspend
    await prisma.tenantSubscription.update({
      where: { id: sub.id },
      data: { status: 'expired' }
    })
    // Send trial expired email
  }
}
```

---

## 5. SPRINT 5.2 — FEATURE GATE SYSTEM

### 5.1 Feature Gate Design

Feature gates enforce plan limits throughout the application. They work in two places:
1. **Server-side API routes** — reject requests that exceed plan limits
2. **Client-side UI** — show upgrade prompts instead of locked features

### 5.2 Gate Implementation

```typescript
// lib/gates.ts

interface TenantLimits {
  maxProducts: number        // -1 = unlimited
  maxUsers: number
  maxRegisters: number
  allowsCustomDomain: boolean
  allowsPos: boolean
  allowsAnalytics: boolean
  allowsFullMatching: boolean
}

async function getTenantLimits(tenantId: string): Promise<TenantLimits> {
  const sub = await prisma.tenantSubscription.findUnique({
    where: { tenantId },
    include: { plan: true }
  })

  // If no subscription or expired → return starter limits
  if (!sub || sub.status === 'expired' || sub.status === 'cancelled') {
    return STARTER_LIMITS
  }

  // If trialing → return growth limits (trial gets Growth features)
  if (sub.status === 'trialing') {
    return GROWTH_LIMITS
  }

  return {
    maxProducts: sub.plan.maxProducts,
    maxUsers: sub.plan.maxUsers,
    maxRegisters: sub.plan.maxRegisters,
    allowsCustomDomain: sub.plan.allowsCustomDomain,
    allowsPos: sub.plan.allowsPos,
    allowsAnalytics: sub.plan.allowsAnalytics,
    allowsFullMatching: sub.plan.allowsFullMatching,
  }
}

async function assertCanAddProduct(tenantId: string): Promise<void> {
  const limits = await getTenantLimits(tenantId)
  if (limits.maxProducts === -1) return

  const count = await prisma.product.count({
    where: { tenantId, status: { not: 'archived' } }
  })

  if (count >= limits.maxProducts) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: `Your plan allows ${limits.maxProducts} products. Upgrade to add more.`
    })
  }
}
```

### 5.3 Gates to Enforce

| Action | Gate Check |
|---|---|
| `product.create` | `assertCanAddProduct` |
| `user.invite` | `assertCanInviteUser` |
| `register.create` | `assertCanAddRegister` |
| Access to `/pos` route | `limits.allowsPos` |
| Access to `/dashboard/analytics` | `limits.allowsAnalytics` |
| Matching engine Layer 2 + 3 | `limits.allowsFullMatching` |
| Custom domain setup | `limits.allowsCustomDomain` |

### 5.4 Client-Side Upgrade Prompt

When a gated feature is clicked by a user on a limited plan:

```tsx
// components/UpgradePrompt.tsx

<UpgradePrompt
  feature="Point of Sale"
  requiredPlan="Growth"
  message="Upgrade to Growth to enable in-store POS."
  ctaHref="/dashboard/billing"
/>
```

The upgrade prompt renders as a modal overlay on the locked page/section, not a separate page redirect.

---

## 6. SPRINT 5.3 — TENANT BILLING DASHBOARD

**Route:** `/[tenant]/dashboard/billing`  
**Access:** `tenant_admin` only

### Screens:

#### 6.1 Billing Overview
```
Current Plan: Growth                     [Upgrade to Pro]
Status: Active — renews 28 May 2026
Price: R1,299/month

Usage:
  Products:        342 / 5,000    ████░░░░░░  7%
  Users:           3 / 10         ███░░░░░░░  30%
  Registers:       2 / 3          ██████░░░░  67%

[Cancel Subscription]
```

#### 6.2 Invoice History
- Table: Invoice # | Date | Amount | Status | PDF download
- Paid invoices show green badge
- Failed invoices show red badge with "Retry Payment" action

#### 6.3 Plan Comparison Page
**Route:** `/[tenant]/dashboard/billing/plans`

- 3-column plan cards (Starter / Growth / Pro)
- Current plan highlighted
- Feature checklist per plan
- "Upgrade" / "Downgrade" / "Current Plan" CTA per card
- Annual billing toggle (shows discounted price)

#### 6.4 Payment Method
- Show last 4 digits of card on file (fetched from PayFast)
- "Update Payment Method" → redirect to PayFast update URL
- PayFast manages card storage — you never store card data

---

## 7. SPRINT 5.4 — PLATFORM ADMIN DASHBOARD (Full)

**Route:** `/admin`  
**Access:** `platform_admin` only

Phase 1 built the minimal version. Phase 5 completes it.

### 7.1 Platform Overview
```
┌──────────┬──────────┬──────────┬──────────┐
│  Total   │ Active   │ Trial    │  MRR     │
│ Tenants  │ Tenants  │ Tenants  │          │
│   127    │   89     │   31     │R145,230  │
└──────────┴──────────┴──────────┴──────────┘

[Revenue chart — monthly MRR trend]
[Plan distribution — pie chart]
[New tenants this month — bar chart]
```

### 7.2 Tenant Management
- Full tenant table with:
  - Tenant name, slug, plan, status, MRR contribution
  - Registered date, trial end date, last login
  - Actions: View, Suspend, Change Plan, Impersonate (see 7.5)
- Bulk actions: suspend, change plan
- Export to CSV

### 7.3 Subscription Management
- All subscriptions table
- Filter by: status, plan, billing cycle
- Past due subscriptions highlighted in red
- Manual override: mark as paid, extend trial, change plan

### 7.4 Invoice Management
- All invoices across all tenants
- Filter by: status, date range, tenant
- Export to CSV for accounting

### 7.5 Tenant Impersonation

Platform admin can temporarily act as any tenant admin for support purposes:

```typescript
// When platform admin clicks "Impersonate Tenant":
// 1. Create a short-lived impersonation token (15 min TTL)
// 2. Set impersonation flag in session
// 3. Redirect to tenant dashboard
// 4. Show persistent banner: "Impersonating: Store Name [Exit]"
// 5. All actions log with impersonation flag in audit log
// 6. Exit clears the impersonation token
```

**Impersonation Audit:** Every action taken during impersonation must log `impersonatedBy: platformAdminUserId` in `platform_audit_log`.

---

## 8. SPRINT 5.5 — AUDIT LOG VIEWER

**Route:** `/admin/audit-log`  
**Access:** `platform_admin` only

### 8.1 Audit Log Table
- Columns: Timestamp | Tenant | User | Action | Entity | IP Address
- Filter: by tenant, user, action type, date range
- Click row to expand: shows `beforeState` and `afterState` JSON diff
- Non-deletable, non-editable — read-only view

### 8.2 Actions to Log (Complete List)

All audit logging calls `lib/audit.ts`:

```typescript
async function log(params: {
  tenantId?: string
  userId?: string
  action: string
  entityType?: string
  entityId?: string
  beforeState?: object
  afterState?: object
  req?: Request
}): Promise<void>
```

**Events that MUST be logged:**

| Action String | Trigger |
|---|---|
| `tenant.created` | New tenant registered |
| `tenant.suspended` | Platform admin suspends tenant |
| `tenant.plan_changed` | Plan upgrade/downgrade |
| `user.invited` | New user invited to tenant |
| `user.role_changed` | User role updated |
| `user.deactivated` | User deactivated |
| `product.published` | Product set to active |
| `product.archived` | Product archived |
| `product.deleted` | Product deleted |
| `inventory.adjusted` | Stock quantity changed |
| `inventory.stock_take` | Stock take committed |
| `order.status_changed` | Any order status change |
| `order.refunded` | Refund processed |
| `pos.session_opened` | POS session started |
| `pos.session_closed` | POS session closed |
| `pos.transaction_voided` | POS transaction voided |
| `subscription.activated` | Subscription goes active |
| `subscription.cancelled` | Subscription cancelled |
| `subscription.past_due` | Payment failed |
| `admin.impersonation_start` | Admin impersonates tenant |
| `admin.impersonation_end` | Admin exits impersonation |

---

## 9. SPRINT 5.6 — ANALYTICS DASHBOARD (Growth + Pro)

**Route:** `/[tenant]/dashboard/analytics`  
**Access:** `tenant_admin`, `tenant_manager` (Growth+ plans only)

### 9.1 Overview Tab

**Date range selector:** Last 7 days | Last 30 days | Last 90 days | Custom

**Summary Cards:**
- Total Revenue (period)
- Total Orders (period)
- Average Order Value
- Conversion Rate (if tracking pageviews — defer full analytics)
- Top Product (by revenue)

**Charts:**
- Revenue over time (line chart)
- Orders per day (bar chart)
- Revenue by channel: Online vs POS (doughnut)

### 9.2 Products Tab
- Top 10 products by revenue (table: product | units sold | revenue)
- Low stock products (link to inventory)
- Most matched/recommended products (how often appeared in matching sections)
- Matching conversion: % of orders that included a recommended item

### 9.3 POS Tab (if POS enabled)
- Sales by register
- Busiest hours heatmap (hour of day vs day of week)
- Average transaction value
- Payment method breakdown (cash vs card vs Yoco)

### 9.4 Customers Tab (Pro plan only)
- New customers per period
- Returning customers %
- Top customers by spend
- Gender distribution (if captured)

### 9.5 Data Source

Analytics are computed from existing tables (`orders`, `order_items`, `pos_transactions`, `customers`). Do NOT add an analytics-specific database in Phase 5. Use Prisma aggregations and Postgres `GROUP BY` queries.

For high-volume tenants (Phase 6+), consider materialised views or a dedicated analytics store.

---

## 10. SPRINT 5.7 — SELF-SERVE ONBOARDING FLOW

**Route:** `/register` (on main platform domain)

This is the public-facing sign-up for new tenants. Phase 1 built the backend. Phase 5 builds the polished, conversion-optimised UI.

### 10.1 Flow Steps

```
Step 1: Account
  - Full Name
  - Email
  - Password
  - Confirm Password

Step 2: Store Info
  - Store Name (auto-generates slug, shown below)
  - Store Category (Fashion & Apparel ← pre-selected, others available)
  - Country (ZA pre-selected)

Step 3: Plan Selection
  - Plan cards (Starter / Growth / Pro)
  - "Start 14-day free trial" — no credit card required
  - Selecting a plan continues without payment in trial

Step 4: Done
  - "Your store is ready!"
  - Subdomain shown: [slug].platform.co.za
  - CTA: "Go to your dashboard"
  - Confetti animation
```

### 10.2 Post-Registration Sequence

1. Account created
2. Trial subscription created (Growth features, 14 days)
3. Welcome email sent (Resend)
4. Day 10 email: "4 days left on your trial" (Resend scheduled)
5. Day 14 email: "Trial ended — choose a plan" (Resend scheduled)

---

## 11. SPRINT 5.8 — EMAIL SYSTEM (RESEND)

All transactional emails are sent via Resend using React Email templates.

### 11.1 Email Templates to Build

| Template | Trigger |
|---|---|
| `welcome.tsx` | After registration |
| `email-verification.tsx` | Verify email address |
| `password-reset.tsx` | Password reset link |
| `trial-expiring.tsx` | 4 days before trial ends |
| `trial-expired.tsx` | Trial has ended |
| `subscription-activated.tsx` | First payment successful |
| `subscription-cancelled.tsx` | Cancellation confirmed |
| `payment-failed.tsx` | Recurring payment failed |
| `invoice.tsx` | Invoice generated (with PDF link) |
| `low-stock-alert.tsx` | Product below threshold (optional Phase 5) |
| `order-confirmation.tsx` | Customer order confirmed (storefront) |

### 11.2 Email Infrastructure

```typescript
// lib/email/send.ts
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function sendEmail({
  to,
  subject,
  template,
  props
}: SendEmailParams) {
  const { data, error } = await resend.emails.send({
    from: `${fromName} <noreply@platform.co.za>`,
    to,
    subject,
    react: template(props)
  })

  if (error) {
    await log({ action: 'email.failed', afterState: { to, subject, error } })
    throw new Error(`Email failed: ${error.message}`)
  }

  return data
}
```

---

## 12. API ENDPOINTS

```
billing.router.ts (tenant_admin only)

  billing.getSubscription      GET    Current subscription + plan
  billing.getLimits            GET    Current usage vs plan limits
  billing.getInvoices          GET    Invoice history
  billing.initSubscription     POST   Start PayFast subscription flow
  billing.cancelSubscription   POST   Cancel at end of period
  billing.getUpgradeUrl        GET    URL to change plan
  billing.getPlans             GET    All active plans (public)

admin.router.ts (platform_admin only)

  admin.getPlatformStats       GET    MRR, tenant counts, growth
  admin.getTenants             GET    Paginated tenant list
  admin.getTenantDetail        GET    Single tenant + sub + usage
  admin.changeTenantPlan       POST   Override tenant plan
  admin.suspendTenant          POST   Suspend + notify
  admin.unsuspendTenant        POST   Reactivate
  admin.getInvoices            GET    All platform invoices
  admin.getAuditLog            GET    Paginated audit log with filters
  admin.impersonate            POST   Generate impersonation token
  admin.exitImpersonation      POST   Clear impersonation

analytics.router.ts (tenant_admin, tenant_manager — Growth+ only)

  analytics.getRevenueSummary  GET    Revenue + orders for date range
  analytics.getTopProducts     GET    Top products by revenue
  analytics.getOrdersByChannel GET    Online vs POS breakdown
  analytics.getSessionStats    GET    POS session performance
  analytics.getMatchingStats   GET    Matching conversion data

featureFlag.router.ts (platform_admin only)

  featureFlag.list             GET    All flags for a tenant
  featureFlag.set              POST   Enable/disable a feature flag
  featureFlag.delete           DELETE Remove override (revert to plan default)

webhooks (unauthenticated, signature-validated)

  POST /api/webhooks/payfast   PayFast ITN handler
```

---

## 13. ACCEPTANCE CRITERIA

**Billing:**
- [ ] Subscription plans are seeded (Starter, Growth, Pro) with correct limits
- [ ] New tenant registration creates a 14-day trial on Growth plan
- [ ] Tenant can view their current plan and usage in `/dashboard/billing`
- [ ] Tenant can initiate a PayFast subscription and be redirected to PayFast
- [ ] PayFast webhook activates subscription on payment success
- [ ] PayFast webhook marks subscription `past_due` on payment failure
- [ ] Trial expiry cron job runs and downgrades/expires trials correctly
- [ ] Invoice is created for every payment event

**Feature Gates:**
- [ ] Tenant on Starter plan cannot add more than 500 products (API returns 403)
- [ ] Tenant on Starter plan sees upgrade prompt when navigating to `/pos`
- [ ] Tenant on trial has full Growth feature access
- [ ] Expired tenant has Starter-level access only

**Platform Admin:**
- [ ] Platform admin can see MRR and tenant count on overview
- [ ] Platform admin can suspend and unsuspend tenants
- [ ] Platform admin can change a tenant's plan manually
- [ ] Platform admin impersonation shows persistent banner
- [ ] All impersonation actions are logged with `impersonatedBy` field

**Audit Log:**
- [ ] All listed events in Section 8.2 create audit log entries
- [ ] Audit log entries include `beforeState` and `afterState` where applicable
- [ ] Platform admin can filter audit log by tenant, action, and date range
- [ ] Audit log records cannot be deleted or modified via any API

**Analytics:**
- [ ] Revenue summary shows correct totals for selected date range
- [ ] Analytics route returns 403 for Starter plan tenants
- [ ] Top products table sorts by revenue descending
- [ ] Matching conversion stat shows % of orders with recommended items

**Email:**
- [ ] Welcome email sent on registration
- [ ] Trial expiring email scheduled for day 10
- [ ] Payment success email sent on subscription activation
- [ ] Payment failed email sent on `past_due` webhook

**Onboarding:**
- [ ] `/register` flow completes in 4 steps
- [ ] Store slug is auto-generated and shown to user
- [ ] Slug uniqueness is validated before account creation
- [ ] User is redirected to dashboard after registration

---

## 14. NOTES FOR AI AGENT

- **Never store card data.** PayFast handles all card storage. Your DB only stores PayFast's subscription reference ID.
- **Webhook signature validation is mandatory.** Verify every PayFast ITN using the MD5 signature check documented in PayFast's API docs. Reject any unvalidated request.
- **Feature gate checks happen server-side in tRPC middleware**, not in the UI. UI upgrade prompts are for UX — the API must enforce limits independently.
- **MRR calculation:** Sum `priceMonthyCents` for all active subscriptions (annual subscriptions count as `priceAnnualCents / 12` per month). Never rely on invoice data for MRR.
- **Audit log writes must be non-blocking** where possible. Use `Promise.resolve().then(() => log(...))` (fire and forget) for non-critical events. For critical events (order status changes, subscription changes), await the log write.
- **Impersonation tokens** must be stored in a server-side session or a short-lived DB record. Never in `localStorage` or a client-readable cookie.
- **Analytics queries can be expensive.** Add `@db.Index` on `createdAt` for `Order`, `PosTransaction`. Use date range filtering in every analytics query — never aggregate the full table.
- **The cron job for trial expiry** should be idempotent — running it twice should not double-expire trials. Check status before updating.
- **Plan `maxProducts: -1`** means unlimited. Handle this in every gate check — do not compare `-1` to a count.
- **Email scheduling** (Day 10 trial reminder): Use Resend's scheduled send feature (`scheduledAt` parameter) rather than building a separate cron job for reminders.
