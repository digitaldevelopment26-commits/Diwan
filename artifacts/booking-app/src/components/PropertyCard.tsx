import { Link } from "wouter";
import { Star, MapPin, Users, Bed, ArrowRight, Heart } from "lucide-react";
import Price from "@/components/Price";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import { ratingLabel } from "@/components/ReviewExperience";
import { useFavorites } from "@/hooks/useFavorites";

interface Property {
  id: number;
  name: string;
  nameAr?: string | null;
  type: string;
  city: string;
  pricePerNight: number;
  maxGuests: number;
  bedrooms: number;
  rating: number;
  reviewCount: number;
  images: string[];
  featured: boolean;
}

interface PropertyCardProps {
  property: Property;
}

const TYPE_CONFIG: Record<string, { bg: string; text: string; border?: string; label?: string }> = {
  hotel:     { bg: "#C9774E",               text: "#1A140F" },
  chalet:    { bg: "var(--gold)",           text: "#1A140F" },
  villa:     { bg: "rgba(20,17,13,0.85)",   text: "#E8C170", border: "rgba(232,193,112,0.4)" },
  apartment: { bg: "rgba(245,237,228,0.08)", text: "#F5EDE4", border: "rgba(245,237,228,0.18)" },
};

const TYPE_KEY_MAP: Record<string, Parameters<typeof tr>[0]> = {
  chalet: "type_chalet", villa: "type_villa", hotel: "type_hotel", apartment: "type_apartment",
};

export default function PropertyCard({ property }: PropertyCardProps) {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);

  const image = property.images?.[0] || "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800";
  const typeConfig = TYPE_CONFIG[property.type] ?? TYPE_CONFIG.apartment;
  const typeLabel = TYPE_KEY_MAP[property.type] ? t(TYPE_KEY_MAP[property.type]) : property.type;
  const displayName = lang === "ar" && property.nameAr ? property.nameAr : property.name;
  const { isFavorite, toggleFavorite } = useFavorites();
  const saved = isFavorite(property.id);

  return (
    <Link href={`/properties/${property.id}`} className="group block">
      <div
        className="hover-lift overflow-hidden"
        style={{
          background: "var(--surface)",
          borderRadius: 20,
          border: "1px solid rgba(var(--ink-rgb),0.08)",
          boxShadow: "0 2px 12px rgba(0,0,0,0.35), 0 1px 3px rgba(0,0,0,0.20)",
          transition: "transform 0.35s cubic-bezier(0.22,1,0.36,1), box-shadow 0.35s cubic-bezier(0.22,1,0.36,1)" }}
        onMouseEnter={e => {
          const el = e.currentTarget as HTMLDivElement;
          el.style.transform = "translateY(-5px)";
          el.style.boxShadow = "0 20px 48px rgba(0,0,0,0.5), 0 0 0 1px rgba(201,119,78,0.30)";
        }}
        onMouseLeave={e => {
          const el = e.currentTarget as HTMLDivElement;
          el.style.transform = "translateY(0)";
          el.style.boxShadow = "0 2px 12px rgba(0,0,0,0.35), 0 1px 3px rgba(0,0,0,0.20)";
        }}
      >
        {/* Image */}
        <div className="relative overflow-hidden" style={{ height: 264, borderRadius: "20px 20px 0 0" }}>
          <img
            src={image}
            alt={displayName}
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.07]"
            onError={(e) => { (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800"; }}
          />
          {/* Gradient */}
          <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(10,8,6,0.65) 0%, rgba(0,0,0,0.08) 45%, transparent 100%)" }} />

          {/* Type badge */}
          <div className="absolute top-3.5 start-3.5">
            <span
              className="text-xs font-semibold px-3 py-1 rounded-full"
              style={{
                background: typeConfig.bg,
                color: typeConfig.text,
                border: typeConfig.border ? `1px solid ${typeConfig.border}` : "none",
                letterSpacing: "0.03em" }}
            >
              {typeLabel}
            </span>
          </div>

          {/* Featured badge */}
          {property.featured && (
            <div className="absolute top-3.5 end-14">
              <span
                className="text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1"
                style={{ background: "rgba(232,193,112,0.95)", color: "#1A140F", backdropFilter: "blur(4px)" }}
              >
                ✦ {t("featured_badge")}
              </span>
            </div>
          )}
          <button
            type="button"
            aria-label={saved ? "Remove from favorites" : "Save to favorites"}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              toggleFavorite(property.id);
            }}
            className="absolute top-3.5 end-3.5 w-9 h-9 rounded-full flex items-center justify-center transition-transform active:scale-95"
            style={{ background: "rgba(20,17,13,0.78)", color: saved ? "#f43f5e" : "#F5EDE4", backdropFilter: "blur(8px)" }}
          >
            <Heart className={`w-4 h-4 ${saved ? "fill-current" : ""}`} />
          </button>

          {/* Rating — bottom overlay */}
          <div className="absolute bottom-3.5 end-3.5">
            <div
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full"
              style={{ background: "rgba(20,17,13,0.85)", backdropFilter: "blur(8px)" }}
            >
              {property.reviewCount > 0 ? (
                <>
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  <span className="text-xs font-bold" style={{ color: "#F5EDE4" }}>{property.rating.toFixed(1)}</span>
                  <span className="text-xs" style={{ color: "#A99987" }}>({property.reviewCount})</span>
                </>
              ) : (
                <span className="text-xs font-bold" style={{ color: "#F5EDE4" }}>{lang === "ar" ? "جديد" : "New"}</span>
              )}
            </div>
          </div>

          {/* City — bottom left */}
          <div className="absolute bottom-3.5 start-3.5">
            <div className="flex items-center gap-1">
              <MapPin className="w-3 h-3" style={{ color: "#E8C170" }} />
              <span className="text-xs font-medium text-white/90">{property.city}</span>
            </div>
          </div>
        </div>

        {/* Info */}
        <div className="px-5 pt-4 pb-4">
          {/* Name */}
          <h3
            className="leading-snug line-clamp-1 mb-1"
            style={{
              fontSize: "1.15rem",
              fontWeight: 600,
              color: "var(--ink)" }}
          >
            {displayName}
          </h3>
          {property.nameAr && lang === "en" && (
            <p className="text-[11px] mb-2" style={{ color: "var(--ink-soft)", textAlign: "right" }}>
              {property.nameAr}
            </p>
          )}

          {/* Amenities */}
          <div className="flex items-center gap-4 text-xs mb-2" style={{ color: "var(--ink-soft)" }}>
            <div className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5" style={{ color: "#C9774E" }} />
              <span>{property.maxGuests} {t("guest_p")}</span>
            </div>
            <div className="flex items-center gap-1">
              <Bed className="w-3.5 h-3.5" style={{ color: "#C9774E" }} />
              <span>{property.bedrooms} {t("bedrooms")}</span>
            </div>
          </div>
          <p className="text-xs mb-4" style={{ color: property.reviewCount > 0 ? "var(--gold)" : "var(--ink-soft)" }}>
            {property.reviewCount > 0
              ? `${ratingLabel(property.rating, lang)} · ${property.reviewCount} ${lang === "ar" ? "تقييم" : "reviews"}`
              : (lang === "ar" ? "جديد · لا توجد تقييمات بعد" : "New · No reviews yet")}
          </p>

          {/* Price + CTA */}
          <div
            className="flex items-center justify-between pt-3.5"
            style={{ borderTop: "1px solid rgba(var(--ink-rgb),0.08)" }}
          >
            <div className="flex items-baseline gap-1">
              <span
                style={{
                  fontSize: "1.4rem",
                  fontWeight: 600,
                  color: "var(--gold)",
                  lineHeight: 1 }}
              >
                <Price amount={property.pricePerNight} iconHeight={18} />
              </span>
              <span className="text-xs" style={{ color: "var(--ink-soft)" }}>{t("per_night")}</span>
            </div>
            <div
              className="flex items-center gap-1 text-xs font-semibold rounded-full px-3.5 py-1.5 transition-all duration-200"
              style={{ background: "rgba(201,119,78,0.14)", color: "#C9774E" }}
            >
              {t("view_all")}
              <ArrowRight className="w-3 h-3" />
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
