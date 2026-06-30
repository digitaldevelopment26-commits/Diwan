export const APPROVAL_STEPS = [
  "submitted",
  "basic_details",
  "location_verified",
  "photos_reviewed",
  "price_checked",
  "policies_reviewed",
  "owner_verified",
  "final_decision",
] as const;

export type ApprovalStep = (typeof APPROVAL_STEPS)[number];

export type PropertyAdminInput = {
  name: string;
  nameAr?: string | null;
  description: string;
  type: string;
  city: string;
  address: string;
  pricePerNight: number;
  maxGuests: number;
  bedrooms: number;
  bathrooms: number;
  amenities: string[];
  images: string[];
  rating: number;
  reviewCount: number;
  latitude?: number | null;
  longitude?: number | null;
  ownerId?: number | null;
  status: string;
  featured?: boolean;
};

export type PropertyPerformance = {
  bookingCount: number;
  revenue: number;
  cancelledCount: number;
  lastBookingAt: string | null;
  occupancyRate: number;
  policyCount: number;
  ownerVerified: boolean;
};

export type HealthResult = {
  score: number;
  status: "excellent" | "good" | "fair" | "needs_work";
  completeness: number;
  imageQuality: "high" | "medium" | "low";
  improvements: string[];
};

const IMPROVEMENT_KEYS: Record<string, string> = {
  photos: "admin_prop_improve_photos",
  description: "admin_prop_improve_description",
  name_ar: "admin_prop_improve_name_ar",
  location: "admin_prop_improve_location",
  policies: "admin_prop_improve_policies",
  price: "admin_prop_improve_price",
  owner: "admin_prop_improve_owner",
  reviews: "admin_prop_improve_reviews",
  occupancy: "admin_prop_improve_occupancy",
};

export function computePropertyHealth(
  property: PropertyAdminInput,
  performance: PropertyPerformance,
): HealthResult {
  const improvements: string[] = [];
  let score = 0;

  const completenessFields = [
    property.name,
    property.description,
    property.type,
    property.city,
    property.address,
    property.pricePerNight > 0,
    property.maxGuests > 0,
    property.bedrooms > 0,
    property.amenities.length > 0,
    property.images.length > 0,
  ];
  const completeness = Math.round(
    (completenessFields.filter(Boolean).length / completenessFields.length) * 100,
  );
  score += completeness * 0.25;
  if (completeness < 80) improvements.push(IMPROVEMENT_KEYS.description);
  if (!property.nameAr) improvements.push(IMPROVEMENT_KEYS.name_ar);

  const imageCount = property.images.length;
  const imageQuality: HealthResult["imageQuality"] =
    imageCount >= 6 ? "high" : imageCount >= 3 ? "medium" : "low";
  score += imageQuality === "high" ? 18 : imageQuality === "medium" ? 12 : 5;
  if (imageQuality === "low") improvements.push(IMPROVEMENT_KEYS.photos);

  if (property.pricePerNight > 0) score += 10;
  else improvements.push(IMPROVEMENT_KEYS.price);

  if (property.latitude && property.longitude) score += 8;
  else improvements.push(IMPROVEMENT_KEYS.location);

  if (performance.policyCount > 0) score += 10;
  else improvements.push(IMPROVEMENT_KEYS.policies);

  if (performance.ownerVerified) score += 8;
  else improvements.push(IMPROVEMENT_KEYS.owner);

  if (property.reviewCount > 0) {
    score += Math.min(12, property.rating * 2.4);
  } else if (property.status === "approved") {
    improvements.push(IMPROVEMENT_KEYS.reviews);
  }

  score += Math.min(10, performance.occupancyRate * 0.1);
  if (performance.occupancyRate < 30 && performance.bookingCount > 0) {
    improvements.push(IMPROVEMENT_KEYS.occupancy);
  }

  const cancelRate = performance.bookingCount > 0
    ? performance.cancelledCount / performance.bookingCount
    : 0;
  if (cancelRate > 0.25) score -= 5;

  const finalScore = Math.max(0, Math.min(100, Math.round(score)));
  const status: HealthResult["status"] =
    finalScore >= 85 ? "excellent"
      : finalScore >= 70 ? "good"
        : finalScore >= 50 ? "fair"
          : "needs_work";

  return {
    score: finalScore,
    status,
    completeness,
    imageQuality,
    improvements: [...new Set(improvements)].slice(0, 4),
  };
}

export function defaultChecklist(status: string): Record<ApprovalStep, boolean> {
  const base = Object.fromEntries(APPROVAL_STEPS.map((s) => [s, false])) as Record<ApprovalStep, boolean>;
  if (status !== "pending") {
    base.submitted = true;
  }
  return base;
}

export function mergeChecklist(
  stored: Record<string, boolean> | null | undefined,
  status: string,
): Record<ApprovalStep, boolean> {
  const base = defaultChecklist(status);
  for (const step of APPROVAL_STEPS) {
    if (stored?.[step]) base[step] = true;
  }
  if (status === "approved") {
    for (const step of APPROVAL_STEPS) base[step] = true;
  }
  return base;
}

export function checklistProgress(checklist: Record<string, boolean>): number {
  const done = APPROVAL_STEPS.filter((s) => checklist[s]).length;
  return Math.round((done / APPROVAL_STEPS.length) * 100);
}
