# Diwan Stays / Booking App — Full Improvement & Production Enhancement Prompt

## Role

You are a senior full-stack engineer, senior product designer, booking-platform architect, QA lead, and security reviewer.

You are working on the **Diwan Stays** booking marketplace app.

The app is a booking marketplace for hotels, chalets, villas, apartments, farms, and similar stays. It is similar in concept to Airbnb and Booking.com.

The project is a pnpm monorepo with:

```text
artifacts/booking-app        React + Vite frontend, Capacitor mobile shell
artifacts/api-server         Express API backend
lib/db                       Drizzle ORM schema and database connection
lib/api-spec                 OpenAPI spec and Orval config
lib/api-client-react         Generated React Query API client
lib/api-zod                  Generated Zod validation models
scripts                      Local database and seed scripts
```

Current technology stack:

```text
Frontend: React, Vite, TypeScript, Tailwind CSS, Radix UI, React Query, Wouter, Leaflet
Mobile: Capacitor Android/iOS
Backend: Express 5, TypeScript, Pino, Express sessions
Database: PostgreSQL + Drizzle ORM
Local DB: embedded-postgres
Package manager: pnpm workspace
API generation: OpenAPI + Orval
```

Current user roles:

```text
Customer
Owner
Super Admin
```

Current major features:

```text
Phone OTP auth
Property browsing
Search/filter by city, type, price, guests, featured status
Property details
Amenities
Images
Location
Reviews
Policies
Booking creation
Mock/test checkout flow
Customer booking list/details
Customer cancellation route
Owner property management
Owner room inventory management
Owner policy overrides
Owner booking management
Owner dashboard and income summary
Admin dashboard
Admin user management
Admin property approval/inactivation
Admin booking management
Admin reports
Admin homepage/site settings
Admin payment settings
Admin platform policies
```

Known current gaps:

```text
Real payment gateway integration is incomplete
Payment webhook signature verification is a stub
No automated API integration tests
No dedicated E2E booking/payment tests
Frontend bundle has large chunk warning
OpenAPI spec needs review/regeneration after route hardening
Some generated build artifacts and Android build outputs are checked into workspace
Production deployment documentation is incomplete
```

---

# Main Objective

Upgrade this app from an early MVP/prototype into a **production-ready, secure, polished, scalable booking platform** suitable for public launch in Oman/GCC.

The goal is to improve:

```text
Booking correctness
Payment reliability
Customer user experience
Owner experience
Admin operations
Security
Testing
Performance
Mobile readiness
Arabic/English support
Trust and verification
Production deployment
```

Do not remove existing working functionality.

Do not break current routes, data models, or generated clients unless migration and compatibility are handled properly.

---

# Critical Rules Before Changing Code

Before implementing anything:

1. Inspect the full repository structure.
2. Understand current routes, schemas, API clients, frontend screens, and database models.
3. Identify existing naming conventions.
4. Identify current auth/session middleware.
5. Identify current booking/payment/property/room/policy workflows.
6. Identify current OpenAPI generation flow.
7. Run existing checks first:

```bash
pnpm install
pnpm run typecheck
pnpm run build
pnpm run db:push
pnpm run db:seed
```

If any command fails before changes, document the existing failure first.

After every major change, run:

```bash
pnpm run typecheck
pnpm run build
```

If tests are added, also run:

```bash
pnpm test
```

Do not silently ignore failing checks.

---

# Implementation Strategy

Implement improvements in phases.

Do not attempt to rewrite the whole app in one unsafe step.

Use small, safe, reviewable changes.

Recommended phase order:

```text
Phase 1: Booking correctness and payment production readiness
Phase 2: Security and access-control hardening
Phase 3: Customer UX improvements
Phase 4: Owner dashboard and calendar improvements
Phase 5: Admin workflow and audit improvements
Phase 6: Notifications, messaging, reviews, and trust tools
Phase 7: Mobile, performance, and production deployment improvements
Phase 8: Tests, documentation, cleanup, and release readiness
```

---

# Phase 1 — Booking Correctness

## Goal

Make the booking engine safe, reliable, and impossible to double-book.

## Required Improvements

### 1. Booking Lifecycle

Implement or normalize booking statuses:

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

Use clear transition rules.

Example:

```text
draft → held → pending_payment → confirmed → completed
held → expired
pending_payment → payment_failed
confirmed → cancelled
confirmed → refunded
```

Create a centralized booking status transition helper so routes do not directly set random statuses.

### 2. Temporary Booking Hold

When a customer starts checkout:

1. Validate property/room availability.
2. Create a temporary hold.
3. Hold should expire automatically after a configurable period, for example 10–15 minutes.
4. If payment is not completed before expiry, release availability.
5. Expired holds should not block future bookings.

Add environment/config value:

```env
BOOKING_HOLD_MINUTES=15
```

### 3. Availability Conflict Prevention

Ensure the app prevents overlapping bookings.

Availability must consider only blocking statuses, for example:

```text
held
pending_payment
confirmed
checked_in
```

Non-blocking statuses:

```text
cancelled
expired
payment_failed
refunded
```

Implement server-side conflict checks for:

```text
property_id
room_id if room-based booking exists
check_in
check_out
status
```

Also add database indexes for availability query performance.

Recommended indexes:

```sql
bookings(property_id, check_in, check_out, status)
bookings(room_id, check_in, check_out, status)
bookings(user_id, created_at)
bookings(status, created_at)
```

If PostgreSQL range/exclusion constraints fit the current schema, add them carefully. If they require a risky migration, implement safe transactional conflict checks first and document future DB-level exclusion constraints.

### 4. Transaction Safety

Booking creation must happen inside a database transaction.

During booking creation:

1. Re-check availability inside transaction.
2. Create booking hold.
3. Create payment intent or payment initiation record.
4. Return payment/checkout payload.

Avoid race conditions.

### 5. Booking Price Snapshot

Booking must store a price snapshot at the time of booking.

Add or verify fields for:

```text
night_price
number_of_nights
cleaning_fee
service_fee
tax_amount
discount_amount
extra_guest_fee
total_amount
currency
pricing_breakdown_json
```

Never depend only on current property price after booking is created.

### 6. Booking Rules

Add support for:

```text
minimum stay
maximum stay
check-in time
check-out time
maximum guests
extra guest fee
owner blocked dates
maintenance blocked dates
seasonal pricing
weekend pricing
instant booking enabled/disabled
admin override
```

If the schema is not ready for all of these, create the minimum safe structure and document the future migration.

---

# Phase 2 — Payment Production Readiness

## Goal

Replace mock payment assumptions with a production-safe payment architecture.

## Required Improvements

### 1. Provider-Independent Payment Layer

Create a clean payment provider abstraction.

Example:

```ts
interface PaymentProvider {
  createPaymentIntent(input: CreatePaymentIntentInput): Promise<CreatePaymentIntentResult>;
  verifyWebhook(input: VerifyWebhookInput): Promise<VerifiedWebhookEvent>;
  getPaymentStatus(paymentId: string): Promise<PaymentStatusResult>;
  refundPayment(input: RefundPaymentInput): Promise<RefundPaymentResult>;
}
```

Do not hard-code one payment provider deeply into booking logic.

Prepare the app for providers such as:

```text
Thawani
Tap Payments
Stripe
MyFatoorah
PayTabs
```

### 2. Payment Status Lifecycle

Normalize payment statuses:

```text
pending
requires_action
authorized
paid
failed
cancelled
refunded
partially_refunded
disputed
```

### 3. Webhook Verification

Webhook verification must not be a stub.

Implement:

1. Signature verification.
2. Timestamp tolerance.
3. Idempotency protection.
4. Event logging.
5. Rejection of invalid signatures.
6. Safe retry behavior.

Create a `payment_webhook_events` table if not already present:

```text
id
provider
event_id
event_type
raw_payload
signature
verified
processed
processing_error
created_at
processed_at
```

### 4. Payment Idempotency

Prevent duplicate webhook processing.

Use:

```text
provider + event_id unique constraint
```

### 5. Booking Confirmation Rule

A booking must become `confirmed` only when payment is verified by trusted provider webhook or trusted provider status check.

Never confirm booking based only on frontend success redirect.

### 6. Refund Handling

Add admin refund flow:

```text
full refund
partial refund
refund reason
refund status
refund provider reference
audit log
```

Refunds should update both payment and booking status correctly.

### 7. Disable Mock Payment in Production

Ensure mock payment simulation is disabled in production unless explicitly enabled in a safe development-only config.

---

# Phase 3 — Security and Access Control

## Goal

Make auth, roles, and sensitive operations secure.

## Required Improvements

### 1. OTP Security

Add or verify:

```text
OTP expiry, for example 5 minutes
Max OTP attempts
Resend cooldown
Rate limit by phone number
Rate limit by IP
No demo OTP in production unless explicitly enabled
Audit suspicious OTP attempts
```

Recommended env values:

```env
OTP_EXPIRY_MINUTES=5
OTP_MAX_ATTEMPTS=5
OTP_RESEND_COOLDOWN_SECONDS=60
```

### 2. Session Security

Verify:

```text
secure cookies in production
httpOnly cookies
sameSite config
strong SESSION_SECRET required in production
session storage in PostgreSQL
session expiry
logout destroys session
```

### 3. Role and Ownership Middleware

Review all routes and ensure:

```text
Customer can access only own bookings
Owner can access only owned properties/bookings
Admin can access all
Payment mutations are restricted
Room mutations require property ownership or admin
Policy overrides require owner/admin
Admin routes require admin
```

### 4. Sensitive Action Audit Log

Create or enhance audit logging for:

```text
admin login
property approval/rejection
booking cancellation
payment status update
refund
owner payout
user suspension
property suspension
policy change
homepage setting change
payment setting change
```

Audit fields:

```text
id
actor_user_id
actor_role
action
entity_type
entity_id
before_json
after_json
ip_address
user_agent
created_at
```

### 5. Input Validation

Ensure all incoming request bodies, params, and query strings are validated using Zod or equivalent.

Validation should match OpenAPI and generated clients.

### 6. File Upload Security

For property images and owner verification documents:

```text
validate file type
validate file size
sanitize filenames
do not trust extension only
store outside source repo
generate unique names
restrict direct private document access
```

---

# Phase 4 — Customer UX Improvements

## Goal

Make the customer-facing app feel like a real booking platform.

## Required Improvements

### 1. Homepage

Improve homepage with:

```text
Large search hero
Destination field
Check-in date
Check-out date
Guest count
Property type
Featured stays
Popular destinations
Weekend escapes
Family stays
Sea-view villas
Farm stays
Last-minute availability
Trust badges
```

Suggested Oman/GCC categories:

```text
Muscat stays
Jabal Akhdar escapes
Salalah seasonal stays
Barka farms
Seeb family villas
Nizwa heritage stays
Beach chalets
Private pool villas
```

### 2. Search and Filters

Current filters are basic. Add:

```text
date availability
city
property type
price range
guest count
bedrooms
bathrooms
private pool
beachfront
mountain view
BBQ area
family only
couples allowed
pets allowed
instant booking
free cancellation
rating
distance
amenities
```

Add sorting:

```text
Recommended
Lowest price
Highest rating
Most reviewed
Newest
Closest to me
Best for families
```

### 3. Property Card

Property cards should show:

```text
main image
property name
city/location
rating
review count
price per night
total price for selected dates if dates selected
guest capacity
bedrooms
key amenities
favorite button
verified badge if verified
```

### 4. Property Details Page

Improve property details with:

```text
full image gallery
image categories
sticky booking card
live price calculation
availability calendar
amenities grouped by category
map
nearby places
house rules
cancellation policy
check-in/check-out info
reviews
owner verification badge
report listing button
share button
favorite button
similar properties
```

Image gallery categories:

```text
Exterior
Bedrooms
Bathrooms
Pool
Kitchen
Living room / Majlis
View
Outdoor area
```

### 5. Booking Flow

Create a clear flow:

```text
Search → Property → Select dates → Guest details → Review price → Pay → Confirmation
```

The confirmation page must show:

```text
booking number
property name
check-in/check-out
guest count
amount paid
payment status
location/map
check-in instructions
owner/contact rules
download receipt
add to calendar
cancel button if allowed
```

### 6. Pricing Display

Always show clear pricing:

```text
night price
number of nights
cleaning fee
service fee
discount
tax/VAT if applicable
total price
currency OMR
```

Do not hide fees until the last step.

### 7. Favorites / Wishlist

Add customer wishlist:

```text
save property
remove saved property
saved list page
saved count
sync with authenticated user
optimistic UI update
```

### 8. Recently Viewed

Add recently viewed properties for customer convenience.

---

# Phase 5 — Arabic / English and RTL

## Goal

Make Arabic and English first-class experiences.

## Required Improvements

1. Implement full i18n structure if not already done.
2. Add language switcher.
3. Store user language preference.
4. Support RTL layout for Arabic.
5. Translate all customer screens.
6. Translate all owner screens.
7. Translate all admin screens.
8. Translate validation messages.
9. Translate booking statuses.
10. Translate payment statuses.
11. Format dates correctly for Arabic and English.
12. Format OMR currency correctly.
13. Avoid mixed Arabic/English UI.

Arabic UX must not feel like an afterthought.

---

# Phase 6 — Owner Experience Improvements

## Goal

Make owners able to manage listings professionally without admin help.

## Required Improvements

### 1. Owner Onboarding Wizard

Replace or enhance long forms with guided steps:

```text
Step 1: Owner profile
Step 2: Property basic info
Step 3: Location
Step 4: Rooms/units
Step 5: Amenities
Step 6: Photos
Step 7: Pricing
Step 8: Availability
Step 9: Rules and policies
Step 10: Submit for approval
```

Show progress and validation per step.

### 2. Listing Quality Score

Add listing quality score:

```text
Photos: 25%
Description: 15%
Amenities: 15%
Pricing: 10%
Availability: 15%
Policies: 10%
Location accuracy: 10%
```

Show recommendations:

```text
Add at least 10 high-quality photos.
Add check-in instructions.
Add cancellation policy.
Add more amenities.
Set weekend pricing.
```

### 3. Owner Calendar

Owner must manage:

```text
all bookings on calendar
blocked dates
maintenance dates
seasonal prices
weekend prices
minimum nights
availability open/close
```

Calendar should visually distinguish:

```text
confirmed booking
pending payment
held
blocked by owner
maintenance
available
```

### 4. Owner Financial Dashboard

Add:

```text
total earnings
pending payout
completed payout
refunds
cancelled bookings
monthly revenue chart
occupancy rate
average nightly rate
best performing property
export to Excel/PDF
```

### 5. Owner Booking Management

Owner booking page should support:

```text
view booking details
approve booking if manual approval is enabled
cancel booking according to policy
message guest
see payment status
see guest details after confirmation
print booking summary
```

### 6. Owner Review Reply

Allow owner to reply to customer reviews.

---

# Phase 7 — Admin Improvements

## Goal

Make admin panel operationally strong and safe.

## Required Improvements

### 1. Property Approval Workflow

Use clear statuses:

```text
draft
submitted
under_review
changes_required
approved
rejected
inactive
suspended
```

Admin should be able to:

```text
approve
reject
request changes
suspend
reactivate
leave internal notes
leave owner-facing comments
```

### 2. Owner Verification Queue

Admin should verify:

```text
civil ID / commercial registration
phone number
bank account
property ownership proof
authorization document
business license if applicable
```

Owner verification statuses:

```text
unverified
pending
verified
rejected
suspended
```

### 3. Property Verification

Add property verification status:

```text
unverified
pending
verified
rejected
```

Verified properties can show a customer-facing badge.

### 4. Admin Trust and Safety

Add admin sections for:

```text
reported listings
reported users
suspicious bookings
duplicate users
fake reviews
manual user suspension
property suspension
booking disputes
refund disputes
```

### 5. Admin Analytics

Add dashboards for:

```text
gross booking value
net revenue
service fee revenue
number of bookings
cancelled bookings
conversion rate
most searched cities
most booked property types
top owners
low-performing listings
refund rate
payment failure rate
user growth
repeat customer rate
```

### 6. Commission and Fee Settings

Admin should configure:

```text
global commission percentage
property-specific commission
owner-specific commission
customer service fee
cleaning fee behavior
coupon codes
promotions
featured listing fees
```

### 7. Homepage Content Management

Admin should manage:

```text
hero title
hero subtitle
featured properties
popular destinations
homepage banners
seasonal campaign banners
```

---

# Phase 8 — Reviews, Messaging, Notifications, Trust

## Goal

Build trust and communication features.

## Required Improvements

### 1. Review System

Only allow reviews after completed bookings.

Review categories:

```text
cleanliness
accuracy
check-in
communication
location
value
```

Add:

```text
verified stay badge
owner reply
review report
admin moderation
average rating calculation
review count
```

### 2. Booking-Based Messaging

Add controlled messaging:

```text
customer-owner chat linked to booking
admin can inspect disputed conversations
attachments if safe
quick replies
automated check-in instructions
block external payment link abuse if possible
```

### 3. Notifications

Implement in-app notifications first.

Customer notifications:

```text
booking confirmed
payment successful
payment failed
booking cancelled
refund processed
check-in reminder
review reminder
owner message
```

Owner notifications:

```text
new booking
booking cancelled
payment confirmed
guest message
admin requested listing changes
payout processed
```

Admin notifications:

```text
new property submitted
owner verification pending
payment failed
refund requested
reported listing
reported user
```

Later support:

```text
email
push notifications
SMS/WhatsApp
```

---

# Phase 9 — Mobile App Improvements

## Goal

Make Capacitor mobile app feel native.

## Required Improvements

1. Mobile bottom navigation.
2. App splash screen.
3. App icon.
4. Native date picker where appropriate.
5. Native share sheet.
6. Push notifications.
7. Deep links.
8. Location permission handling.
9. Camera/gallery image upload for owners.
10. Mobile image compression.
11. Offline saved bookings view.
12. Crash reporting.
13. Mobile analytics.
14. Safe area handling.
15. Better touch targets.
16. Smooth loading/skeleton states.

Recommended customer tabs:

```text
Home
Search
Saved
Bookings
Profile
```

Recommended owner tabs:

```text
Dashboard
Calendar
Bookings
Listings
Inbox
```

---

# Phase 10 — Performance Improvements

## Goal

Make the app fast and scalable.

## Required Improvements

1. Route-level code splitting.
2. Lazy-load admin pages.
3. Lazy-load owner dashboard.
4. Lazy-load maps.
5. Lazy-load image gallery.
6. Optimize React Query cache.
7. Add pagination to large lists.
8. Add search result pagination or infinite load.
9. Add API compression.
10. Add CDN-ready static asset structure.
11. Add image thumbnails.
12. Add lazy image loading.
13. Optimize database queries.
14. Add indexes.
15. Add public property search caching where safe.
16. Avoid loading admin/customer/owner code together unnecessarily.

Fix current large frontend bundle warning.

---

# Phase 11 — File and Image Storage

## Goal

Prepare production-safe image/document handling.

## Required Improvements

1. Do not store production images inside source repo.
2. Use local storage abstraction in development.
3. Prepare object storage abstraction for production.
4. Generate thumbnails.
5. Compress images.
6. Validate file size.
7. Validate MIME type.
8. Generate unique filenames.
9. Store image metadata in DB.
10. Sort gallery images.
11. Mark cover image.
12. Allow owner to reorder images.
13. Restrict private verification documents.
14. Use signed URLs for private files if needed.

Possible storage abstraction:

```ts
interface StorageProvider {
  upload(input: UploadInput): Promise<UploadResult>;
  delete(key: string): Promise<void>;
  getPublicUrl(key: string): string;
  getSignedUrl?(key: string): Promise<string>;
}
```

---

# Phase 12 — OpenAPI and Generated Client

## Goal

Keep API contract accurate.

## Required Improvements

1. Review OpenAPI spec after route changes.
2. Ensure all new routes are documented.
3. Regenerate Orval clients.
4. Regenerate Zod models if needed.
5. Add consistent API error format.
6. Add API versioning if feasible:

```text
/api/v1
```

Standard error format:

```json
{
  "success": false,
  "error": {
    "code": "BOOKING_DATE_UNAVAILABLE",
    "message": "This property is not available for the selected dates."
  }
}
```

Success format should be consistent.

---

# Phase 13 — Testing

## Goal

Prevent regressions.

## Required API Tests

Add tests for:

```text
auth OTP flow
customer booking creation
booking date conflict
booking hold expiry
payment webhook success
payment webhook invalid signature
payment idempotency
customer cannot access other customer booking
owner cannot access other owner's property
owner cannot access unrelated booking
admin can access all bookings
property approval workflow
room ownership checks
policy override ownership checks
refund flow
review only after completed booking
```

## Required E2E Tests

Use Playwright or equivalent.

Test journeys:

```text
customer registration/login
property search
property details
booking checkout
payment success simulation in test mode
booking confirmation
owner views booking
admin approves property
admin views revenue
customer cancels booking if allowed
owner blocks calendar dates
```

## Required Unit Tests

Add unit tests for:

```text
date overlap logic
price calculation
booking status transitions
payment status transitions
policy cancellation logic
commission calculation
```

---

# Phase 14 — DevOps and Production Deployment

## Goal

Make deployment clean and repeatable.

## Required Improvements

1. Clean repository.
2. Remove generated build artifacts from source control.
3. Update `.gitignore`.
4. Add `.env.example`.
5. Document required env variables.
6. Separate local/staging/production settings.
7. Add production build script.
8. Add process manager guide.
9. Add HTTPS/reverse proxy guide.
10. Add database migration guide.
11. Add backup and restore guide.
12. Add health checks.
13. Add logging guide.
14. Add monitoring/error tracking.
15. Add rollback instructions.

Required production env examples:

```env
NODE_ENV=production
DATABASE_URL=
SESSION_SECRET=
ALLOWED_ORIGINS=
API_PORT=
BASE_PATH=
PAYMENT_PROVIDER=
PAYMENT_SECRET_KEY=
PAYMENT_WEBHOOK_SECRET=
BOOKING_HOLD_MINUTES=15
OTP_EXPIRY_MINUTES=5
OTP_MAX_ATTEMPTS=5
OTP_RESEND_COOLDOWN_SECONDS=60
```

---

# Phase 15 — UI/UX Design System

## Goal

Make the app visually polished and consistent.

## Required Improvements

1. Create consistent page layout.
2. Create reusable cards.
3. Create consistent buttons.
4. Create consistent forms.
5. Add loading skeletons.
6. Add empty states.
7. Add error states.
8. Add confirmation dialogs.
9. Add mobile-first layouts.
10. Add responsive property grid.
11. Improve admin layout.
12. Improve owner dashboard layout.
13. Improve customer booking flow layout.
14. Use consistent colors, spacing, shadows, and typography.

Important UX states:

```text
No properties found
No bookings yet
Payment failed
Booking expired
Property pending approval
Owner verification pending
No available dates
Network error
Session expired
```

---

# Phase 16 — Data Model Review

## Goal

Ensure data supports future booking platform needs.

Review and improve schema for:

```text
users
owners
properties
property_images
rooms
room_inventory
amenities
property_amenities
bookings
booking_guests
booking_price_breakdowns
payments
payment_events
refunds
reviews
review_replies
policies
property_policy_overrides
notifications
messages
audit_logs
blocked_dates
seasonal_prices
payouts
owner_verifications
property_verifications
favorites
recently_viewed
coupons
```

Do not create unnecessary tables if current schema already supports the feature cleanly.

Use safe migrations.

---

# Phase 17 — Business Logic Requirements

## Booking Rules

Implement or prepare support for:

```text
max guests
children/infants if applicable
extra guest fee
cleaning fee
security deposit if needed
minimum stay
maximum stay
check-in/check-out time
free cancellation window
partial refund window
non-refundable booking
owner approval required or instant booking
```

## Cancellation Rules

Create flexible cancellation policy engine.

Examples:

```text
Flexible: full refund until 24 hours before check-in
Moderate: full refund until 5 days before check-in
Strict: partial refund until 7 days before check-in
Non-refundable: no refund after payment
```

Booking cancellation should calculate refund amount automatically.

## Commission Rules

Support:

```text
platform commission from owner
customer service fee
fixed fee
percentage fee
property-specific override
promotion discount
coupon discount
```

---

# Phase 18 — Oman/GCC Product Localization

## Goal

Make the product feel made for Oman/GCC.

Add support for:

```text
OMR currency
Arabic and English
Oman cities/regions
local phone number validation
weekend behavior Friday/Saturday if needed
family/couples property rules
private pool filter
farm/chalet/villa categories
WhatsApp support link later
local payment gateway
owner civil ID/commercial registration verification
```

Suggested property types:

```text
Villa
Chalet
Farm
Apartment
Hotel room
Resort
Camp
Guest house
```

Suggested amenities:

```text
Private pool
BBQ area
Majlis
Outdoor seating
Beach access
Mountain view
Wi-Fi
Parking
Kitchen
Air conditioning
Children play area
Self check-in
```

---

# Phase 19 — Deliverables Required From You

When implementing, provide:

1. Summary of files changed.
2. Summary of database/schema changes.
3. Summary of new API routes.
4. Summary of frontend pages/components changed.
5. Summary of tests added.
6. Commands run and results.
7. Any remaining risks.
8. Any manual setup required.
9. Any environment variables added.
10. Any migrations required.

At the end, provide a checklist:

```text
[ ] Typecheck passed
[ ] Build passed
[ ] API tests passed
[ ] E2E tests passed
[ ] DB migration tested
[ ] Booking conflict tested
[ ] Payment webhook tested
[ ] Customer flow tested
[ ] Owner flow tested
[ ] Admin flow tested
[ ] Mobile layout checked
[ ] Arabic RTL checked
```

---

# Implementation Priority

If time is limited, implement in this strict priority:

```text
1. Booking conflict prevention
2. Booking lifecycle and temporary hold
3. Real payment webhook verification architecture
4. Payment idempotency
5. API tests for booking/payment/access control
6. Customer booking UX price clarity
7. Owner calendar basics
8. Admin property approval workflow
9. Audit logs
10. Arabic/RTL polish
11. Mobile navigation and performance
12. Repository cleanup and deployment docs
```

---

# Do Not Do

Do not:

```text
remove existing roles
remove existing booking functionality
remove existing owner functionality
remove existing admin functionality
break generated API client usage
hard-code payment provider deeply into booking routes
confirm bookings from frontend redirect alone
allow double bookings
allow owner to access other owner data
allow customer to access another customer booking
store production secrets in code
store uploaded production files inside source repo
leave mock payment enabled in production
ignore failing typecheck/build
make large unsafe rewrite without migration
```

---

# Final Expected Result

After completing this roadmap, the app should have:

```text
Reliable booking engine
Safe payment flow
No double booking
Production-ready payment webhook flow
Clear customer booking journey
Better owner tools
Better admin workflows
Trust and verification layer
Arabic/English support
Mobile-ready UX
Better performance
Cleaner repository
Automated tests
Production deployment documentation
```

The final product should feel like a serious booking marketplace for Oman/GCC, not only a prototype.
