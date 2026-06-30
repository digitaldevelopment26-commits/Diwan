import { useState, lazy, Suspense } from "react";
import { Filter, X, SlidersHorizontal, Search, Map } from "lucide-react";
const MapViewModal = lazy(() => import("@/components/MapViewModal"));
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import PropertyCard from "@/components/PropertyCard";
import { useListProperties } from "@workspace/api-client-react";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import { useCurrency } from "@/contexts/CurrencyContext";

const OMAN_WILAYAT_NAMES = [
  "Muscat","Mutrah","Bawshar","Al Seeb","Quriyat","Al Amarat",
  "Salalah","Thumrait","Mirbat","Rakhyut","Dhalkut","Sadah","Al Mazyunah","Muqshin","Shalim",
  "Khasab","Bukha","Daba","Lima",
  "Buraimi","Mahadha","Al Wajaja",
  "Nizwa","Bahla","Manah","Samail","Izki","Bidbid","Adam","Al Hamra",
  "Sohar","Shinas","Liwa","Saham","Al Khaburah","As Suwayq",
  "Rustaq","Nakhal","Al Awabi","Wadi Al Maawil","Barka","Al Musannah",
  "Ibri","Yanqul","Dhank",
  "Haima","Duqm","Mahout","Al Hallaniyat",
  "Ibra","Al Mudhaibi","Al Qabil","Dima wa Al Tayyin","Wadi Bani Khalid",
  "Sur","Al Kamil wa Al Wafi","Jalan Bani Bu Hassan","Jalan Bani Bu Ali","Masirah",
];

const TYPES_EN = ["chalet","villa","hotel","apartment"];

export default function Properties() {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const { currency } = useCurrency();

  const getSearchParams = () => typeof window !== "undefined" ? new URLSearchParams(window.location.search) : new URLSearchParams();
  const sp = getSearchParams();

  const [city, setCity] = useState(sp.get("city") || "all");
  const [type, setType] = useState(sp.get("type") || "all");
  const [guests, setGuests] = useState(sp.get("guests") || "");
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 5000]);
  const [showFilters, setShowFilters] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [searchText, setSearchText] = useState("");

  const params: Record<string, string | number | boolean> = {};
  if (city && city !== "all") params.city = city;
  if (type && type !== "all") params.type = type;
  if (guests) params.guests = Number(guests);
  if (priceRange[0] > 0) params.minPrice = priceRange[0];
  if (priceRange[1] < 5000) params.maxPrice = priceRange[1];

  const { data: properties, isLoading } = useListProperties(params as any);

  const filtered = (properties ?? []).filter((p) => {
    if (!searchText) return true;
    return (
      p.name.toLowerCase().includes(searchText.toLowerCase()) ||
      p.city.toLowerCase().includes(searchText.toLowerCase()) ||
      p.description.toLowerCase().includes(searchText.toLowerCase())
    );
  });

  const clearFilters = () => {
    setCity("all"); setType("all"); setGuests(""); setPriceRange([0, 5000]); setSearchText("");
  };

  const hasFilters = (city && city !== "all") || (type && type !== "all") || guests || priceRange[0] > 0 || priceRange[1] < 5000;

  const typeLabel = (val: string) => {
    if (val === "all") return t("type_all");
    const map: Record<string, Parameters<typeof tr>[0]> = {
      chalet: "type_chalet", villa: "type_villa", hotel: "type_hotel", apartment: "type_apartment",
    };
    return map[val] ? t(map[val]) : val;
  };

  return (
    <div className="min-h-screen bg-background">
      {showMap && (
        <Suspense fallback={null}>
          <MapViewModal properties={filtered} onClose={() => setShowMap(false)} />
        </Suspense>
      )}

      <div className="bg-card border-b border-border py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold text-foreground mb-4">{t("browse_title")}</h1>
          <div className="flex gap-3 flex-wrap items-center">
            <div className="relative flex-1 min-w-64">
              <Search className="absolute start-3 top-3 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder={t("search_ph")}
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="ps-9"
              />
            </div>
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
              className={showFilters ? "border-primary text-primary bg-primary/5" : ""}
            >
              <SlidersHorizontal className="w-4 h-4 me-2" />
              {t("filters")}
              {hasFilters && <span className="ms-1.5 w-2 h-2 rounded-full bg-primary inline-block" />}
            </Button>
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="text-muted-foreground">
                <X className="w-4 h-4 me-1" />{t("clear")}
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowMap(true)}
              className="gap-1.5 font-medium"
              style={{ borderColor: "#C9774E", color: "#C9774E" }}
            >
              <Map className="w-4 h-4" />{t("map_view")}
            </Button>
          </div>

          {showFilters && (
            <div className="mt-4 p-4 bg-secondary/40 rounded-xl grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 block">{t("city_label")}</Label>
                <Select value={city} onValueChange={setCity}>
                  <SelectTrigger className="bg-card"><SelectValue placeholder={t("all_cities")} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("all_cities")}</SelectItem>
                    {OMAN_WILAYAT_NAMES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 block">{t("type_label")}</Label>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger className="bg-card"><SelectValue placeholder={t("type_all")} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("type_all")}</SelectItem>
                    {TYPES_EN.map(v => <SelectItem key={v} value={v}>{typeLabel(v)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 block">{t("min_guests")}</Label>
                <Input type="number" placeholder="e.g. 4" value={guests} onChange={(e) => setGuests(e.target.value)} min="1" max="20" className="bg-card" />
              </div>
              <div>
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 block">
                  {t("price_label")}: {currency.code} {priceRange[0].toLocaleString("en-US")} – {priceRange[1] >= 5000 ? "5,000+" : priceRange[1].toLocaleString("en-US")}
                </Label>
                <div className="px-1 py-2">
                  <Slider min={0} max={5000} step={50} value={priceRange} onValueChange={(v) => setPriceRange(v as [number, number])} className="w-full" />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isLoading ? (
          <>
            <div className="h-5 bg-muted rounded w-40 mb-6 animate-pulse" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="bg-card rounded-2xl overflow-hidden border border-card-border animate-pulse">
                  <div className="h-52 bg-muted" />
                  <div className="p-4 space-y-3">
                    <div className="h-4 bg-muted rounded w-3/4" />
                    <div className="h-3 bg-muted rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground mb-6">
              <span className="font-semibold text-foreground">{filtered.length}</span>{" "}
              {filtered.length === 1 ? t("prop_found_s") : t("prop_found_p")}
            </p>
            {filtered.length === 0 ? (
              <div className="text-center py-24">
                <Filter className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-foreground mb-2">{t("no_props")}</h3>
                <p className="text-muted-foreground mb-4">{t("adjust_filters")}</p>
                <Button onClick={clearFilters} variant="outline">{t("clear_filters")}</Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filtered.map((property) => <PropertyCard key={property.id} property={property} />)}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
