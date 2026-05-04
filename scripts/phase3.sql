-- ============================================================
-- COLOR COMPATIBILITY MAP
-- Platform-level config (you own this). The rule matrix.
-- "If a product has color X, it is compatible with colors Y, Z"
-- ============================================================
CREATE TABLE color_compatibility_map (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  color_slug        VARCHAR(100) NOT NULL,    -- "olive"
  color_label       VARCHAR(100) NOT NULL,    -- "Olive"
  hex_code          VARCHAR(7),              -- "#808000"

  compatible_with   TEXT[] NOT NULL,          -- ["khaki", "black", "white", "navy"]
  clashes_with      TEXT[],                  -- ["orange", "bright-red"]

  notes             TEXT,                    -- "earthy tone, pairs with neutrals"
  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now(),

  UNIQUE(color_slug)
);

-- ============================================================
-- STYLE COMPATIBILITY RULES
-- Platform-level. Category + style-based matching logic.
-- "A T-shirt goes with: pants, shorts, jackets, sneakers"
-- ============================================================
CREATE TABLE style_compatibility_rules (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  source_category   VARCHAR(100) NOT NULL,    -- "tops"
  source_style_tag  VARCHAR(100),            -- "casual" (optional filter)
  target_categories TEXT[] NOT NULL,          -- ["bottoms", "outerwear", "footwear"]
  target_style_tags TEXT[],                  -- ["casual", "streetwear"]

  rule_weight       NUMERIC(3,2) DEFAULT 1.0, -- 0.0–1.0 confidence score
  notes             TEXT,

  created_at        TIMESTAMPTZ DEFAULT now(),

  UNIQUE(source_category, source_style_tag)
);

-- ============================================================
-- PRODUCT MATCHES (Admin-Configured)
-- Admin explicitly says: "This product goes with these products"
-- ============================================================
CREATE TABLE product_matches (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,

  source_product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  matched_product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,

  match_type        VARCHAR(30) NOT NULL,
                    -- goes_with | frequently_bought | complete_the_look
                    -- style_alternative | accessorise_with

  match_strength    VARCHAR(20) DEFAULT 'strong',
                    -- strong | moderate | suggested

  display_order     INT DEFAULT 0,
  is_active         BOOLEAN DEFAULT true,
  is_bidirectional  BOOLEAN DEFAULT true,
                    -- if true: A matches B AND B matches A (auto)

  -- Who configured it and when
  created_by        UUID REFERENCES users(id),
  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now(),

  -- Prevent duplicates and self-matching
  CONSTRAINT no_self_match CHECK (source_product_id != matched_product_id),
  UNIQUE(tenant_id, source_product_id, matched_product_id, match_type)
);

-- ============================================================
-- MATCH RULE LOGS
-- Track which matches were auto-generated vs admin-set.
-- Useful for auditing and improving the algorithm over time.
-- ============================================================
CREATE TABLE match_rule_logs (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,

  source_product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  matched_product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,

  rule_engine       VARCHAR(30) NOT NULL,
                    -- admin_configured | color_rule | style_rule | behavioral

  rule_detail       JSONB,
                    -- { "color_match": "olive → khaki", "score": 0.87 }

  score             NUMERIC(4,3),            -- 0.000 – 1.000
  accepted          BOOLEAN,                 -- did admin approve/reject this auto-match?

  created_at        TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- BEHAVIORAL MATCH DATA (Phase 3 future — seed now)
-- Co-purchase frequency tracker.
-- "X and Y were bought together N times."
-- ============================================================
CREATE TABLE product_co_purchases (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,

  product_a_id      UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  product_b_id      UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,

  co_purchase_count INT DEFAULT 1,
  last_purchased_at TIMESTAMPTZ,

  CONSTRAINT ordered_pair CHECK (product_a_id < product_b_id),
  UNIQUE(tenant_id, product_a_id, product_b_id)
);

-- ============================================================
-- PHASE 3 INDEXES
-- ============================================================
CREATE INDEX idx_product_matches_tenant ON product_matches(tenant_id);
CREATE INDEX idx_product_matches_source ON product_matches(source_product_id);
CREATE INDEX idx_product_matches_matched ON product_matches(matched_product_id);
CREATE INDEX idx_product_matches_type ON product_matches(match_type);
CREATE INDEX idx_co_purchases_product_a ON product_co_purchases(product_a_id);
CREATE INDEX idx_co_purchases_tenant ON product_co_purchases(tenant_id);
CREATE INDEX idx_color_map_slug ON color_compatibility_map(color_slug);
CREATE INDEX idx_style_rules_source ON style_compatibility_rules(source_category);