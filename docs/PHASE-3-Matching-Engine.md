# PHASE 3 — MATCHING ENGINE
## EBOS Commerce Platform — Development Specification

> **Version:** 1.0  
> **Status:** Ready for execution  
> **Estimated Duration:** 2 weeks  
> **Prerequisite:** Phase 2 fully complete. Products, variants, attributes, and the storefront must all be live.  
> **AI Agent Instruction:** This is the core IP of the platform. Build with precision. The matching engine has three layers — build them in order: admin-configured first, then rule-based, then behavioral seeding.

---

## 1. OBJECTIVE

The matching engine answers one question for shoppers:

> *"I'm looking at this item — what else goes with it?"*

By the end of this phase:
- Admins can manually configure "goes with" relationships between products
- The system can auto-suggest matches based on colour and style compatibility rules
- The storefront product page shows a "Goes Well With" and "Frequently Bought Together" section
- The matching algorithm is powered by a configurable rule matrix (not ML — deterministic and admin-controllable)

---

## 2. MATCHING ARCHITECTURE — THREE LAYERS

```
┌─────────────────────────────────────────────────────────┐
│                   MATCHING ENGINE                        │
├──────────────────────┬──────────────────────────────────┤
│   LAYER 1            │  Admin-Configured Matches         │
│   (Deterministic)    │  Admin says: "A goes with B"      │
│                      │  Stored in product_matches table  │
├──────────────────────┼──────────────────────────────────┤
│   LAYER 2            │  Rule-Based Auto-Matching         │
│   (Algorithmic)      │  Color + Style compatibility map  │
│                      │  Runs on demand, scored 0.0–1.0   │
├──────────────────────┼──────────────────────────────────┤
│   LAYER 3            │  Behavioral (Co-purchase data)    │
│   (Data-driven)      │  Products bought together = match │
│                      │  Seeded now, weighted in Layer 1  │
└──────────────────────┴──────────────────────────────────┘

Priority: Layer 1 > Layer 3 > Layer 2
Admin-configured always wins. Behavioral overrides algorithmic.
```

---

## 3. DATABASE ADDITIONS (Prisma)

Append to `prisma/schema.prisma`.

```prisma
model ColorCompatibilityMap {
  id              String   @id @default(uuid())
  colorSlug       String   @unique @map("color_slug")
  colorLabel      String   @map("color_label")
  hexCode         String?  @map("hex_code")
  compatibleWith  String[] @map("compatible_with")
  clashesWith     String[] @map("clashes_with")
  notes           String?
  createdAt       DateTime @default(now()) @map("created_at")
  updatedAt       DateTime @updatedAt @map("updated_at")

  @@map("color_compatibility_map")
}

model StyleCompatibilityRule {
  id               String   @id @default(uuid())
  sourceCategory   String   @map("source_category")
  sourceStyleTag   String?  @map("source_style_tag")
  targetCategories String[] @map("target_categories")
  targetStyleTags  String[] @map("target_style_tags")
  ruleWeight       Decimal  @default(1.0) @map("rule_weight") @db.Decimal(3,2)
  notes            String?
  createdAt        DateTime @default(now()) @map("created_at")

  @@unique([sourceCategory, sourceStyleTag])
  @@map("style_compatibility_rules")
}

model ProductMatch {
  id               String   @id @default(uuid())
  tenantId         String   @map("tenant_id")
  sourceProductId  String   @map("source_product_id")
  matchedProductId String   @map("matched_product_id")
  matchType        String   @map("match_type")
  matchStrength    String   @default("strong") @map("match_strength")
  displayOrder     Int      @default(0) @map("display_order")
  isActive         Boolean  @default(true) @map("is_active")
  isBidirectional  Boolean  @default(true) @map("is_bidirectional")
  createdBy        String?  @map("created_by")
  createdAt        DateTime @default(now()) @map("created_at")
  updatedAt        DateTime @updatedAt @map("updated_at")

  tenant         Tenant  @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  sourceProduct  Product @relation("SourceMatches", fields: [sourceProductId], references: [id], onDelete: Cascade)
  matchedProduct Product @relation("MatchedBy", fields: [matchedProductId], references: [id], onDelete: Cascade)
  creator        User?   @relation(fields: [createdBy], references: [id], onDelete: SetNull)

  @@unique([tenantId, sourceProductId, matchedProductId, matchType])
  @@map("product_matches")
}

model MatchRuleLog {
  id               String   @id @default(uuid())
  tenantId         String   @map("tenant_id")
  sourceProductId  String   @map("source_product_id")
  matchedProductId String   @map("matched_product_id")
  ruleEngine       String   @map("rule_engine")
  ruleDetail       Json?    @map("rule_detail")
  score            Decimal? @db.Decimal(4,3)
  accepted         Boolean?
  createdAt        DateTime @default(now()) @map("created_at")

  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@map("match_rule_logs")
}

model ProductCoPurchase {
  id              String   @id @default(uuid())
  tenantId        String   @map("tenant_id")
  productAId      String   @map("product_a_id")
  productBId      String   @map("product_b_id")
  coPurchaseCount Int      @default(1) @map("co_purchase_count")
  lastPurchasedAt DateTime? @map("last_purchased_at")

  tenant   Tenant  @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  productA Product @relation("CoPurchaseA", fields: [productAId], references: [id], onDelete: Cascade)
  productB Product @relation("CoPurchaseB", fields: [productBId], references: [id], onDelete: Cascade)

  @@unique([tenantId, productAId, productBId])
  @@map("product_co_purchases")
}
```

### Product model additions (update existing model):
```prisma
// Add to Product model:
sourceMatches    ProductMatch[]    @relation("SourceMatches")
matchedBy        ProductMatch[]    @relation("MatchedBy")
coPurchasesAsA   ProductCoPurchase[] @relation("CoPurchaseA")
coPurchasesAsB   ProductCoPurchase[] @relation("CoPurchaseB")
```

---

## 4. SPRINT 3.1 — COLOR COMPATIBILITY MATRIX (Platform Config)

### 4.1 Seed Data

This is platform-level configuration seeded by you (the platform owner). It is NOT per-tenant — it's a shared rule set all tenants benefit from.

Create `prisma/seeds/colorCompatibility.ts`:

```typescript
const colorMatrix = [
  {
    colorSlug: "olive",
    colorLabel: "Olive",
    hexCode: "#808000",
    compatibleWith: ["khaki", "black", "white", "cream", "brown", "tan", "navy", "charcoal", "rust", "dark-green"],
    clashesWith: ["bright-red", "orange", "hot-pink", "neon-yellow"],
    notes: "Earthy tone. Pairs with neutrals and other earth tones."
  },
  {
    colorSlug: "black",
    colorLabel: "Black",
    hexCode: "#000000",
    compatibleWith: ["white", "grey", "red", "navy", "cream", "gold", "silver", "pink", "olive", "khaki", "mustard", "burgundy"],
    clashesWith: [],
    notes: "Universal — pairs with almost everything."
  },
  {
    colorSlug: "white",
    colorLabel: "White",
    hexCode: "#FFFFFF",
    compatibleWith: ["black", "navy", "grey", "blue", "red", "green", "pink", "olive", "khaki", "denim"],
    clashesWith: ["cream", "off-white"],
    notes: "Clean base. Avoid pairing with off-white tones."
  },
  {
    colorSlug: "khaki",
    colorLabel: "Khaki",
    hexCode: "#C3B091",
    compatibleWith: ["white", "black", "olive", "brown", "navy", "cream", "tan", "rust", "burgundy"],
    clashesWith: ["bright-yellow", "hot-pink", "neon-green"],
    notes: "Earth tone. Versatile with neutrals."
  },
  {
    colorSlug: "navy",
    colorLabel: "Navy Blue",
    hexCode: "#001F5B",
    compatibleWith: ["white", "cream", "grey", "khaki", "red", "gold", "tan", "light-blue", "pink"],
    clashesWith: ["black", "dark-brown"],
    notes: "Classic. Avoid pairing with black — too close in tone."
  },
  {
    colorSlug: "grey",
    colorLabel: "Grey",
    hexCode: "#808080",
    compatibleWith: ["white", "black", "navy", "blue", "pink", "red", "yellow", "purple"],
    clashesWith: [],
    notes: "Neutral. Pairs with most colours."
  },
  {
    colorSlug: "denim",
    colorLabel: "Denim",
    hexCode: "#1560BD",
    compatibleWith: ["white", "black", "grey", "red", "cream", "tan", "olive", "brown"],
    clashesWith: ["denim"],
    notes: "Avoid double-denim unless intentional Canadian tuxedo."
  },
  {
    colorSlug: "burgundy",
    colorLabel: "Burgundy",
    hexCode: "#800020",
    compatibleWith: ["black", "grey", "white", "navy", "khaki", "cream", "charcoal"],
    clashesWith: ["red", "orange", "hot-pink"],
    notes: "Rich tone. Pairs with dark neutrals."
  },
  {
    colorSlug: "mustard",
    colorLabel: "Mustard",
    hexCode: "#FFDB58",
    compatibleWith: ["black", "white", "navy", "denim", "grey", "brown", "olive"],
    clashesWith: ["red", "orange", "pink"],
    notes: "Bold accent. Ground with neutrals."
  },
  {
    colorSlug: "brown",
    colorLabel: "Brown",
    hexCode: "#964B00",
    compatibleWith: ["cream", "white", "tan", "khaki", "olive", "orange", "rust", "gold"],
    clashesWith: ["black", "navy", "grey"],
    notes: "Warm earth tone. Avoid with cool neutrals."
  },
  {
    colorSlug: "cream",
    colorLabel: "Cream",
    hexCode: "#FFFDD0",
    compatibleWith: ["brown", "tan", "khaki", "navy", "camel", "black", "olive"],
    clashesWith: ["white", "off-white"],
    notes: "Warm white. Don't pair with pure white."
  },
  {
    colorSlug: "rust",
    colorLabel: "Rust",
    hexCode: "#B7410E",
    compatibleWith: ["brown", "cream", "tan", "olive", "navy", "black", "mustard"],
    clashesWith: ["red", "pink", "purple"],
    notes: "Warm, autumnal. Pairs with earthy tones."
  }
  // Extend this list as needed — minimum 12 colours for launch
]
```

### 4.2 Platform Admin UI for Color Matrix

**Route:** `/admin/matching/colors`

- Table showing all colour entries with swatch preview
- Click row to edit: compatible colours, clashing colours, hex code
- Add new colour button
- Compatible/clashing shown as colour chip multi-select
- Changes apply instantly to all tenants' matching suggestions

---

## 5. SPRINT 3.2 — STYLE COMPATIBILITY RULES (Platform Config)

### 5.1 Seed Data

Create `prisma/seeds/styleCompatibility.ts`:

```typescript
const styleRules = [
  {
    sourceCategory: "tops",
    sourceStyleTag: null,
    targetCategories: ["bottoms", "outerwear", "footwear", "accessories"],
    targetStyleTags: [],
    ruleWeight: 1.0,
    notes: "Any top pairs with bottoms, outerwear, footwear"
  },
  {
    sourceCategory: "tops",
    sourceStyleTag: "casual",
    targetCategories: ["bottoms", "footwear"],
    targetStyleTags: ["casual", "streetwear"],
    ruleWeight: 0.9
  },
  {
    sourceCategory: "tops",
    sourceStyleTag: "formal",
    targetCategories: ["bottoms", "footwear", "accessories"],
    targetStyleTags: ["formal", "smart-casual"],
    ruleWeight: 0.95
  },
  {
    sourceCategory: "bottoms",
    sourceStyleTag: null,
    targetCategories: ["tops", "footwear", "outerwear"],
    targetStyleTags: [],
    ruleWeight: 1.0
  },
  {
    sourceCategory: "dresses",
    sourceStyleTag: null,
    targetCategories: ["footwear", "accessories", "outerwear"],
    targetStyleTags: [],
    ruleWeight: 1.0
  },
  {
    sourceCategory: "outerwear",
    sourceStyleTag: null,
    targetCategories: ["tops", "bottoms", "footwear"],
    targetStyleTags: [],
    ruleWeight: 0.85
  },
  {
    sourceCategory: "footwear",
    sourceStyleTag: "sneakers",
    targetCategories: ["bottoms", "tops"],
    targetStyleTags: ["casual", "streetwear", "athleisure"],
    ruleWeight: 0.9
  },
  {
    sourceCategory: "accessories",
    sourceStyleTag: null,
    targetCategories: ["tops", "dresses", "outerwear"],
    targetStyleTags: [],
    ruleWeight: 0.7
  }
]
```

---

## 6. SPRINT 3.3 — MATCHING ENGINE LOGIC

### 6.1 Engine Location

Create `lib/matching/engine.ts`

This module is the brain. It is called server-side when a product detail page loads.

### 6.2 Engine Function Signature

```typescript
interface MatchResult {
  productId: string
  matchType: 'goes_with' | 'frequently_bought' | 'complete_the_look' | 'style_alternative'
  source: 'admin_configured' | 'behavioral' | 'color_rule' | 'style_rule'
  score: number       // 0.0 – 1.0
  displayOrder: number
}

async function getMatchesForProduct(
  productId: string,
  tenantId: string,
  limit: number = 8
): Promise<MatchResult[]>
```

### 6.3 Engine Algorithm

```
STEP 1: Fetch admin-configured matches
  → Query product_matches WHERE sourceProductId = productId OR 
    (matchedProductId = productId AND isBidirectional = true)
  → Score = 1.0 (always highest)
  → Label source = "admin_configured"

STEP 2: Fetch behavioral matches (co-purchase data)
  → Query product_co_purchases WHERE productAId = productId OR productBId = productId
  → Order by coPurchaseCount DESC
  → Normalise score = coPurchaseCount / max(coPurchaseCount) in result set
  → Label source = "behavioral"

STEP 3: Run color rule matching (if result count < limit)
  → Get source product's color attribute values
  → For each color: look up ColorCompatibilityMap
  → Find products in same tenant that have compatible colors
  → Filter: exclude already matched, exclude same product
  → Score based on number of color matches / total colors
  → Label source = "color_rule"

STEP 4: Run style rule matching (if result count still < limit)
  → Get source product's category slug and styleTags
  → Find matching StyleCompatibilityRules
  → Find products in same tenant matching targetCategories and targetStyleTags
  → Score = ruleWeight of matched rule
  → Label source = "style_rule"

STEP 5: Merge, deduplicate, sort
  → Priority order: admin_configured > behavioral > color_rule > style_rule
  → If same product appears in multiple layers, keep highest score
  → Return top `limit` results

STEP 6: Log results to match_rule_logs
  → Async (non-blocking) — fire and forget
```

### 6.4 Score Calculation Detail

```typescript
// Color match scoring
function scoreColorMatch(
  sourceColors: string[],
  targetColors: string[],
  compatibilityMap: Record<string, string[]>
): number {
  let matchCount = 0
  let totalPairs = sourceColors.length * targetColors.length

  for (const src of sourceColors) {
    const compatible = compatibilityMap[src] ?? []
    for (const tgt of targetColors) {
      if (compatible.includes(tgt)) matchCount++
    }
  }

  return totalPairs === 0 ? 0 : matchCount / totalPairs
}

// Style rule scoring
function scoreStyleMatch(
  sourceCategory: string,
  sourceStyleTags: string[],
  targetCategory: string,
  targetStyleTags: string[],
  rules: StyleCompatibilityRule[]
): number {
  const applicableRule = rules.find(
    r => r.sourceCategory === sourceCategory &&
         r.targetCategories.includes(targetCategory)
  )
  if (!applicableRule) return 0

  // Bonus if style tags also align
  const tagOverlap = sourceStyleTags.filter(t => targetStyleTags.includes(t)).length
  const tagBonus = tagOverlap > 0 ? 0.1 : 0

  return Math.min(1.0, Number(applicableRule.ruleWeight) + tagBonus)
}
```

---

## 7. SPRINT 3.4 — DASHBOARD: MATCH CONFIGURATOR

**Route:** `/[tenant]/dashboard/products/[id]/matches`

This is the admin UI where store owners configure product relationships.

### 7.1 Layout

```
[Product Preview Card — source product]

[Tabs: Goes With | Frequently Bought | Complete The Look | Style Alternative]

  [Active Matches List]
    Product thumb | Name | Match Strength | Source | Order | Active | Remove

  [Add Match Panel]
    Search products: [_______________] 
    Results shown as product cards — click to add
    Match Strength selector: Strong / Moderate / Suggested
    Is Bidirectional: [toggle]
    Save Match button

[Auto-Suggestions Panel] ← Generated by Layer 2 engine
  "Based on colour and style rules, these products may match:"
  [Product Card] [Accept as Strong Match] [Dismiss]
```

### 7.2 Auto-Suggestion Flow

When admin opens the match configurator:
1. System runs the engine (Steps 3 + 4 only — not Layer 1/3)
2. Results not already in `product_matches` are shown as suggestions
3. Admin clicks "Accept" → creates a `product_matches` record with `source = admin_configured`
4. Admin clicks "Dismiss" → logs to `match_rule_logs` with `accepted = false`

### 7.3 Match List Management
- Drag-to-reorder matches within a tab (updates `displayOrder`)
- Toggle `isActive` per match without deleting
- Match strength badge: Strong (green) / Moderate (amber) / Suggested (grey)
- Source badge: Admin | Auto-Colour | Auto-Style | Behavioral

---

## 8. SPRINT 3.5 — STOREFRONT: MATCHING SECTIONS

Update the product detail page (built in Phase 2) to populate the matching sections.

### 8.1 "Goes Well With" Section

```tsx
// Location: Below product description, above reviews placeholder
// Component: GoesWellWith

<GoesWellWith
  productId={product.id}
  tenantId={tenant.id}
  matchTypes={['goes_with', 'complete_the_look']}
  limit={6}
/>
```

**UI Spec:**
- Horizontal scroll carousel on mobile
- 4-column grid on desktop
- Product card: image, name, price, "Add to Cart" button
- Section heading: "Goes Well With" (configurable text per tenant — defer)
- If no matches: section is hidden entirely (do not show empty state)

### 8.2 "Frequently Bought Together" Section

```tsx
<FrequentlyBoughtTogether
  productId={product.id}
  tenantId={tenant.id}
  limit={4}
/>
```

**UI Spec:**
- "Bundle" style layout: main product + matched items side by side
- Total price shown: "Get all 3 for R1,250"
- "Add Bundle to Cart" button (adds all items at once)
- Falls back to color/style matches if no behavioral data yet

### 8.3 "Complete The Look" Section (Fashion-Specific)

```tsx
<CompleteTheLook
  productId={product.id}
  tenantId={tenant.id}
  limit={4}
/>
```

**UI Spec:**
- Shows a full outfit grid (editorial style)
- Items numbered/labelled: "1. This Item | 2. Khaki Chinos | 3. White Sneakers"
- Each item has a mini "Add to Cart" button
- Visually distinct from "Goes Well With" section

---

## 9. SPRINT 3.6 — CO-PURCHASE TRACKING

Every time an order is confirmed, the engine must update co-purchase data.

### 9.1 Hook Location

In `order.updateStatus` (tRPC route), when status changes to `confirmed`:

```typescript
async function updateCoPurchaseData(orderId: string, tenantId: string) {
  const orderItems = await prisma.orderItem.findMany({ where: { orderId } })
  const productIds = orderItems.map(i => i.productId).filter(Boolean)

  // Generate all pairs (order doesn't matter — always smaller UUID first)
  const pairs = generateUniquePairs(productIds)

  for (const [a, b] of pairs) {
    const [productAId, productBId] = [a, b].sort() // ensure consistent ordering

    await prisma.productCoPurchase.upsert({
      where: { tenantId_productAId_productBId: { tenantId, productAId, productBId } },
      update: {
        coPurchaseCount: { increment: 1 },
        lastPurchasedAt: new Date()
      },
      create: {
        tenantId,
        productAId,
        productBId,
        coPurchaseCount: 1,
        lastPurchasedAt: new Date()
      }
    })
  }
}
```

### 9.2 Pair Generation Utility

```typescript
function generateUniquePairs(ids: string[]): [string, string][] {
  const pairs: [string, string][] = []
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      pairs.push([ids[i], ids[j]])
    }
  }
  return pairs
}
```

---

## 10. API ENDPOINTS

```
matching.router.ts

  // Admin routes (authenticated)
  matching.getMatches           GET   Get all matches for a product
  matching.addMatch             POST  Admin adds a manual match
  matching.removeMatch          DELETE Remove a match
  matching.reorderMatches       PATCH Bulk update displayOrder
  matching.updateMatchStrength  PATCH Change strength of a match
  matching.getAutoSuggestions   GET   Run Layer 2 engine, return suggestions
  matching.acceptSuggestion     POST  Accept auto-suggestion as admin match
  matching.dismissSuggestion    POST  Log dismissal to match_rule_logs

  // Public storefront routes (unauthenticated)
  matching.getStorefrontMatches GET   Full engine result for a product page
                                      Params: productId, tenantId, matchType?, limit?

  // Platform admin routes
  matching.getColorMatrix       GET   List all color compatibility rules
  matching.updateColorEntry     PATCH Edit a color's compatibility list
  matching.addColorEntry        POST  Add a new color
  matching.getStyleRules        GET   List all style rules
  matching.updateStyleRule      PATCH Edit a style rule
```

---

## 11. PERFORMANCE REQUIREMENTS

| Operation | Max Response Time | Strategy |
|---|---|---|
| `getStorefrontMatches` | < 200ms | Cache per product (60s TTL) |
| Color matrix lookup | < 10ms | In-memory cache, loaded at startup |
| Style rules lookup | < 10ms | In-memory cache, loaded at startup |
| Co-purchase update | Non-blocking | Run async after order confirmation |
| Auto-suggestion generation | < 500ms | Admin-only, no real-time requirement |

### Caching Strategy

```typescript
// lib/matching/cache.ts

// Load into memory at startup — these are small tables
let colorMatrixCache: ColorCompatibilityMap[] = []
let styleRulesCache: StyleCompatibilityRule[] = []

export async function warmMatchingCache() {
  colorMatrixCache = await prisma.colorCompatibilityMap.findMany()
  styleRulesCache = await prisma.styleCompatibilityRule.findMany()
}

// Call warmMatchingCache() in app startup / next.js instrumentation hook
```

Product-level match results: cache with `next/cache` revalidation tag `matching-${productId}`. Invalidate when admin adds/removes a match for that product.

---

## 12. ACCEPTANCE CRITERIA

- [ ] Color compatibility matrix is seeded with minimum 12 colour entries
- [ ] Style compatibility rules are seeded with minimum 8 rules
- [ ] Admin can open match configurator for any product
- [ ] Admin can search and add products as manual matches
- [ ] Bidirectional matches: if A matches B, B also returns A in results
- [ ] Auto-suggestions appear in configurator based on color/style rules
- [ ] Admin can accept or dismiss auto-suggestions
- [ ] "Goes Well With" section appears on product detail page when matches exist
- [ ] Section is hidden when no matches are found (no empty state shown)
- [ ] "Frequently Bought Together" section appears when co-purchase data exists
- [ ] Co-purchase table is updated on every confirmed order
- [ ] Engine priority order is correct: admin > behavioral > color > style
- [ ] Match results are cached and served in < 200ms
- [ ] Storefront matching endpoint is publicly accessible (no auth required)
- [ ] Match admin routes require `tenant_admin` or `tenant_manager` role
- [ ] Color matrix admin routes require `platform_admin` role
- [ ] Dismissing a suggestion logs to `match_rule_logs` with `accepted = false`
- [ ] `CompleteTheLook` section uses `complete_the_look` match type only

---

## 13. NOTES FOR AI AGENT

- The matching engine (`lib/matching/engine.ts`) must be a **pure server-side module**. It must never run on the client.
- The engine must **always return active products only** — filter out archived or draft products.
- The engine must **never return the source product itself** in match results.
- **Bidirectionality** must be enforced at query time, not just at write time. When querying `product_matches`, always check both `sourceProductId` and `matchedProductId` columns.
- **Tenant isolation is mandatory** — the engine must always scope queries to `tenantId`. A product from Tenant A must never appear in Tenant B's match results.
- The color rule engine works on the **colour attribute values** assigned to a product's variants. If a product has no colour attribute, it will not generate color-based match suggestions.
- **Category slugs** used in `StyleCompatibilityRule.sourceCategory` must match the slugs used in the `categories` and `subcategories` tables. Standardise these in the seed.
- When an admin removes a match, **do not delete it** — set `isActive = false`. This preserves the admin's curation history.
- The `displayOrder` on `ProductMatch` controls the order items appear in the storefront carousel. Always sort by `displayOrder ASC`, then `score DESC` as a tiebreaker.
