# Customer Reviews, Ratings & Rewards Experience Upgrade Prompt

## Context

We are building a premium booking platform for stays, currently named **Diwan Stays** / **Rentom**. The app already has customer browsing and booking flows, and we previously planned a loyalty/rewards feature. However, from the customer side there are major missing experience gaps:

1. Customers cannot clearly see reviews for stays.
2. Customers cannot rate or review a stay after completing a booking.
3. The rewards/loyalty area does not explain how rewards work.
4. Customers cannot see their current rewards level/tier.
5. Customers cannot see points, progress, benefits, or how to earn/redeem rewards.

The goal is to upgrade the **customer experience** so it feels like a professional booking platform similar to Booking.com, Airbnb, Hotels.com, and other top hospitality apps, while keeping our own brand identity and local Oman-focused stay experience.

Do not break existing booking, property, owner, admin, authentication, payment, or language functionality.

---

# Main Goal

Create a complete customer-facing system for:

- Stay reviews and ratings
- Post-stay review submission
- Review visibility on listing pages
- Review summaries and trust signals
- Rewards explanation
- Rewards tier/level progress
- Points earning and redemption visibility
- Customer loyalty dashboard
- Reward-related booking guidance

The customer should immediately understand:

- Is this stay trusted?
- What did other guests say?
- What is the rating?
- Can I leave a review?
- What rewards level am I?
- How many points do I have?
- How do I earn rewards?
- How can I redeem rewards?
- What benefits do I get at the next level?

---

# Part 1 — Customer Reviews & Ratings

## 1. Stay Listing Cards

Update customer-facing property/stay cards to show review information clearly.

Each stay card should include:

- Average rating
- Number of reviews
- Short trust label
- Optional review highlight

Example:

Arabic:
- ⭐ 4.8 · 126 تقييم
- ممتاز
- ضيوف أحبوا النظافة والموقع

English:
- ⭐ 4.8 · 126 reviews
- Excellent
- Guests loved cleanliness and location

If a stay has no reviews:

Arabic:
- جديد · لا توجد تقييمات بعد

English:
- New · No reviews yet

Do not show fake reviews as real data. If mock data is needed during development, clearly keep it in a mock/service layer.

---

## 2. Stay Details Page Reviews Section

Add a full reviews section to the property/stay details page.

The section should include:

### A. Rating Summary

Show:

- Overall rating
- Total reviews
- Rating label
- Rating distribution
- Category ratings

Categories:

- Cleanliness
- Location
- Value for money
- Communication
- Check-in experience
- Accuracy of listing
- Facilities/Amenities

Arabic labels:

- النظافة
- الموقع
- القيمة مقابل السعر
- التواصل
- تجربة تسجيل الدخول
- دقة الإعلان
- المرافق والخدمات

### B. Rating Distribution

Show 5-star to 1-star distribution:

- 5 stars: 80%
- 4 stars: 15%
- 3 stars: 4%
- 2 stars: 1%
- 1 star: 0%

Use progress bars.

### C. Review List

Each review item should show:

- Guest display name
- Guest avatar/initial
- Review date
- Booking type if available
- Overall rating
- Category ratings if expanded
- Review text
- Property owner/admin response if available
- Helpful button if needed

### D. Review Filters

Add filters:

- All reviews
- Highest rated
- Lowest rated
- Most recent
- With photos
- Family stays
- Couples
- Groups

### E. Search Reviews

Allow searching review text.

Example placeholder:

Arabic: "ابحث داخل التقييمات"
English: "Search reviews"

---

## 3. Post-Stay Review Submission

Customers should be able to submit a review only after a completed eligible booking.

Eligibility rules:

- Customer must have a completed booking.
- Booking status must be Checked Out or Completed.
- Review window should be limited, for example 14 or 30 days after checkout.
- One review per booking.
- Customer cannot review cancelled/no-show bookings.

### Review Entry Points

Add review prompts in:

1. Customer dashboard
2. Booking details page
3. Completed bookings list
4. Notification center
5. Email/push reminder later if supported

Example:

Arabic:
"كيف كانت إقامتك في فيلا كتيبان الصحراء؟ شارك تقييمك وساعد ضيوف آخرين."

English:
"How was your stay at Desert Dunes Villa? Share your review and help other guests."

### Review Form Fields

The review form should include:

- Overall rating, 1 to 5 stars
- Cleanliness rating
- Location rating
- Value rating
- Communication rating
- Check-in rating
- Accuracy rating
- Facilities rating
- Review title
- Review text
- Optional photos
- Private note to owner/admin
- Would you recommend this stay? Yes/No

### Review Form UX

Make the form premium and easy:

- Step 1: Overall rating
- Step 2: Category ratings
- Step 3: Written review
- Step 4: Optional photos/private note
- Step 5: Submit confirmation

After submission:

Arabic:
"شكراً لك، تم إرسال تقييمك بنجاح وسيظهر بعد المراجعة."

English:
"Thank you. Your review has been submitted and will appear after moderation."

---

## 4. Review Moderation

Reviews should not automatically damage trust or show abusive content.

Add admin moderation support if not already available:

Statuses:

- Pending Review
- Approved
- Rejected
- Hidden
- Reported

Admin should be able to:

- Approve review
- Reject review
- Hide review
- Edit only moderation status, not customer text
- Add moderation reason
- View related booking
- View property
- View owner
- View customer

Owner should be able to:

- View reviews for their properties
- Reply publicly to approved reviews
- Report review to admin

Owner should not be able to delete customer reviews directly.

---

## 5. Review Data Model Requirements

Check existing backend/database first. If reviews table/model already exists, extend it carefully. If not, create required models/migrations/API.

Suggested review fields:

- id
- booking_id
- customer_id
- property_id
- owner_id
- overall_rating
- cleanliness_rating
- location_rating
- value_rating
- communication_rating
- checkin_rating
- accuracy_rating
- facilities_rating
- title
- comment
- private_note
- recommend_boolean
- photos_json or review_photos relation
- status
- moderation_reason
- owner_reply
- owner_reply_date
- admin_reviewed_by
- admin_reviewed_at
- created_at
- updated_at

Add validation:

- Rating must be between 1 and 5.
- Comment minimum/maximum length.
- Only eligible booking customer can create review.
- One review per booking.
- Only approved reviews appear publicly.

---

# Part 2 — Customer Rewards / Loyalty Experience

## Current Problem

The customer cannot understand:

- What the rewards program is.
- What level/tier they are currently in.
- How many points they have.
- How many points are needed for the next level.
- How to earn points.
- How to redeem points.
- What benefits they get.
- Whether a booking earns rewards.
- Whether they can apply rewards at checkout.

This must be fixed with a complete loyalty dashboard and clear reward education.

---

## 1. Rewards Entry Points

Add rewards visibility in these locations:

1. Customer dashboard/home
2. Profile/account menu
3. Booking checkout page
4. Booking confirmation page
5. Booking details page
6. Rewards dedicated page
7. Navigation item or wallet section

The customer should always be able to find rewards easily.

Suggested navigation label:

Arabic: "المكافآت"
English: "Rewards"

---

## 2. Rewards Dashboard Page

Create a dedicated customer rewards page.

### Header Section

Show:

- Current tier/level
- Current points balance
- Progress to next tier
- Points needed for next level
- Short explanation

Example Arabic:

"أنت الآن في مستوى الفضي. لديك 1,240 نقطة. تحتاج إلى 760 نقطة للوصول إلى المستوى الذهبي."

Example English:

"You are currently Silver. You have 1,240 points. Earn 760 more points to reach Gold."

### Progress Bar

Show a visual tier progress bar:

Bronze → Silver → Gold → Platinum

Arabic:

برونزي → فضي → ذهبي → بلاتيني

The current level should be highlighted.

---

## 3. Rewards Tier System

Implement or display the loyalty levels clearly.

Suggested levels:

### Bronze / برونزي

Entry level.

Benefits:

- Earn base points on eligible bookings.
- Access member-only offers.

### Silver / فضي

Requirements example:

- 2 completed bookings or 1,000 points

Benefits:

- 5% bonus points
- Early access to selected offers
- Priority support indicator

### Gold / ذهبي

Requirements example:

- 5 completed bookings or 3,000 points

Benefits:

- 10% bonus points
- Selected discount vouchers
- Flexible cancellation offers where available
- Priority support

### Platinum / بلاتيني

Requirements example:

- 10 completed bookings or 7,000 points

Benefits:

- 15% bonus points
- Exclusive seasonal offers
- Premium support
- Special partner benefits later

Important: These numbers can be configured. Do not hardcode in multiple places. Use config/constants/database settings.

---

## 4. How Rewards Work Section

Add a clear educational section called:

Arabic: "كيف تعمل المكافآت؟"
English: "How rewards work"

Explain in simple steps:

### Arabic

1. احجز إقامة مؤهلة من خلال التطبيق.
2. بعد اكتمال الإقامة، تحصل على نقاط المكافآت.
3. كلما زادت حجوزاتك، ارتفع مستواك.
4. يمكنك استخدام النقاط أو القسائم للحصول على خصومات ومزايا.
5. بعض العروض تكون مخصصة حسب المستوى.

### English

1. Book an eligible stay through the app.
2. After your stay is completed, you earn reward points.
3. The more you book, the higher your level becomes.
4. You can use points or vouchers for discounts and benefits.
5. Some offers are available only for selected levels.

---

## 5. Points System

Add visible rules:

- Points earned per booking
- Bonus points per level
- When points become available
- Points expiry if applicable
- Refund/cancellation effect

Suggested rule:

- Earn 10 points for every 1 OMR spent on eligible bookings.
- Points become available after checkout/completion.
- Cancelled bookings do not earn points.
- Refunded amount should not earn points.

Show this clearly in the UI.

Example:

Arabic:
"اكسب 10 نقاط مقابل كل 1 ر.ع من الحجوزات المؤهلة."

English:
"Earn 10 points for every 1 OMR spent on eligible bookings."

---

## 6. Rewards Activity / Points History

Add points activity table/timeline.

Each activity should show:

- Date
- Type
- Description
- Booking reference if related
- Points earned
- Points redeemed
- Status

Activity types:

- Points earned
- Points redeemed
- Bonus points
- Expired points
- Refund adjustment
- Voucher issued
- Tier upgraded

Arabic labels:

- نقاط مكتسبة
- نقاط مستخدمة
- نقاط إضافية
- نقاط منتهية
- تعديل بسبب استرداد
- قسيمة صادرة
- ترقية المستوى

---

## 7. Rewards Benefits Page/Section

Add a benefits comparison table.

Columns:

- Benefit
- Bronze
- Silver
- Gold
- Platinum

Rows:

- Base points earning
- Bonus points
- Member-only offers
- Priority support
- Exclusive vouchers
- Seasonal campaigns
- Partner benefits

Make it visually clear and mobile-friendly.

---

## 8. Rewards at Checkout

At checkout, show reward information.

If customer will earn points:

Arabic:
"ستكسب 450 نقطة بعد اكتمال هذه الإقامة."

English:
"You will earn 450 points after this stay is completed."

If customer can redeem:

- Show available points
- Show discount value
- Allow applying points/voucher
- Show final price after reward discount

Example:

Arabic:
"لديك 1,240 نقطة. يمكنك استخدام 500 نقطة للحصول على خصم 5 ر.ع."

English:
"You have 1,240 points. You can use 500 points for a 5 OMR discount."

If redemption is not implemented yet, show earning only and hide redemption action until ready.

Do not show broken or inactive reward buttons.

---

## 9. Booking Confirmation Rewards

After booking confirmation, show:

- Estimated points to earn
- When points will be added
- Tier progress impact

Example:

Arabic:
"بعد اكتمال الإقامة، ستحصل على 450 نقطة وستقترب أكثر من المستوى الذهبي."

English:
"After your stay is completed, you will earn 450 points and move closer to Gold."

---

## 10. Customer Dashboard Rewards Widget

Add a rewards widget to customer dashboard.

Show:

- Current level
- Points balance
- Progress to next level
- Next benefit
- CTA to rewards page

Example:

Arabic:
"المستوى الفضي · 1,240 نقطة · تبقى 760 نقطة للوصول إلى الذهبي"

Button:
"عرض المكافآت"

English:
"Silver · 1,240 points · 760 points to Gold"

Button:
"View rewards"

---

# Part 3 — Customer Booking History Improvements

Update customer bookings page to support reviews and rewards.

For each booking, show:

- Booking status
- Payment status
- Stay dates
- Property name
- Total paid
- Points earned or expected
- Review status

Review status examples:

- Write review
- Review submitted
- Review pending approval
- Review published
- Review window expired

Rewards status examples:

- Points pending
- Points earned
- No points due to cancellation

---

# Part 4 — Admin Requirements

Admin should be able to manage:

## Reviews

- View all reviews
- Filter by property/owner/customer/status/rating/date
- Approve/reject/hide reviews
- View reported reviews
- View owner replies

## Rewards

- View customers and reward levels
- Adjust points manually with reason
- View points history
- Configure reward rules
- Configure tiers
- Configure vouchers/promotions
- Handle disputes/refund adjustments

Add audit log for manual point adjustments.

---

# Part 5 — Owner Requirements

Owner portal should show reviews and ratings as part of the professional owner upgrade.

Owner should see:

- Average rating per property
- Review list
- Category breakdown
- Low rating alerts
- Ability to reply to approved reviews
- Review insights

Owner should not be able to modify customer rating text.

---

# Part 6 — UI/UX Requirements

## Design Style

Keep current luxury dark Diwan/Diwan Stays identity, but make the customer experience clearer and more trust-based.

Use:

- Premium rating badges
- Clear reward cards
- Tier progress bars
- Soft gold/copper accents
- Good empty states
- Helpful explanations
- Clear CTA buttons
- Mobile-first layout

## Empty States

Reviews empty state:

Arabic:
"لا توجد تقييمات بعد. كن أول من يشارك تجربته بعد إكمال الحجز."

English:
"No reviews yet. Be the first to share your experience after completing a stay."

Rewards empty state:

Arabic:
"ابدأ رحلتك مع المكافآت. احجز إقامة مؤهلة واكسب نقاطك الأولى."

English:
"Start your rewards journey. Book an eligible stay and earn your first points."

## Loading States

Add skeleton loaders for:

- Reviews
- Rating summary
- Rewards dashboard
- Points activity
- Booking history

## Error States

Add friendly error states:

- Failed to load reviews
- Failed to submit review
- Failed to load rewards
- Failed to apply reward

---

# Part 7 — Arabic/English Requirements

Ensure full bilingual support.

Arabic requirements:

- Full RTL alignment
- Correct Arabic terms
- No mixed direction issues
- Review stars and numbers display correctly
- Reward tiers translated clearly

English requirements:

- Clean hospitality wording
- Consistent terminology

Recommended Arabic terms:

- Reviews: التقييمات
- Rating: التقييم
- Rewards: المكافآت
- Points: النقاط
- Tier/Level: المستوى
- Bronze: برونزي
- Silver: فضي
- Gold: ذهبي
- Platinum: بلاتيني
- Earn points: اكسب نقاط
- Redeem points: استخدم النقاط
- Points history: سجل النقاط
- Benefits: المزايا
- How it works: كيف يعمل

---

# Part 8 — Technical Requirements

Before implementation:

1. Inspect existing customer routes/pages.
2. Inspect current property/stay detail page.
3. Inspect booking status flow.
4. Inspect existing reward/loyalty code if available.
5. Inspect database/models/API related to reviews, ratings, rewards, bookings, customers, and payments.
6. Reuse existing components and theme tokens where possible.
7. Do not break current booking flow.
8. Do not expose unapproved reviews publicly.
9. Do not allow fake review submission.
10. Do not allow customers to review stays they did not book.

---

# Part 9 — Suggested Components

Create reusable components:

- RatingStars
- RatingBadge
- ReviewSummary
- ReviewDistribution
- ReviewCard
- ReviewFilters
- ReviewFormStepper
- ReviewEligibilityPrompt
- CategoryRatingInput
- RewardsCard
- TierProgressBar
- RewardsLevelBadge
- PointsBalanceCard
- RewardsHowItWorks
- BenefitsComparisonTable
- PointsActivityTimeline
- CheckoutRewardsBox
- BookingReviewStatusBadge
- BookingRewardStatusBadge

---

# Part 10 — Suggested API/Service Layer

Use real API where available. If backend is not ready, create a clean service abstraction with mock fallback.

Suggested service methods:

## Reviews

- getPropertyReviews(propertyId, filters)
- getPropertyReviewSummary(propertyId)
- getCustomerReviewEligibility(bookingId)
- submitReview(bookingId, payload)
- getCustomerReviews()
- getOwnerPropertyReviews(propertyId)
- replyToReview(reviewId, payload)
- adminModerateReview(reviewId, payload)

## Rewards

- getCustomerRewardsSummary()
- getRewardsTiers()
- getPointsHistory()
- getCheckoutRewardEstimate(bookingPayload)
- applyRewardToCheckout(payload)
- getRewardRules()
- adminAdjustCustomerPoints(customerId, payload)

---

# Part 11 — Security & Validation

Important validation rules:

- Only authenticated customer can submit review.
- Customer must own the booking.
- Booking must be completed/checked out.
- One review per booking.
- Review must be within review window.
- Rating values must be valid.
- Public listing only shows approved reviews.
- Owner can reply only to reviews on their own property.
- Admin actions must be logged.
- Manual reward adjustments must include reason.
- Points cannot go negative unless explicitly allowed by admin rule.

---

# Part 12 — Acceptance Criteria

This feature is complete when:

1. Customers can see ratings on stay cards.
2. Customers can see full reviews on stay detail pages.
3. Stay details show rating summary and category breakdown.
4. Customers can submit a review after eligible completed bookings.
5. Customers cannot review ineligible bookings.
6. Reviews support moderation before public display.
7. Owner can view and reply to reviews.
8. Customer dashboard shows rewards summary.
9. Dedicated rewards page explains the loyalty program.
10. Customer can see current level/tier.
11. Customer can see points balance.
12. Customer can see progress to next tier.
13. Customer can see benefits for each tier.
14. Customer can see how points are earned.
15. Customer can see points history.
16. Checkout shows estimated points earned.
17. Booking history shows review and reward status.
18. Arabic RTL is clean.
19. English mode is clean.
20. Existing booking flow still works.
21. Existing owner/admin functions are not broken.

---

# Final Product Experience Goal

The customer side should feel trusted, clear, and rewarding.

When a customer opens a stay, they should immediately see whether it is trusted through reviews and ratings.

When a customer completes a stay, they should naturally be invited to rate it.

When a customer opens rewards, they should immediately understand their level, points, progress, benefits, and how to earn or use rewards.

This should make the app feel like a serious booking platform, not only a property listing system.
