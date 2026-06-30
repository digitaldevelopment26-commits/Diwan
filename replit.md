# Diwan Stays

Premium hotel/chalet booking web app for Oman — bilingual (AR/EN), RTL-aware, IP-based currency, full role-based auth system.

## Run & Operate

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/scripts run seed` — re-seed the database with demo users/properties/bookings

Required env vars: `DATABASE_URL`, `SESSION_SECRET`

## Stack

- **Monorepo**: pnpm workspaces, Node.js 24, TypeScript 5.9
- **Frontend**: React + Vite (`artifacts/booking-app`), wouter routing, @tanstack/react-query, shadcn/ui
- **Backend**: Express 5 (`artifacts/api-server`), Drizzle ORM + PostgreSQL, express-session (MemoryStore)
- **Auth**: Session-based (bcryptjs password hashing, SESSION_SECRET env var)
- **Validation**: Zod (`zod/v4`), drizzle-zod
- **API codegen**: Orval (OpenAPI → React Query hooks + Zod schemas)
- **Build**: esbuild (CJS bundle for server)

## Where Things Live

- `artifacts/booking-app/src/pages/` — Home, Properties, PropertyDetail, Bookings, BookingDetail
- `artifacts/booking-app/src/pages/auth/` — LoginPage, RegisterPage
- `artifacts/booking-app/src/pages/customer/` — CustomerDashboard
- `artifacts/booking-app/src/pages/owner/` — OwnerDashboard, MyProperties, AddEditProperty, RoomManagement, OwnerBookings, IncomeSummary
- `artifacts/booking-app/src/pages/admin/` — AdminDashboard, ManageUsers, ManageProperties, ManageBookings, AdminReports
- `artifacts/booking-app/src/contexts/` — LanguageContext, CurrencyContext, AuthContext
- `artifacts/booking-app/src/components/ProtectedRoute.tsx` — role-based route guard
- `artifacts/booking-app/src/i18n/translations.ts` — all EN/AR translation keys
- `artifacts/api-server/src/routes/` — auth.ts, admin.ts, properties.ts, bookings.ts, rooms.ts
- `lib/db/src/schema.ts` — DB schema (source of truth)
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for codegen)
- `scripts/src/seed.ts` — demo data seed script

## Architecture Decisions

- Contract-first API: OpenAPI spec → Orval codegen → typed hooks used by frontend
- Session auth stored server-side (express-session MemoryStore); `userId`, `role`, `userName` on session
- Role routing: `customer` → `/dashboard`, `hotel_owner` → `/owner/dashboard`, `super_admin` → `/admin/dashboard`
- All page headings use `'Playfair Display', Georgia, serif`; body uses Inter (via Tailwind sans)
- Currency formatting is language-aware: Arabic numeral locale + Gulf symbol placement (after number)

## Product

- Browse and book chalets, villas, hotels, apartments across Oman
- Bilingual AR/EN with full RTL layout switching
- IP-based currency (OMR 3dp, SAR 2dp, others 2dp with $ symbol)
- **Role-based system**: Customer (browse/book), Hotel Owner (manage properties/rooms/bookings), Super Admin (platform oversight)
- Admin dashboard: platform stats, manage all users/properties/bookings
- **Home Page Settings** (`/admin/home-settings`): Super Admin can edit all home page content — hero tagline/title/subtitle (bilingual EN/AR), search bar placeholder, featured section heading, hero background image, logo image. Settings stored in `site_settings` DB table; live preview panel updates as you type. Home.tsx reads all text from DB with translation fallbacks via `gs(key, fallback)` helper. Custom logo shows in Navbar when set.

## Demo Credentials (seed data)

Auth is now **phone + WhatsApp OTP**. In dev mode, the OTP is shown on screen (golden box) and logged to the API console — no Twilio setup needed.

| Role | Phone | Name |
|------|-------|------|
| Super Admin | +96890000001 | Diwan Admin |
| Owner 1 | +96891111111 | Mohammed Al Balushi |
| Owner 2 | +96892222222 | Fatima Al Rashdi |
| Customer 1 | +96893333333 | Ahmed Al Siyabi |
| Customer 2 | +96894444444 | Layla Al Harthi |

## Design Palette

| Token | Hex |
|-------|-----|
| Deep Oman green (primary) | `#0B3D35` |
| Dark emerald | `#062E28` |
| Heritage gold | `#C89B3C` |
| Sand beige | `#F4E7D0` |
| Warm cream | `#FFF8EE` |
| Soft brown | `#7A5A35` |
| Charcoal text | `#1F2A27` |

## Gotchas

- Do NOT run `pnpm dev` at workspace root — use `restart_workflow` instead
- After editing `openapi.yaml` always run codegen before touching frontend query hooks
- `#0B3D35` / `#062E28` / `#C89B3C` are the canonical brand colors — never reintroduce old variants
- `tr(key, lang)` is the raw translation helper; `useLang()` provides `t(key)` bound to current lang
- Session store is in-memory — sessions reset on API server restart (use a DB-backed store for production)
- OTP auth: `POST /auth/send-otp` (phone+name+role+channel?) → `POST /auth/verify-otp` (phone+otp). In dev, response includes `devOtp` field and OTP is shown on screen.
- Twilio Verify env vars: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE_SID`. Without them, OTPs are generated locally and shown on screen (dev only).
- OTP channels: `channel: "whatsapp"` (default) | `"sms"` (fallback). Resend timer = 60 s; SMS fallback button appears after timer expires.
- Demo mode: phone `+96890000000` + OTP `123456` — hardcoded bypass, no Twilio call, auto-creates "Demo User" on first use.
- `lib/db/src/schema/otp_sessions.ts` — temporary OTP store (5-min expiry, cleaned up on verify; `otpCode` is null in Twilio mode)
