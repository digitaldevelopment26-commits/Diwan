# Loyalty Rewards Feature Prompt

## Context

We are building a booking and stays application currently called **Diwan Stays**. The app name may change later, so the loyalty feature must not hardcode the current app name in database values, UI labels, translation keys, emails, notifications, or business rules.

Create a complete **Loyalty and Rewards Program** similar in quality to Booking.com Genius, Hotels.com rewards, and Expedia-style rewards, but adapted for an Oman stays marketplace with customers, property owners, and admins.

Suggested default loyalty program name:

- English: `Diwan Rewards`
- Arabic: `مكافآت الديوان`

The program name must be configurable from admin settings or localization files.

## Main Objective

Implement a complete loyalty and rewards system with:

1. User loyalty tiers.
2. Points earning and redemption.
3. Reward wallet.
4. Coupons and vouchers.
5. Owner participation settings.
6. Admin loyalty management.
7. Reward badges on eligible properties.
8. Loyalty visibility in search, property details, checkout, account, and booking history.
9. Refund-safe and cancellation-safe points logic.
10. Fraud and abuse prevention.
11. Full audit trail for financial and support operations.

The loyalty system must be financially controlled from the beginning. Treat reward points, vouchers, and credits as auditable value-bearing records.

## Product Principles

- Do not award irreversible rewards before the booking is safely completed.
- Do not guarantee owner-dependent benefits such as early check-in, late checkout, upgrades, or gifts unless the owner confirms them.
- Do not force every owner to join loyalty discounts.
- Make reward costs visible and controllable for admins.
- Make the customer experience simple: show what they earned, what they can redeem, and what they need to reach the next tier.
- Build the data model with a ledger, not a mutable points number alone.

## Program Structure

The program has two main parts:

1. **Tier Status**
   Users progress through tiers based on completed booking activity.

2. **Reward Wallet**
   Users earn points from valid completed bookings and redeem them as future booking discounts, coupons, or campaign rewards.

## Loyalty Tiers

Recommended default tiers:

| Tier | Qualification | Benefits |
|---|---|---|
| Bronze | Registered user | Base points, selected member deals, welcome campaigns |
| Silver | 3 completed bookings, or 6 completed nights, or 150 OMR completed booking value | 5% selected-property discount, 1.25x points, early offer access |
| Gold | 7 completed bookings, or 15 completed nights, or 400 OMR completed booking value | 10% selected-property discount, 1.5x points, priority support, request-based stay benefits |
| Platinum | 15 completed bookings, or 30 completed nights, or 900 OMR completed booking value | 12-15% selected-property discount, 2x points, VIP badge, premium deals, request-based stay benefits |

### Tier Qualification Rules

Only count valid completed bookings.

Do not count:

- Cancelled bookings.
- Refunded bookings.
- No-show bookings.
- Test bookings.
- Admin-created fake bookings.
- Owner self-bookings.
- Suspicious or fraud-flagged bookings.
- Bookings with failed, unpaid, or reversed payment status.

Recommended defaults:

- Qualification period: rolling 12 months.
- Tier validity: 12 months from date achieved.
- Recalculation: run when booking status or payment status changes, and by scheduled daily job.

Example tier progress text:

> You need 2 more completed bookings to reach Gold.

## Points Earning Logic

Recommended base formula:

```text
1 OMR = 10 reward points
```

Example:

```text
Booking value: 50 OMR
Base points: 500 points
Gold multiplier: 1.5x
Final points: 750 points
```

Recommended multipliers:

| Tier | Multiplier |
|---|---:|
| Bronze | 1x |
| Silver | 1.25x |
| Gold | 1.5x |
| Platinum | 2x |

### Eligible Amount

Calculate points from the eligible booking subtotal after discounts and before optional excluded charges.

Recommended exclusions:

- Taxes and government fees if tracked separately.
- Security deposits.
- Cleaning fees if pass-through.
- Payment gateway fees.
- Wallet credit or voucher amount already redeemed.
- Refunded amount.

Admin must be able to configure what counts as eligible spend.

### Award Timing

Do not award usable points immediately after checkout.

Recommended lifecycle:

1. Booking paid: create pending reward estimate.
2. Stay completed: mark points as pending confirmation.
3. Refund/cancellation window closes: convert points to available.
4. Refund after awarding: reverse points through the ledger.

Recommended default:

```text
Points become available 3 days after checkout/completion, if booking remains completed and paid.
```

## Points Redemption Logic

Recommended default value:

```text
100 points = 1 OMR discount
```

Admins must be able to configure:

- Points-to-money conversion rate.
- Minimum redemption amount.
- Maximum redemption percentage per booking.
- Whether points can combine with coupons.
- Eligible properties.
- Eligible dates.
- Expiration policy.
- Tier-specific redemption rules.

Recommended guardrails:

- Minimum redemption: 500 points.
- Maximum redemption: 20% of booking subtotal by default.
- Points cannot reduce booking below required minimum payable amount.
- Points cannot apply to deposits unless explicitly allowed.
- Points redemption must reserve or debit points immediately to avoid double spend.

## Reward Wallet

Create a customer-facing reward wallet page showing:

- Current tier.
- Points balance.
- Points value in OMR.
- Pending points.
- Expiring points.
- Tier progress.
- Available coupons and vouchers.
- Redeemed rewards.
- Reward history.
- Suggested eligible properties.

Wallet actions:

- View earning history.
- View redemption history.
- View coupon terms.
- Copy coupon code if applicable.
- Apply reward during checkout.
- See expiration warnings.

## Coupons And Vouchers

Support admin-created coupons and system-issued vouchers.

Coupon types:

- Fixed OMR discount.
- Percentage discount.
- Free night or stay credit if future rules support it.
- Welcome coupon.
- Tier upgrade campaign coupon.
- Owner-funded coupon.
- Admin-funded coupon.
- Referral reward coupon.
- Compensation/service recovery coupon.

Coupon rules:

- Start date and end date.
- Usage limit per user.
- Global usage limit.
- Minimum booking amount.
- Eligible properties.
- Eligible cities.
- Eligible room/property types.
- Eligible user tiers.
- First booking only.
- Stackable or not stackable.
- Owner-funded, platform-funded, or shared cost.

## Owner Participation

Owners must be able to opt into loyalty promotions without losing control.

Owner settings:

- Join or leave rewards program.
- Set reward discount participation per property.
- Allow tier discounts.
- Allow member-only deals.
- Allow early check-in requests.
- Allow late checkout requests.
- Allow upgrade requests.
- Allow welcome gift label.
- Set blackout dates.
- Set max discount cap.

Owner UI should show:

- Properties participating in rewards.
- Estimated impact on bookings.
- Discounts funded by owner.
- Discounts funded by platform.
- Reward bookings received.
- Customer tier for each booking where relevant.

Important: Request-based benefits must be shown as requests, not guarantees.

Example:

```text
Gold benefit: Late checkout request, subject to owner approval.
```

## Admin Management

Create admin tools for:

- Enabling/disabling loyalty program.
- Editing loyalty program name.
- Managing tier thresholds.
- Managing tier benefits.
- Managing points earning rate.
- Managing points redemption rate.
- Managing expiration policies.
- Creating coupons and vouchers.
- Assigning rewards to users.
- Viewing reward liability.
- Viewing fraud signals.
- Viewing reward ledger records.
- Reversing or adjusting points with required reason.
- Exporting loyalty reports.

Admin adjustment requirements:

- Require reason.
- Require admin user ID.
- Record before and after balance.
- Record adjustment type.
- Record timestamp.
- Never silently mutate balances without a ledger entry.

## Database Requirements

Use a ledger-based design.

Recommended entities:

- `loyalty_settings`
- `loyalty_tiers`
- `user_loyalty_profiles`
- `loyalty_points_ledger`
- `loyalty_point_lots`
- `loyalty_rewards`
- `coupons`
- `coupon_redemptions`
- `owner_loyalty_settings`
- `property_loyalty_settings`
- `loyalty_audit_logs`
- `loyalty_fraud_flags`

### User Loyalty Profile

Store:

- User ID.
- Current tier.
- Tier achieved at.
- Tier expires at.
- Total completed bookings in qualification window.
- Total completed nights in qualification window.
- Total eligible spend in qualification window.
- Available points.
- Pending points.
- Lifetime points earned.
- Lifetime points redeemed.
- Fraud hold status.

### Points Ledger

Every points change must create a ledger row.

Ledger fields:

- ID.
- User ID.
- Booking ID if related.
- Coupon ID if related.
- Transaction type.
- Points amount, positive or negative.
- Monetary value estimate.
- Status: pending, available, redeemed, expired, reversed, cancelled.
- Source: booking, admin, campaign, referral, compensation, redemption, expiry, refund.
- Reason.
- Created by.
- Created at.
- Available at.
- Expires at.
- Idempotency key.

Transaction types:

- Earn pending.
- Earn confirmed.
- Redeem reserved.
- Redeem completed.
- Redeem cancelled.
- Refund reversal.
- Admin adjustment.
- Campaign bonus.
- Expiration.

### Point Lots

Use point lots if expiration rules are needed.

Point lots allow:

- First-expiring points to redeem first.
- Partial expiration.
- Accurate reporting of outstanding liability.
- Safer reversals.

## API Requirements

Create API endpoints for customer, owner, and admin surfaces.

Customer endpoints:

- Get loyalty profile.
- Get reward wallet.
- Get points history.
- Get available coupons.
- Preview checkout rewards.
- Apply points to checkout.
- Remove points from checkout.
- Apply coupon.
- Remove coupon.

Owner endpoints:

- Get owner loyalty settings.
- Update owner loyalty settings.
- Update property loyalty participation.
- View loyalty bookings.

Admin endpoints:

- Get loyalty settings.
- Update loyalty settings.
- Manage tiers.
- Manage coupons.
- View user loyalty profile.
- Adjust user points.
- View loyalty ledger.
- View fraud flags.
- Export loyalty report.

Use idempotency keys for earning, redemption, reversal, and webhook-triggered updates.

## Checkout Requirements

At checkout, show:

- Points to be earned after stay completion.
- Current available points.
- Maximum redeemable points.
- Coupon input.
- Available coupons.
- Reward discount line item.
- Final price after rewards.
- Clear text explaining when points become available.

Example:

```text
You will earn 640 points after your stay is completed.
```

If redeeming:

```text
Redeem 1,000 points for 10 OMR off this booking.
```

Checkout validation must happen on the server. The client must only preview and display values.

## Search And Property Detail UX

Search cards should show loyalty badges where applicable:

- Rewards eligible.
- Member deal.
- Gold deal.
- Earn 2x points.
- Owner-approved benefits.

Property detail page should show:

- Reward eligibility.
- Tier discount if applicable.
- Points estimate.
- Request-based benefits.
- Terms and restrictions.

Do not show a reward badge for properties that are not currently eligible due to blackout dates, owner settings, or admin restrictions.

## Booking History UX

Booking detail should show:

- Points earned.
- Pending points.
- Available date.
- Points reversed if refunded.
- Coupon used.
- Reward discount used.
- Tier at booking time.

Cancelled/refunded bookings should clearly show why points were not earned or why points were reversed.

## Notifications

Add notifications for:

- Points earned.
- Points available.
- Points expiring soon.
- Tier upgraded.
- Tier expiring soon.
- Coupon issued.
- Coupon expiring soon.
- Redemption confirmation.
- Redemption cancellation/reversal.

Support English and Arabic.

## Fraud And Abuse Prevention

Add guardrails for:

- Users booking their own property.
- Repeated cancellation patterns.
- Refund abuse.
- Multiple accounts using the same payment method or phone number.
- Suspicious coupon usage.
- Rapid redemption attempts.
- Manual admin adjustments above configured limits.

Suspicious accounts can be placed on reward hold:

- They can still book if allowed.
- Points earning remains pending or disabled.
- Redemption is blocked until review.

Admins must be able to clear or confirm fraud flags.

## Refunds And Cancellations

Rules:

- Cancelled booking before stay completion: cancel pending points.
- Full refund after points awarded: reverse awarded points.
- Partial refund: reverse proportional points.
- No-show: no points unless admin policy says otherwise.
- Owner cancellation: admin may optionally issue compensation coupon.
- Payment chargeback: reverse rewards and add fraud flag.

If the user already spent points that later need reversal, support negative balance or recovery rules.

Recommended default:

- Allow negative points balance.
- Automatically offset future earned points until balance is recovered.
- Show this only in admin/support unless product wants customer-facing transparency.

## Reporting

Admin reports should include:

- Total points issued.
- Total points redeemed.
- Total points expired.
- Outstanding points liability.
- Coupon usage.
- Reward-funded booking value.
- Owner-funded discount amount.
- Platform-funded discount amount.
- Repeat booking rate by tier.
- Average order value by tier.
- Fraud holds and reversals.

## Localization

All user-facing strings must support English and Arabic.

Requirements:

- No hardcoded loyalty labels.
- Translation keys for tier names, benefits, wallet labels, checkout messages, coupons, notifications, and admin text.
- RTL-safe layouts for Arabic.
- Currency formatting for OMR.
- Date formatting based on locale.

## Security And Permissions

Permissions:

- Customers can view only their own wallet and history.
- Owners can view loyalty settings and reward bookings only for their own properties.
- Admins can manage global loyalty settings.
- Admin point adjustments require elevated permission.
- Sensitive ledger changes must be auditable.

Never trust client-calculated points, coupon values, or redemption amounts.

## Testing Requirements

Add tests for:

- Tier qualification.
- Tier expiry.
- Points earning.
- Tier multipliers.
- Pending-to-available transition.
- Redemption limits.
- Coupon validation.
- Refund reversal.
- Partial refund reversal.
- Cancellation behavior.
- Owner self-booking exclusion.
- Fraud hold behavior.
- Idempotency for repeated webhook events.
- Admin adjustment audit logging.
- Localization fallbacks.

## Acceptance Criteria

The feature is complete when:

1. Admins can configure the loyalty program, tiers, points, coupons, and owner participation.
2. Customers can see their tier, points, wallet, coupons, history, and checkout rewards.
3. Owners can opt properties into eligible loyalty benefits and understand the financial impact.
4. Points are earned only from valid completed paid bookings.
5. Refunds, cancellations, and chargebacks correctly reverse or cancel rewards.
6. All point balance changes are represented in an immutable ledger.
7. Checkout reward calculations are performed server-side.
8. Reward badges appear only on eligible properties.
9. Fraud holds can block reward redemption.
10. English and Arabic are supported.
11. The app name and loyalty program name can be changed from one central place.

## Implementation Notes

- Start with the database schema and core reward calculation service.
- Add server-side APIs before building the UI.
- Build checkout preview and redemption as transactional operations.
- Add admin controls before enabling the program publicly.
- Seed sensible default tiers and settings.
- Keep financial calculations in integer units where possible, such as points and smallest currency unit.
- Use idempotency keys for booking, payment, refund, and reward events.
- Avoid deleting loyalty records; use status changes and ledger reversals.

## Suggested Rollout

1. Ship database schema, settings, and disabled loyalty program toggle.
2. Implement earning estimates without awarding spendable points.
3. Enable reward wallet and pending points.
4. Enable admin-managed coupons.
5. Enable points redemption with conservative limits.
6. Enable owner participation controls.
7. Enable tier-based discounts and badges.
8. Review reports and fraud data before expanding campaign rules.
