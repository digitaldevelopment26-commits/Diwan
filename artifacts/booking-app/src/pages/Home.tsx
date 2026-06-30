import { useState } from "react";
import { useLocation } from "wouter";
import { Search, MapPin, Calendar, Users, ArrowRight, Shield, Star, Home as HomeIcon, Tag } from "lucide-react";
import PropertyCard from "@/components/PropertyCard";
import DatePickerInput from "@/components/DatePickerInput";
import { useGetFeaturedProperties, useGetCities, useGetSiteSettings, useListOffers } from "@workspace/api-client-react";
import { useLang } from "@/contexts/LanguageContext";
import { tr, trf } from "@/i18n/translations";

const PROPERTY_TYPE_KEYS = [
  { value: "chalet",    labelKey: "type_chalet" as const },
  { value: "villa",     labelKey: "type_villa" as const },
  { value: "hotel",     labelKey: "type_hotel" as const },
  { value: "apartment", labelKey: "type_apartment" as const },
];

const OMAN_WILAYATS = [
  { en: "Muscat", ar: "مسقط" }, { en: "Mutrah", ar: "مطرح" }, { en: "Bawshar", ar: "بوشر" },
  { en: "Al Seeb", ar: "السيب" }, { en: "Quriyat", ar: "قريات" }, { en: "Al Amarat", ar: "العامرات" },
  { en: "Salalah", ar: "صلالة" }, { en: "Thumrait", ar: "ثمريت" }, { en: "Mirbat", ar: "مرباط" },
  { en: "Rakhyut", ar: "رخيوت" }, { en: "Dhalkut", ar: "ضلكوت" }, { en: "Sadah", ar: "سدح" },
  { en: "Al Mazyunah", ar: "المزيونة" }, { en: "Muqshin", ar: "مقشن" }, { en: "Shalim", ar: "شليم" },
  { en: "Khasab", ar: "خصب" }, { en: "Bukha", ar: "بخا" }, { en: "Daba", ar: "دبا" }, { en: "Lima", ar: "لمى" },
  { en: "Buraimi", ar: "البريمي" }, { en: "Mahadha", ar: "محضة" }, { en: "Al Wajaja", ar: "الوجاجة" },
  { en: "Nizwa", ar: "نزوى" }, { en: "Bahla", ar: "بهلاء" }, { en: "Manah", ar: "منح" },
  { en: "Samail", ar: "سمائل" }, { en: "Izki", ar: "إزكي" }, { en: "Bidbid", ar: "بدبد" },
  { en: "Adam", ar: "أدم" }, { en: "Al Hamra", ar: "الحمراء" },
  { en: "Sohar", ar: "صحار" }, { en: "Shinas", ar: "شناص" }, { en: "Liwa", ar: "لوى" },
  { en: "Saham", ar: "صحم" }, { en: "Al Khaburah", ar: "الخابورة" }, { en: "As Suwayq", ar: "السويق" },
  { en: "Rustaq", ar: "الرستاق" }, { en: "Nakhal", ar: "نخل" }, { en: "Al Awabi", ar: "العوابي" },
  { en: "Wadi Al Maawil", ar: "وادي المعاول" }, { en: "Barka", ar: "بركاء" }, { en: "Al Musannah", ar: "المصنعة" },
  { en: "Ibri", ar: "عبري" }, { en: "Yanqul", ar: "ينقل" }, { en: "Dhank", ar: "ضنك" },
  { en: "Haima", ar: "هيماء" }, { en: "Duqm", ar: "الدقم" }, { en: "Mahout", ar: "محوت" },
  { en: "Al Hallaniyat", ar: "الحلانيات" },
  { en: "Ibra", ar: "إبراء" }, { en: "Al Mudhaibi", ar: "المضيبي" }, { en: "Al Qabil", ar: "القابل" },
  { en: "Dima wa Al Tayyin", ar: "دماء والطائيين" }, { en: "Wadi Bani Khalid", ar: "وادي بني خالد" },
  { en: "Sur", ar: "صور" }, { en: "Al Kamil wa Al Wafi", ar: "الكامل والوافي" },
  { en: "Jalan Bani Bu Hassan", ar: "جعلان بني بو حسن" },
  { en: "Jalan Bani Bu Ali", ar: "جعلان بني بو علي" }, { en: "Masirah", ar: "مصيرة" },
];

const FEAT_KEYS = [
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-6 h-6">
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955a1.126 1.126 0 011.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75" />
      </svg>
    ),
    label: "feat1_label" as const, sub: "feat1_sub" as const,
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-6 h-6">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3C8 3 4 8 4 12h2l-3 4 3 1v2h12v-2l3-1-3-4h2c0-4-4-9-8-9z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v2M15 19v2M8 7c1-1 2-2 4-2s3 1 4 2" />
      </svg>
    ),
    label: "feat2_label" as const, sub: "feat2_sub" as const,
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-6 h-6">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
      </svg>
    ),
    label: "feat3_label" as const, sub: "feat3_sub" as const,
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-6 h-6">
        <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
      </svg>
    ),
    label: "feat4_label" as const, sub: "feat4_sub" as const,
  },
];

const PROP_TYPE_ICONS: Record<string, React.ReactNode> = {
  chalet: (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
      <path d="M10 2L2 8v10h5v-6h6v6h5V8L10 2z"/>
    </svg>
  ),
  villa: (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" className="w-4 h-4">
      <path strokeLinecap="round" d="M3 17V9L10 3l7 6v8H3z" />
      <path strokeLinecap="round" d="M8 17v-5h4v5" />
      <circle cx="10" cy="7.5" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  ),
  hotel: (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
      <rect x="3" y="4" width="14" height="14" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5"/>
      <rect x="6" y="7" width="3" height="2" rx="0.5"/>
      <rect x="11" y="7" width="3" height="2" rx="0.5"/>
      <rect x="6" y="11" width="3" height="2" rx="0.5"/>
      <rect x="11" y="11" width="3" height="2" rx="0.5"/>
      <path d="M7 18v-3h6v3" strokeWidth="1.5" stroke="currentColor" fill="none"/>
    </svg>
  ),
  apartment: (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" className="w-4 h-4">
      <rect x="2" y="3" width="16" height="15" rx="1"/>
      <path strokeLinecap="round" d="M2 8h16M2 13h16M8 8v10M12 8v10"/>
    </svg>
  ),
};

const DEFAULT_HERO = "/images/fort-hero.jpg";

/* ── Ornamental copper diamond separator ── */
const GoldDiamond = () => (
  <svg width="8" height="8" viewBox="0 0 8 8">
    <polygon points="4,0 8,4 4,8 0,4" fill="#C9774E" opacity="0.8" />
  </svg>
);

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <p style={{ fontSize: 11, letterSpacing: "0.3em", fontWeight: 700, color: "#C9774E", textTransform: "uppercase" }}>
    {children}
  </p>
);

const GoldLine = ({ width = 40, align = "left" }: { width?: number; align?: "left" | "center" }) => (
  <div className={`flex items-center gap-2 my-2.5 ${align === "center" ? "justify-center" : ""}`}>
    <div style={{ height: 1, width, background: "linear-gradient(to right, rgba(201,119,78,0.8), transparent)" }} />
    <GoldDiamond />
    <div style={{ height: 1, width: align === "center" ? width : width * 1.5, background: align === "center" ? "linear-gradient(to left, rgba(201,119,78,0.8), transparent)" : "linear-gradient(to right, rgba(201,119,78,0.7), transparent)" }} />
  </div>
);

export default function Home() {
  const [, navigate] = useLocation();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);

  const [searchCity, setSearchCity] = useState("");
  const [guests, setGuests] = useState("2");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");

  const { data: featured, isLoading: loadingFeatured } = useGetFeaturedProperties();
  const { data: cities } = useGetCities();
  const { data: settings } = useGetSiteSettings();
  const { data: offers } = useListOffers({ active: true } as any);

  const ss = settings as Record<string, string> | undefined;
  const heroImage = ss?.["hero_image_url"] ?? DEFAULT_HERO;
  const gs = (key: string, fallback: string) => ss?.[`${key}_${lang}`] ?? fallback;
  const activeOffers = (offers ?? []).filter((o: any) => o.active);

  const wilayatArMap = Object.fromEntries(OMAN_WILAYATS.map(w => [w.ar, w.en]));
  const wilayatEnToAr = Object.fromEntries(OMAN_WILAYATS.map(w => [w.en, w.ar]));
  const cityOptions = lang === "ar" ? OMAN_WILAYATS.map(w => w.ar) : OMAN_WILAYATS.map(w => w.en);

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (searchCity) {
      const englishCity = lang === "ar" ? (wilayatArMap[searchCity] ?? searchCity) : searchCity;
      params.set("city", englishCity);
    }
    if (guests) params.set("guests", guests);
    navigate(`/properties?${params.toString()}`);
  };

  return (
    <>
      {/* ════════════════════════════════════════
          HERO — Cinematic full-bleed
      ════════════════════════════════════════ */}
      <section className="relative -mt-16 flex flex-col justify-end overflow-hidden" style={{ minHeight: "calc(680px + 4rem)" }}>

        {/* Background image */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url('${heroImage}')` }}
        />

        {/* Cinematic gradient — darker at bottom for search contrast */}
        <div className="absolute inset-0" style={{
          background: "linear-gradient(to bottom, rgba(10,8,6,0.55) 0%, rgba(10,8,6,0.25) 40%, rgba(10,8,6,0.78) 100%)"
        }} />

        {/* Subtle Islamic geometric overlay */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ opacity: 0.035 }}
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <pattern id="hero-geo" width="72" height="72" patternUnits="userSpaceOnUse">
              <path d="M36,3 L42,14 L54,9 L49,21 L61,27 L49,33 L54,45 L42,40 L36,51 L30,40 L18,45 L23,33 L11,27 L23,21 L18,9 L30,14 Z"
                fill="none" stroke="white" strokeWidth="0.8"/>
              <circle cx="36" cy="27" r="3" fill="none" stroke="white" strokeWidth="0.5"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#hero-geo)"/>
        </svg>

        {/* Hero content */}
        <div className="relative z-10 w-full max-w-5xl mx-auto px-4 pb-12 pt-24 md:pt-28 text-center">

          {/* Eyebrow */}
          <div className="flex items-center justify-center gap-3 mb-5">
            <div style={{ height: 1, width: 48, background: "linear-gradient(to right, transparent, rgba(201,119,78,0.7))" }} />
            <GoldDiamond />
            <span style={{ fontSize: 11, letterSpacing: "0.35em", fontWeight: 600, color: "rgba(232,193,112,0.9)", textTransform: "uppercase" }}>
              {t("home_brand")}
            </span>
            <GoldDiamond />
            <div style={{ height: 1, width: 48, background: "linear-gradient(to left, transparent, rgba(201,119,78,0.7))" }} />
          </div>

          <h1
            className="mx-auto mb-4 text-white"
            style={{ fontSize: "clamp(2.8rem, 7vw, 5.5rem)",
              fontWeight: 500,
              lineHeight: 1.06,
              letterSpacing: "-0.01em",
              textShadow: "0 2px 24px rgba(0,0,0,0.5)",
              maxWidth: 800 }}
          >
            {gs("hero_title1", t("hero_title1"))}
            <br />
            <em style={{
              fontStyle: "italic",
              color: "#E8C170",
              fontWeight: 500,
              display: "block",
              textShadow: "0 2px 20px rgba(201,119,78,0.3)" }}>
              {gs("hero_title2", t("hero_title2"))}
            </em>
          </h1>

          <p
            className="text-base md:text-lg mb-10 max-w-lg mx-auto"
            style={{
              color: "rgba(245,237,228,0.75)",
              fontWeight: 300,
              letterSpacing: "0.02em",
              textShadow: "0 1px 8px rgba(0,0,0,0.45)" }}
          >
            {gs("hero_subtitle", t("hero_subtitle"))}
          </p>

          {/* ── Search bar ── */}
          <div
            className="rounded-2xl overflow-hidden max-w-4xl mx-auto"
            style={{
              background: "var(--surface)",
              backdropFilter: "blur(20px)",
              boxShadow: "0 24px 64px rgba(0,0,0,0.45), 0 0 0 1px rgba(201,119,78,0.25)",
              borderTop: "2px solid rgba(201,119,78,0.6)" }}
          >
            <div className="grid grid-cols-1 md:grid-cols-[1.1fr_1.2fr_1.4fr_0.8fr_auto]">
              {[
                {
                  icon: <MapPin className="w-4 h-4 shrink-0" style={{ color: "#C9774E" }} />,
                  label: t("search_where"),
                  content: (
                    <>
                      <input
                        list="cities-list"
                        placeholder={gs("search_dest_ph", t("search_dest_ph"))}
                        value={searchCity}
                        onChange={e => setSearchCity(e.target.value)}
                        className="w-full text-sm bg-transparent outline-none placeholder:text-foreground/30 mt-0.5"
                        style={{ color: "var(--ink)" }}
                      />
                      <datalist id="cities-list">
                        {cityOptions.map((c, i) => <option key={i} value={c} />)}
                      </datalist>
                    </>
                  ),
                },
                {
                  icon: <Calendar className="w-4 h-4 shrink-0" style={{ color: "#C9774E" }} />,
                  label: t("search_checkin"),
                  content: (
                    <DatePickerInput
                      variant="inline"
                      value={checkIn}
                      onChange={setCheckIn}
                      placeholder={t("datepicker_check_in")}
                      minDate={new Date().toISOString().split("T")[0]}
                    />
                  ),
                },
                {
                  icon: <Calendar className="w-4 h-4 shrink-0" style={{ color: "#C9774E" }} />,
                  label: t("search_checkout"),
                  content: (
                    <DatePickerInput
                      variant="inline"
                      value={checkOut}
                      onChange={setCheckOut}
                      placeholder={t("datepicker_check_out")}
                      minDate={checkIn || new Date().toISOString().split("T")[0]}
                    />
                  ),
                },
                {
                  icon: <Users className="w-4 h-4 shrink-0" style={{ color: "#C9774E" }} />,
                  label: t("search_guests"),
                  content: (
                    <input
                      type="number" min="1" max="20" value={guests}
                      onChange={e => setGuests(e.target.value)}
                      className="w-full text-sm bg-transparent outline-none mt-0.5"
                      style={{ color: "var(--ink)" }}
                    />
                  ),
                },
              ].map((field, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2.5 px-5 py-4"
                  style={{ borderRight: i < 3 ? "1px solid rgba(var(--ink-rgb),0.10)" : "none" }}
                >
                  {field.icon}
                  <div className="w-full">
                    <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--ink-soft)", marginBottom: 2 }}>
                      {field.label}
                    </p>
                    {field.content}
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-center px-3 py-3">
                <button
                  onClick={handleSearch}
                  className="flex items-center justify-center gap-2 w-full h-11 md:w-11 md:h-11 rounded-xl text-[#1A140F] font-semibold text-sm transition-all duration-200 hover:opacity-88 active:scale-95"
                  style={{ background: "linear-gradient(135deg, #C9774E 0%, #A85D38 100%)" }}
                >
                  <Search className="w-4 h-4" />
                  <span className="md:hidden">{t("search_btn")}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════
          OFFER BANNERS
      ════════════════════════════════════════ */}
      {activeOffers.length > 0 && (
        <section style={{ background: "var(--surface)", borderBottom: "1px solid rgba(201,119,78,0.25)" }}>
          <div className="max-w-5xl mx-auto px-4 py-3 flex flex-col sm:flex-row items-center gap-3 overflow-x-auto">
            <div className="shrink-0 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" style={{ color: "#C9774E" }} />
              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.25em", textTransform: "uppercase", color: "var(--ink-soft)" }}>
                {t("home_offers_label")}
              </span>
            </div>
            {activeOffers.map((offer: any) => (
              <div key={offer.id} className="flex items-center gap-2 shrink-0">
                {offer.discountPercent > 0 && (
                  <span className="text-xs font-bold text-[#1A140F] px-2.5 py-0.5 rounded-full" style={{ background: "#C9774E" }}>
                    {trf("home_offer_pct_off", lang, { n: offer.discountPercent })}
                  </span>
                )}
                <span className="text-sm font-semibold" style={{ color: "var(--ink)" }}>
                  {lang === "ar" && offer.titleAr ? offer.titleAr : offer.title}
                </span>
                {offer.description && (
                  <span className="text-sm hidden sm:inline" style={{ color: "var(--ink-soft)" }}>— {offer.description}</span>
                )}
                {offer.code && (
                  <span className="text-xs font-mono border px-2 py-0.5 rounded-lg" style={{ background: "rgba(var(--ink-rgb),0.05)", borderColor: "rgba(201,119,78,0.4)", color: "var(--gold)" }}>
                    {offer.code}
                  </span>
                )}
                {activeOffers.indexOf(offer) < activeOffers.length - 1 && (
                  <span style={{ color: "#C9774E" }} className="mx-1">✦</span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ════════════════════════════════════════
          FEATURES STRIP — Dark with copper icons
      ════════════════════════════════════════ */}
      <section className="bg-background">
        <div className="max-w-5xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-foreground/5">
            {FEAT_KEYS.map((f, i) => (
              <div key={i} className="flex items-center gap-4 py-8 px-6">
                <div
                  className="shrink-0 w-12 h-12 rounded-xl flex items-center justify-center"
                  style={{ background: "rgba(201,119,78,0.12)", color: "var(--gold)", border: "1px solid rgba(201,119,78,0.22)" }}
                >
                  {f.icon}
                </div>
                <div>
                  <p style={{ fontSize: 13, fontWeight: 600, color: "var(--ink)", marginBottom: 2 }}>{t(f.label)}</p>
                  <p style={{ fontSize: 11, color: "rgba(var(--gold-rgb),0.65)" }}>{t(f.sub)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════
          PROPERTY TYPE PILLS
      ════════════════════════════════════════ */}
      <section className="bg-background" style={{ borderBottom: "1px solid rgba(var(--ink-rgb),0.06)" }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 overflow-x-auto py-4 scrollbar-hide">
            {PROPERTY_TYPE_KEYS.map((type) => (
              <button
                key={type.value}
                onClick={() => navigate(`/properties?type=${type.value}`)}
                className="flex items-center gap-2 px-5 py-2 rounded-full text-sm font-medium whitespace-nowrap shrink-0 transition-all duration-200"
                style={{ border: "1px solid rgba(var(--ink-rgb),0.18)", color: "var(--ink)", background: "transparent" }}
                onMouseEnter={e => {
                  const el = e.currentTarget as HTMLButtonElement;
                  el.style.background = "#C9774E";
                  el.style.color = "#1A140F";
                  el.style.borderColor = "#C9774E";
                }}
                onMouseLeave={e => {
                  const el = e.currentTarget as HTMLButtonElement;
                  el.style.background = "transparent";
                  el.style.color = "var(--ink)";
                  el.style.borderColor = "rgba(var(--ink-rgb),0.18)";
                }}
              >
                <span style={{ opacity: 0.7 }}>{PROP_TYPE_ICONS[type.value]}</span>
                {t(type.labelKey)}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════
          FEATURED PROPERTIES
      ════════════════════════════════════════ */}
      <section className="py-20 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          <div className="flex items-end justify-between mb-12">
            <div>
              <SectionLabel>{t("home_section_curated")}</SectionLabel>
              <h2
                className="mt-1"
                style={{ fontSize: "clamp(1.8rem, 3vw, 2.6rem)",
                  fontWeight: 600,
                  color: "var(--ink)",
                  lineHeight: 1.15 }}
              >
                {gs("featured_title", t("featured_title"))}
              </h2>
              <GoldLine />
              <p className="text-sm mt-1" style={{ color: "var(--ink-soft)", fontWeight: 400 }}>
                {gs("featured_sub", t("featured_sub"))}
              </p>
            </div>
            <a
              href="/properties"
              className="hidden sm:flex items-center gap-2 text-sm font-semibold transition-all duration-200"
              style={{ color: "#C9774E" }}
            >
              {t("view_all")} <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          {loadingFeatured ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="rounded-2xl overflow-hidden animate-pulse" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.06)" }}>
                  <div className="bg-foreground/5" style={{ height: 264 }} />
                  <div className="p-5 space-y-3">
                    <div className="h-5 bg-foreground/5 rounded-full w-3/4" />
                    <div className="h-3 bg-foreground/4 rounded-full w-1/2" />
                    <div className="h-3 bg-foreground/4 rounded-full w-2/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {(featured ?? []).map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ════════════════════════════════════════
          ICONIC DESTINATIONS
      ════════════════════════════════════════ */}
      <section className="py-20 bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          <div className="mb-12">
            <SectionLabel>{t("home_section_oman")}</SectionLabel>
            <h2
              className="mt-1"
              style={{ fontSize: "clamp(1.8rem, 3vw, 2.6rem)",
                fontWeight: 600,
                color: "var(--ink)",
                lineHeight: 1.15 }}
            >
              {t("dest_title")}
            </h2>
            <GoldLine />
            <p className="text-sm mt-1" style={{ color: "var(--ink-soft)" }}>{t("dest_sub")}</p>
          </div>

          {/* Editorial grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-5">
            {[
              { key: "dest_jabal",    sub: "dest_jabal_sub",    city: "Al Hamra", img: "https://images.pexels.com/photos/2549013/pexels-photo-2549013.jpeg?auto=compress&cs=tinysrgb&w=900" },
              { key: "dest_salalah",  sub: "dest_salalah_sub",  city: "Salalah",  img: "https://images.pexels.com/photos/3155952/pexels-photo-3155952.jpeg?auto=compress&cs=tinysrgb&w=900" },
              { key: "dest_musandam", sub: "dest_musandam_sub", city: "Khasab",   img: "https://images.pexels.com/photos/1705254/pexels-photo-1705254.jpeg?auto=compress&cs=tinysrgb&w=900" },
              { key: "dest_wahiba",   sub: "dest_wahiba_sub",   city: "Haima",    img: "https://images.pexels.com/photos/1271619/pexels-photo-1271619.jpeg?auto=compress&cs=tinysrgb&w=900" },
            ].map((dest, idx) => (
              <button
                key={dest.city}
                onClick={() => navigate(`/properties?city=${dest.city}`)}
                className={`group relative overflow-hidden text-start transition-all duration-300 ${idx === 0 ? "lg:col-span-2 h-80 sm:h-72 lg:h-80" : "h-60"}`}
                style={{
                  borderRadius: 20,
                  boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
                  border: "1px solid rgba(var(--ink-rgb),0.10)" }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 20px 48px rgba(0,0,0,0.55)";
                  (e.currentTarget as HTMLButtonElement).style.transform = "translateY(-3px)";
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 4px 20px rgba(0,0,0,0.4)";
                  (e.currentTarget as HTMLButtonElement).style.transform = "translateY(0)";
                }}
              >
                <img
                  src={dest.img}
                  alt={tr(dest.key as any, lang)}
                  className="absolute inset-0 w-full h-full object-cover"
                  style={{ transition: "transform 0.6s cubic-bezier(0.22,1,0.36,1)" }}
                  onError={(e) => { (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800"; }}
                />
                <div className="absolute inset-0 group-hover:opacity-75 transition-opacity duration-300"
                  style={{ background: "linear-gradient(to top, rgba(8,6,4,0.85) 0%, rgba(8,6,4,0.15) 50%, transparent 100%)" }} />

                {/* Bottom label */}
                <div className="absolute bottom-0 start-0 end-0 p-5">
                  <div className="flex items-center gap-2 mb-1.5">
                    <div style={{ height: 1, width: 18, background: "#C9774E", opacity: 0.85 }} />
                    <GoldDiamond />
                    <div style={{ height: 1, width: 18, background: "#C9774E", opacity: 0.85 }} />
                  </div>
                  <h3
                    className="text-white font-light leading-tight"
                    style={{
                      fontWeight: 600 }}
                  >
                    {tr(dest.key as any, lang)}
                  </h3>
                  <p className="text-xs mt-0.5" style={{ color: "rgba(232,193,112,0.85)" }}>
                    {tr(dest.sub as any, lang)}
                  </p>
                </div>

                {/* Hover CTA */}
                <div className="absolute top-4 end-4 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-1 group-hover:translate-y-0">
                  <span className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-full"
                    style={{ background: "rgba(201,119,78,0.92)", color: "#1A140F", backdropFilter: "blur(8px)" }}>
                    {t("view_all")} <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </button>
            ))}
          </div>

          {/* City pills */}
          {cities && cities.length > 0 && (
            <div className="flex flex-wrap gap-2.5 mt-6">
              {cities.slice(0, 8).map((cityData) => (
                <button
                  key={cityData.city}
                  onClick={() => navigate(`/properties?city=${cityData.city}`)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200"
                  style={{ background: "var(--surface-recessed)", border: "1px solid rgba(201,119,78,0.4)", color: "var(--ink)" }}
                  onMouseEnter={e => {
                    const el = e.currentTarget as HTMLButtonElement;
                    el.style.background = "#C9774E";
                    el.style.color = "#1A140F";
                    el.style.borderColor = "#C9774E";
                  }}
                  onMouseLeave={e => {
                    const el = e.currentTarget as HTMLButtonElement;
                    el.style.background = "var(--surface-recessed)";
                    el.style.color = "var(--ink)";
                    el.style.borderColor = "rgba(201,119,78,0.4)";
                  }}
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: "#C9774E" }} />
                  {lang === "ar" ? (wilayatEnToAr[cityData.city] ?? cityData.city) : cityData.city}
                  <span className="text-xs opacity-50">({cityData.count})</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ════════════════════════════════════════
          WHY DIWAN STAYS — Dark luxury cards
      ════════════════════════════════════════ */}
      <section className="py-20 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <SectionLabel>{t("home_brand")}</SectionLabel>
            <h2
              className="mt-1"
              style={{ fontSize: "clamp(1.8rem, 3vw, 2.6rem)",
                fontWeight: 600,
                color: "var(--ink)",
                lineHeight: 1.15 }}
            >
              {t("why_title")}
            </h2>
            <GoldLine align="center" />
            <p className="mt-1 max-w-xl mx-auto text-sm" style={{ color: "rgba(var(--gold-rgb),0.6)", fontWeight: 300 }}>
              {t("why_sub")}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              { icon: <Shield className="w-6 h-6" />, title: t("why1_title"), desc: t("why1_desc") },
              { icon: <Star className="w-6 h-6" />, title: t("why2_title"), desc: t("why2_desc") },
              { icon: <HomeIcon className="w-6 h-6" />, title: t("why3_title"), desc: t("why3_desc") },
            ].map((item, i) => (
              <div
                key={i}
                className="p-8 rounded-2xl"
                style={{
                  background: "rgba(var(--ink-rgb),0.04)",
                  border: "1px solid rgba(201,119,78,0.18)",
                  borderTop: "2px solid rgba(201,119,78,0.55)",
                  transition: "background 0.3s" }}
                onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = "rgba(var(--ink-rgb),0.07)"; }}
                onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = "rgba(var(--ink-rgb),0.04)"; }}
              >
                <div
                  className="w-14 h-14 rounded-xl flex items-center justify-center mb-6"
                  style={{ background: "rgba(201,119,78,0.12)", color: "var(--gold)", border: "1px solid rgba(201,119,78,0.25)" }}
                >
                  {item.icon}
                </div>
                <h3
                  className="mb-3"
                  style={{
                    fontWeight: 600,
                    color: "var(--ink)" }}
                >
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: "rgba(var(--gold-rgb),0.6)", fontWeight: 300 }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════
          CTA BANNER — Dramatic discovery section
      ════════════════════════════════════════ */}
      <section className="relative py-24 overflow-hidden" style={{ background: "var(--page-gradient)" }}>

        {/* Geometric overlay */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ opacity: 0.06 }} preserveAspectRatio="xMidYMid slice">
          <defs>
            <pattern id="cta-pattern" width="56" height="56" patternUnits="userSpaceOnUse">
              <polygon points="28,2 54,28 28,54 2,28" fill="none" stroke="#C9774E" strokeWidth="1.2"/>
              <polygon points="28,14 42,28 28,42 14,28" fill="none" stroke="#C9774E" strokeWidth="0.6"/>
              <circle cx="28" cy="28" r="2.5" fill="#C9774E"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#cta-pattern)"/>
        </svg>

        <div className="relative z-10 max-w-3xl mx-auto px-4 text-center">
          <SectionLabel>{t("cta_sub")}</SectionLabel>
          <h2
            className="mt-3 mb-4"
            style={{ fontSize: "clamp(2rem, 5vw, 3.5rem)",
              fontWeight: 600,
              color: "var(--ink)",
              lineHeight: 1.1 }}
          >
            {t("cta_title")}
          </h2>
          <GoldLine align="center" />
          <p className="text-base mt-3 mb-10" style={{ color: "rgba(var(--ink-rgb),0.6)", fontWeight: 300, letterSpacing: "0.01em" }}>
            {t("cta_desc")}
          </p>
          <a
            href="/properties"
            className="inline-flex items-center gap-2.5 px-10 py-4 rounded-full font-semibold text-sm tracking-wider transition-all duration-200 hover:opacity-90 active:scale-95"
            style={{ background: "linear-gradient(135deg, #E8C170 0%, #C9774E 100%)", color: "#1A140F", letterSpacing: "0.08em" }}
          >
            {t("cta_btn")} <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </section>

      {/* ════════════════════════════════════════
          HOST PORTAL CTA
      ════════════════════════════════════════ */}
      <section className="relative py-20 overflow-hidden bg-card">
        <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ opacity: 0.06 }} preserveAspectRatio="xMidYMid slice">
          <defs>
            <pattern id="host-geo" width="44" height="44" patternUnits="userSpaceOnUse">
              <polygon points="22,1 43,22 22,43 1,22" fill="none" stroke="rgba(var(--ink-rgb),0.15)" strokeWidth="0.9"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#host-geo)"/>
        </svg>

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            className="rounded-3xl overflow-hidden"
            style={{ boxShadow: "0 12px 48px rgba(0,0,0,0.45)", border: "1px solid rgba(201,119,78,0.22)" }}
          >
            <div className="grid grid-cols-1 lg:grid-cols-2">
              {/* Left — text */}
              <div className="px-10 py-14" style={{ background: "var(--surface-recessed)" }}>
                <SectionLabel>{t("home_host_owners_label")}</SectionLabel>
                <h2
                  className="mt-2 mb-4"
                  style={{ fontSize: "clamp(1.7rem, 3vw, 2.4rem)",
                    fontWeight: 600,
                    color: "var(--ink)",
                    lineHeight: 1.2 }}
                >
                  {ss?.[`host_banner_heading_${lang}`] ?? t("home_host_heading")}
                </h2>
                <p className="text-sm mb-8" style={{ color: "rgba(var(--gold-rgb),0.65)", fontWeight: 300, lineHeight: 1.7 }}>
                  {ss?.[`host_banner_desc_${lang}`] ?? t("home_host_desc")}
                </p>
                <ul className="space-y-3 mb-10">
                  {[
                    t("home_host_benefit_1"),
                    t("home_host_benefit_2"),
                    t("home_host_benefit_3"),
                    t("home_host_benefit_4"),
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-3 text-sm" style={{ color: "rgba(var(--ink-rgb),0.82)" }}>
                      <span
                        className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center"
                        style={{ background: "rgba(201,119,78,0.18)", border: "1px solid rgba(201,119,78,0.4)" }}
                      >
                        <svg width="10" height="10" viewBox="0 0 10 10">
                          <path d="M2 5l2.5 2.5 3.5-4" stroke="var(--gold)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                        </svg>
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
                <a
                  href="/become-a-host"
                  className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full font-semibold text-sm transition-all duration-200 hover:opacity-90 active:scale-95"
                  style={{ background: "linear-gradient(135deg, #E8C170 0%, #C9774E 100%)", color: "#1A140F", letterSpacing: "0.06em" }}
                >
                  {t("home_host_open_portal")}
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>

              {/* Right — image + stat cards */}
              <div className="relative hidden lg:block min-h-[380px] overflow-hidden">
                <img
                  src={ss?.["host_banner_image_url"] ?? "https://images.pexels.com/photos/1134176/pexels-photo-1134176.jpeg?auto=compress&cs=tinysrgb&w=900"}
                  alt={t("home_host_img_alt")}
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0" style={{ background: "linear-gradient(to right, rgba(8,6,4,0.55) 0%, transparent 60%)" }} />
                <div className="absolute bottom-6 start-6 end-6 grid grid-cols-3 gap-3">
                  {[
                    { value: ss?.["host_banner_stat1_value"] ?? "500+", label: ss?.[`host_banner_stat1_${lang}`] ?? t("home_host_stat_props") },
                    { value: ss?.["host_banner_stat2_value"] ?? "98%",  label: ss?.[`host_banner_stat2_${lang}`] ?? t("home_host_stat_satisfy") },
                    { value: ss?.["host_banner_stat3_value"] ?? "24h",  label: ss?.[`host_banner_stat3_${lang}`] ?? t("home_host_stat_approval") },
                  ].map((s, i) => (
                    <div
                      key={i}
                      className="rounded-2xl px-3 py-3.5 text-center"
                      style={{ background: "rgba(8,6,4,0.85)", backdropFilter: "blur(12px)", border: "1px solid rgba(201,119,78,0.28)" }}
                    >
                      <p
                        style={{
                          fontWeight: 600,
                          color: "#E8C170",
                          lineHeight: 1 }}
                      >{s.value}</p>
                      <p className="text-[10px] mt-1 leading-tight" style={{ color: "rgba(245,237,228,0.6)" }}>{s.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════
          FOOTER — Premium multi-column
      ════════════════════════════════════════ */}
      <footer className="bg-background">

        {/* Top divider with ornament */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">

            {/* Brand */}
            <div className="lg:col-span-1">
              <div className="flex items-baseline gap-2.5 mb-2">
                <span style={{ fontFamily: "'Fraunces', Georgia, serif", fontWeight: 700, fontSize: 26, color: "var(--ink)", letterSpacing: "0.12em" }}>DIWAN</span>
                <span style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif", fontWeight: 600, fontSize: 20, color: "#C9774E", direction: "rtl" }}>ديوان</span>
              </div>
              <div className="flex items-center gap-2 mb-4">
                <div style={{ height: 1, width: 28, background: "linear-gradient(to right, #C9774E, transparent)" }} />
                <span style={{ fontSize: 8, letterSpacing: "0.35em", color: "#C9774E", fontWeight: 700 }}>STAYS</span>
                <div style={{ height: 1, width: 44, background: "linear-gradient(to right, #C9774E, transparent)" }} />
              </div>
              <p className="text-sm leading-relaxed" style={{ color: "rgba(var(--ink-rgb),0.35)", fontWeight: 300 }}>
                {t("home_tagline")}
              </p>
            </div>

            {/* Explore */}
            <div>
              <h4 style={{ fontSize: 11, letterSpacing: "0.25em", fontWeight: 700, color: "#C9774E", textTransform: "uppercase", marginBottom: 16 }}>{t("home_footer_explore")}</h4>
              <ul className="space-y-3">
                {[
                  { href: "/properties", label: t("nav_browse") },
                  { href: "/properties?type=chalet", label: t("type_chalet") },
                  { href: "/properties?type=villa", label: t("type_villa") },
                  { href: "/properties?type=hotel", label: t("type_hotel") },
                ].map(link => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="text-sm transition-colors duration-200"
                      style={{ color: "rgba(var(--ink-rgb),0.4)" }}
                      onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.color = "var(--ink)"; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.color = "rgba(var(--ink-rgb),0.4)"; }}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* For Guests */}
            <div>
              <h4 style={{ fontSize: 11, letterSpacing: "0.25em", fontWeight: 700, color: "#C9774E", textTransform: "uppercase", marginBottom: 16 }}>
                {t("home_footer_for_guests")}
              </h4>
              <ul className="space-y-3">
                {[
                  { href: "/login",     label: t("nav_login") },
                  { href: "/register",  label: t("nav_register") },
                  { href: "/bookings",  label: t("nav_bookings") },
                  { href: "/customer/dashboard", label: t("nav_dashboard") },
                ].map(link => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="text-sm transition-colors duration-200"
                      style={{ color: "rgba(var(--ink-rgb),0.4)" }}
                      onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.color = "var(--ink)"; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.color = "rgba(var(--ink-rgb),0.4)"; }}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* For Hosts */}
            <div>
              <h4 style={{ fontSize: 11, letterSpacing: "0.25em", fontWeight: 700, color: "#C9774E", textTransform: "uppercase", marginBottom: 16 }}>
                {t("home_footer_for_hosts")}
              </h4>
              <ul className="space-y-3">
                {[
                  { href: "/become-a-host",   label: t("home_footer_become_host") },
                  { href: "/owner/dashboard", label: t("nav_owner_dash") },
                  { href: "/owner/properties",label: t("nav_my_props") },
                  { href: "/owner/income",    label: t("nav_income") },
                ].map(link => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="text-sm transition-colors duration-200"
                      style={{ color: "rgba(var(--ink-rgb),0.4)" }}
                      onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.color = "var(--ink)"; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.color = "rgba(var(--ink-rgb),0.4)"; }}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Bottom bar */}
          <div
            className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8"
            style={{ borderTop: "1px solid rgba(201,119,78,0.1)" }}
          >
            <p className="text-xs" style={{ color: "rgba(var(--ink-rgb),0.25)" }}>
              {t("footer_copy")}
            </p>
            <div className="flex items-center gap-2">
              <span style={{ color: "rgba(201,119,78,0.4)", fontSize: 11 }}>
                ✦ {t("home_footer_crafted")} ✦
              </span>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
