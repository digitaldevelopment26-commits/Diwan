# Diwan Stays App Summary

## Overview

Diwan Stays is a booking marketplace app for hotels, chalets, villas, apartments, and similar stays. The product model is close to Booking.com or Airbnb: guests browse and book properties, owners manage listings and bookings, and administrators oversee users, listings, payments, reports, and platform settings.

The project is a pnpm monorepo with a React web/mobile frontend, an Express API backend, shared database schema packages, generated API clients, and local PostgreSQL support for development.

## Main Apps And Packages

| Path | Purpose |
| --- | --- |
| `artifacts/booking-app` | React + Vite frontend, also configured for Capacitor Android/iOS builds. |
| `artifacts/api-server` | Express API server for auth, properties, rooms, bookings, payments, reviews, admin, policies, and settings. |
| `lib/db` | Drizzle ORM schema and database connection package. |
| `lib/api-spec` | OpenAPI spec and Orval code generation config. |
| `lib/api-client-react` | Generated React Query API client. |
| `lib/api-zod` | Generated Zod validation models from the API spec. |
| `scripts` | Local database startup and seed scripts. |

## Technology Stack

- Frontend: React, Vite, TypeScript, Tailwind CSS, Radix UI, React Query, Wouter, Leaflet maps.
- Mobile shell: Capacitor for Android/iOS builds.
- Backend: Express 5, TypeScript, Pino logging, Express sessions.
- Database: PostgreSQL using Drizzle ORM.
- Local DB: `embedded-postgres` storing data under `.data/postgres`.
- Package manager: pnpm workspace.
- API generation: OpenAPI + Orval.

## Core User Roles

### Customer

- Register/login with phone OTP.
- Browse approved properties.
- Search/filter by city, type, price, guests, featured status.
- View property details, amenities, images, location, reviews, and policies.
- Create bookings.
- Pay through mock/test checkout flow.
- View booking list and booking details.
- Cancel own bookings where allowed by route logic.

### Owner

- Register/login as owner.
- Create and manage owned properties.
- Add/edit room inventory for owned properties.
- Manage property-level policy overrides.
- View bookings for owned properties.
- Approve or cancel bookings for owned properties.
- View owner dashboard and income summary.

### Super Admin

- View platform-wide dashboard metrics.
- Manage users and user status.
- Approve/inactivate properties.
- Manage all bookings.
- View revenue reports.
- Manage homepage/site settings.
- Manage payment settings.
- Manage platform policies.

## Main Backend Domains

### Auth

- Phone OTP flow.
- Demo OTP is available only in development by default.
- Production demo auth requires explicit `ENABLE_DEMO_AUTH=true`.
- Session-based authentication stored in PostgreSQL through `connect-pg-simple`.

### Properties

- Public browsing is limited to approved properties.
- Owners can create and edit their own properties.
- Admins can approve or inactivate listings.
- Delete from owner UI is implemented as soft-delete by setting property status to `inactive`.

### Rooms

- Public room lookup is supported.
- Room mutations require ownership of the parent property or admin access.

### Bookings

- Booking creation uses the authenticated session user, not client-submitted `userId`.
- Booking creation now creates a temporary `held` booking inside a database transaction.
- Temporary holds expire using `BOOKING_HOLD_MINUTES`, defaulting to 15 minutes.
- Availability is checked server-side before a hold is created and again before payment starts.
- Blocking statuses are `held`, `pending_payment`, `confirmed`, and `checked_in`.
- Non-blocking terminal/failure statuses include `cancelled`, `expired`, `payment_failed`, `refunded`, and `partially_refunded`.
- Booking records now store a price snapshot: nightly price, number of nights, fees, discounts, total amount, currency, and pricing breakdown JSON.
- Customers can only access their own bookings.
- Owners can only access bookings for their own properties.
- Admins can access and update all bookings.
- Booking status transitions are centralized in `artifacts/api-server/src/lib/booking-lifecycle.ts`.

### Payments

- Payment records and direct status updates are admin-only.
- Payment initiation requires access to the booking.
- Payment initiation only works for a valid live hold or retryable failed payment state.
- Payment initiation promotes the booking to `pending_payment`, extends the hold window, and creates a payment record.
- Production success redirects do not confirm bookings; confirmation must come from trusted provider verification or webhook logic.
- Payment webhooks are verified through a provider abstraction in `artifacts/api-server/src/lib/payment-provider.ts`.
- The current webhook verifier supports HMAC-SHA256 signatures with optional timestamp tolerance.
- Webhook events are stored in `payment_webhook_events` with a unique `provider + event_id` constraint for idempotency.
- Duplicate webhook events are acknowledged but not processed twice.
- Verified webhook events can mark payments as paid, failed, cancelled, refunded, or partially refunded and update the linked booking status safely.
- Mock payment simulation is disabled in production.
- Real checkout session creation for Thawani/Tap/etc. still needs provider-specific implementation.

### Loyalty And Rewards

- Loyalty program foundation is implemented in the backend.
- Default tiers are `Member`, `Silver`, `Gold`, and `Platinum`.
- Tier settings include English/Arabic names, reward percentage, maximum redemption percentage, qualification thresholds, colors, icons, and benefits.
- Customer loyalty profiles are created lazily when rewards endpoints are called or when a paid booking earns credit.
- Profiles track current tier, next tier progress fields, referral code, available/pending/redeemed/expired/frozen credit balances, spend totals, and booking counts.
- Paid bookings now create an idempotent pending reward transaction based on the customer's current tier.
- Reward transactions support booking rewards, manual credits/debits, future referrals, campaigns, vouchers, expiry, activation, reversal, and admin notes.
- Admins can list/create/update loyalty tiers, list loyalty profiles, list reward transactions, view an overview, and create manual credit/debit adjustments.
- Manual adjustments are audit-logged in `loyalty_audit_logs`.
- Customer endpoints expose profile, tiers, balances, transaction history, referral code, and a credit-redemption preview.
- Loyalty program display names are configurable with `LOYALTY_PROGRAM_NAME_EN` and `LOYALTY_PROGRAM_NAME_AR`.
- Checkout redemption is preview-only for now; applying rewards to booking payment totals is still a future phase.

### Policies

- Platform policies can be listed publicly.
- Property-specific policy overrides are owner/admin controlled.
- Admins can create, update, and delete non-mandatory policies.

## Local Development

### Environment

Root `.env` currently expects:

```env
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/diwan_stays
SESSION_SECRET=diwan-stays-local-dev-secret
API_PORT=3001
PORT=5000
BASE_PATH=/
BOOKING_HOLD_MINUTES=15
ENABLE_DEMO_AUTH=false
PAYMENT_PROVIDER=generic_hmac
PAYMENT_WEBHOOK_SECRET=replace-with-provider-webhook-secret
PAYMENT_WEBHOOK_TOLERANCE_SECONDS=300
LOYALTY_PROGRAM_NAME_EN=Diwan Rewards
LOYALTY_PROGRAM_NAME_AR=مكافآت ديوان
LOYALTY_CREDIT_EXPIRY_MONTHS=12
```

For production, use a strong `SESSION_SECRET`, configure `ALLOWED_ORIGINS`, and keep `ENABLE_DEMO_AUTH=false` unless there is a deliberate non-production demo environment.

### Common Commands

```bash
pnpm run db:start
pnpm run db:push
pnpm run db:seed
pnpm run dev:api
pnpm run dev:web
pnpm run typecheck
pnpm run build
```

### Local URLs

- Web app: `http://localhost:5000`
- API: `http://127.0.0.1:3001`
- Health check: `http://127.0.0.1:3001/api/healthz`

## Recent Production-Readiness Improvements

- Added cross-platform pnpm install guard.
- Added cross-platform root typecheck runner.
- Added `.env` loading for Drizzle, DB package, API, and scripts.
- Hardened Express app configuration:
  - stricter CORS
  - production `SESSION_SECRET` requirement
  - secure session cookies in production
  - security headers
  - centralized error handler
- Added reusable auth/role/ownership middleware.
- Restricted high-risk routes:
  - users
  - properties
  - rooms
  - bookings
  - payments
- Fixed owner property delete route.
- Fixed local embedded Postgres restart behavior.
- Fixed generated API client types to match the runtime response shape.
- Fixed Vite production build config.
- Added booking lifecycle helpers, temporary booking holds, overlap conflict checks, booking price snapshots, and availability indexes.
- Payment initiation now promotes only a valid live booking hold to `pending_payment` and rechecks availability first.
- Production payment redirect callbacks no longer confirm bookings without provider verification.
- Added `.env.example` for local/production setup guidance.
- Added `payment_webhook_events` for verified webhook event logging and idempotency.
- Added HMAC webhook verification with timestamp tolerance support.
- Replaced the payment webhook stub with verified, idempotent processing.
- Added loyalty/rewards schema tables for tiers, profiles, reward transactions, referrals, and audit logs.
- Added customer rewards endpoints and admin loyalty management endpoints.
- Added idempotent reward earning from successful mock payments, development callbacks, and verified payment webhooks.
- Added loyalty tier seeding and configurable loyalty program names.
- Updated Drizzle config to filter app-managed tables and avoid destructive prompts against the external Express session table.

## Current Booking Lifecycle

Supported booking statuses:

```text
draft
held
pending_payment
confirmed
checked_in
completed
cancelled
expired
payment_failed
refunded
partially_refunded
```

Important transitions:

- `draft` -> `held`
- `held` -> `pending_payment`
- `held` -> `expired`
- `pending_payment` -> `confirmed`
- `pending_payment` -> `payment_failed`
- `confirmed` -> `checked_in`
- `confirmed` -> `completed`
- `confirmed` -> `cancelled`
- `confirmed` -> `refunded`

Current double-booking protection is implemented through transactional availability checks plus database indexes. PostgreSQL range/exclusion constraints are still recommended as a future hardening step.

## Verification Status

The following checks pass:

```bash
pnpm run typecheck
pnpm run build
pnpm run db:push
pnpm run db:seed
```

Manual local verification:

- API health endpoint returns `{"status":"ok"}`.
- Web app serves successfully on `http://localhost:5000`.

## Known Production Gaps

- Real payment gateway integration is not complete.
- Real payment provider checkout-session creation is not complete.
- Webhook verification is generic HMAC-based; provider-specific adapters for Thawani/Tap/MyFatoorah/PayTabs still need to be added.
- There are no automated API integration tests yet.
- PostgreSQL exclusion constraints for date ranges are not implemented yet; current double-booking protection is application-level transactional checking plus indexes.
- There is no dedicated E2E test suite for booking/payment flows.
- Frontend bundle has a large chunk warning and should be code-split by route.
- Some generated build artifacts and Android build outputs are checked into the workspace; a production repository should clean this up with proper `.gitignore` rules.
- The OpenAPI spec should be regenerated/reviewed after route hardening so generated clients remain accurate.
- Loyalty frontend screens are not implemented yet.
- Loyalty credit redemption is not yet applied to booking/payment totals.
- Reward activation, expiry jobs, tier recalculation jobs, referral completion, vouchers, and campaigns still need full workflow implementation.
- Monetary fields still use `real` OMR amounts to match the existing app; a later finance hardening pass should migrate all money to integer baisa.

## Recommended Next Steps

1. Add API integration tests for auth, property ownership, booking access, and payment access.
2. Implement real payment gateway verification and signed webhooks.
3. Build customer and admin loyalty UI screens.
4. Implement real reward redemption in booking checkout.
5. Add route-level frontend code splitting.
6. Review OpenAPI spec and regenerate clients from source of truth.
7. Add production deployment documentation for database, secrets, CORS, HTTPS, and process management.
8. Clean generated artifacts from source control once the project is placed under Git.
