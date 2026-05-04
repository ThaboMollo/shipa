-- ============================================================
-- TENANTS
-- The top-level entity. Every store is a tenant.
-- ============================================================
CREATE TABLE tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    name VARCHAR(255) NOT NULL, -- "Urban Edge Clothing"
    slug VARCHAR(100) UNIQUE NOT NULL, -- "urban-edge" → urban-edge.platform.com
    custom_domain VARCHAR(255) UNIQUE, -- "shop.urbanedge.co.za" (Growth+ tier)
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    -- active | suspended | trial | cancelled
    tier VARCHAR(20) NOT NULL DEFAULT 'starter',
    -- starter | growth | pro
    owner_id UUID, -- FK → users (set after user created)
    country_code VARCHAR(10) DEFAULT 'ZA',
    currency_code VARCHAR(10) DEFAULT 'ZAR',
    timezone VARCHAR(50) DEFAULT 'Africa/Johannesburg',
    created_at TIMESTAMPTZ DEFAULT now (),
    updated_at TIMESTAMPTZ DEFAULT now ()
);

-- ============================================================
-- TENANT BRANDING
-- All visual identity lives here. One row per tenant.
-- ============================================================
CREATE TABLE tenant_branding (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,

-- Visual identity
logo_url TEXT,
favicon_url TEXT,
primary_color VARCHAR(7) DEFAULT '#000000', -- hex
secondary_color VARCHAR(7) DEFAULT '#FFFFFF',
accent_color VARCHAR(7) DEFAULT '#FF0000',
background_color VARCHAR(7) DEFAULT '#FFFFFF',
text_color VARCHAR(7) DEFAULT '#111111',

-- Typography
heading_font VARCHAR(100) DEFAULT 'Inter',
body_font VARCHAR(100) DEFAULT 'Inter',

-- Layout
theme_layout VARCHAR(50) DEFAULT 'modern',
-- modern | minimal | bold | classic

-- SEO & Social identity
meta_title VARCHAR(255),
meta_description TEXT,
og_image_url TEXT,

-- Contact & footer
store_email       VARCHAR(255),
  store_phone       VARCHAR(50),
  store_address     TEXT,
  social_links      JSONB DEFAULT '{}',
                    -- { "instagram": "...", "tiktok": "...", "facebook": "..." }

  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now(),

  UNIQUE(tenant_id)
);

-- ============================================================
-- USERS
-- Platform-level users. Tenant admins, staff, platform owner.
-- ============================================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    tenant_id UUID REFERENCES tenants (id) ON DELETE CASCADE,
    -- NULL = platform-level admin (you)
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name VARCHAR(255),
    avatar_url TEXT,
    phone VARCHAR(50),
    email_verified BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now (),
    updated_at TIMESTAMPTZ DEFAULT now ()
);

-- Add FK back to tenants now that users table exists
ALTER TABLE tenants
ADD CONSTRAINT fk_tenant_owner FOREIGN KEY (owner_id) REFERENCES users (id);

-- ============================================================
-- USER ROLES
-- What a user can do within a tenant context.
-- ============================================================
CREATE TABLE user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES tenants (id) ON DELETE CASCADE,
    role VARCHAR(50) NOT NULL,
    -- platform_admin | tenant_admin | tenant_manager
    -- tenant_staff | pos_operator | viewer
    created_at TIMESTAMPTZ DEFAULT now (),
    UNIQUE (
        user_id,
        tenant_id,
        role
    )
);

-- ============================================================
-- SESSIONS
-- Auth session tracking.
-- ============================================================
CREATE TABLE sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES tenants (id) ON DELETE CASCADE,
    token TEXT UNIQUE NOT NULL,
    device_info JSONB DEFAULT '{}',
    ip_address INET,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now ()
);

-- ============================================================
-- PHASE 1 INDEXES
-- ============================================================
CREATE INDEX idx_users_tenant_id ON users (tenant_id);

CREATE INDEX idx_user_roles_user_id ON user_roles (user_id);

CREATE INDEX idx_user_roles_tenant_id ON user_roles (tenant_id);

CREATE INDEX idx_sessions_user_id ON sessions (user_id);

CREATE INDEX idx_sessions_token ON sessions (token);

CREATE INDEX idx_tenants_slug ON tenants (slug);

CREATE INDEX idx_tenants_custom_domain ON tenants (custom_domain);