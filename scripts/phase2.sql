-- ============================================================
-- CATEGORIES
-- Top-level: Men, Women, Kids, Unisex
-- ============================================================
CREATE TABLE categories (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,

  name              VARCHAR(150) NOT NULL,           -- "Women"
  slug              VARCHAR(150) NOT NULL,           -- "women"
  description       TEXT,
  image_url         TEXT,
  display_order     INT DEFAULT 0,
  is_active         BOOLEAN DEFAULT true,

  -- SEO
  meta_title        VARCHAR(255),
  meta_description  TEXT,

  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now(),

  UNIQUE(tenant_id, slug)
);

-- ============================================================
-- SUBCATEGORIES
-- e.g. Women → Tops, Bottoms, Dresses, Outerwear
-- ============================================================
CREATE TABLE subcategories (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  category_id       UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,

  name              VARCHAR(150) NOT NULL,
  slug              VARCHAR(150) NOT NULL,
  description       TEXT,
  image_url         TEXT,
  display_order     INT DEFAULT 0,
  is_active         BOOLEAN DEFAULT true,

  meta_title        VARCHAR(255),
  meta_description  TEXT,

  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now(),

  UNIQUE(tenant_id, category_id, slug)
);

-- ============================================================
-- PRODUCT ATTRIBUTE DEFINITIONS
-- Tenant defines their own filter dimensions.
-- e.g. Size, Color, Material, Fit, Occasion, Season
-- ============================================================
CREATE TABLE attribute_definitions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,

  name              VARCHAR(100) NOT NULL,    -- "Size"
  slug              VARCHAR(100) NOT NULL,    -- "size"
  type              VARCHAR(30) NOT NULL,     -- text | color | number | boolean
  is_filterable     BOOLEAN DEFAULT true,     -- show in storefront filter panel
  is_required       BOOLEAN DEFAULT false,
  display_order     INT DEFAULT 0,

  created_at        TIMESTAMPTZ DEFAULT now(),

  UNIQUE(tenant_id, slug)
);

-- ============================================================
-- ATTRIBUTE VALUES
-- The actual options per attribute.
-- e.g. Size → [XS, S, M, L, XL], Color → [Olive, Black, Khaki]
-- ============================================================
CREATE TABLE attribute_values (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  attribute_id      UUID NOT NULL REFERENCES attribute_definitions(id) ON DELETE CASCADE,

  value             VARCHAR(150) NOT NULL,    -- "Olive"
  slug              VARCHAR(150) NOT NULL,    -- "olive"
  hex_code          VARCHAR(7),              -- "#808000" (for color attributes)
  display_order     INT DEFAULT 0,

  UNIQUE(attribute_id, slug)
);

-- ============================================================
-- PRODUCTS
-- Master product record. Variant-aware.
-- ============================================================
CREATE TABLE products (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  category_id       UUID REFERENCES categories(id) ON DELETE SET NULL,
  subcategory_id    UUID REFERENCES subcategories(id) ON DELETE SET NULL,

  name              VARCHAR(255) NOT NULL,
  slug              VARCHAR(255) NOT NULL,
  description       TEXT,
  short_description TEXT,

  -- Pricing (base — overridden per variant if needed)
  base_price        NUMERIC(10,2) NOT NULL DEFAULT 0,
  compare_at_price  NUMERIC(10,2),           -- original price for "sale" display
  currency          VARCHAR(10) DEFAULT 'ZAR',

  -- Product identity
  brand             VARCHAR(150),
  sku_prefix        VARCHAR(50),             -- e.g. "UE-TOPS"
  barcode           VARCHAR(100),            -- for POS scanning (base product)

  -- Status
  status            VARCHAR(20) DEFAULT 'draft',
                    -- draft | active | archived

  -- Flags
  is_featured       BOOLEAN DEFAULT false,
  is_on_sale        BOOLEAN DEFAULT false,
  requires_shipping BOOLEAN DEFAULT true,
  track_inventory   BOOLEAN DEFAULT true,

  -- SEO
  meta_title        VARCHAR(255),
  meta_description  TEXT,
  og_image_url      TEXT,

  -- Fashion-specific
  gender_target     VARCHAR(20),
                    -- men | women | unisex | kids
  season            VARCHAR(20),
                    -- spring_summer | autumn_winter | all_season

  -- Matching
  style_tags        TEXT[],                  -- ["casual", "streetwear", "smart-casual"]

  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now(),

  UNIQUE(tenant_id, slug)
);

-- ============================================================
-- PRODUCT VARIANTS
-- Each unique combination of attributes = one variant.
-- e.g. Olive T-Shirt / Size M / Color Olive = 1 variant
-- ============================================================
CREATE TABLE product_variants (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  product_id        UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,

  name              VARCHAR(255),            -- auto-generated: "M / Olive"
  sku               VARCHAR(100),
  barcode           VARCHAR(100),            -- for POS scan per variant

  -- Override pricing (NULL = use product base_price)
  price             NUMERIC(10,2),
  compare_at_price  NUMERIC(10,2),

  -- Attribute values for this variant (e.g. Size=M, Color=Olive)
  attribute_values  JSONB DEFAULT '{}',
                    -- { "size": "m", "color": "olive" }

  is_active         BOOLEAN DEFAULT true,

  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now(),

  UNIQUE(tenant_id, sku)
);

-- ============================================================
-- INVENTORY
-- One row per variant per location (store or warehouse).
-- ============================================================
CREATE TABLE inventory (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  variant_id        UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,

  location_name     VARCHAR(100) DEFAULT 'main',   -- "Main Store", "Warehouse A"
  quantity          INT NOT NULL DEFAULT 0,
  reserved_qty      INT NOT NULL DEFAULT 0,        -- held in open carts/orders
  low_stock_alert   INT DEFAULT 5,                 -- alert threshold
  reorder_point     INT DEFAULT 10,

  last_stock_take   TIMESTAMPTZ,                   -- when last counted
  last_updated_by   UUID REFERENCES users(id),

  updated_at        TIMESTAMPTZ DEFAULT now(),

  UNIQUE(variant_id, location_name)
);

-- ============================================================
-- PRODUCT IMAGES
-- Multiple images per product. One flagged as primary.
-- ============================================================
CREATE TABLE product_images (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  product_id        UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id        UUID REFERENCES product_variants(id) ON DELETE SET NULL,
                    -- NULL = applies to all variants

  url               TEXT NOT NULL,
  alt_text          VARCHAR(255),
  display_order     INT DEFAULT 0,
  is_primary        BOOLEAN DEFAULT false,

  created_at        TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- CUSTOMERS
-- Store-level customers. Scoped per tenant.
-- ============================================================
CREATE TABLE customers (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,

  email             VARCHAR(255),
  phone             VARCHAR(50),
  full_name         VARCHAR(255),
  date_of_birth     DATE,
  gender            VARCHAR(20),

  accepts_marketing BOOLEAN DEFAULT false,
  total_spent       NUMERIC(10,2) DEFAULT 0,
  order_count       INT DEFAULT 0,

  notes             TEXT,
  tags              TEXT[],

  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now(),

  UNIQUE(tenant_id, email)
);

-- ============================================================
-- ADDRESSES
-- For customers and tenants.
-- ============================================================
CREATE TABLE addresses (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  customer_id       UUID REFERENCES customers(id) ON DELETE CASCADE,

  label             VARCHAR(50) DEFAULT 'home',   -- home | work | other
  full_name         VARCHAR(255),
  line1             TEXT NOT NULL,
  line2             TEXT,
  city              VARCHAR(100),
  province          VARCHAR(100),
  postal_code       VARCHAR(20),
  country           VARCHAR(10) DEFAULT 'ZA',
  is_default        BOOLEAN DEFAULT false,

  created_at        TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- ORDERS
-- ============================================================
CREATE TABLE orders (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  customer_id       UUID REFERENCES customers(id) ON DELETE SET NULL,

  order_number      VARCHAR(50) NOT NULL,          -- "ORD-00142"
  channel           VARCHAR(20) DEFAULT 'online',  -- online | pos | manual
  status            VARCHAR(30) DEFAULT 'pending',
                    -- pending | confirmed | processing |
                    -- shipped | delivered | cancelled | refunded

  -- Pricing
  subtotal          NUMERIC(10,2) NOT NULL DEFAULT 0,
  discount_amount   NUMERIC(10,2) DEFAULT 0,
  shipping_amount   NUMERIC(10,2) DEFAULT 0,
  tax_amount        NUMERIC(10,2) DEFAULT 0,
  total_amount      NUMERIC(10,2) NOT NULL DEFAULT 0,
  currency          VARCHAR(10) DEFAULT 'ZAR',

  -- Addresses
  shipping_address  JSONB,
  billing_address   JSONB,

  -- Payment
  payment_status    VARCHAR(30) DEFAULT 'unpaid',
                    -- unpaid | paid | partially_paid | refunded
  payment_method    VARCHAR(50),                   -- card | cash | eft | yoco

  notes             TEXT,
  tags              TEXT[],

  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now(),

  UNIQUE(tenant_id, order_number)
);

-- ============================================================
-- ORDER ITEMS
-- ============================================================
CREATE TABLE order_items (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  order_id          UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id        UUID REFERENCES products(id) ON DELETE SET NULL,
  variant_id        UUID REFERENCES product_variants(id) ON DELETE SET NULL,

  -- Snapshot at time of purchase (prices change, history must not)
  product_name      VARCHAR(255) NOT NULL,
  variant_name      VARCHAR(255),
  sku               VARCHAR(100),
  unit_price        NUMERIC(10,2) NOT NULL,
  quantity          INT NOT NULL DEFAULT 1,
  total_price       NUMERIC(10,2) NOT NULL,

  -- Was this item matched/recommended?
  was_recommended   BOOLEAN DEFAULT false,
  recommended_by    UUID,                          -- FK → product that triggered it

  created_at        TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- PHASE 2 INDEXES
-- ============================================================
CREATE INDEX idx_products_tenant_id ON products(tenant_id);
CREATE INDEX idx_products_category_id ON products(category_id);
CREATE INDEX idx_products_status ON products(status);
CREATE INDEX idx_products_slug ON products(tenant_id, slug);
CREATE INDEX idx_products_style_tags ON products USING GIN(style_tags);
CREATE INDEX idx_variants_product_id ON product_variants(product_id);
CREATE INDEX idx_variants_barcode ON product_variants(barcode);
CREATE INDEX idx_inventory_variant_id ON inventory(variant_id);
CREATE INDEX idx_orders_tenant_id ON orders(tenant_id);
CREATE INDEX idx_orders_customer_id ON orders(customer_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_order_items_product_id ON order_items(product_id);
CREATE INDEX idx_customers_tenant_id ON customers(tenant_id);