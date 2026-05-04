# PHASE 4 — POS MODULE
## EBOS Commerce Platform — Development Specification

> **Version:** 1.0  
> **Status:** Ready for execution  
> **Estimated Duration:** 2 weeks  
> **Prerequisite:** Phases 1, 2, and 3 fully complete. Products, inventory, and orders must be operational.  
> **AI Agent Instruction:** The POS is a separate UI mode within the same Next.js application. It shares the same database, auth system, and product/inventory/order logic as the main platform. Build it as a protected route group accessible only to users with `pos_operator` or `tenant_admin` roles.

---

## 1. OBJECTIVE

By the end of this phase:
- Tenant admins can register and name physical POS terminals (registers)
- Cashiers can open a POS session at the start of a shift
- Cashiers can search products by name or barcode scan and add them to a sale
- The POS processes payment via cash, card, or Yoco integration
- Every POS sale creates an Order record and decrements inventory (same as online orders)
- Cashiers can close their session with a cash float reconciliation report
- The POS is fully usable on a tablet in landscape mode

---

## 2. POS DESIGN PRINCIPLES

These constraints must inform every UI and architectural decision in this phase:

1. **Tablet-first, not mobile-first.** Target: 10" Android or iPad in landscape mode.
2. **No page reloads during a sale.** Every interaction is client-side state — only DB writes happen in the background.
3. **Offline-resilient cart.** The current sale cart is stored in component state AND `localStorage`. If the browser crashes mid-sale, the cart is recoverable.
4. **Speed over aesthetics.** The POS must feel fast. Interactions must respond in < 100ms. No loading spinners on the main POS screen.
5. **Keyboard and barcode scanner support.** Barcode scanners act as keyboards — they send a string followed by Enter. The POS must capture this without the user needing to focus a specific input.
6. **Same data, different interface.** The POS is not a separate app — it reads the same products, writes to the same orders, and decrements the same inventory as the online store.

---

## 3. DATABASE ADDITIONS (Prisma)

Append to `prisma/schema.prisma`.

```prisma
model Register {
  id           String   @id @default(uuid())
  tenantId     String   @map("tenant_id")
  name         String
  locationName String   @default("main") @map("location_name")
  isActive     Boolean  @default(true) @map("is_active")
  createdAt    DateTime @default(now()) @map("created_at")

  tenant   Tenant       @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  sessions PosSession[]

  @@map("registers")
}

model PosSession {
  id               String    @id @default(uuid())
  tenantId         String    @map("tenant_id")
  registerId       String    @map("register_id")
  openedBy         String    @map("opened_by")
  closedBy         String?   @map("closed_by")
  status           String    @default("open") // open | closed
  openingFloat     Decimal   @default(0) @map("opening_float") @db.Decimal(10,2)
  closingFloat     Decimal?  @map("closing_float") @db.Decimal(10,2)
  expectedCash     Decimal?  @map("expected_cash") @db.Decimal(10,2)
  totalSales       Decimal   @default(0) @map("total_sales") @db.Decimal(10,2)
  totalRefunds     Decimal   @default(0) @map("total_refunds") @db.Decimal(10,2)
  transactionCount Int       @default(0) @map("transaction_count")
  openedAt         DateTime  @default(now()) @map("opened_at")
  closedAt         DateTime? @map("closed_at")
  notes            String?

  tenant       Tenant           @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  register     Register         @relation(fields: [registerId], references: [id])
  opener       User             @relation("SessionOpener", fields: [openedBy], references: [id])
  closer       User?            @relation("SessionCloser", fields: [closedBy], references: [id])
  transactions PosTransaction[]

  @@map("pos_sessions")
}

model PosTransaction {
  id                String   @id @default(uuid())
  tenantId          String   @map("tenant_id")
  sessionId         String   @map("session_id")
  registerId        String   @map("register_id")
  orderId           String?  @map("order_id")
  processedBy       String   @map("processed_by")
  customerId        String?  @map("customer_id")
  transactionNumber String   @map("transaction_number")
  subtotal          Decimal  @default(0) @db.Decimal(10,2)
  discountAmount    Decimal  @default(0) @map("discount_amount") @db.Decimal(10,2)
  taxAmount         Decimal  @default(0) @map("tax_amount") @db.Decimal(10,2)
  totalAmount       Decimal  @map("total_amount") @db.Decimal(10,2)
  status            String   @default("completed") // completed | voided | refunded
  receiptNumber     String?  @map("receipt_number")
  receiptSentVia    String?  @map("receipt_sent_via") // print | sms | email | none
  createdAt         DateTime @default(now()) @map("created_at")

  tenant    Tenant                  @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  session   PosSession              @relation(fields: [sessionId], references: [id])
  register  Register                @relation(fields: [registerId], references: [id])
  order     Order?                  @relation(fields: [orderId], references: [id])
  processor User                    @relation(fields: [processedBy], references: [id])
  customer  Customer?               @relation(fields: [customerId], references: [id])
  payments  PosTransactionPayment[]
  items     PosTransactionItem[]

  @@unique([tenantId, transactionNumber])
  @@map("pos_transactions")
}

model PosTransactionPayment {
  id            String   @id @default(uuid())
  tenantId      String   @map("tenant_id")
  transactionId String   @map("transaction_id")
  paymentMethod String   @map("payment_method")
  // cash | card | yoco | snapscan | zapper | eft | voucher
  amount        Decimal  @db.Decimal(10,2)
  reference     String?
  status        String   @default("approved") // approved | declined | pending | refunded
  createdAt     DateTime @default(now()) @map("created_at")

  tenant      Tenant         @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  transaction PosTransaction @relation(fields: [transactionId], references: [id], onDelete: Cascade)

  @@map("pos_transaction_payments")
}

model PosTransactionItem {
  id            String   @id @default(uuid())
  tenantId      String   @map("tenant_id")
  transactionId String   @map("transaction_id")
  productId     String?  @map("product_id")
  variantId     String?  @map("variant_id")
  productName   String   @map("product_name")
  variantName   String?  @map("variant_name")
  sku           String?
  barcode       String?
  unitPrice     Decimal  @map("unit_price") @db.Decimal(10,2)
  quantity      Int      @default(1)
  discountAmount Decimal @default(0) @map("discount_amount") @db.Decimal(10,2)
  totalPrice    Decimal  @map("total_price") @db.Decimal(10,2)
  wasUpsell     Boolean  @default(false) @map("was_upsell")
  createdAt     DateTime @default(now()) @map("created_at")

  tenant      Tenant         @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  transaction PosTransaction @relation(fields: [transactionId], references: [id], onDelete: Cascade)
  product     Product?       @relation(fields: [productId], references: [id], onDelete: SetNull)
  variant     ProductVariant? @relation(fields: [variantId], references: [id], onDelete: SetNull)

  @@map("pos_transaction_items")
}
```

---

## 4. POS ROUTE STRUCTURE

```
app/
├── (pos)/
│   └── [tenant]/
│       └── pos/
│           ├── layout.tsx          # POS shell layout — no standard navbar
│           ├── page.tsx            # Session selection / register selection
│           ├── session/
│           │   └── [sessionId]/
│           │       ├── page.tsx    # Main POS screen
│           │       └── close/
│           │           └── page.tsx  # Session close + cash reconciliation
│           └── transactions/
│               └── [number]/
│                   └── page.tsx    # Transaction receipt view
```

**POS layout** has NO standard navigation. It renders a full-screen dedicated interface.

---

## 5. SPRINT 4.1 — REGISTER MANAGEMENT (Dashboard)

**Route:** `/[tenant]/dashboard/settings/registers`  
**Access:** `tenant_admin` only

### UI Spec:
- List of registers: Name | Location | Status | Active Sessions | Actions
- "Add Register" button → modal form: name + location name
- Edit register name/location
- Deactivate register (cannot deactivate if session is open)
- Each register shows if a session is currently open: "Open since 09:42 by Thabo"

---

## 6. SPRINT 4.2 — SESSION OPEN SCREEN

**Route:** `/[tenant]/pos`  
**Access:** `pos_operator`, `tenant_staff`, `tenant_admin`

### Flow:

```
1. User navigates to /[tenant]/pos
2. System checks for an already-open session for this user on this device
   → If found: offer "Resume Session" or "Start New Session"
   → If not found: show session open screen

3. Session Open Screen:
   - "Select Register" dropdown (active registers for this tenant)
   - "Opening Float" number input (how much cash is in the till)
   - "Open Session" button

4. On submit: create PosSession record, redirect to /[tenant]/pos/session/[id]
```

---

## 7. SPRINT 4.3 — MAIN POS SCREEN

**Route:** `/[tenant]/pos/session/[sessionId]`  
**Access:** The user who opened the session (or any user with pos_operator role for that tenant)

This is the primary working screen. It must be designed for speed and reliability.

### 7.1 Layout (Landscape Tablet)

```
┌─────────────────────────────────┬──────────────────────────────┐
│         LEFT PANEL              │        RIGHT PANEL            │
│         (60% width)             │        (40% width)            │
│                                 │                               │
│  [Search / Scan Input]          │  CURRENT SALE                 │
│  ________________________       │  ─────────────────            │
│                                 │  Item 1    x2    R200.00      │
│  [Product Grid / Search Results]│  Item 2    x1    R350.00      │
│                                 │  Item 3    x1    R150.00      │
│  [Category quick-filter pills]  │  ─────────────────            │
│                                 │  Subtotal:       R700.00      │
│                                 │  Discount:      -R0.00        │
│                                 │  ─────────────────            │
│                                 │  TOTAL:         R700.00       │
│                                 │                               │
│                                 │  [Discount]  [Customer]       │
│                                 │                               │
│                                 │  [    CHARGE    R700.00     ] │
└─────────────────────────────────┴──────────────────────────────┘
```

### 7.2 Left Panel — Product Search & Scan

#### Search Input
- Always focused (auto-focus on mount, re-focus after each action)
- Captures barcode scanner input (detected by speed of input — if full string arrives in < 100ms → treat as barcode scan)
- Barcode scan → immediate product lookup → add to cart
- Text input → debounced search (300ms) → show matching products

#### Barcode Scan Detection
```typescript
// Barcode scanners type fast — detect by timing
let scanBuffer = ''
let scanTimer: NodeJS.Timeout

function handleKeyInput(char: string) {
  clearTimeout(scanTimer)
  scanBuffer += char

  scanTimer = setTimeout(() => {
    if (scanBuffer.length > 3) {
      // Likely a barcode scan
      onBarcodeScan(scanBuffer)
    } else {
      // Likely manual typing — update search query
      onSearchInput(scanBuffer)
    }
    scanBuffer = ''
  }, 100) // 100ms threshold
}
```

#### Product Grid
- 3-column grid of product cards
- Card: small image, name, price, variant badge (e.g. "3 sizes")
- Click product → if single variant: add to cart immediately
- Click product → if multiple variants: show variant selector popup

#### Category Pills
- Horizontal scroll at top of left panel
- "All" + each active category
- Click to filter product grid

### 7.3 Right Panel — Current Sale

#### Cart Items
- Product name, variant (e.g. "Size M / Olive")
- Quantity stepper (+ and - buttons)
- Line total
- Remove button (trash icon)
- Swipe left on mobile to reveal delete (if ever used on mobile)

#### Discount
- "Discount" button → modal with:
  - Percentage discount input
  - Fixed amount discount input
  - Applied to whole order (not per item in Phase 4 — per-item deferred)

#### Customer Lookup (Optional)
- "Customer" button → search existing customers by name/phone/email
- Or "Walk-in customer" (no customer record)
- Linking a customer to a POS sale is optional

#### Charge Button
- Primary action button (large, full-width)
- Shows total amount
- On press → opens payment screen

### 7.4 Variant Selector Popup

When a product with multiple variants is tapped:

```
[Product Image + Name]

Select Size:   [XS] [S] [M] [L] [XL]
Select Color:  [Olive ●] [Black ●] [White ●]

Stock for M / Olive: 4 available

[Add to Sale]
```

- Unavailable combinations shown as greyed out
- Out of stock combinations show "0 left" badge
- Confirm button adds resolved variant to cart

---

## 8. SPRINT 4.4 — PAYMENT SCREEN

Triggered by the "Charge" button. Renders as a full-screen overlay (modal) on top of the POS.

### 8.1 Payment Methods

**Phase 4 implements these payment methods:**

| Method | Implementation |
|---|---|
| Cash | Manual — cashier enters amount tendered, system calculates change |
| Card | Manual confirmation — cashier marks as paid after physical card machine processes |
| Yoco | Yoco SDK integration (see Section 8.3) |
| Split Payment | Allow two payment methods for one sale |

### 8.2 Payment Screen Layout

```
PAYMENT
──────────────────────────────────
Amount Due:           R 700.00

[Cash]  [Card]  [Yoco]  [Split]

── If CASH selected: ────────────
Tendered:   [R ________]
Change:      R 50.00

── If CARD selected: ────────────
[Confirm Card Payment]
(Process on physical card machine, then confirm here)

── If YOCO selected: ────────────
[Initiate Yoco Payment]
→ Status: Waiting for card tap...
→ Status: Approved ✓

──────────────────────────────────
[Complete Sale]   [Cancel]
```

### 8.3 Yoco Integration

Use Yoco's SDK for in-person card payments.

```typescript
// lib/pos/yoco.ts
// Yoco GoSolo / Khumo integration via Yoco SDK
// Documentation: https://developer.yoco.com/in-person/

// Flow:
// 1. Cashier taps "Yoco" → system creates a charge request
// 2. Yoco SDK communicates with paired Yoco card reader
// 3. Customer taps/inserts card
// 4. Yoco returns success/failure event
// 5. On success: complete the POS transaction
// 6. On failure: show error, allow retry

import Yoco from '@yoco/sdk'

const yoco = new Yoco({ publicKey: process.env.YOCO_PUBLIC_KEY })

async function initYocoPayment(amountCents: number): Promise<YocoResult> {
  return new Promise((resolve, reject) => {
    yoco.showPopup({
      amountInCents: amountCents,
      currency: 'ZAR',
      name: 'Store Name', // from tenant branding
      description: 'In-store purchase',
      callback: (result) => {
        if (result.error) reject(result.error)
        else resolve(result)
      }
    })
  })
}
```

> **Note:** If Yoco SDK is not available or the device is not paired, fall back to "Card — manual confirmation" mode automatically.

### 8.4 Sale Completion Flow

On "Complete Sale":
1. Validate all amounts balance (total paid >= amount due)
2. Create `Order` record (channel: `pos`)
3. Create `OrderItem` records
4. Create `PosTransaction` record
5. Create `PosTransactionPayment` record(s)
6. Create `PosTransactionItem` records
7. Decrement inventory for each variant sold
8. Update `PosSession.totalSales` and `transactionCount`
9. Log to `platform_audit_log`
10. Show receipt screen

All steps 1–9 must be **atomic** — wrapped in a Prisma transaction. If any step fails, roll back everything.

```typescript
// Use Prisma interactive transaction
await prisma.$transaction(async (tx) => {
  // All DB writes here
  // If any throw, all are rolled back
})
```

---

## 9. SPRINT 4.5 — RECEIPT SCREEN

**Route:** `/[tenant]/pos/session/[sessionId]` (overlay, not a new route)

After a completed sale, show receipt overlay before returning to POS.

### Layout:
```
✓ SALE COMPLETE

Receipt #: RCP-202504-00089
Date: 28 April 2026, 14:32

Item 1                     R200.00
Item 2                     R350.00
Item 3                     R150.00
──────────────────────────────────
Total:                     R700.00
Cash Tendered:             R750.00
Change:                    R 50.00

──────────────────────────────────
[Print Receipt]  [Send SMS]  [Send Email]
──────────────────────────────────
[New Sale]
```

**"New Sale" button:**
- Clears the cart
- Returns focus to the search input
- Does NOT close the session

**Print Receipt:**
- Use the browser's `window.print()` — render a print-optimised receipt layout
- Target: 80mm thermal receipt paper (standard POS printer)
- CSS: `@media print { /* receipt styles */ }`

**Send SMS / Email:**
- Requires customer phone/email to be linked to the sale
- Send via Resend (email) or Africa's Talking / Twilio (SMS — integrate in Phase 5)
- In Phase 4: Email only

---

## 10. SPRINT 4.6 — VOID & REFUND

### Void (same session, same day)

A cashier can void a completed transaction within the same session:

- Find transaction by transaction number
- Status must be `completed`
- On void: set status to `voided`, reverse inventory (add back), update session totals
- Void requires a reason (text input)
- Log to `platform_audit_log`

### Refund (post-session or different day)

A tenant admin can process a refund from the dashboard:

**Route:** `/[tenant]/dashboard/orders/[orderNumber]` → Refund button

- Full refund or partial refund (specify items/quantities)
- On refund: create a negative PosTransaction (for POS orders) or update Order status
- Inventory restocked on full refund (admin choice for partial)

---

## 11. SPRINT 4.7 — SESSION CLOSE

**Route:** `/[tenant]/pos/session/[sessionId]/close`

### Flow:

```
CLOSE SESSION
────────────────────────────────────────
Register:     Till 1
Opened:       09:30 — by Thabo M.
Duration:     6h 42min

Session Summary:
  Transactions:        24
  Total Sales:     R12,450.00
  Total Refunds:     -R350.00
  Net Sales:       R12,100.00

Cash Reconciliation:
  Opening Float:      R500.00
  Cash Sales:       R4,200.00
  Expected Cash:    R4,700.00
  Counted Cash:   [R ________]   ← cashier enters this
  Variance:            R0.00     ← calculated

────────────────────────────────────────
Notes: [_____________________________]
────────────────────────────────────────
[Close Session]
```

On close:
- Set `PosSession.status = closed`
- Record `closingFloat`, `expectedCash`, `closedAt`, `closedBy`
- Calculate and display variance (counted vs expected)
- Variance warning if > R50 (configurable)
- Generate session summary PDF (optional — defer to Phase 5)
- Redirect to session selection screen

---

## 12. DASHBOARD: POS REPORTING

**Route:** `/[tenant]/dashboard/pos`

### Screens:

| Screen | Route | Content |
|---|---|---|
| POS Overview | `/dashboard/pos` | Summary cards: today's sales, transactions, avg basket |
| Sessions Log | `/dashboard/pos/sessions` | All sessions, date, cashier, totals, variance |
| Session Detail | `/dashboard/pos/sessions/[id]` | All transactions in a session |
| Transaction Detail | `/dashboard/pos/transactions/[number]` | Full transaction breakdown |

---

## 13. API ENDPOINTS

```
pos.router.ts (all require pos_operator or tenant_admin role)

  register.list            GET    All registers for tenant
  register.create          POST   Tenant admin only
  register.update          PATCH  Tenant admin only
  register.deactivate      POST   Tenant admin only

  session.open             POST   Start a new session
  session.get              GET    Get session by ID
  session.close            POST   Close session with float reconciliation
  session.getCurrent       GET    Get open session for current user
  session.list             GET    All sessions (dashboard view)

  transaction.create       POST   Complete a sale (atomic)
  transaction.void         POST   Void a transaction
  transaction.get          GET    Get transaction by number
  transaction.list         GET    List transactions for a session

  pos.searchProducts       GET    Fast product search for POS left panel
                                  Searches: name, sku, barcode
                                  Returns: name, variant count, price, stock
  pos.getProductVariants   GET    Get variants for a product (for selector popup)
  pos.lookupBarcode        GET    Single barcode lookup → variant + stock
```

---

## 14. OFFLINE RESILIENCE

The POS must handle brief network interruptions gracefully.

### Cart Persistence:
- Current sale cart is saved to `localStorage` on every change
- On page load: check `localStorage` for an in-progress sale
- Show: "You have an unsaved sale. Resume?" → restore cart

### Network Error Handling:
- If `transaction.create` fails: show clear error, do NOT clear cart
- Retry button offered
- Error logged to console with full cart state for manual recovery

### Optimistic UI:
- Product add to cart is instant (no API call)
- Inventory check happens at checkout time, not add-to-cart

---

## 15. ACCEPTANCE CRITERIA

- [ ] Tenant admin can create and name registers
- [ ] User can open a POS session on a selected register
- [ ] Opening float is recorded on session open
- [ ] Main POS screen loads in < 1 second
- [ ] Product search returns results in < 300ms
- [ ] Barcode scan adds correct variant to cart instantly
- [ ] Variant selector shows stock levels per combination
- [ ] Adding item to cart is instant (no loading state)
- [ ] Discount can be applied to the order total
- [ ] Cash payment calculates change correctly
- [ ] Yoco payment initiates SDK flow (or falls back to manual)
- [ ] Completed sale creates Order + PosTransaction in one atomic DB transaction
- [ ] Inventory decrements correctly on each completed sale
- [ ] Receipt screen shows correct totals
- [ ] Email receipt can be sent to a provided email address
- [ ] "New Sale" clears cart and returns to POS without reloading page
- [ ] Void reverses inventory and updates session totals
- [ ] Session close captures counted float and calculates variance
- [ ] POS routes are not accessible without `pos_operator` or higher role
- [ ] Cart is restored from localStorage after browser refresh
- [ ] All POS transactions are linked to the correct PosSession

---

## 16. NOTES FOR AI AGENT

- **The POS layout must use a separate layout.tsx** that does NOT include the standard dashboard or storefront navigation. Full-screen, distraction-free.
- **Auto-focus the search input** whenever the cart changes, a payment is completed, or the user dismisses a modal. This ensures barcode scanners work without clicking the input.
- **Barcode scan detection** relies on input speed. Implement the timing buffer in Section 7.2 exactly — do not use a simple `onKeyPress` on a visible input field.
- **Transaction atomicity is non-negotiable.** Use `prisma.$transaction()` for the entire sale completion flow. Never write partial sale data to the DB.
- **Inventory must use `reservedQty` correctly.** At cart time: no DB write. At sale completion: decrement `quantity`, do NOT touch `reservedQty` for POS (reservation is an online checkout concept).
- **Receipt printing** uses `window.print()` with a dedicated `@media print` stylesheet. Create a separate receipt component that is only visible to the print media query.
- **Session totals** (`totalSales`, `transactionCount`) on `PosSession` must be updated atomically with each transaction using `increment` operations — not read-then-write.
- The POS must work on **Chrome and Safari** (covers Android tablets and iPads). Do not use browser APIs not supported on both.
- **Yoco SDK** requires a browser environment. Import it client-side only using `dynamic(() => import(...), { ssr: false })`.
