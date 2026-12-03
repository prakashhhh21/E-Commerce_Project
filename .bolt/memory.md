# Project memory

## Product intent & audience

- Full-stack e-commerce web application: storefront, accounts, cart/checkout, order tracking, and admin product/order management.
- Two audiences: shoppers (browse, cart, checkout, track orders) and admin (first account created auto-becomes admin) who manage products, stock, and order statuses.

## Brand personality & voice

- Dark premium theme throughout; "Orbit Fitness Watch" appears as a seeded product, suggesting a fitness/tech gear niche.

## Visual design & UX direction

- Dark, premium aesthetic; polished production-quality UI (per `.bolt/prompt` global instructions).
- Stack conventions: JSX + Tailwind classes, lucide-react icons, `@/` path alias for imports.
- Key surfaces: home (featured products/categories), searchable/filterable catalog, product detail, cart with quantity controls + live totals + free-shipping threshold, shipping form checkout, "My Orders" list, order detail with Pending → Confirmed → Shipped → Delivered timeline, admin dashboard with stats and product/order CRUD.

## Decisions, constraints & rationale

- Backend is a database (Postgres/Supabase-style) with role-based access control enforced at DB level; helper functions were locked down to prevent public API access; DB security audit passes clean.
- Order totals and stock verification computed inside the database at order time — prevents price tampering client-side.
- Order status changes are logged to a status-history timeline.
- First signup becomes admin — deliberate bootstrap choice; no seeded accounts.
- Two informational audit notes remain: expected, for checkout/tracking functions that signed-in users are meant to call; they check permissions internally.
- Production build passes cleanly.
- Remaining suggestion not yet acted on: restocking the seeded "Orbit Fitness Watch" (0 stock).

## Open questions & assumptions

- Does the user want the zero-stock seeded product restocked?
- No confirmation yet on any additional features the user wants added.
- How to handle admin bootstrap after first account (no recovery flow defined if first signup is wrong person).