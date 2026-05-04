# PHASE 2 — CATALOG, INVENTORY & ORDERS
## EBOS Commerce Platform — Development Specification

> **Version:** 1.0  
> **Status:** Ready for execution  
> **Estimated Duration:** 3 weeks  
> **Prerequisite:** Phase 1 fully complete and all acceptance criteria met  
> **AI Agent Instruction:** This phase builds the commercial engine — product management, inventory control, customer-facing storefront, and order processing. Build in the sprint order defined in Section 3.

---

## 1. OBJECTIVE

By the end of this phase, the platform must support:
- Full product catalog management (categories → subcategories → attributes → products → variants)
- Real-time inventory tracking with stock-take capability
- A SEO-optimised, tenant-branded customer storefront
- Shopping cart and checkout
- Order management for tenant admins
- Customer records per tenant

---

## 2. SPRINT ORDER

Build in this sequence. Each sprint is a dependency for the next.

```
Sprint 2.1 — Catalog Data Layer (DB + API)
Sprint 2.2 — Dashboard: Category & Attribute Management
Sprint 2.3 — Dashboard: Product & Variant Management
Sprint 2.4 — Dashboard: Inventory & Stock Management
Sprint 2.5 — Storefront: Tenant Theme Engine
Sprint 2.6 — Storefront: Product Listing & Filtering
Sprint 2.7 — Storefront: Product Detail Page
Sprint 2.8 — Storefront: Cart & Checkout
Sprint 2.9 — Dashboard: Order Management
Sprint 2.10 — Customer Records
```

---

## 3. DATABASE ADDITIONS (Prisma)

Append to `prisma/schema.prisma`. All models require `tenantId` for row-level isolation.

```prisma
model Category {
  id              String   @id @default(uuid())
  tenantId        String   @map("tenant_id")
  name            String
  slug            String
  description     String?
  imageUrl        String?  @map("image_url")
  displayOrder    Int      @default(0) @map("display_order")
  isActive        Boolean  @default(true) @map("is_active")
  metaTitle       String?  @map("meta_title")
  metaDescription String?  @map("meta_description")
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")

  tenant         Tenant         @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  subcategories  Subcategory[]
  products       Product[]

  @@unique([tenantId, slug])
  @@map("categories")
}

model Subcategory {
  id              String   @id @default(uuid())
  tenantId        String   @map("tenant_id")
  categoryId      String   @map("category_id")
  name            String
  slug            String
  description     String?
  imageUrl        String?  @map("image_url")
  displayOrder    Int      @default(0) @map("display_order")
  isActive        Boolean  @default(true) @map("is_active")
  metaTitle       String?  @map("meta_title")
  metaDescription String?  @map("meta_description")
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")

  tenant   Tenant    @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  category Category  @relation(fields: [categoryId], references: [id], onDelete: Cascade)
  products Product[]

  @@unique([tenantId, categoryId, slug])
  @@map("subcategories")
}

model AttributeDefinition {
  id            String   @id @default(uuid())
  tenantId      String   @map("tenant_id")
  name          String
  slug          String
  type          String   // text | color | number | boolean
  isFilterable  Boolean  @default(true) @map("is_filterable")
  isRequired    Boolean  @default(false) @map("is_required")
  displayOrder  Int      @default(0) @map("display_order")
  createdAt     DateTime @default(now()) @map("created_at")

  tenant Tenant           @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  values AttributeValue[]

  @@unique([tenantId, slug])
  @@map("attribute_definitions")
}

model AttributeValue {
  id           String  @id @default(uuid())
  tenantId     String  @map("tenant_id")
  attributeId  String  @map("attribute_id")
  value        String
  slug         String
  hexCode      String? @map("hex_code")
  displayOrder Int     @default(0) @map("display_order")

  tenant    Tenant              @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  attribute AttributeDefinition @relation(fields: [attributeId], references: [id], onDelete: Cascade)

  @@unique([attributeId, slug])
  @@map("attribute_values")
}

model Product {
  id               String   @id @default(uuid())
  tenantId         String   @map("tenant_id")
  categoryId       String?  @map("category_id")
  subcategoryId    String?  @map("subcategory_id")
  name             String
  slug             String
  description      String?
  shortDescription String?  @map("short_description")
  basePrice        Decimal  @map("base_price") @db.Decimal(10,2)
  compareAtPrice   Decimal? @map("compare_at_price") @db.Decimal(10,2)
  currency         String   @default("ZAR")
  brand            String?
  skuPrefix        String?  @map("sku_prefix")
  barcode          String?
  status           String   @default("draft") // draft | active | archived
  isFeatured       Boolean  @default(false) @map("is_featured")
  isOnSale         Boolean  @default(false) @map("is_on_sale")
  requiresShipping Boolean  @default(true) @map("requires_shipping")
  trackInventory   Boolean  @default(true) @map("track_inventory")
  metaTitle        String?  @map("meta_title")
  metaDescription  String?  @map("meta_description")
  ogImageUrl       String?  @map("og_image_url")
  genderTarget     String?  @map("gender_target") // men | women | unisex | kids
  season           String?  // spring_summer | autumn_winter | all_season
  styleTags        String[] @map("style_tags")
  createdAt        DateTime @default(now()) @map("created_at")
  updatedAt        DateTime @updatedAt @map("updated_at")

  tenant       Tenant           @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  category     Category?        @relation(fields: [categoryId], references: [id], onDelete: SetNull)
  subcategory  Subcategory?     @relation(fields: [subcategoryId], references: [id], onDelete: SetNull)
  variants     ProductVariant[]
  images       ProductImage[]

  @@unique([tenantId, slug])
  @@map("products")
}

model ProductVariant {
  id              String   @id @default(uuid())
  tenantId        String   @map("tenant_id")
  productId       String   @map("product_id")
  name            String?
  sku             String?
  barcode         String?
  price           Decimal? @db.Decimal(10,2)
  compareAtPrice  Decimal? @map("compare_at_price") @db.Decimal(10,2)
  attributeValues Json     @default("{}") @map("attribute_values")
  isActive        Boolean  @default(true) @map("is_active")
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")

  tenant    Tenant    @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  product   Product   @relation(fields: [productId], references: [id], onDelete: Cascade)
  inventory Inventory[]
  images    ProductImage[]

  @@unique([tenantId, sku])
  @@map("product_variants")
}

model Inventory {
  id              String    @id @default(uuid())
  tenantId        String    @map("tenant_id")
  variantId       String    @map("variant_id")
  locationName    String    @default("main") @map("location_name")
  quantity        Int       @default(0)
  reservedQty     Int       @default(0) @map("reserved_qty")
  lowStockAlert   Int       @default(5) @map("low_stock_alert")
  reorderPoint    Int       @default(10) @map("reorder_point")
  lastStockTake   DateTime? @map("last_stock_take")
  lastUpdatedBy   String?   @map("last_updated_by")
  updatedAt       DateTime  @updatedAt @map("updated_at")

  tenant  Tenant         @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  variant ProductVariant @relation(fields: [variantId], references: [id], onDelete: Cascade)

  @@unique([variantId, locationName])
  @@map("inventory")
}

model ProductImage {
  id           String  @id @default(uuid())
  tenantId     String  @map("tenant_id")
  productId    String  @map("product_id")
  variantId    String? @map("variant_id")
  url          String
  altText      String? @map("alt_text")
  displayOrder Int     @default(0) @map("display_order")
  isPrimary    Boolean @default(false) @map("is_primary")
  createdAt    DateTime @default(now()) @map("created_at")

  tenant  Tenant          @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  product Product         @relation(fields: [productId], references: [id], onDelete: Cascade)
  variant ProductVariant? @relation(fields: [variantId], references: [id], onDelete: SetNull)

  @@map("product_images")
}

model Customer {
  id                String   @id @default(uuid())
  tenantId          String   @map("tenant_id")
  email             String?
  phone             String?
  fullName          String?  @map("full_name")
  dateOfBirth       DateTime? @map("date_of_birth")
  gender            String?
  acceptsMarketing  Boolean  @default(false) @map("accepts_marketing")
  totalSpent        Decimal  @default(0) @map("total_spent") @db.Decimal(10,2)
  orderCount        Int      @default(0) @map("order_count")
  notes             String?
  tags              String[]
  createdAt         DateTime @default(now()) @map("created_at")
  updatedAt         DateTime @updatedAt @map("updated_at")

  tenant    Tenant    @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  orders    Order[]
  addresses Address[]

  @@unique([tenantId, email])
  @@map("customers")
}

model Address {
  id          String  @id @default(uuid())
  tenantId    String  @map("tenant_id")
  customerId  String? @map("customer_id")
  label       String  @default("home")
  fullName    String? @map("full_name")
  line1       String
  line2       String?
  city        String?
  province    String?
  postalCode  String? @map("postal_code")
  country     String  @default("ZA")
  isDefault   Boolean @default(false) @map("is_default")
  createdAt   DateTime @default(now()) @map("created_at")

  tenant   Tenant    @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  customer Customer? @relation(fields: [customerId], references: [id], onDelete: Cascade)

  @@map("addresses")
}

model Order {
  id              String   @id @default(uuid())
  tenantId        String   @map("tenant_id")
  customerId      String?  @map("customer_id")
  orderNumber     String   @map("order_number")
  channel         String   @default("online") // online | pos | manual
  status          String   @default("pending")
  subtotal        Decimal  @default(0) @db.Decimal(10,2)
  discountAmount  Decimal  @default(0) @map("discount_amount") @db.Decimal(10,2)
  shippingAmount  Decimal  @default(0) @map("shipping_amount") @db.Decimal(10,2)
  taxAmount       Decimal  @default(0) @map("tax_amount") @db.Decimal(10,2)
  totalAmount     Decimal  @map("total_amount") @db.Decimal(10,2)
  currency        String   @default("ZAR")
  shippingAddress Json?    @map("shipping_address")
  billingAddress  Json?    @map("billing_address")
  paymentStatus   String   @default("unpaid") @map("payment_status")
  paymentMethod   String?  @map("payment_method")
  notes           String?
  tags            String[]
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")

  tenant   Tenant      @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  customer Customer?   @relation(fields: [customerId], references: [id], onDelete: SetNull)
  items    OrderItem[]

  @@unique([tenantId, orderNumber])
  @@map("orders")
}

model OrderItem {
  id             String   @id @default(uuid())
  tenantId       String   @map("tenant_id")
  orderId        String   @map("order_id")
  productId      String?  @map("product_id")
  variantId      String?  @map("variant_id")
  productName    String   @map("product_name")
  variantName    String?  @map("variant_name")
  sku            String?
  unitPrice      Decimal  @map("unit_price") @db.Decimal(10,2)
  quantity       Int      @default(1)
  totalPrice     Decimal  @map("total_price") @db.Decimal(10,2)
  wasRecommended Boolean  @default(false) @map("was_recommended")
  recommendedBy  String?  @map("recommended_by")
  createdAt      DateTime @default(now()) @map("created_at")

  tenant  Tenant  @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  order   Order   @relation(fields: [orderId], references: [id], onDelete: Cascade)

  @@map("order_items")
}
```

---

## 4. SPRINT 2.1 — CATALOG DATA LAYER

**Goal:** API routes for all catalog entities.

### tRPC Routers to Build:

#### `catalog.router.ts`
```
category.create         POST   Create category for tenant
category.update         PATCH  Update name, slug, SEO, image
category.delete         DELETE Soft-delete (set isActive=false)
category.list           GET    List all categories for tenant
category.reorder        PATCH  Update displayOrder in bulk

subcategory.create      POST
subcategory.update      PATCH
subcategory.delete      DELETE
subcategory.list        GET    List by categoryId

attribute.create        POST   Create attribute definition
attribute.addValue      POST   Add value to attribute
attribute.list          GET    List all attributes for tenant
attribute.updateValue   PATCH
attribute.deleteValue   DELETE
```

#### `product.router.ts`
```
product.create          POST   Create product (draft)
product.update          PATCH  Update product fields
product.publish         POST   Set status = active
product.archive         POST   Set status = archived
product.delete          DELETE Hard delete (with inventory check)
product.list            GET    Paginated list with filters
product.getBySlug       GET    Single product by slug
product.search          GET    Full-text search by name/SKU/barcode
product.uploadImage     POST   Upload to Cloudinary, save ProductImage
product.setImageOrder   PATCH  Reorder images

variant.create          POST   Create variant for product
variant.update          PATCH
variant.delete          DELETE
variant.list            GET    List variants for product
```

#### `inventory.router.ts`
```
inventory.get           GET    Get stock for a variant
inventory.update        PATCH  Set quantity (stock adjustment)
inventory.bulkUpdate    PATCH  Stock-take: update multiple at once
inventory.getLowStock   GET    All variants below lowStockAlert
inventory.history       GET    (Log changes — see note below)
```

> **Inventory Audit Note:** Every `inventory.update` call must write a record to `platform_audit_log` with `before_state` and `after_state`. This creates the stock adjustment history without a separate table.

---

## 5. SPRINT 2.2 — DASHBOARD: CATEGORY & ATTRIBUTE MANAGEMENT

**Route:** `/[tenant]/dashboard/catalog`

### UI Screens:

#### 5.1 Category Manager
- Tree view: Category → Subcategories (collapsible)
- Drag-and-drop reordering (use `@dnd-kit/sortable`)
- Inline rename
- Add category button → slide-out form panel
- Add subcategory button nested under each category
- Each item has: Edit | Delete | Toggle active

#### 5.2 Category/Subcategory Form (Slide-out Panel)
Fields:
- Name (auto-generates slug, user can override)
- Description
- Image upload (Cloudinary)
- Meta Title
- Meta Description
- Display Order (number)
- Is Active toggle

#### 5.3 Attribute Manager
**Route:** `/[tenant]/dashboard/catalog/attributes`

- List of attribute definitions in a table
- Each row shows: Name, Type, # of values, Filterable toggle
- Expand row to show values (colour swatches for color type, chips for text)
- Add Attribute button → modal form
- Add Value button per attribute → inline form
- Color type attributes show a hex colour picker

---

## 6. SPRINT 2.3 — DASHBOARD: PRODUCT MANAGEMENT

**Route:** `/[tenant]/dashboard/products`

### 6.1 Product List View
- Data table: thumbnail | name | category | status | price | stock | actions
- Filter bar: by status, category, gender, season, in-stock only
- Search: by name, SKU, barcode
- Bulk actions: publish, archive, delete
- "Add Product" button → product form

### 6.2 Product Form — Full Spec

**Route:** `/[tenant]/dashboard/products/new` and `/[tenant]/dashboard/products/[id]/edit`

The form is a multi-section single page (not multi-step wizard):

**Section 1: Basic Info**
- Product Name (required)
- Slug (auto-generated, editable)
- Short Description (max 160 chars — used as meta description default)
- Full Description (rich text editor — use `@tiptap/react`)
- Status selector (Draft / Active / Archived)

**Section 2: Organisation**
- Category selector (dropdown)
- Subcategory selector (filtered by selected category)
- Gender Target (Men / Women / Unisex / Kids)
- Season
- Style Tags (multi-select chip input — free text or from suggestions)
- Brand

**Section 3: Pricing**
- Base Price (ZAR)
- Compare At Price (shows as "was" price on storefront)
- Is On Sale toggle (auto-set if compareAtPrice > basePrice)

**Section 4: Images**
- Drag-and-drop image uploader (multi-image)
- Upload to Cloudinary on drop
- Reorder by drag
- First image auto-set as primary
- Alt text field per image

**Section 5: Variants**
- "This product has variants" toggle
- If OFF: single SKU + barcode + inventory quantity shown inline
- If ON:
  - Attribute selector: "This product varies by: [Size] [Color] + Add"
  - Variant generator: auto-generates all combinations
  - Variant table: sku | attributes | price | stock | barcode | active
  - Each row editable inline

**Section 6: SEO**
- Meta Title (with character counter, max 60)
- Meta Description (with character counter, max 160)
- OG Image (separate from product images, optional)
- Live SEO preview (shows Google search result card preview)

**Save behaviour:**
- Auto-save draft every 30 seconds
- "Save Draft" and "Publish" buttons in sticky footer
- Publish validates required fields before proceeding

---

## 7. SPRINT 2.4 — DASHBOARD: INVENTORY & STOCK MANAGEMENT

**Route:** `/[tenant]/dashboard/inventory`

### 7.1 Inventory Overview
- Summary cards: Total SKUs | Low Stock Items | Out of Stock | Last Stock Take Date
- Table: Product | Variant | SKU | On Hand | Reserved | Available | Low Stock Alert | Actions
- Filter: Low Stock | Out of Stock | All
- Search by product name or SKU

### 7.2 Inline Stock Adjustment
- Click quantity cell → inline number input
- On blur/enter: save with audit log entry
- Show ±delta animation (e.g. "+5" in green flash)

### 7.3 Stock Take Mode
- "Start Stock Take" button → enters stock-take mode
- Filters to all variants
- Each row gets a "Counted" input column
- User enters physical count for each row
- "Commit Stock Take" → bulk updates all changed quantities
- Records `lastStockTake` timestamp on each inventory row
- Audit log entry per change: `{ before: 10, after: 15, reason: "stock_take" }`

### 7.4 Low Stock Alerts
- Dashboard widget showing items below `lowStockAlert` threshold
- Configurable per variant
- (Email alerts deferred to post-Phase 2)

---

## 8. SPRINT 2.5 — STOREFRONT: TENANT THEME ENGINE

This is the most architecturally important sprint in Phase 2.

### 8.1 How Theming Works

Every storefront request:
1. Middleware resolves `tenantId` from subdomain/domain
2. `TenantBranding` is fetched (cached for 60s)
3. CSS custom properties are injected into the `<html>` tag server-side

```typescript
// app/(storefront)/[tenant]/layout.tsx
// Inject branding as CSS variables:

const style = `
  :root {
    --color-primary: ${branding.primaryColor};
    --color-secondary: ${branding.secondaryColor};
    --color-accent: ${branding.accentColor};
    --color-background: ${branding.backgroundColor};
    --color-text: ${branding.textColor};
    --font-heading: '${branding.headingFont}', sans-serif;
    --font-body: '${branding.bodyFont}', sans-serif;
  }
`
```

All storefront Tailwind components must use these CSS variables, not hardcoded colours.

### 8.2 Storefront Layout Components

Build these shared layout components used across all storefront pages:

| Component | Description |
|---|---|
| `StorefrontNavbar` | Logo, nav links (categories), search bar, cart icon with count |
| `StorefrontFooter` | Store info, social links, category links |
| `CategoryNav` | Horizontal scrollable category pill navigation |
| `MobileMenu` | Hamburger slide-out menu for mobile |
| `CartDrawer` | Side drawer showing cart items, totals, checkout button |
| `SearchModal` | Full-screen search overlay with live results |

### 8.3 Theme Layouts

The `themeLayout` field controls which layout variant renders. Build these 2 in Phase 2 (bold/classic deferred):

| Layout | Characteristics |
|---|---|
| `modern` | Clean, white background, card-based grid, subtle shadows |
| `minimal` | Max whitespace, editorial feel, large typography |

---

## 9. SPRINT 2.6 — STOREFRONT: PRODUCT LISTING & FILTERING

**Routes:**
- `/` — Homepage (hero + featured products)
- `/products` — All products
- `/[categorySlug]` — Category page
- `/[categorySlug]/[subcategorySlug]` — Subcategory page

### 9.1 Homepage
- Hero banner (configurable image + text via dashboard — defer config, hardcode for now)
- "Featured Products" section (products where `isFeatured = true`)
- Category grid with images
- "New Arrivals" section (latest 8 products)

### 9.2 Product Listing Page

**Layout:**
- Left sidebar: filter panel (desktop) / bottom sheet (mobile)
- Main area: product grid

**Filter Panel:**
- Category / Subcategory (checkboxes)
- All `isFilterable` attribute definitions rendered dynamically
  - Color attributes → colour swatch checkboxes
  - Text attributes → checkbox list
- Price range slider (min/max)
- Gender filter
- In stock only toggle
- On sale only toggle

**Filter Behaviour:**
- URL-based filtering (`?color=olive&size=m&minPrice=200`)
- Filters are shareable and bookmarkable
- Filter state reflected in URL, page does not reload (use `useRouter` + `useSearchParams`)

**Product Grid:**
- Responsive: 2 col mobile / 3 col tablet / 4 col desktop
- Product card: image (with hover secondary image), name, price, "was" price, add to cart button
- Sold out badge on out-of-stock items
- Sale badge on discounted items

**Sorting:**
- Newest | Price: Low to High | Price: High to Low | Most Popular

**Pagination:**
- Infinite scroll OR numbered pagination (implement numbered first)
- 24 products per page

### 9.3 SEO for Listing Pages

Each listing page must output:
```html
<title>{Category Name} | {Store Name}</title>
<meta name="description" content="{category.metaDescription}" />
<link rel="canonical" href="https://{tenantDomain}/{categorySlug}" />
```

Generate `sitemap.xml` per tenant:
```
/sitemap.xml → lists all category + product URLs
```

---

## 10. SPRINT 2.7 — STOREFRONT: PRODUCT DETAIL PAGE

**Route:** `/products/[productSlug]`

### 10.1 Page Layout

```
[Product Images — Gallery]   [Product Info Panel]
  - Main image                 - Brand + Name
  - Thumbnail strip            - Price + Compare Price
  - Zoom on hover              - Short Description
                               - Attribute selectors (Size, Color...)
                               - Quantity selector
                               - Add to Cart button
                               - Stock status indicator
                               - Full Description (tabbed or accordion)
                               - Style Tags
```

### 10.2 Variant Selection Logic

- When user selects attributes, the combination resolves to a specific `ProductVariant`
- The resolved variant's price, stock, barcode updates the UI
- If a variant is out of stock, show "Out of Stock" and disable Add to Cart
- If a combination doesn't exist, show "Unavailable"

### 10.3 Image Gallery
- Primary image displayed large
- Thumbnail strip below (or left side on desktop)
- Click thumbnail to change main image
- Swipe gesture on mobile

### 10.4 SEO for Product Pages

```html
<title>{product.metaTitle || product.name} | {store.name}</title>
<meta name="description" content="{product.metaDescription || product.shortDescription}" />
<link rel="canonical" href="https://{tenantDomain}/products/{productSlug}" />

<!-- Open Graph -->
<meta property="og:title" content="{product.name}" />
<meta property="og:image" content="{product.primaryImage}" />
<meta property="og:price:amount" content="{product.basePrice}" />
<meta property="og:price:currency" content="ZAR" />

<!-- JSON-LD Product Schema (CRITICAL for Google + AI discoverability) -->
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Product",
  "name": "{product.name}",
  "image": ["{image1}", "{image2}"],
  "description": "{product.description}",
  "brand": { "@type": "Brand", "name": "{product.brand}" },
  "offers": {
    "@type": "Offer",
    "priceCurrency": "ZAR",
    "price": "{product.basePrice}",
    "availability": "https://schema.org/InStock",
    "url": "{canonicalUrl}"
  }
}
</script>
```

### 10.5 Placeholder: Matching Section

Add a "Goes Well With" section at the bottom of the product page, but render it empty/hidden for now. Phase 3 will populate it.

```tsx
{/* PHASE 3: ProductMatchingSection */}
<ProductMatchingSection productId={product.id} tenantId={tenant.id} />
```

---

## 11. SPRINT 2.8 — CART & CHECKOUT

### 11.1 Cart (Client-Side State)

- Cart stored in `localStorage` AND synced to session cookie
- Cart state managed with Zustand
- Cart item: `{ variantId, productId, name, variantName, price, quantity, imageUrl }`
- Cart drawer opens on "Add to Cart"
- Quantity adjustable in drawer
- Remove item from cart
- Cart persists across page refresh

### 11.2 Checkout Flow

**Route:** `/checkout`

**Step 1: Contact & Shipping**
- Email or phone (guest checkout — no account required)
- Full name
- Delivery address OR "Collection in store" toggle
- "Save my details" checkbox (creates customer record if checked)

**Step 2: Review Order**
- Order summary (items, quantities, prices)
- Subtotal, shipping, total
- Discount code field (infrastructure only in Phase 2 — no discount logic yet)

**Step 3: Payment**
- Integrate **PayFast** (ZAR, South African market)
- PayFast hosted payment page redirect
- On success: create Order + OrderItems, decrement inventory, clear cart
- On failure: show error, cart preserved

**Order Number Generation:**
```
Format: ORD-{YEAR}{MONTH}-{5-digit-random}
Example: ORD-202504-00142
```

### 11.3 Order Confirmation Page
- Route: `/orders/[orderNumber]/confirmation`
- Show order summary
- "Continue Shopping" button
- Optional: email confirmation (via Resend)

---

## 12. SPRINT 2.9 — DASHBOARD: ORDER MANAGEMENT

**Route:** `/[tenant]/dashboard/orders`

### 12.1 Orders List
- Table: Order # | Date | Customer | Channel | Items | Total | Payment Status | Order Status
- Filter: by status, channel, date range
- Search: by order number, customer name/email
- Sort: newest first (default)

### 12.2 Order Detail
**Route:** `/[tenant]/dashboard/orders/[orderNumber]`

Sections:
- Order header: number, date, channel badge, status badge
- Timeline: order placed → confirmed → shipped → delivered
- Items table: product image, name, variant, qty, unit price, total
- Customer info panel (name, email, phone)
- Shipping address panel
- Payment info panel
- Order notes (editable)
- Actions: Confirm | Mark Shipped | Mark Delivered | Cancel | Refund (status changes)

### 12.3 Status Update Rules
```
pending     → confirmed (manual or auto on payment)
confirmed   → processing → shipped → delivered
any status  → cancelled (if not delivered)
delivered   → refunded
```

Inventory: stock is reserved (decrement `reservedQty`) on order placement, decremented from `quantity` on confirmation.

---

## 13. SPRINT 2.10 — CUSTOMER RECORDS

**Route:** `/[tenant]/dashboard/customers`

### 13.1 Customer List
- Table: Name | Email | Phone | Orders | Total Spent | Joined
- Search by name, email, phone
- Click row → customer detail

### 13.2 Customer Detail
**Route:** `/[tenant]/dashboard/customers/[customerId]`

- Profile card: name, email, phone, gender, DOB, tags
- Order history list (link to each order)
- Total spent, order count
- Saved addresses
- Notes field (admin-only)
- Marketing opt-in status
- Edit profile button

---

## 14. API ENDPOINTS SUMMARY

```
catalog.router.ts
  category.create / update / delete / list / reorder
  subcategory.create / update / delete / list
  attribute.create / list / addValue / updateValue / deleteValue

product.router.ts
  product.create / update / publish / archive / delete
  product.list / getBySlug / search
  product.uploadImage / setImageOrder
  variant.create / update / delete / list

inventory.router.ts
  inventory.get / update / bulkUpdate / getLowStock

storefront.router.ts
  storefront.getProducts        GET  Paginated + filtered (public)
  storefront.getProductBySlug   GET  Single product (public)
  storefront.getCategories      GET  All active categories (public)
  storefront.search             GET  Public search

order.router.ts
  order.create       POST  Place order (checkout)
  order.list         GET   Tenant order list
  order.getByNumber  GET   Single order
  order.updateStatus PATCH Change order status
  order.cancel       POST
  order.refund       POST

customer.router.ts
  customer.list      GET
  customer.getById   GET
  customer.update    PATCH
  customer.upsert    POST  Create or update (from checkout)
```

---

## 15. ACCEPTANCE CRITERIA

- [ ] Products can be created with variants and multiple images
- [ ] Inventory tracks per-variant stock with audit trail
- [ ] Stock take mode updates multiple variants in one transaction
- [ ] Low stock indicator shows in dashboard
- [ ] Storefront renders with tenant branding (CSS variables applied)
- [ ] Category and subcategory pages load with correct products
- [ ] Filter panel updates URL and filters products without full page reload
- [ ] Product detail page shows correct variant on attribute selection
- [ ] Out of stock variants show correct state
- [ ] Add to Cart adds to Zustand store and opens drawer
- [ ] Checkout completes via PayFast and creates order
- [ ] Inventory decrements on order confirmation
- [ ] Order appears in dashboard with correct status
- [ ] All product pages output correct JSON-LD schema
- [ ] Sitemap.xml is generated per tenant
- [ ] SEO meta tags are present on all public pages
- [ ] Customer record is created or updated on checkout
- [ ] All API routes require correct role authentication
- [ ] No tenant can access another tenant's data

---

## 16. NOTES FOR AI AGENT

- **Inventory reservation pattern:** On cart add → no DB write. On checkout start → reserve (increment `reservedQty`). On payment success → decrement `quantity`, clear `reservedQty`. On cart abandon (30 min timeout) → release reservation.
- **All public storefront routes are unauthenticated.** Only dashboard routes require auth.
- **Slug uniqueness is scoped per tenant** — same slug can exist across different tenants.
- **Cloudinary uploads** must store the returned URL, not a local path. Use signed uploads.
- **Price is always stored as `Decimal`** — never use JavaScript `number` type for monetary values. Use `decimal.js` on the client.
- **The `orderNumber` must be unique per tenant**, not platform-wide.
- **Product search** should query `name`, `sku`, `barcode`, and `brand` fields.
- **Do not build discount/promo code logic in Phase 2** — field exists but is inactive.
