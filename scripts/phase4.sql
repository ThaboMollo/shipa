-- ============================================================
-- REGISTERS
-- A named POS terminal per tenant location.
-- ============================================================
CREATE TABLE registers (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,

  name              VARCHAR(100) NOT NULL,    -- "Till 1", "Front Desk"
  location_name     VARCHAR(100) DEFAULT 'main',
  is_active         BOOLEAN DEFAULT true,

  created_at        TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- POS SESSIONS
-- Opened when a cashier starts their shift. Closed at end.
-- ============================================================
CREATE TABLE pos_sessions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  register_id       UUID NOT NULL REFERENCES registers(id) ON DELETE CASCADE,
  opened_by         UUID NOT NULL REFERENCES users(id),
  closed_by         UUID REFERENCES users(id),

  status            VARCHAR(20) DEFAULT 'open',   -- open | closed

  opening_float     NUMERIC(10,2) DEFAULT 0,      -- cash in till at start
  closing_float     NUMERIC(10,2),                -- cash in till at end
  expected_cash     NUMERIC(10,2),                -- system-calculated

  total_sales       NUMERIC(10,2) DEFAULT 0,
  total_refunds     NUMERIC(10,2) DEFAULT 0,
  transaction_count INT DEFAULT 0,

  opened_at         TIMESTAMPTZ DEFAULT now(),
  closed_at         TIMESTAMPTZ,
  notes             TEXT
);

-- ============================================================
-- POS TRANSACTIONS
-- Each sale at the POS = one transaction.
-- Links to orders table for unified order history.
-- ============================================================
CREATE TABLE pos_transactions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  session_id        UUID NOT NULL REFERENCES pos_sessions(id),
  register_id       UUID NOT NULL REFERENCES registers(id),
  order_id          UUID REFERENCES orders(id),   -- created in orders table too
  processed_by      UUID NOT NULL REFERENCES users(id),
  customer_id       UUID REFERENCES customers(id),

  transaction_number VARCHAR(50) NOT NULL,

  subtotal          NUMERIC(10,2) NOT NULL DEFAULT 0,
  discount_amount   NUMERIC(10,2) DEFAULT 0,
  tax_amount        NUMERIC(10,2) DEFAULT 0,
  total_amount      NUMERIC(10,2) NOT NULL,

  status            VARCHAR(20) DEFAULT 'completed',
                    -- completed | voided | refunded

  -- Receipt
  receipt_number    VARCHAR(50),
  receipt_sent_via  VARCHAR(20),                  -- print | sms | email | none

  created_at        TIMESTAMPTZ DEFAULT now(),

  UNIQUE(tenant_id, transaction_number)
);

-- ============================================================
-- POS TRANSACTION PAYMENTS
-- One transaction can have split payments (cash + card).
-- ============================================================
CREATE TABLE pos_transaction_payments (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  transaction_id    UUID NOT NULL REFERENCES pos_transactions(id) ON DELETE CASCADE,

  payment_method    VARCHAR(30) NOT NULL,
                    -- cash | card | yoco | snapscan | zapper
                    -- eft | voucher | loyalty_points

  amount            NUMERIC(10,2) NOT NULL,
  reference         VARCHAR(255),               -- card approval code, EFT ref
  status            VARCHAR(20) DEFAULT 'approved',
                    -- approved | declined | pending | refunded

  created_at        TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- POS TRANSACTION ITEMS
-- Line items for a POS sale.
-- ============================================================
CREATE TABLE pos_transaction_items (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  transaction_id    UUID NOT NULL REFERENCES pos_transactions(id) ON DELETE CASCADE,
  product_id        UUID REFERENCES products(id) ON DELETE SET NULL,
  variant_id        UUID REFERENCES product_variants(id) ON DELETE SET NULL,

  product_name      VARCHAR(255) NOT NULL,     -- snapshot
  variant_name      VARCHAR(255),
  sku               VARCHAR(100),
  barcode           VARCHAR(100),

  unit_price        NUMERIC(10,2) NOT NULL,
  quantity          INT NOT NULL DEFAULT 1,
  discount_amount   NUMERIC(10,2) DEFAULT 0,
  total_price       NUMERIC(10,2) NOT NULL,

  -- Was this a matched/upsell item added during POS?
  was_upsell        BOOLEAN DEFAULT false,

  created_at        TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- PHASE 4 INDEXES
-- ============================================================
CREATE INDEX idx_pos_sessions_tenant ON pos_sessions(tenant_id);
CREATE INDEX idx_pos_sessions_register ON pos_sessions(register_id);
CREATE INDEX idx_pos_transactions_tenant ON pos_transactions(tenant_id);
CREATE INDEX idx_pos_transactions_session ON pos_transactions(session_id);
CREATE INDEX idx_pos_transaction_items_transaction ON pos_transaction_items(transaction_id);
CREATE INDEX idx_pos_payments_transaction ON pos_transaction_payments(transaction_id);