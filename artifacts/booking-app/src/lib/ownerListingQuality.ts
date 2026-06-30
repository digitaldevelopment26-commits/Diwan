import type { TKey } from "@/i18n/translations";

export type ListingQualityInput = {
  description: string;
  nameAr?: string | null;
  amenities: string[];
  images: string[];
  pricePerNight: number;
  latitude?: number | null;
  longitude?: number | null;
  policyCount: number;
  reviewCount: number;
  rating: number;
  hasRecentBookings?: boolean;
};

export type ListingQualityResult = {
  score: number;
  status: "excellent" | "good" | "fair" | "needs_work";
  improvements: TKey[];
};

const IMPROVEMENT_KEYS: Record<string, TKey> = {
  photos: "owner_quality_photos",
  description: "owner_quality_description",
  name_ar: "owner_quality_name_ar",
  amenities: "owner_quality_amenities",
  policies: "owner_quality_policies",
  price: "owner_quality_price",
  location: "owner_quality_location",
  availability: "owner_quality_availability",
  reviews: "owner_quality_reviews",
};

export function computeOwnerListingQuality(input: ListingQualityInput): ListingQualityResult {
  const improvements: TKey[] = [];
  let score = 0;

  const imageCount = input.images.length;
  if (imageCount >= 8) score += 25;
  else if (imageCount >= 4) score += 18;
  else if (imageCount >= 1) score += 10;
  else improvements.push(IMPROVEMENT_KEYS.photos);

  const descLen = (input.description ?? "").trim().length;
  if (descLen >= 200) score += 15;
  else if (descLen >= 80) score += 10;
  else improvements.push(IMPROVEMENT_KEYS.description);
  if (!input.nameAr?.trim()) improvements.push(IMPROVEMENT_KEYS.name_ar);

  if (input.amenities.length >= 6) score += 15;
  else if (input.amenities.length >= 3) score += 10;
  else improvements.push(IMPROVEMENT_KEYS.amenities);

  if (input.policyCount > 0) score += 10;
  else improvements.push(IMPROVEMENT_KEYS.policies);

  if (input.pricePerNight > 0) score += 10;
  else improvements.push(IMPROVEMENT_KEYS.price);

  if (input.hasRecentBookings) score += 10;
  else improvements.push(IMPROVEMENT_KEYS.availability);

  if (input.latitude && input.longitude) score += 10;
  else improvements.push(IMPROVEMENT_KEYS.location);

  if (input.reviewCount > 0) score += Math.min(5, Math.round(input.rating));
  else improvements.push(IMPROVEMENT_KEYS.reviews);

  const finalScore = Math.max(0, Math.min(100, Math.round(score)));
  const status: ListingQualityResult["status"] =
    finalScore >= 85 ? "excellent"
      : finalScore >= 70 ? "good"
        : finalScore >= 50 ? "fair"
          : "needs_work";

  return {
    score: finalScore,
    status,
    improvements: [...new Set(improvements)].slice(0, 3),
  };
}

export const QUALITY_STATUS_COLOR: Record<ListingQualityResult["status"], string> = {
  excellent: "#166534",
  good: "#1e40af",
  fair: "#854d0e",
  needs_work: "#991b1b",
};
