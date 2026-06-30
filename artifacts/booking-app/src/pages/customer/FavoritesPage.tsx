import { Heart, Search } from "lucide-react";
import { useListProperties } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import PropertyCard from "@/components/PropertyCard";
import { useFavorites } from "@/hooks/useFavorites";
import { useLang } from "@/contexts/LanguageContext";

export default function FavoritesPage() {
  const [, navigate] = useLocation();
  const { lang } = useLang();
  const { favoriteIds } = useFavorites();
  const { data: properties = [], isLoading } = useListProperties();
  const favorites = properties.filter((property: any) => favoriteIds.includes(property.id));

  return (
    <div className="min-h-screen pb-16" style={{ background: "var(--page-gradient)" }}>
      <section className="px-4 sm:px-6 lg:px-8 py-8" style={{ background: "linear-gradient(135deg, #2A1D14 0%, #14110D 100%)" }}>
        <div className="max-w-7xl mx-auto">
          <p className="text-xs font-bold tracking-[0.3em] uppercase mb-2" style={{ color: "#C9774E" }}>
            {lang === "ar" ? "القوائم المحفوظة" : "Saved stays"}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-white">
            {lang === "ar" ? "المفضلة" : "Favorites"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm" style={{ color: "rgba(245,237,228,0.68)" }}>
            {lang === "ar"
              ? "احفظ الإقامات التي أعجبتك وقارنها لاحقاً قبل الحجز."
              : "Save stays you like and come back to compare them before booking."}
          </p>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => <div key={i} className="h-96 rounded-2xl animate-pulse bg-white/10" />)}
          </div>
        ) : favorites.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {favorites.map((property: any) => <PropertyCard key={property.id} property={property} />)}
          </div>
        ) : (
          <div className="rounded-2xl p-10 text-center" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <Heart className="w-14 h-14 mx-auto mb-4" style={{ color: "#C9774E" }} />
            <h2 className="text-xl font-bold mb-2" style={{ color: "var(--ink)" }}>
              {lang === "ar" ? "لا توجد إقامات محفوظة بعد" : "No saved stays yet"}
            </h2>
            <p className="text-sm mb-5" style={{ color: "var(--ink-soft)" }}>
              {lang === "ar"
                ? "اضغط على رمز القلب في أي إقامة لإضافتها إلى المفضلة."
                : "Tap the heart on any stay to add it to your favorites."}
            </p>
            <button
              onClick={() => navigate("/properties")}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold"
              style={{ background: "linear-gradient(135deg, #C9774E, #A85D38)", color: "#1A140F" }}
            >
              <Search className="w-4 h-4" />
              {lang === "ar" ? "تصفح الإقامات" : "Browse stays"}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
