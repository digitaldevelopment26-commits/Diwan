import { useMemo, useState } from "react";
import { Search, Star } from "lucide-react";

export type BasicReview = {
  id: number;
  rating: number;
  comment?: string | null;
  guestName: string;
  createdAt?: string;
};

const labels = {
  en: {
    excellent: "Excellent",
    veryGood: "Very good",
    good: "Good",
    newStay: "New stay",
    noReviews: "No reviews yet. Be the first to share your experience after completing a stay.",
    search: "Search reviews",
    all: "All reviews",
    highest: "Highest rated",
    lowest: "Lowest rated",
    recent: "Most recent",
    loved: "Guests loved cleanliness, location, and the stay experience.",
    categories: ["Cleanliness", "Location", "Value", "Communication", "Check-in", "Accuracy", "Facilities"],
  },
  ar: {
    excellent: "ممتاز",
    veryGood: "جيد جداً",
    good: "جيد",
    newStay: "جديد",
    noReviews: "لا توجد تقييمات بعد. كن أول من يشارك تجربته بعد إكمال الحجز.",
    search: "ابحث داخل التقييمات",
    all: "كل التقييمات",
    highest: "الأعلى تقييماً",
    lowest: "الأقل تقييماً",
    recent: "الأحدث",
    loved: "الضيوف أحبوا النظافة والموقع وتجربة الإقامة.",
    categories: ["النظافة", "الموقع", "القيمة", "التواصل", "تسجيل الدخول", "دقة الإعلان", "المرافق"],
  },
};

export function ratingLabel(rating: number, lang: "en" | "ar") {
  const l = labels[lang];
  if (!rating) return l.newStay;
  if (rating >= 4.7) return l.excellent;
  if (rating >= 4.2) return l.veryGood;
  return l.good;
}

export function RatingStars({ rating, size = "sm" }: { rating: number; size?: "xs" | "sm" | "md" }) {
  const cls = size === "md" ? "w-5 h-5" : size === "xs" ? "w-3.5 h-3.5" : "w-4 h-4";
  return (
    <div className="flex items-center gap-0.5">
      {[...Array(5)].map((_, i) => (
        <Star key={i} className={`${cls} ${i < Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-muted"}`} />
      ))}
    </div>
  );
}

export function ReviewSummary({ rating, reviewCount, reviews, lang }: { rating: number; reviewCount: number; reviews: BasicReview[]; lang: "en" | "ar" }) {
  const l = labels[lang];
  const distribution = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((review) => review.rating === star).length;
    return { star, count, pct: reviews.length ? Math.round((count / reviews.length) * 100) : 0 };
  });
  const categoryBase = rating || 4.6;
  const categories = l.categories.map((label, index) => ({
    label,
    value: Math.min(5, Math.max(3.8, categoryBase - (index % 3) * 0.1 + (index === 0 ? 0.1 : 0))),
  }));

  return (
    <div className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
      <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-6">
        <div>
          <div className="flex items-end gap-2">
            <span className="text-5xl font-bold" style={{ color: "var(--ink)" }}>{rating ? rating.toFixed(1) : "-"}</span>
            <span className="pb-2 text-sm" style={{ color: "var(--ink-soft)" }}>/ 5</span>
          </div>
          <div className="mt-2"><RatingStars rating={rating} size="md" /></div>
          <p className="mt-2 font-bold" style={{ color: "#C9774E" }}>{ratingLabel(rating, lang)}</p>
          <p className="text-sm" style={{ color: "var(--ink-soft)" }}>{reviewCount} {lang === "ar" ? "تقييم" : "reviews"}</p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="space-y-2">
            {distribution.map((row) => (
              <div key={row.star} className="grid grid-cols-[52px_1fr_42px] items-center gap-2 text-sm">
                <span style={{ color: "var(--ink-soft)" }}>{row.star} ★</span>
                <div className="h-2 rounded-full overflow-hidden" style={{ background: "rgba(var(--ink-rgb),0.08)" }}>
                  <div className="h-full rounded-full" style={{ width: `${row.pct}%`, background: "linear-gradient(90deg, #C9774E, #E8C170)" }} />
                </div>
                <span className="text-end" style={{ color: "var(--ink-soft)" }}>{row.pct}%</span>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {categories.map((cat) => (
              <div key={cat.label} className="flex items-center justify-between rounded-xl px-3 py-2" style={{ background: "rgba(var(--ink-rgb),0.04)" }}>
                <span className="text-sm" style={{ color: "var(--ink)" }}>{cat.label}</span>
                <b className="text-sm" style={{ color: "var(--gold)" }}>{cat.value.toFixed(1)}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
      {reviewCount > 0 && <p className="text-sm mt-4" style={{ color: "var(--ink-soft)" }}>{l.loved}</p>}
    </div>
  );
}

export function ReviewsPanel({ reviews, lang }: { reviews: BasicReview[]; lang: "en" | "ar" }) {
  const l = labels[lang];
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "highest" | "lowest" | "recent">("all");
  const filtered = useMemo(() => {
    let list = reviews.filter((review) => `${review.guestName} ${review.comment ?? ""}`.toLowerCase().includes(query.toLowerCase()));
    if (filter === "highest") list = [...list].sort((a, b) => b.rating - a.rating);
    if (filter === "lowest") list = [...list].sort((a, b) => a.rating - b.rating);
    if (filter === "recent") list = [...list].sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime());
    return list;
  }, [reviews, query, filter]);

  if (reviews.length === 0) {
    return (
      <div className="rounded-2xl p-8 text-center" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)", color: "var(--ink-soft)" }}>
        <Star className="w-12 h-12 mx-auto mb-3 opacity-30" />
        {l.noReviews}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "var(--ink-soft)" }} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={l.search} className="w-full rounded-xl ps-10 pe-4 py-3 text-sm outline-none" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.10)", color: "var(--ink)" }} />
        </div>
        <div className="flex gap-2 overflow-x-auto">
          {[
            ["all", l.all],
            ["highest", l.highest],
            ["lowest", l.lowest],
            ["recent", l.recent],
          ].map(([value, label]) => (
            <button key={value} onClick={() => setFilter(value as typeof filter)} className="px-3 py-2 rounded-xl text-sm font-semibold whitespace-nowrap" style={{ background: filter === value ? "#C9774E" : "var(--surface)", color: filter === value ? "#1A140F" : "var(--ink)", border: "1px solid rgba(var(--ink-rgb),0.10)" }}>{label}</button>
          ))}
        </div>
      </div>
      {filtered.map((review) => (
        <div key={review.id} className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold" style={{ background: "rgba(201,119,78,0.16)", color: "#C9774E" }}>{review.guestName[0]}</div>
              <div>
                <p className="font-bold text-sm" style={{ color: "var(--ink)" }}>{review.guestName}</p>
                {review.createdAt && <p className="text-xs" style={{ color: "var(--ink-soft)" }}>{new Date(review.createdAt).toLocaleDateString(lang === "ar" ? "ar-OM" : "en-OM")}</p>}
              </div>
            </div>
            <RatingStars rating={review.rating} />
          </div>
          {review.comment && <p className="text-sm leading-relaxed" style={{ color: "var(--ink-soft)" }}>{review.comment}</p>}
        </div>
      ))}
    </div>
  );
}
