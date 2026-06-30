# Owner Portal Pro Upgrade Prompt

## Context

We are building a booking and stays marketplace currently called **Diwan Stays**. The owner side currently works as a basic portal for property owners, but it needs to become a professional partner dashboard similar in quality and usefulness to Booking.com Extranet, Airbnb Host tools, and Expedia Partner Central.

The app may be renamed later, so do not hardcode the brand name in owner portal copy, navigation, database values, or notification templates. Use app settings and localization keys.

Current owner portal capabilities include:

- Owner dashboard.
- My properties page.
- Bookings page.
- Revenue summary.
- Arabic and English support.
- Dark luxury Diwan visual theme.
- Owner can add and manage properties.
- Owner can approve or reject bookings.

The goal is to upgrade this into a richer, more operational, more data-driven portal for owners managing chalets, villas, farms, camps, apartments, boutique hotels, and premium stays across Oman.

## Main Objective

Create a pro-level owner portal that helps owners:

1. Understand business performance.
2. Manage bookings faster.
3. Manage availability and pricing.
4. Track earnings, deductions, refunds, and payouts.
5. Improve property listing quality.
6. Communicate with guests.
7. Manage operational tasks such as cleaning, check-in, maintenance, and owner notes.
8. Increase bookings through insights, promotions, and listing recommendations.

Do not break existing owner functionality. Preserve the current premium theme direction, but make the interface denser, clearer, and more business-focused.

## Product Principles

- Owners should see what needs attention immediately.
- Important operational work should be possible in one or two clicks.
- Financial numbers must be clear, auditable, and not misleading.
- Owner tools must respect permissions: owners can only access their own properties and bookings.
- Arabic and English must both feel native, including RTL layout.
- Empty states should be useful, not blank.
- Placeholder modules are acceptable for future features, but they must look intentional and be wired into the route/navigation architecture.

## Required Navigation

Update owner portal navigation to support:

1. Dashboard
2. Calendar
3. Bookings
4. Properties
5. Messages
6. Pricing
7. Promotions
8. Reviews
9. Earnings
10. Tasks
11. Reports
12. Settings

For mobile, use simplified navigation:

1. Dashboard
2. Calendar
3. Bookings
4. Properties
5. More

The `More` page or menu should expose Messages, Pricing, Promotions, Reviews, Earnings, Tasks, Reports, and Settings.

## Dashboard Upgrade

The dashboard should become an owner command center.

### Top Summary

Add a compact premium header with:

- Owner name.
- Date range selector.
- Property selector.
- Quick action buttons.
- Business health summary.
- Alerts requiring attention.

Example English:

> Welcome, Mohammed. You have 2 bookings awaiting approval and 1 payout pending.

Example Arabic:

> مرحباً محمد، لديك حجزان بانتظار الموافقة ودفعة واحدة معلقة.

### Key Metrics

Show KPI cards for:

- Total revenue.
- Confirmed bookings.
- Pending bookings.
- Occupancy rate.
- Average nightly rate.
- Average booking value.
- Cancellation rate.
- Reviews average.
- Payouts pending.
- Listings needing attention.

Each metric should support:

- Current value.
- Previous period comparison.
- Trend direction.
- Loading state.
- Empty state.
- Tooltip explaining how it is calculated.

### Action Queue

Create an action queue for:

- Pending booking requests.
- Upcoming check-ins.
- Upcoming check-outs.
- Payment issues.
- Unread guest messages.
- Low availability warnings.
- Listings missing photos.
- Properties pending admin approval.
- Reviews needing response.
- Tasks due today.

Action cards should include direct buttons such as:

- Approve
- Decline
- Message guest
- View booking
- Update calendar
- Add photos
- Reply to review

### Performance Insights

Add insight cards such as:

- Your chalet has high views but low conversion.
- Add more photos to improve listing quality.
- Weekend nights are selling faster than weekdays.
- Your response time is slower than similar owners.
- Properties with flexible cancellation receive more bookings.
- A seasonal offer may help fill low-demand dates.

Insights can initially be rule-based and later replaced with analytics.

## Calendar Module

Create a professional owner calendar for availability and operations.

Calendar views:

- Month view.
- Week view.
- List view.
- Per-property filter.
- Multi-property overview.

Calendar should show:

- Booked dates.
- Available dates.
- Blocked dates.
- Pending bookings.
- Maintenance blocks.
- Check-in and check-out days.
- Price per night.
- Minimum stay if configured.

Owner actions:

- Block dates.
- Unblock dates.
- Edit nightly price.
- Set weekend price.
- Set seasonal price.
- Add maintenance note.
- View booking from calendar.
- Export calendar later if needed.

If full availability backend does not exist yet, create the UI and route structure with clear integration points.

## Bookings Module

Upgrade owner bookings into an operational booking manager.

### Views

Support tabs:

- All
- Pending
- Confirmed
- Upcoming
- Currently staying
- Completed
- Cancelled
- Payment issues

### Booking Row/Card Data

Each booking should show:

- Guest name.
- Property name.
- Booking ID.
- Check-in and check-out dates.
- Number of nights.
- Guest count.
- Booking status.
- Payment status.
- Total booking amount.
- Owner payout estimate.
- Special requests.
- Created date.
- Countdown to check-in.

### Actions

Owner should be able to:

- Approve booking.
- Decline booking with reason.
- Message guest.
- View booking detail.
- Mark guest checked in.
- Mark guest checked out.
- Add owner note.
- Report issue.
- Request admin support.

Actions must respect booking status and payment status. Do not allow invalid transitions.

## Booking Detail Page

Create a detailed booking view with:

- Guest details.
- Stay details.
- Timeline.
- Payment summary.
- Owner payout summary.
- Policies applied.
- Special requests.
- Internal owner notes.
- Message thread entry point.
- Status controls.
- Audit history.

Timeline examples:

- Booking created.
- Payment initiated.
- Payment completed.
- Owner approved.
- Guest checked in.
- Guest checked out.
- Payout scheduled.
- Payout completed.
- Cancelled/refunded if applicable.

## Properties Module

Upgrade property management into a listing quality and operations center.

Property list should show:

- Main image.
- Status: approved, pending, inactive.
- Featured/rewards/promotion badges where applicable.
- Occupancy summary.
- Upcoming bookings.
- Average rating.
- Listing quality score.
- Missing required information.
- Quick edit button.

Property detail owner tools:

- Basic info.
- Photos.
- Amenities.
- Rooms if applicable.
- Policies.
- Pricing.
- Availability.
- Promotions.
- Reviews.
- Tasks.
- Performance.

## Listing Quality Score

Add a quality score for each property.

Recommended scoring:

- Photos: 25%
- Description completeness: 15%
- Amenities: 15%
- Policies: 10%
- Pricing completeness: 10%
- Availability updated: 10%
- Location details: 10%
- Reviews/response quality: 5%

Show actionable recommendations:

- Add at least 8 high-quality photos.
- Add Arabic description.
- Add cancellation policy.
- Add exact location or map pin.
- Update availability for the next 90 days.
- Add house rules.

## Messages Module

Create a guest communication area.

Features:

- Inbox list.
- Conversation view.
- Booking-linked messages.
- Property-linked messages.
- Unread counts.
- Quick replies.
- Internal owner notes not visible to guest.
- Admin escalation.

Quick reply examples:

- Check-in instructions.
- Location details.
- WiFi information.
- House rules.
- Late check-in response.
- Thank-you message after checkout.

If real messaging backend is not ready, create polished placeholders and route structure.

## Pricing Module

Create owner pricing tools.

Support:

- Base nightly price.
- Weekend pricing.
- Seasonal pricing.
- Holiday pricing.
- Minimum stay.
- Long-stay discount.
- Last-minute discount.
- Early-bird discount.
- Per-property pricing rules.

Pricing dashboard should show:

- Current base price.
- Average market-like benchmark placeholder.
- Revenue impact estimate placeholder.
- Dates with missing pricing.
- Suggested pricing actions.

Server-side validation must ensure prices are positive and owner can update only owned properties.

## Promotions Module

Create owner promotions tools.

Promotion types:

- Percentage discount.
- Fixed discount.
- Weekend offer.
- Weekday fill offer.
- Last-minute deal.
- Early-bird deal.
- Loyalty member deal if loyalty feature is enabled.

Promotion rules:

- Start and end date.
- Eligible property.
- Minimum nights.
- Max redemptions if applicable.
- Stackable or not stackable.
- Owner-funded or platform-funded label.

Owner should see estimated financial impact before enabling.

## Reviews Module

Create an owner reviews center.

Show:

- Average rating.
- Rating distribution.
- Recent reviews.
- Reviews needing response.
- Review response status.
- Property filter.

Owner actions:

- Reply to review.
- Report inappropriate review.
- View booking connected to review.
- See improvement suggestions based on review categories.

Review replies must be moderated or reportable if needed.

## Earnings Module

Create a clear earnings and payouts center.

Show:

- Gross booking value.
- Platform commission.
- Discounts funded by owner.
- Refunds.
- Adjustments.
- Net owner earnings.
- Pending payouts.
- Completed payouts.
- Failed payouts.
- Payout method.

Support filters:

- Date range.
- Property.
- Booking status.
- Payout status.

Each payout should show:

- Payout ID.
- Period covered.
- Amount.
- Status.
- Expected arrival date.
- Related bookings.
- Deductions.
- Admin notes if visible.

Financial calculations must come from server data, not client-only calculations.

## Tasks Module

Create an operations task board.

Task types:

- Cleaning.
- Maintenance.
- Guest check-in.
- Guest check-out.
- Restocking.
- Photo update.
- Listing update.
- Admin request.

Task fields:

- Title.
- Property.
- Booking if related.
- Due date.
- Priority.
- Status.
- Assigned person text field for now.
- Notes.

Statuses:

- To do.
- In progress.
- Done.
- Cancelled.

Owners should be able to create, update, and complete tasks.

## Reports Module

Create reporting views for owners.

Reports:

- Revenue by month.
- Bookings by property.
- Occupancy trend.
- Average nightly rate.
- Cancellation trend.
- Guest origin if available.
- Top-performing properties.
- Low-performing properties.
- Review score trend.
- Promotion performance.

Include export placeholders for CSV/PDF if not implemented yet.

## Settings Module

Owner settings should include:

- Profile info.
- Business/contact information.
- Notification preferences.
- Payout method placeholder or integration.
- Team members placeholder.
- Language preference.
- Property defaults.
- Cancellation/policy defaults.
- Security/session info.

Sensitive settings should require confirmation and server-side permission checks.

## Admin Integration

Admin should be able to view or manage:

- Owner status.
- Owner properties.
- Owner bookings.
- Owner payout summaries.
- Owner support issues.
- Owner listing quality.
- Owner fraud or abuse flags if applicable.

Admin changes affecting owners must be auditable.

## API Requirements

Add or extend APIs for:

- Owner dashboard summary.
- Owner action queue.
- Owner calendar.
- Owner booking list.
- Owner booking detail.
- Owner booking status actions.
- Owner property performance.
- Owner listing quality.
- Owner earnings summary.
- Owner payout list.
- Owner messages.
- Owner tasks.
- Owner reports.
- Owner settings.

All owner APIs must enforce:

- Auth required.
- Owner role required, unless super admin.
- Ownership checks on property and booking IDs.
- Server-side validation.
- Audit logging for sensitive actions.

## Data Model Requirements

Add tables or fields as needed for:

- Availability blocks.
- Pricing rules.
- Owner tasks.
- Owner notes.
- Message threads.
- Message entries.
- Payout records.
- Payout booking links.
- Listing quality snapshots.
- Owner notification preferences.
- Owner audit logs.

Prefer additive schema changes and avoid breaking existing data.

## UI Requirements

The owner portal should feel like a professional operational dashboard:

- Dense but readable layouts.
- Clear tables with filters.
- Useful empty states.
- Skeleton loading states.
- Error states with retry actions.
- Status badges.
- Tooltips for financial and metric definitions.
- Responsive mobile views.
- RTL-safe Arabic layout.
- Consistent dark luxury theme.
- Avoid marketing-style hero pages inside the portal.

Use cards for repeated dashboard metrics and list items, but keep page structure practical and work-focused.

## Localization

All owner portal text must support English and Arabic.

Required:

- Translation keys for all navigation labels.
- Translation keys for statuses.
- Translation keys for actions.
- Translation keys for empty states.
- Translation keys for metric labels and tooltips.
- Arabic RTL support.
- OMR currency formatting.
- Locale-aware date formatting.

Avoid hardcoded Arabic or English strings inside components.

## Notifications

Owner notifications should support:

- New booking request.
- Booking approved.
- Booking cancelled.
- Payment completed.
- Payment failed.
- Upcoming check-in.
- Upcoming check-out.
- Guest message.
- Review received.
- Payout scheduled.
- Payout completed.
- Listing needs attention.
- Admin message.

Support in-app notifications first. Email/WhatsApp/SMS can be integrated later if not already available.

## Security And Permissions

Required:

- Owners can only access their own properties.
- Owners can only access bookings tied to their properties.
- Owners cannot see customer private data beyond what is needed for booking operations.
- Owners cannot alter payout calculations directly.
- Owners cannot set featured status unless admin policy allows it.
- Owners cannot approve invalid payment states.
- Admin-only actions must remain admin-only.

Every sensitive owner action should record:

- Actor user ID.
- Target entity.
- Previous value.
- New value.
- Timestamp.
- IP/user agent if available.

## Testing Requirements

Add tests for:

- Owner route access.
- Ownership checks.
- Booking status transitions.
- Calendar availability rules.
- Pricing validation.
- Property listing quality calculation.
- Earnings summary calculation.
- Payout visibility.
- Task CRUD.
- Message permissions.
- Localization fallback.
- Mobile navigation rendering if frontend test setup exists.

## Acceptance Criteria

The upgrade is complete when:

1. Owner navigation includes Dashboard, Calendar, Bookings, Properties, Messages, Pricing, Promotions, Reviews, Earnings, Tasks, Reports, and Settings.
2. Dashboard shows KPIs, action queue, performance insights, and quick actions.
3. Featured owner workflows are available from clear routes even if some are placeholder-backed.
4. Bookings are easier to filter, inspect, approve, decline, and manage.
5. Properties show listing quality and actionable improvement recommendations.
6. Calendar, pricing, promotions, reviews, earnings, and tasks have usable owner-facing pages.
7. Owner APIs enforce ownership and role permissions.
8. Financial and payout information is clear and server-backed.
9. Arabic and English are supported without hardcoded labels.
10. The portal remains responsive and usable on mobile.
11. Existing owner functionality continues to work.

## Suggested Implementation Order

1. Audit existing owner routes, components, API endpoints, and data models.
2. Add owner portal layout/navigation shell.
3. Upgrade dashboard with existing data and safe placeholders.
4. Upgrade bookings list and booking detail.
5. Add calendar route and availability model if missing.
6. Upgrade properties and listing quality scoring.
7. Add earnings and payout views.
8. Add tasks module.
9. Add messages, pricing, promotions, reviews, reports, and settings routes.
10. Add localization keys.
11. Add permission checks and tests.
12. Polish mobile navigation and empty states.

## Notes For Implementation

- Keep changes modular.
- Prefer existing UI components and design tokens.
- Avoid rewriting unrelated customer/admin flows.
- Use realistic placeholder data only where backend is not ready.
- Make placeholders obvious in code and easy to replace.
- Do not calculate sensitive financial values only on the client.
- Use server-derived summaries for owner revenue, payouts, and booking counts.
- Preserve existing routes where possible and redirect old routes if route names change.
