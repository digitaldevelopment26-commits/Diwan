# Diwan / Rentom Admin Portal Pro Upgrade Prompt

## Objective

Upgrade the current admin portal from a basic management dashboard into a high-end professional booking platform admin system similar in quality, control, and insight level to major booking platforms such as Booking.com, Airbnb admin/extranet tools, and modern SaaS analytics dashboards.

The admin portal must become the main command center for managing the full business operation, including bookings, properties, owners, customers, payments, payouts, reviews, rewards, support, risk, reports, and platform settings.

The current admin pages are clean but basic. The new version must provide full control, operational visibility, business intelligence, and professional admin workflows.

---

## Current Problem

The existing admin portal currently includes basic sections such as:

- Dashboard
- Users
- Properties
- Bookings
- Reports
- Settings

However, the portal is missing the depth required for a real booking business. It does not yet provide enough insights, alerts, analytics, controls, approval workflows, or operational tools.

The admin should not only view data. The admin should clearly understand:

- What is happening now
- What needs attention
- What is performing well
- What is risky
- What needs approval
- What requires admin action
- How much revenue the platform is generating
- Which properties and owners are performing best
- Which customers, bookings, or payments need review

---

## Target Standard

The new admin portal should feel like a combination of:

- Booking.com operations dashboard
- Airbnb-style property and booking control
- Stripe-style finance dashboard
- Modern SaaS analytics portal
- Enterprise-grade admin control center

The design should remain aligned with the Diwan/Rentom brand identity, Arabic RTL support, and premium hospitality style.

---

# 1. Admin Dashboard Upgrade

## Goal

Create a professional admin command center that gives the admin instant visibility into the platform health, revenue, operations, risks, and required actions.

## Dashboard Sections

### 1.1 Top KPI Cards

Replace the basic cards with advanced KPI cards.

Each KPI card should include:

- Main value
- Supporting subtitle
- Percentage change compared to previous period
- Mini trend sparkline
- Status indicator: good, warning, critical
- Click action to open related page

Required KPI cards:

- Gross Booking Value
- Platform Net Revenue
- Platform Commission
- Total Bookings
- Confirmed Bookings
- Pending Bookings
- Cancelled Bookings
- Active Properties
- Pending Property Approvals
- Active Owners
- Active Customers
- Average Booking Value
- Occupancy Rate
- Average Customer Rating
- Owner Response Rate
- Refund Requests
- Pending Payouts

Example card:

```text
Total Revenue: 827 OMR
+18% from last month
4 pending payouts
2 refunds under review
```

---

### 1.2 Action Required Panel

Add a high-priority section called **Needs Your Attention**.

This section should show operational items that require admin action.

Examples:

- 3 properties waiting approval
- 2 bookings pending confirmation
- 1 payment issue
- 4 customer complaints
- 2 owner verification requests
- 1 suspicious booking
- 5 reviews pending moderation
- 3 refund requests
- 2 payout issues

Each item should include:

- Priority level
- Related entity
- Date/time
- Quick action button
- Link to details

Priority types:

- Critical
- High
- Medium
- Low

---

### 1.3 Charts and Analytics

Add professional dashboard charts:

- Revenue trend chart by day/month
- Booking trend chart
- Booking status distribution
- Revenue by property
- Revenue by owner
- Revenue by location
- Occupancy trend
- Cancellation trend
- New users trend
- Property approval trend

Charts should support:

- Date range selector
- Daily / weekly / monthly view
- Export to PDF/CSV
- RTL labels
- Empty state when no data exists

---

### 1.4 Recent Activity Feed

Add a real-time activity feed showing:

- New booking created
- Payment received
- Property submitted
- Property approved/rejected
- User registered
- Review submitted
- Refund requested
- Owner payout processed
- Admin action performed

Each activity item should include:

- Icon
- Action title
- Related user/property/booking
- Timestamp
- Status badge
- Link to details

---

### 1.5 Top Performance Tables

Add compact insight tables:

- Top performing properties
- Top owners by revenue
- Highest booked locations
- Lowest rated properties
- Customers with highest spend
- Properties with low occupancy
- Bookings requiring review

Each table should include quick actions and links to the full details page.

---

# 2. Booking Management Upgrade

## Goal

The booking page must become a complete booking operations center, not just a list.

## Booking List Requirements

Each booking should show:

- Booking ID
- Customer name
- Customer email/phone
- Property name
- Owner name
- Check-in date
- Check-out date
- Number of nights
- Number of guests
- Booking amount
- Platform commission
- Owner payout amount
- Payment status
- Booking status
- Cancellation/refund status
- Created date
- Source: web, mobile, admin, owner
- Risk flag if applicable

## Booking Statuses

Support the following statuses:

- Pending
- Confirmed
- Paid
- Checked-in
- Completed
- Cancelled
- Refunded
- No-show
- Disputed

## Payment Statuses

Support:

- Pending
- Paid
- Failed
- Refunded
- Partially refunded
- Payout pending
- Payout completed

## Booking Filters

Add advanced filters:

- Date range
- Booking status
- Payment status
- Customer
- Owner
- Property
- City / Wilayat
- Booking amount range
- Created date
- Check-in date
- Check-out date
- Risk status
- Source

## Booking Detail Drawer/Page

Clicking a booking should open a full detail drawer or page with:

- Booking summary
- Customer details
- Property details
- Owner details
- Payment breakdown
- Commission breakdown
- Timeline
- Notes
- Support tickets
- Refund/cancellation history
- Audit history

## Booking Timeline

Show timeline events:

- Booking created
- Payment initiated
- Payment confirmed
- Owner notified
- Owner confirmed
- Customer checked in
- Customer checked out
- Booking completed
- Review submitted
- Payout processed

## Booking Admin Actions

Admin should be able to:

- Confirm booking
- Cancel booking
- Mark as paid
- Mark as checked-in
- Mark as completed
- Mark as no-show
- Issue refund
- Contact customer
- Contact owner
- Add internal note
- View payment log
- View audit log

---

# 3. Property Management Upgrade

## Goal

The property management page must help admins review, approve, monitor, and improve every property listed on the platform.

## Property Card/List Requirements

Each property should show:

- Property name
- Property type
- Location
- Owner
- Price per night
- Approval status
- Active/inactive status
- Rating
- Number of reviews
- Number of bookings
- Total revenue
- Occupancy rate
- Last booking date
- Last updated date
- Image quality indicator
- Completeness score
- Property health score

## Property Health Score

Add a property health score based on:

- Profile completeness
- Number and quality of photos
- Calendar availability
- Pricing setup
- Policies setup
- Owner verification
- Reviews
- Cancellation rate
- Occupancy performance
- Response time

Score example:

```text
Property Health Score: 82/100
Status: Good
Needs improvement: Add more photos, update cancellation policy
```

## Property Approval Workflow

Add a proper approval workflow:

1. Property submitted
2. Basic details checked
3. Location verified
4. Photos reviewed
5. Price checked
6. Policies reviewed
7. Owner verification checked
8. Final approval decision

Admin actions:

- Approve property
- Reject property
- Request changes
- Suspend property
- Reactivate property
- Feature property
- Mark as recommended
- Add internal note

## Property Detail Page

Each property should have a detail page with tabs:

- Overview
- Photos
- Pricing
- Availability calendar
- Bookings
- Reviews
- Owner details
- Documents
- Approval checklist
- Performance
- Internal notes
- Audit log

---

# 4. Owner Management

## Goal

Owners should have a dedicated management module separate from customers.

## Owner Profile Requirements

Each owner profile should show:

- Owner name
- Email
- Phone
- Verification status
- Number of properties
- Active properties
- Pending properties
- Total revenue generated
- Commission owed to platform
- Net payout amount
- Pending payouts
- Average rating
- Response rate
- Response time
- Cancellation rate
- Complaint count
- Contract status
- Bank details status
- Documents status

## Owner Actions

Admin should be able to:

- Verify owner
- Request missing documents
- Suspend owner
- Reactivate owner
- View owner properties
- View payout history
- View complaints
- Send message
- Add internal note
- Export owner report

---

# 5. Customer Management

## Goal

Customers should have a complete operational profile, not just a row in the users table.

## Customer Profile Requirements

Each customer profile should show:

- Customer name
- Email
- Phone
- Account status
- Total bookings
- Completed stays
- Cancelled bookings
- Total spend
- Average booking value
- Reward level
- Loyalty points
- Reviews submitted
- Complaints submitted
- Refund history
- Risk score
- Last login
- Registration date
- Preferred locations

## Customer Actions

Admin should be able to:

- View bookings
- Adjust loyalty points
- Issue voucher
- Suspend customer
- Reactivate customer
- Send message
- View support tickets
- Add internal note
- View audit log

---

# 6. Finance, Payments, and Payouts

## Goal

Create a full finance control center for platform revenue, owner payouts, refunds, and payment issues.

## Finance Dashboard Requirements

Show:

- Gross Booking Value
- Platform Commission
- Owner Payout Amount
- Net Platform Revenue
- Refunds
- Cancelled Revenue
- Pending Payments
- Failed Payments
- Paid Bookings
- Pending Payouts
- Completed Payouts
- Payment method breakdown
- Monthly revenue trend

## Revenue Reports

Reports should include:

- Revenue by property
- Revenue by owner
- Revenue by location
- Revenue by month
- Revenue by booking source
- Commission by owner
- Refund report
- Cancelled booking report

## Payout Management

Each owner payout should show:

- Owner
- Property
- Booking reference
- Gross booking value
- Platform commission
- Net payout
- Payout status
- Bank account status
- Payment reference
- Payout date
- Admin note

Payout statuses:

- Pending
- Approved
- On hold
- Paid
- Failed

Admin actions:

- Approve payout
- Mark payout as paid
- Hold payout
- Export payout report
- Add payout note

---

# 7. Reviews and Ratings Management

## Goal

Add a full reviews and ratings system for customer trust and platform quality.

## Admin Review Management

The admin should manage:

- All reviews
- Pending reviews
- Approved reviews
- Hidden reviews
- Reported reviews
- Low-rating alerts
- Property rating averages
- Owner rating averages
- Customer review history

## Review Data

Each review should include:

- Customer
- Property
- Owner
- Booking reference
- Rating score
- Review text
- Review photos if available
- Date submitted
- Status
- Report count

## Admin Actions

Admin should be able to:

- Approve review
- Hide review
- Reject review
- Mark as reported
- Reply as admin
- Contact customer
- Contact owner
- Add internal moderation note

---

# 8. Loyalty and Rewards Admin

## Goal

Create a full admin module to control the loyalty/rewards program.

## Reward Configuration

Admin should manage:

- Reward levels
- Point earning rules
- Point redemption rules
- Referral rewards
- Seasonal campaigns
- Voucher rules
- Expiry rules
- Manual point adjustments
- Customer reward level
- Campaign performance

## Suggested Reward Levels

- Bronze
- Silver
- Gold
- Platinum

Each level should define:

- Required bookings
- Required spend
- Points required
- Benefits
- Discount percentage
- Free cancellation benefits
- Early access benefits
- Priority support

## Customer Reward Profile

For each customer, show:

- Current level
- Points balance
- Points earned
- Points redeemed
- Points expired
- Next level progress
- Available rewards
- Reward history

Admin actions:

- Add points
- Remove points
- Upgrade level
- Issue voucher
- Cancel voucher
- View reward history

---

# 9. Support and Dispute Center

## Goal

Create a professional support center for handling platform issues.

## Support Ticket Types

Support should cover:

- Customer complaints
- Owner complaints
- Refund requests
- Payment disputes
- Booking issues
- Property quality complaints
- Damage reports
- No-show cases
- Cancellation disputes
- Technical issues

## Ticket Fields

Each ticket should include:

- Ticket ID
- Type
- Priority
- Status
- Customer
- Owner
- Property
- Booking reference
- Assigned admin
- Created date
- Last update
- Description
- Attachments
- Internal notes
- Resolution notes

## Ticket Statuses

- Open
- In progress
- Waiting for customer
- Waiting for owner
- Escalated
- Resolved
- Closed

## Support Actions

Admin should be able to:

- Assign ticket
- Change status
- Add internal note
- Contact customer
- Contact owner
- Attach files
- Link booking
- Issue refund if needed
- Close ticket

---

# 10. Map and Location Intelligence

## Goal

Add map-based admin intelligence to understand property distribution and market demand.

## Map Features

Show properties on a map with filters for:

- Approved properties
- Pending properties
- Suspended properties
- High-performing properties
- Low-performing properties
- High revenue areas
- Low supply areas
- High demand areas

Each map marker should show:

- Property name
- Owner
- Price
- Rating
- Revenue
- Occupancy
- Status
- Quick view button

## Location Analytics

Add insights for:

- Most booked locations
- Highest revenue locations
- Locations with low supply
- Locations with many searches but few properties
- Locations with high cancellation rate

---

# 11. Reports and Business Intelligence

## Goal

Make the reports module a true business intelligence section.

## Required Reports

Add reports for:

- Revenue report
- Booking report
- Property performance report
- Owner performance report
- Customer growth report
- Cancellation report
- Refund report
- Occupancy report
- Location demand report
- Review and rating report
- Loyalty performance report
- Support ticket report

## Report Features

Each report should support:

- Date range filtering
- Export to CSV
- Export to PDF
- Print view
- Chart view
- Table view
- Comparison with previous period
- Arabic RTL layout

---

# 12. Admin Roles, Permissions, and Audit Logs

## Goal

Add enterprise-grade security and accountability.

## Admin Roles

Create role-based access control for:

- Super Admin
- Operations Admin
- Finance Admin
- Support Admin
- Property Reviewer
- Content Moderator
- Read-only Admin

## Permission Areas

Permissions should control access to:

- Dashboard
- Bookings
- Properties
- Owners
- Customers
- Payments
- Payouts
- Reviews
- Rewards
- Support
- Reports
- Settings
- Audit logs

## Audit Logs

Track all critical admin actions:

- Login/logout
- User status changes
- Property approval/rejection
- Booking status changes
- Payment changes
- Refund actions
- Payout actions
- Review moderation
- Reward point adjustments
- Settings changes

Each audit log should include:

- Admin user
- Action type
- Related entity
- Old value
- New value
- Timestamp
- IP/device if available

---

# 13. Navigation Structure

Replace the current simple navigation with a more professional structure.

Recommended admin navigation:

1. Dashboard
2. Bookings
3. Properties
4. Owners
5. Customers
6. Payments & Payouts
7. Reviews
8. Rewards
9. Support
10. Reports
11. Map Intelligence
12. Admin Users
13. Settings
14. Audit Logs

Important: Split the current Users section into:

- Customers
- Owners
- Admin Users

This will make the portal clearer and more professional.

---

# 14. Design and UX Requirements

## Visual Direction

Keep the Diwan premium hospitality identity but make the interface more professional and data-rich.

Design should feel:

- Premium
- Modern
- Clean
- Enterprise-ready
- Data-driven
- Arabic-first
- Booking-platform level

## UI Components Needed

Use:

- Advanced KPI cards
- Charts
- Tables
- Status badges
- Right-side detail drawers
- Timeline components
- Admin notes
- Quick action buttons
- Smart filters
- Search bars
- Empty states
- Loading skeletons
- Confirmation modals
- Export buttons
- Notification center
- Alert banners

## RTL and Language

The portal must support:

- Arabic RTL layout
- English LTR layout
- Proper number and currency formatting
- Correct date formatting
- Language toggle
- No broken alignment between Arabic and English

## Responsive Design

The admin portal should work on:

- Desktop
- Laptop
- Tablet
- Mobile responsive view

Desktop should be the priority, but responsive behavior must not break.

---

# 15. Page-by-Page Upgrade Requirements

## 15.1 Dashboard Page

Add:

- KPI cards
- Action required panel
- Revenue chart
- Booking chart
- Booking funnel
- Top properties
- Top owners
- Recent bookings
- Recent activity
- Pending approvals
- Alerts

## 15.2 Users Page

Refactor into:

- Customers page
- Owners page
- Admin users page

Add filters, detail drawers, actions, status management, and full profiles.

## 15.3 Properties Page

Add:

- Property health score
- Approval workflow
- Advanced filters
- Grid/table toggle
- Detail drawer
- Approval checklist
- Performance metrics
- Owner relation
- Admin notes

## 15.4 Bookings Page

Add:

- Advanced booking list
- Status filters
- Payment filters
- Booking timeline
- Booking detail drawer
- Admin actions
- Refund/cancellation handling

## 15.5 Reports Page

Upgrade to:

- Finance dashboard
- Revenue analytics
- Exportable reports
- Charts
- Owner payout reports
- Property performance reports

## 15.6 Settings Page

Add settings for:

- Platform commission
- Payment gateway
- Cancellation policies
- Booking rules
- Reward rules
- Review moderation
- Email/SMS notifications
- Admin roles
- Language settings
- Branding settings

---

# 16. Implementation Phases

## Phase 1: Admin Dashboard Pro Upgrade

Implement:

- Advanced KPI cards
- Action required panel
- Revenue trend chart
- Booking status chart
- Top properties
- Recent bookings
- Pending approvals
- Recent activity feed

## Phase 2: Booking Control Center

Implement:

- Advanced booking filters
- Booking detail drawer
- Booking status management
- Payment status tracking
- Booking timeline
- Refund/cancellation actions

## Phase 3: Property Approval and Performance

Implement:

- Property health score
- Approval checklist
- Request changes workflow
- Property detail tabs
- Performance metrics
- Internal notes

## Phase 4: Owners and Customers Split

Implement:

- Separate owners module
- Separate customers module
- Admin users module
- Full user profiles
- Role-based actions

## Phase 5: Finance and Payouts

Implement:

- Revenue breakdown
- Commission tracking
- Owner payout management
- Payment logs
- Exportable financial reports

## Phase 6: Reviews, Rewards, and Support

Implement:

- Review moderation
- Rating analytics
- Loyalty admin
- Reward rules
- Support ticket center
- Dispute handling

## Phase 7: Advanced Intelligence

Implement:

- Map intelligence
- Occupancy analytics
- Demand by location
- Owner performance intelligence
- Customer segmentation
- Risk/fraud alerts

---

# 17. Technical Requirements

## Code Quality

- Do not break existing functionality.
- Preserve current routes where possible.
- Reuse current data models if available.
- Add new models only when required.
- Keep components reusable.
- Keep UI consistent across all admin pages.
- Ensure Arabic/English language support works correctly.
- Ensure RTL/LTR switching works correctly.
- Use clean state management.
- Add proper loading and error states.
- Add empty states for no data.
- Add confirmation before destructive actions.

## Data Handling

Where real data is not yet available, create temporary/mock computed values but structure the code so it can later connect to real backend fields.

Examples:

- Occupancy rate
- Property health score
- Owner response rate
- Risk score
- Review score
- Payout status

Do not hard-code values permanently. Use functions/helpers so real data can replace mock values later.

---

# 18. Acceptance Criteria

The upgrade is successful when:

- Admin dashboard looks like a professional booking platform control center.
- Admin can clearly see revenue, bookings, properties, users, owners, and urgent actions.
- Admin can filter and manage bookings professionally.
- Admin can review and control property approval workflows.
- Owners, customers, and admin users are clearly separated.
- Finance and payout information is visible and exportable.
- Reviews and rewards have proper admin management sections.
- Support/dispute workflows are available.
- Reports provide useful insights, not just static numbers.
- UI is premium, responsive, RTL-ready, and consistent with Diwan branding.
- Existing functionality remains working.

---

# Final Direction

Transform the current admin portal into a real booking business operating system.

The admin should be able to run the entire Diwan/Rentom platform from this portal, including:

- Revenue control
- Booking control
- Property approval
- Owner management
- Customer management
- Payment and payout tracking
- Review moderation
- Reward management
- Support and dispute handling
- Reports and analytics
- Platform settings
- Audit and security

This should become the professional backbone of the booking platform.
