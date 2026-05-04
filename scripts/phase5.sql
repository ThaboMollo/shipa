-- ============================================================
-- SUBSCRIPTION PLANS
-- Platform owner defines what's available (you configure this).
-- ============================================================
CREATE TABLE subscription_plans (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  name              VARCHAR(100) NOT NULL,       -- "Growth"
  slug              VARCHAR(50) UNIQUE NOT NULL, -- "growth"
  description       TEXT,

  -- Pricing in ZAR cents (avoid float precision issues)
  price_monthly_cents   INT NOT NULL DEFAULT 0,  -- 129900 = R1,299/mo
  price_annual_cents    INT,                     -- discounted annual

  -- Feature limits
  max_products      INT DEFAULT 500,             -- -1 = unlimited
  max_users         INT DEFAULT 3,
  max_registers     INT DEFAULT 1,
  allows_custom_domain BOOLEAN DEFAULT false,
  allows_pos        BOOLEAN DEFAULT false,
  allows_analytics  BOOLEAN DEFAULT false,
  allows_api_access BOOLEAN DEFAULT false,

  is_active         BOOLEAN DEFAULT true,
  display_order     INT DEFAULT 0,

  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- TENANT SUBSCRIPTIONS
-- The active subscription state per tenant.
-- ============================================================
CREATE TABLE tenant_subscriptions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  plan_id           UUID NOT NULL REFERENCES subscription_plans(id),

  status            VARCHAR(30) DEFAULT 'trialing',
                    -- trialing | active | past_due | cancelled | expired

  billing_cycle     VARCHAR(20) DEFAULT 'monthly',   -- monthly | annual

  -- Trial
  trial_starts_at   TIMESTAMPTZ,
  trial_ends_at     TIMESTAMPTZ,

  -- Active period
  current_period_start TIMESTAMPTZ,
  current_period_end   TIMESTAMPTZ,

  -- Payment provider refs (Peach Payments / PayFast / Stripe)
  provider          VARCHAR(50),                 -- "payfast" | "peach" | "stripe"
  provider_customer_id VARCHAR(255),
  provider_subscription_id VARCHAR(255),

  cancelled_at      TIMESTAMPTZ,
  cancel_reason     TEXT,

  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now(),

  UNIQUE(tenant_id)
);

-- ============================================================
-- INVOICES
-- Billing records per tenant per period.
-- ============================================================
CREATE TABLE invoices (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  subscription_id   UUID REFERENCES tenant_subscriptions(id),

  invoice_number    VARCHAR(50) UNIQUE NOT NULL,
  status            VARCHAR(20) DEFAULT 'pending',
                    -- pending | paid | failed | void | refunded

  amount_cents      INT NOT NULL,
  currency          VARCHAR(10) DEFAULT 'ZAR',
  tax_amount_cents  INT DEFAULT 0,

  due_date          DATE,
  paid_at           TIMESTAMPTZ,

  provider_invoice_id VARCHAR(255),
  payment_reference   VARCHAR(255),

  pdf_url           TEXT,
  notes             TEXT,

  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- FEATURE FLAGS
-- Enable/disable features per tenant without code deploys.
-- ============================================================
CREATE TABLE feature_flags (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID REFERENCES tenants(id) ON DELETE CASCADE,
                    -- NULL = platform-wide flag

  flag_key          VARCHAR(100) NOT NULL,    -- "matching_engine_v2"
  is_enabled        BOOLEAN DEFAULT false,
  config            JSONB DEFAULT '{}',       -- optional config payload
  notes             TEXT,

  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now(),

  UNIQUE(tenant_id, flag_key)
);

-- ============================================================
-- PLATFORM AUDIT LOG
-- Immutable record of every significant action.
-- ============================================================
CREATE TABLE platform_audit_log (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID REFERENCES tenants(id) ON DELETE SET NULL,
  user_id           UUID REFERENCES users(id) ON DELETE SET NULL,

  action            VARCHAR(100) NOT NULL,
                    -- e.g. "product.created" | "order.cancelled"
                    --      "tenant.suspended" | "stock.adjusted"

  entity_type       VARCHAR(50),             -- "product" | "order" | "tenant"
  entity_id         UUID,                    -- the affected record's ID

  before_state      JSONB,                   -- snapshot before change
  after_state       JSONB,                   -- snapshot after change

  ip_address        INET,
  user_agent        TEXT,

  created_at        TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- PHASE 5 INDEXES
-- ============================================================
CREATE INDEX idx_subscriptions_tenant ON tenant_subscriptions(tenant_id);
CREATE INDEX idx_subscriptions_status ON tenant_subscriptions(status);
CREATE INDEX idx_invoices_tenant ON invoices(tenant_id);
CREATE INDEX idx_invoices_status ON invoices(status);
CREATE INDEX idx_audit_log_tenant ON platform_audit_log(tenant_id);
CREATE INDEX idx_audit_log_user ON platform_audit_log(user_id);
CREATE INDEX idx_audit_log_entity ON platform_audit_log(entity_type, entity_id);
CREATE INDEX idx_audit_log_action ON platform_audit_log(action);
CREATE INDEX idx_feature_flags_tenant ON feature_flags(tenant_id);
CREATE INDEX idx_feature_flags_key ON feature_flags(flag_key);