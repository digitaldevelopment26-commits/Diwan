/**
 * Lightweight smoke test for owner listing quality scoring (mirrors api-server logic).
 * Run: pnpm run test:owner-quality
 */

function computeListingQuality(input) {
  const improvements = [];
  let score = 0;
  const imageCount = input.images.length;
  if (imageCount >= 8) score += 25;
  else if (imageCount >= 4) score += 18;
  else if (imageCount >= 1) score += 10;
  else improvements.push("photos");

  const descLen = (input.description ?? "").trim().length;
  if (descLen >= 200) score += 15;
  else if (descLen >= 80) score += 10;
  else improvements.push("description");
  if (!input.nameAr?.trim()) improvements.push("name_ar");

  if (input.amenities.length >= 6) score += 15;
  else if (input.amenities.length >= 3) score += 10;
  else improvements.push("amenities");

  if (input.policyCount > 0) score += 10;
  else improvements.push("policies");
  if (input.pricePerNight > 0) score += 10;
  else improvements.push("price");
  if (input.hasRecentBookings) score += 10;
  else improvements.push("availability");
  if (input.latitude && input.longitude) score += 10;
  else improvements.push("location");
  if (input.reviewCount > 0) score += Math.min(5, Math.round(input.rating));
  else improvements.push("reviews");

  return { score: Math.min(100, score), improvements };
}

const strong = computeListingQuality({
  description: "x".repeat(220),
  nameAr: "عقار",
  amenities: ["a", "b", "c", "d", "e", "f"],
  images: Array(8).fill("img"),
  pricePerNight: 50,
  latitude: 23.5,
  longitude: 58.4,
  policyCount: 4,
  reviewCount: 5,
  rating: 4.5,
  hasRecentBookings: true,
});

const weak = computeListingQuality({
  description: "short",
  nameAr: null,
  amenities: [],
  images: [],
  pricePerNight: 0,
  latitude: null,
  longitude: null,
  policyCount: 0,
  reviewCount: 0,
  rating: 0,
  hasRecentBookings: false,
});

let failed = 0;
if (strong.score < 80) {
  console.error("FAIL: strong listing should score >= 80, got", strong.score);
  failed++;
}
if (weak.score > 10) {
  console.error("FAIL: weak listing should score <= 10, got", weak.score);
  failed++;
}
if (weak.improvements.length < 5) {
  console.error("FAIL: weak listing should have many improvement suggestions");
  failed++;
}

if (failed === 0) {
  console.log("owner listing quality tests passed");
  console.log("  strong:", strong.score);
  console.log("  weak:", weak.score, weak.improvements.length, "improvements");
} else {
  process.exit(1);
}
