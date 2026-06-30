# Diwan Stays Loyalty & Rewards Program — Full Implementation Prompt

## Objective

Implement a complete **Loyalty & Rewards Program** for the booking app currently named **Diwan Stays**. The app name may change later, so all loyalty-related naming, labels, translation keys, database values, and UI text must be configurable and not hardcoded.

The goal is to create a premium loyalty experience similar in quality to major booking platforms such as Booking.com, Hotels.com, and Expedia-style reward systems, while adapting it to the local Oman chalet/villa/stay booking market.

The loyalty program must help achieve the following:

1. Increase repeat bookings.
2. Encourage users to book inside the app instead of contacting owners directly.
3. Reward trusted and active customers.
4. Allow owners to participate in special deals without forcing every owner to give discounts.
5. Give admins full control over rewards, tiers, vouchers, referrals, and fraud prevention.
6. Prepare the app for future growth, campaigns, seasonal offers, and premium memberships.

---

## Important Naming Requirement

The app is currently called **Diwan Stays**, but the name may change later after the team meeting.

Do not hardcode the name **Diwan Stays Rewards** directly across the app.

Create a configurable loyalty program name using settings or translation keys.

Suggested default names:

- English: `Diwan Rewards`
- Arabic: `مكافآت الديوان`

The system must support future renaming from one central location.

Example configuration:

```js
loyaltyProgramName: {
  en: "Diwan Rewards",
  ar: "مكافآت الديوان"
}
```

or using translation keys:

```json
{
  "loyalty.program_name": "Diwan Rewards",
  "loyalty.program_name_ar": "مكافآت الديوان"
}
```

---

## Feature Scope

Create a loyalty system that includes:

1. User loyalty tiers.
2. Reward wallet / booking credit.
3. Reward earning rules.
4. Reward redemption during checkout.
5. Vouchers and promotional campaigns.
6. Referral rewards.
7. Owner participation settings.
8. Loyalty badges and achievements.
9. Admin management dashboard.
10. Fraud prevention and audit logs.
11. Arabic and English support.
12. Mobile-first user interface.
13. Integration with booking lifecycle.

---

## Loyalty Program Structure

The loyalty program should have two main parts:

### 1. Tier-Based Membership

Users unlock higher levels based on completed bookings, yearly spend, or lifetime activity.

### 2. Reward Credit Wallet

Users earn platform credit after successful completed bookings. This credit can be used for future bookings inside the app only.

Reward credit must not be withdrawable as cash.

---

## Loyalty Tiers

Create the following default tiers:

| Tier | English Name | Arabic Name | Requirement | Reward Rate |
|---|---|---|---|---|
| 1 | Member | عضو | Account created | 1% |
| 2 | Silver Guest | ضيف فضي | 2 completed bookings | 2% |
| 3 | Gold Guest | ضيف ذهبي | 5 completed bookings | 3% |
| 4 | Platinum Guest | ضيف بلاتيني | 10 completed bookings or high yearly spend | 4% |
| 5 | Elite Guest | ضيف النخبة | Invite-only or very high activity | Configurable |

All tier requirements must be configurable from the admin panel.

A completed booking means:

- Booking status is completed.
- Stay date has passed.
- Booking was not cancelled.
- Booking was not fully refunded.
- Admin has not marked it as suspicious.

---

## Tier Benefits

### Member

Benefits:

- Access to member-only deals.
- Earn basic reward credit.
- Access to vouchers and campaigns.
- Save favorite properties.
- Receive birthday or welcome offer if enabled.

### Silver Guest

Benefits:

- Earn 2% reward credit.
- Access to Silver deals.
- Early access to selected offers.
- Small discount on participating properties.
- Higher trust visibility internally.

### Gold Guest

Benefits:

- Earn 3% reward credit.
- Access to Gold-only deals.
- Priority customer support.
- Late checkout request on participating properties.
- Higher referral rewards.
- Progress badge shown in user profile.

### Platinum Guest

Benefits:

- Earn 4% reward credit.
- Best standard member deals.
- Priority support.
- Early access to seasonal campaigns.
- Better redemption limit.
- Special upgrade requests on participating properties.

### Elite Guest

Benefits:

- Invite-only status.
- Private offers.
- Premium villas and chalet access before public listing.
- Dedicated support or concierge-style assistance.
- Special Eid, National Day, and seasonal offers.
- Custom benefits controlled by admin.

---

## Reward Credit Rules

Create a reward wallet for each user.

Reward credit should be calculated from the eligible booking amount.

Eligible amount should exclude:

- Security deposit.
- Taxes if applicable.
- Payment gateway fees.
- Refundable fees.
- Admin fees if the business decides to exclude them.

Example:

Booking value: `100 OMR`

Gold user reward rate: `3%`

Reward earned: `3 OMR reward credit`

Credit should be created as `pending` first.

Credit becomes `active` only after:

- Booking is completed.
- Checkout date has passed.
- Cancellation/refund window has passed.
- Booking is not flagged by fraud checks.

Suggested activation delay:

- 24 to 72 hours after checkout completion.

Reward credit should expire after a configurable period.

Default expiry:

- 12 months from activation date.

---

## Reward Wallet Statuses

Reward transactions must support the following statuses:

| Status | Meaning |
|---|---|
| Pending | Earned but not yet usable |
| Active | Available for redemption |
| Redeemed | Used in a booking |
| Expired | Expired after validity period |
| Reversed | Removed because booking was cancelled/refunded/fraudulent |
| Adjusted | Manually changed by admin |

---

## Reward Transaction Types

Create transaction types:

| Type | Description |
|---|---|
| earned | Credit earned from booking |
| redeemed | Credit used in booking |
| expired | Credit expired |
| reversed | Credit reversed due to cancellation/refund/fraud |
| referral_bonus | Credit earned from referral |
| campaign_bonus | Credit earned from campaign |
| manual_adjustment | Credit manually added or removed by admin |

Each transaction must have an audit trail.

---

## Redemption Rules

Users can redeem active credit during checkout.

Redemption rules:

1. User can apply reward credit at checkout.
2. Reward credit cannot be used before it becomes active.
3. Reward credit cannot be withdrawn as cash.
4. Reward credit cannot be transferred to another user.
5. Reward credit cannot be used on security deposits.
6. Reward credit cannot be used on cancelled bookings.
7. Reward credit must be reversed if the booking is cancelled and refund rules require reversal.
8. Admin can configure maximum credit usage per booking.

Suggested default limits:

- Maximum redemption: 10% of booking value for Member/Silver.
- Maximum redemption: 15% of booking value for Gold.
- Maximum redemption: 20% of booking value for Platinum/Elite.

Example:

Booking value: `100 OMR`

User has: `30 OMR credit`

Max redemption limit: `15%`

Maximum credit usable: `15 OMR`

---

## Checkout Integration

During booking checkout, show a rewards section.

The section should show:

- Available reward credit.
- Maximum usable credit for this booking.
- Toggle or input to apply credit.
- Voucher selector.
- Credit that will be earned after completing this booking.
- Tier progress impact.

Example text:

```text
You have 8.500 OMR reward credit.
You can use up to 10.000 OMR on this booking.
Complete this booking and earn 2.400 OMR credit.
You are 1 booking away from Gold Guest.
```

Arabic:

```text
لديك 8.500 ر.ع من رصيد المكافآت.
يمكنك استخدام حتى 10.000 ر.ع في هذا الحجز.
أكمل هذا الحجز واكسب 2.400 ر.ع من رصيد المكافآت.
أنت على بعد حجز واحد من مستوى الضيف الذهبي.
```

---

## Property Card Integration

On property cards, show loyalty badges when applicable.

Examples:

- Member Deal
- Gold Deal
- Earn 3.200 OMR Credit
- Rewards Eligible
- Late Checkout Available
- Owner Rewards Partner

Arabic examples:

- عرض للأعضاء
- عرض ذهبي
- اكسب 3.200 ر.ع رصيد مكافآت
- مؤهل للمكافآت
- تسجيل خروج متأخر متاح
- شريك مكافآت

---

## Property Details Integration

Add a rewards section inside the property details page.

Section title:

English:

```text
Rewards available for this stay
```

Arabic:

```text
المكافآت المتاحة لهذا الحجز
```

Show:

- Reward rate for the user.
- Credit expected after stay.
- Whether credit can be redeemed on this property.
- Owner-supported benefits.
- Tier-only benefits.
- Voucher eligibility.

Example:

```text
As a Gold Guest, you will earn 3% reward credit on this booking.
This property supports late checkout requests for Gold and Platinum guests.
```

---

## Loyalty Dashboard for Users

Create a dedicated loyalty dashboard in the user account area.

Suggested route:

```text
/account/rewards
```

or

```text
/profile/rewards
```

The dashboard should include:

1. Current tier card.
2. Progress to next tier.
3. Available credit.
4. Pending credit.
5. Expiring soon credit.
6. Active vouchers.
7. Completed bookings count.
8. Yearly spend.
9. Lifetime spend.
10. Benefits unlocked.
11. Benefits coming next.
12. Reward transaction history.
13. Referral code.
14. Suggested member deals.

---

## User Dashboard UI Concept

Design the loyalty page as a premium, mobile-first experience.

Top section:

- Large tier card.
- Tier icon.
- Current level.
- Progress bar.
- Available credit.

Example:

```text
Gold Guest
5 completed bookings
5 bookings away from Platinum
Available Credit: 7.800 OMR
Pending Credit: 2.400 OMR
Expiring Soon: 1.000 OMR on 30 Sep 2026
```

Arabic:

```text
ضيف ذهبي
5 حجوزات مكتملة
5 حجوزات للوصول إلى الضيف البلاتيني
الرصيد المتاح: 7.800 ر.ع
الرصيد قيد الانتظار: 2.400 ر.ع
رصيد سينتهي قريباً: 1.000 ر.ع في 30 سبتمبر 2026
```

---

## Referral Program

Create a referral system connected to loyalty.

Each user gets a unique referral code.

Referral reward should only be released after the invited user completes their first eligible booking.

Default rules:

| User Tier | Referral Reward |
|---|---|
| Member | 2 OMR |
| Silver | 3 OMR |
| Gold | 4 OMR |
| Platinum | 5 OMR |
| Elite | Configurable |

The invited friend can also receive a welcome reward.

Example:

- Referrer gets 3 OMR after friend completes first booking.
- Friend gets 2 OMR after completing first booking.

Do not give reward immediately after signup.

Referral reward should be pending until:

- Friend completes first booking.
- Booking is not cancelled.
- Booking is not refunded.
- Fraud checks pass.

---

## Referral Fraud Prevention

Prevent abuse using the following checks:

1. Same phone number cannot refer itself.
2. Same email cannot refer itself.
3. Same device fingerprint should be flagged.
4. Same payment card should be flagged.
5. Same IP repeated referrals should be flagged.
6. Same owner/customer suspicious booking loops should be flagged.
7. Admin can manually approve, reject, or freeze referral rewards.

---

## Vouchers and Campaigns

Create a voucher and campaign engine.

Admins should be able to create campaigns such as:

- Eid Offers.
- National Day Offers.
- Winter Chalet Campaign.
- Weekday Escape.
- New Property Boost.
- Last-Minute Deal.
- Family Stay Offers.
- Gold Guest Exclusive.

Voucher settings:

- Code.
- Title English.
- Title Arabic.
- Description English.
- Description Arabic.
- Discount type: percentage or fixed amount.
- Discount value.
- Maximum discount.
- Minimum booking value.
- Start date.
- End date.
- Eligible tiers.
- Eligible users.
- Eligible properties.
- Eligible owners.
- Eligible cities/wilayats.
- Usage limit total.
- Usage limit per user.
- Stackable with reward credit: yes/no.
- Active/inactive.

---

## Owner Participation Feature

Owners should have control over whether they participate in rewards and special deals.

Create an owner settings section:

```text
Owner Dashboard > Rewards & Deals
```

Owner can enable/disable:

1. Member Deals.
2. Silver Deals.
3. Gold Deals.
4. Platinum Deals.
5. Weekday Bonus.
6. Last-Minute Deals.
7. Late Checkout Requests.
8. Early Check-in Requests.
9. Free Add-on Offers.
10. Upgrade Requests.

Owner should be able to set discount percentage within admin-approved limits.

Example:

```text
Enable Gold Deal: Yes
Discount: 5%
Applies to: Sunday to Wednesday only
Minimum nights: 2
Blackout dates: Eid holidays, National Day, peak weekends
```

---

## Owner Reward Partner Badge

Properties participating in loyalty should receive badges.

Examples:

- Rewards Partner
- Member Deal
- Gold Deal
- Weekday Bonus
- Late Checkout Available

Arabic:

- شريك المكافآت
- عرض للأعضاء
- عرض ذهبي
- مكافأة أيام الأسبوع
- تسجيل خروج متأخر متاح

---

## Owner Performance Program

Add optional owner loyalty/performance scoring.

Owners should have levels based on service quality.

Suggested owner levels:

| Level | Name | Meaning |
|---|---|---|
| 1 | Standard Host | Normal owner |
| 2 | Trusted Host | Good performance |
| 3 | Premium Host | High-quality host |
| 4 | Elite Host | Best-performing owner |

Owner score should be based on:

- Response speed.
- Booking acceptance rate.
- Low cancellation rate.
- Review score.
- Clean and accurate photos.
- Updated calendar.
- Participation in loyalty deals.
- Low complaints.
- Accurate pricing.

Benefits for good owners:

- Better ranking.
- Featured placement.
- Campaign priority.
- Trusted badge.
- Better visibility in search.

---

## Loyalty Badges for Users

Create achievement badges.

Suggested badges:

| Badge | Requirement |
|---|---|
| First Stay | First completed booking |
| Weekend Explorer | 3 weekend bookings |
| Family Traveler | 3 family-friendly bookings |
| Oman Explorer | Booked in 3 different wilayats |
| Trusted Guest | 5 completed bookings with no issues |
| Early Planner | Booked 14+ days in advance |
| Last-Minute Hero | Booked within 24 hours |
| Review Champion | 5 verified reviews |
| Eid Traveler | Completed Eid period booking |
| Winter Guest | Completed winter season booking |

Badges should appear in:

- User rewards dashboard.
- User profile.
- Admin user profile.

Some badges can be internal only, especially trust-related badges.

---

## Admin Dashboard

Create a complete admin dashboard for loyalty management.

Suggested route:

```text
/admin/loyalty
```

Admin sections:

1. Overview.
2. Tiers.
3. Reward Rules.
4. Reward Transactions.
5. Users.
6. Vouchers.
7. Campaigns.
8. Referrals.
9. Owner Participation.
10. Fraud Review.
11. Manual Adjustments.
12. Analytics.
13. Settings.

---

## Admin Overview Metrics

Show:

- Total active reward users.
- Total credit issued.
- Total credit redeemed.
- Total pending credit.
- Total expired credit.
- Total reversed credit.
- Active vouchers.
- Active campaigns.
- Referral conversions.
- Reward-driven bookings.
- Average repeat booking rate.
- Top loyalty users.
- Top participating properties.
- Suspicious reward activity count.

---

## Admin Tier Management

Admin can manage:

- Tier name English.
- Tier name Arabic.
- Required bookings.
- Required yearly spend.
- Required lifetime spend.
- Reward percentage.
- Maximum redemption percentage.
- Benefits English.
- Benefits Arabic.
- Tier icon.
- Tier color.
- Active/inactive.
- Invite-only status.

---

## Admin Reward Rules

Admin can configure:

- Default reward percentage per tier.
- Credit activation delay.
- Credit expiry period.
- Maximum redemption per booking.
- Whether credit applies to discounted bookings.
- Whether credit applies with vouchers.
- Whether credit applies to owner-funded deals.
- Minimum booking value to earn rewards.
- Minimum booking value to redeem rewards.
- Excluded fees.
- Cancellation reversal rules.

---

## Admin Manual Adjustment

Admin should be able to manually add or remove reward credit.

Required fields:

- User.
- Amount.
- Type: add/remove.
- Reason.
- Internal note.
- Expiry date if adding credit.
- Approval requirement if amount exceeds threshold.

Every manual adjustment must be logged.

---

## Fraud Review Dashboard

Create a fraud review queue.

Flag suspicious activities such as:

1. Too many referrals from same device.
2. Multiple accounts using same payment method.
3. Bookings cancelled after reward earning.
4. Repeated owner/customer patterns.
5. High reward redemption in short time.
6. Manual adjustment abuse.
7. Same IP creating multiple accounts.
8. Suspicious booking and refund loops.

Admin actions:

- Approve reward.
- Reject reward.
- Freeze user rewards.
- Unfreeze user rewards.
- Reverse transaction.
- Add internal note.

---

## Booking Lifecycle Integration

Rewards must react to booking status changes.

### On Booking Created

- Calculate potential reward.
- Show expected reward to user.
- Do not create active credit yet.

### On Payment Completed

- Create pending reward transaction.
- Link reward transaction to booking.

### On Booking Cancelled

- Reverse pending reward.
- Reverse redeemed credit if required by refund policy.

### On Booking Completed

- Keep reward as pending until activation delay ends.

### After Activation Delay

- Convert pending reward to active.
- Notify user.

### On Refund

- Reverse earned credit partially or fully based on refund amount.
- Adjust redeemed credit according to refund policy.

---

## Notifications

Add loyalty notifications.

Examples:

### Reward Earned

English:

```text
You earned 2.400 OMR reward credit from your stay.
```

Arabic:

```text
لقد كسبت 2.400 ر.ع من رصيد المكافآت من حجزك.
```

### Reward Activated

English:

```text
Your reward credit is now available to use.
```

Arabic:

```text
أصبح رصيد المكافآت متاحاً للاستخدام الآن.
```

### Tier Upgrade

English:

```text
Congratulations! You are now a Gold Guest.
```

Arabic:

```text
تهانينا! أصبحت الآن ضيفاً ذهبياً.
```

### Credit Expiring

English:

```text
1.000 OMR of your reward credit will expire soon.
```

Arabic:

```text
سينتهي قريباً 1.000 ر.ع من رصيد المكافآت الخاص بك.
```

---

## Arabic and RTL Requirements

The loyalty feature must fully support Arabic and English.

Requirements:

1. All labels must use translation keys.
2. Arabic UI must be fully RTL.
3. Currency should display correctly as OMR / ر.ع.
4. Decimal values should support three decimal places because Oman Rial uses 3 decimals.
5. Arabic wording should be natural and professional.
6. Avoid mixed direction layout issues.
7. Progress bars should work correctly in RTL.
8. Tier cards should look polished in both languages.

---

## Currency Handling

Use OMR with 3 decimal places.

Examples:

English:

```text
7.800 OMR
```

Arabic:

```text
7.800 ر.ع
```

Do not round rewards incorrectly.

Use decimal-safe calculations in backend.

Avoid floating point errors.

Use integer baisa storage if possible.

Example:

```text
1 OMR = 1000 baisa
```

Store monetary values as integer baisa or decimal with proper precision.

---

## Database Tables

Create or adapt the following tables.

### loyalty_tiers

Fields:

- id
- name_en
- name_ar
- slug
- required_completed_bookings
- required_yearly_spend
- required_lifetime_spend
- reward_percentage
- max_redemption_percentage
- benefits_json
- icon
- color
- is_invite_only
- is_active
- sort_order
- created_at
- updated_at

### user_loyalty_profiles

Fields:

- id
- user_id
- current_tier_id
- completed_bookings_count
- yearly_spend_amount
- lifetime_spend_amount
- available_credit_amount
- pending_credit_amount
- expired_credit_amount
- redeemed_credit_amount
- frozen_credit_amount
- next_tier_id
- next_tier_progress_percentage
- is_frozen
- frozen_reason
- last_calculated_at
- created_at
- updated_at

### reward_transactions

Fields:

- id
- user_id
- booking_id
- related_user_id
- campaign_id
- voucher_id
- referral_id
- type
- status
- amount
- currency
- description_en
- description_ar
- internal_note
- earned_at
- activated_at
- expires_at
- redeemed_at
- reversed_at
- created_by_admin_id
- created_at
- updated_at

### vouchers

Fields:

- id
- code
- title_en
- title_ar
- description_en
- description_ar
- discount_type
- discount_value
- max_discount_amount
- min_booking_amount
- start_date
- end_date
- eligible_tiers_json
- eligible_users_json
- eligible_properties_json
- eligible_owners_json
- eligible_locations_json
- usage_limit_total
- usage_limit_per_user
- used_count
- stackable_with_reward_credit
- is_active
- created_at
- updated_at

### voucher_redemptions

Fields:

- id
- voucher_id
- user_id
- booking_id
- discount_amount
- redeemed_at
- status
- created_at
- updated_at

### loyalty_campaigns

Fields:

- id
- title_en
- title_ar
- description_en
- description_ar
- campaign_type
- reward_multiplier
- bonus_credit_amount
- start_date
- end_date
- eligible_tiers_json
- eligible_properties_json
- eligible_owners_json
- eligible_locations_json
- eligible_days_json
- is_active
- created_at
- updated_at

### referrals

Fields:

- id
- referrer_user_id
- invited_user_id
- referral_code
- qualifying_booking_id
- referrer_reward_amount
- invited_reward_amount
- status
- fraud_status
- completed_at
- created_at
- updated_at

### owner_reward_settings

Fields:

- id
- owner_id
- property_id
- member_deal_enabled
- silver_deal_enabled
- gold_deal_enabled
- platinum_deal_enabled
- discount_percentage
- weekday_bonus_enabled
- last_minute_deal_enabled
- late_checkout_enabled
- early_checkin_enabled
- free_addon_enabled
- upgrade_request_enabled
- blackout_dates_json
- min_nights
- max_discount_limit
- is_active
- created_at
- updated_at

### user_badges

Fields:

- id
- user_id
- badge_key
- badge_name_en
- badge_name_ar
- description_en
- description_ar
- earned_at
- is_visible_to_user
- created_at
- updated_at

### loyalty_audit_logs

Fields:

- id
- user_id
- admin_id
- action
- entity_type
- entity_id
- old_value_json
- new_value_json
- reason
- ip_address
- user_agent
- created_at

---

## Backend Services

Create clear backend services/modules.

Suggested services:

1. `LoyaltyService`
2. `RewardCalculationService`
3. `RewardRedemptionService`
4. `TierEvaluationService`
5. `VoucherService`
6. `ReferralService`
7. `OwnerRewardService`
8. `LoyaltyFraudService`
9. `LoyaltyNotificationService`
10. `LoyaltyAuditService`

---

## Required API Endpoints

### User Endpoints

```text
GET /api/rewards/profile
GET /api/rewards/transactions
GET /api/rewards/vouchers
GET /api/rewards/badges
GET /api/rewards/referral
POST /api/rewards/apply-credit-preview
POST /api/rewards/apply-voucher-preview
```

### Checkout Endpoints

```text
POST /api/bookings/{bookingId}/apply-reward-credit
POST /api/bookings/{bookingId}/remove-reward-credit
POST /api/bookings/{bookingId}/apply-voucher
POST /api/bookings/{bookingId}/remove-voucher
```

### Owner Endpoints

```text
GET /api/owner/rewards/settings
POST /api/owner/rewards/settings
PUT /api/owner/rewards/settings/{id}
GET /api/owner/rewards/performance
```

### Admin Endpoints

```text
GET /api/admin/loyalty/overview
GET /api/admin/loyalty/tiers
POST /api/admin/loyalty/tiers
PUT /api/admin/loyalty/tiers/{id}
GET /api/admin/loyalty/users
GET /api/admin/loyalty/transactions
POST /api/admin/loyalty/manual-adjustment
GET /api/admin/loyalty/vouchers
POST /api/admin/loyalty/vouchers
PUT /api/admin/loyalty/vouchers/{id}
GET /api/admin/loyalty/campaigns
POST /api/admin/loyalty/campaigns
PUT /api/admin/loyalty/campaigns/{id}
GET /api/admin/loyalty/referrals
GET /api/admin/loyalty/fraud-review
POST /api/admin/loyalty/fraud-review/{id}/approve
POST /api/admin/loyalty/fraud-review/{id}/reject
POST /api/admin/loyalty/users/{userId}/freeze
POST /api/admin/loyalty/users/{userId}/unfreeze
```

---

## Frontend Pages and Components

Create the following UI components.

### User Components

- Loyalty dashboard page.
- Tier progress card.
- Reward wallet card.
- Credit expiry alert.
- Voucher carousel.
- Reward transaction list.
- Referral code card.
- Badges grid.
- Recommended member deals section.
- Checkout reward credit component.
- Checkout voucher component.
- Property rewards section.
- Property loyalty badges.

### Owner Components

- Rewards participation settings page.
- Deal configuration card.
- Late checkout toggle.
- Weekday deal configuration.
- Last-minute deal configuration.
- Owner performance score card.
- Owner reward analytics.

### Admin Components

- Loyalty overview dashboard.
- Tier management table/form.
- Reward rule settings.
- User loyalty profile viewer.
- Reward transaction table.
- Voucher builder.
- Campaign builder.
- Referral management page.
- Fraud review queue.
- Manual adjustment modal.
- Owner participation monitor.
- Loyalty analytics charts.

---

## UI/UX Design Direction

The design should feel premium, simple, and trustworthy.

Use:

- Modern cards.
- Clear tier progress bars.
- Soft gradients.
- Reward icons.
- Friendly microcopy.
- Clear OMR values.
- Mobile-first layout.
- RTL support.
- Animated progress where suitable.
- Clear “earn” and “redeem” explanations.

Avoid:

- Confusing points system.
- Too many numbers on one screen.
- Hidden reward rules.
- Reward names that sound like real cash withdrawal.
- Hardcoded English text.
- Hardcoded app name.

---

## Analytics Requirements

Track the following:

1. Reward program signups.
2. Repeat booking rate.
3. Reward credit issued.
4. Reward credit redeemed.
5. Reward credit expired.
6. Reward liability balance.
7. Bookings influenced by rewards.
8. Voucher usage.
9. Campaign performance.
10. Referral conversion rate.
11. Owner participation rate.
12. Tier distribution.
13. Average booking value by tier.
14. Cancellation rate by tier.
15. Suspicious reward activity.

---

## Accounting and Financial Control

Reward credit represents a platform liability or promotional balance.

The system must allow finance/admin to report:

- Total outstanding active credit.
- Pending credit.
- Redeemed credit.
- Expired credit.
- Reversed credit.
- Campaign-funded credit.
- Owner-funded discount value.
- Platform-funded discount value.

Each reward transaction must be traceable to:

- User.
- Booking.
- Campaign.
- Voucher.
- Admin action if manual.

---

## Security and Permissions

Create permissions for loyalty management.

Suggested permissions:

- `loyalty.view`
- `loyalty.manage_tiers`
- `loyalty.manage_rewards`
- `loyalty.manage_vouchers`
- `loyalty.manage_campaigns`
- `loyalty.manage_referrals`
- `loyalty.manual_adjustment`
- `loyalty.fraud_review`
- `loyalty.freeze_user`
- `owner.manage_reward_settings`

Manual adjustment should require higher permission.

Large manual adjustments should require approval if the app has approval workflow.

---

## Edge Cases

Handle these cases:

1. Booking cancelled before stay.
2. Booking cancelled after payment.
3. Partial refund.
4. Full refund.
5. Booking date changed.
6. User applies voucher and reward credit together.
7. Voucher becomes expired during checkout.
8. User tier changes before booking completion.
9. Owner disables reward participation after user booked.
10. User account frozen.
11. Reward credit expires before checkout completion.
12. Referral user cancels first booking.
13. Admin reverses a reward transaction.
14. User deletes account.
15. Property is removed after reward campaign.

---

## Business Rules for Edge Cases

Use these default rules unless admin changes them:

1. Reward earning is based on user tier at booking completion date.
2. Redemption limit is based on user tier at checkout date.
3. If owner disables participation after confirmed booking, the existing confirmed booking keeps its benefits.
4. If booking is fully refunded, earned rewards are reversed.
5. If booking is partially refunded, earned rewards are recalculated based on final paid amount.
6. If redeemed credit booking is cancelled, credit return follows cancellation policy.
7. Expired credit is not restored unless admin manually restores it.
8. Referral rewards are only paid after the invited user completes first eligible booking.

---

## MVP Implementation Phase

Build this first:

1. Loyalty tiers.
2. User loyalty profile.
3. Reward wallet.
4. Earn pending credit after paid booking.
5. Activate credit after completed stay.
6. Redeem credit during checkout.
7. Reward transaction history.
8. Admin tier management.
9. Admin manual adjustment.
10. Basic referral code.
11. Arabic/English labels.
12. Basic reward notifications.

Do not overbuild campaigns and advanced badges in the first phase unless the base system is stable.

---

## Phase 2 Implementation

Add:

1. Owner reward participation settings.
2. Member-only property deals.
3. Gold/Platinum deals.
4. Late checkout request feature.
5. Voucher system.
6. Campaign builder.
7. Property loyalty badges.
8. Referral fraud checks.
9. Admin fraud review queue.

---

## Phase 3 Implementation

Add:

1. Loyalty badges.
2. Owner performance program.
3. Personalized reward recommendations.
4. Seasonal campaigns.
5. AI campaign suggestions.
6. VIP/Elite concierge features.
7. Advanced analytics.
8. Finance liability reports.
9. Push notification automation.
10. WhatsApp/SMS reward notifications if supported.

---

## Acceptance Criteria

The implementation is complete when:

1. Users can see their loyalty tier and progress.
2. Users can earn pending credit from eligible bookings.
3. Pending credit becomes active after completed stay.
4. Users can redeem active credit at checkout within limits.
5. Credit transactions are fully logged.
6. Admin can manage tiers and reward rules.
7. Admin can manually adjust user credit with audit log.
8. Admin can view loyalty analytics.
9. Referral codes work and only reward completed bookings.
10. Owners can optionally participate in deals.
11. Property pages show reward eligibility.
12. Checkout clearly shows applied credit and earned credit.
13. Arabic and English UI are fully supported.
14. OMR values use correct 3-decimal precision.
15. Rewards are reversed correctly for cancellations/refunds.
16. Fraud checks flag suspicious reward activity.
17. The loyalty program name is configurable and not hardcoded.

---

## Final Instruction for Developer / AI Coding Agent

Before coding, inspect the existing booking, payment, user, owner, property, coupon, wallet, notification, and admin modules.

Reuse existing structures where possible.

Do not break current booking flow.

Do not hardcode the app name.

Do not make reward credit withdrawable as cash.

Do not activate rewards before booking completion.

Use clean modular services.

Use audit logs for all financial/reward actions.

Use translation keys for every visible label.

Make the feature scalable, secure, and easy to rename later when the final app name is selected.
