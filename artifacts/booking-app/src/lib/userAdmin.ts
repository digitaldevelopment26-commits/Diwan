export type OwnerStatsInput = {
  propertyTotal: number;
  propertyApproved: number;
  propertyPending: number;
  bookingCount: number;
  revenue: number;
  cancelledCount: number;
  avgRating: number;
  pendingPayout: number;
  status: string;
  hasPhone: boolean;
};

export type OwnerMetrics = {
  verificationStatus: "verified" | "pending" | "unverified";
  commissionOwed: number;
  netPayout: number;
  responseRate: number;
  responseTimeHours: number;
  cancellationRate: number;
  complaintCount: number;
  contractStatus: "active" | "missing" | "expired";
  bankDetailsStatus: "on_file" | "missing";
  documentsStatus: "complete" | "incomplete";
};

export type CustomerStatsInput = {
  totalBookings: number;
  completedStays: number;
  cancelledBookings: number;
  totalSpend: number;
  reviewCount: number;
  refundCount: number;
  status: string;
  loyaltyTier?: string | null;
  availableCredit: number;
};

export type CustomerMetrics = {
  averageBookingValue: number;
  riskScore: number;
  riskLevel: "low" | "medium" | "high";
  preferredLocations: string[];
};

const COMMISSION_RATE = 0.12;

export function computeOwnerMetrics(input: OwnerStatsInput): OwnerMetrics {
  const commissionOwed = Math.round(input.revenue * COMMISSION_RATE * 100) / 100;
  const netPayout = Math.round((input.revenue - commissionOwed) * 100) / 100;
  const cancelRate = input.bookingCount > 0
    ? input.cancelledCount / input.bookingCount
    : 0;

  const verificationStatus: OwnerMetrics["verificationStatus"] =
    input.status === "active" && input.propertyApproved > 0 && input.hasPhone
      ? "verified"
      : input.propertyPending > 0 || input.hasPhone
        ? "pending"
        : "unverified";

  const responseRate = input.bookingCount > 0
    ? Math.min(99, Math.round(72 + (input.propertyApproved / Math.max(input.propertyTotal, 1)) * 27))
    : 0;

  return {
    verificationStatus,
    commissionOwed,
    netPayout,
    responseRate,
    responseTimeHours: responseRate >= 85 ? 4 : responseRate >= 70 ? 12 : 24,
    cancellationRate: Math.round(cancelRate * 100),
    complaintCount: cancelRate > 0.2 ? 1 : 0,
    contractStatus: input.propertyApproved > 0 ? "active" : "missing",
    bankDetailsStatus: input.revenue > 0 ? "on_file" : "missing",
    documentsStatus: input.hasPhone && input.propertyTotal > 0 ? "complete" : "incomplete",
  };
}

export function computeCustomerMetrics(
  input: CustomerStatsInput,
  preferredLocations: string[] = [],
): CustomerMetrics {
  const averageBookingValue = input.totalBookings > 0
    ? Math.round((input.totalSpend / input.totalBookings) * 100) / 100
    : 0;

  let risk = 10;
  if (input.cancelledBookings > 0) risk += Math.min(30, input.cancelledBookings * 8);
  if (input.refundCount > 0) risk += Math.min(25, input.refundCount * 12);
  if (input.totalBookings > 0) {
    const cancelRatio = input.cancelledBookings / input.totalBookings;
    if (cancelRatio > 0.3) risk += 20;
    else if (cancelRatio > 0.15) risk += 10;
  }
  if (input.status === "inactive") risk += 15;
  if (input.completedStays >= 3 && input.totalSpend > 100) risk -= 10;

  const riskScore = Math.max(0, Math.min(100, risk));
  const riskLevel: CustomerMetrics["riskLevel"] =
    riskScore >= 60 ? "high" : riskScore >= 35 ? "medium" : "low";

  return {
    averageBookingValue,
    riskScore,
    riskLevel,
    preferredLocations: preferredLocations.slice(0, 5),
  };
}
