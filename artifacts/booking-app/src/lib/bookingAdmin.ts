const COMMISSION_RATE = 0.12;

export const BOOKING_STATUS_GROUPS = {
  pending: ["held", "pending_payment", "draft"],
  confirmed: ["confirmed"],
  checked_in: ["checked_in"],
  completed: ["completed"],
  cancelled: ["cancelled", "expired"],
  refunded: ["refunded", "partially_refunded"],
  disputed: ["payment_failed"],
} as const;

export const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  draft: ["held", "cancelled"],
  held: ["pending_payment", "expired", "cancelled"],
  pending_payment: ["confirmed", "payment_failed", "expired", "cancelled"],
  confirmed: ["checked_in", "completed", "cancelled", "refunded", "partially_refunded"],
  checked_in: ["completed"],
  completed: ["refunded", "partially_refunded"],
  cancelled: [],
  expired: [],
  payment_failed: ["held", "pending_payment", "cancelled"],
  refunded: [],
  partially_refunded: ["refunded"],
};

export type AdminBooking = {
  id: number;
  propertyId: number;
  userId: number;
  guestName: string;
  guestEmail: string;
  guestPhone?: string | null;
  checkIn: string;
  checkOut: string;
  guests: number;
  nightPrice?: number;
  numberOfNights?: number;
  serviceFee?: number;
  totalPrice: number;
  status: string;
  paymentStatus: string;
  notes?: string | null;
  createdAt: string;
  property?: {
    name: string;
    city: string;
    hostName?: string;
    ownerId?: number | null;
  } | null;
};

export type PaymentRow = {
  id: number;
  amount: number;
  method: string;
  status: string;
  transactionRef?: string | null;
  paidAt?: string | null;
  createdAt: string;
};

export function getNights(checkIn: string, checkOut: string, fallback = 1): number {
  const nights = Math.ceil((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 86400000);
  return Math.max(fallback, nights);
}

export function computeFinancials(booking: Pick<AdminBooking, "totalPrice" | "serviceFee">) {
  const gross = booking.totalPrice ?? 0;
  const commission = booking.serviceFee && booking.serviceFee > 0
    ? booking.serviceFee
    : Math.round(gross * COMMISSION_RATE * 1000) / 1000;
  const ownerPayout = Math.max(0, Math.round((gross - commission) * 1000) / 1000);
  return { gross, commission, ownerPayout };
}

export function getAllowedStatusTargets(status: string): string[] {
  return ALLOWED_TRANSITIONS[status] ?? [];
}

export type TimelineEvent = {
  id: string;
  key: string;
  at: string;
  detail?: string;
};

export function buildBookingTimeline(
  booking: AdminBooking,
  payments: PaymentRow[],
): TimelineEvent[] {
  const events: TimelineEvent[] = [
    { id: "created", key: "booking_created", at: booking.createdAt },
  ];

  if (["pending_payment", "held"].includes(booking.status)) {
    events.push({ id: "payment-pending", key: "payment_initiated", at: booking.createdAt });
  }

  for (const p of payments) {
    if (p.status === "paid" && p.paidAt) {
      events.push({
        id: `pay-${p.id}`,
        key: "payment_confirmed",
        at: p.paidAt,
        detail: p.transactionRef ?? undefined,
      });
    }
    if (p.status === "failed") {
      events.push({ id: `pay-fail-${p.id}`, key: "payment_failed", at: p.createdAt });
    }
    if (p.status === "refunded") {
      events.push({ id: `pay-ref-${p.id}`, key: "refund_processed", at: p.paidAt ?? p.createdAt });
    }
  }

  if (booking.status === "confirmed" || booking.paymentStatus === "paid") {
    events.push({ id: "confirmed", key: "owner_notified", at: booking.createdAt });
  }
  if (booking.status === "checked_in") {
    events.push({ id: "checkin", key: "checked_in", at: booking.checkIn });
  }
  if (booking.status === "completed") {
    events.push({ id: "checkout", key: "checked_out", at: booking.checkOut });
    events.push({ id: "completed", key: "booking_completed", at: booking.checkOut });
  }
  if (booking.status === "cancelled" || booking.status === "expired") {
    events.push({ id: "cancelled", key: "booking_cancelled", at: booking.createdAt });
  }
  if (booking.status === "refunded" || booking.status === "partially_refunded") {
    events.push({ id: "refunded", key: "refund_requested", at: booking.createdAt });
  }

  return events.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
}

export function matchesStatusGroup(status: string, group: string): boolean {
  if (group === "all") return true;
  const list = BOOKING_STATUS_GROUPS[group as keyof typeof BOOKING_STATUS_GROUPS];
  return list ? (list as readonly string[]).includes(status) : status === group;
}
