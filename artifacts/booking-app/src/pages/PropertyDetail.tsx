import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { ArrowLeft, Star, MapPin, Users, Bed, Bath, Wifi, Car, ChefHat, Waves, Flame, Eye, Calendar, CheckCircle, Clock, AlertTriangle, ShieldCheck, FileText, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import DatePickerInput from "@/components/DatePickerInput";
import { useGetProperty, useListReviews, useCreateBooking } from "@workspace/api-client-react";
import { useLang } from "@/contexts/LanguageContext";
import { tr, type TKey } from "@/i18n/translations";
import Price from "@/components/Price";
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch } from "@/lib/api";
import { ReviewSummary, ReviewsPanel, type BasicReview } from "@/components/ReviewExperience";
import { useFavorites } from "@/hooks/useFavorites";

const TYPE_KEYS: Record<string, TKey> = {
  chalet: "type_chalet",
  villa: "type_villa",
  hotel: "type_hotel",
  apartment: "type_apartment",
};

interface EffectivePolicy {
  id: number; slug: string; category: string;
  titleEn: string; titleAr: string;
  effectiveDescriptionEn: string; effectiveDescriptionAr: string;
  isMandatory: boolean; isHostEditable: boolean;
  sortOrder: number; isEnabled: boolean;
}

const AMENITY_ICONS: Record<string, React.ReactNode> = {
  "WiFi": <Wifi className="w-4 h-4" />, "Parking": <Car className="w-4 h-4" />,
  "Kitchen": <ChefHat className="w-4 h-4" />, "Private Pool": <Waves className="w-4 h-4" />,
  "BBQ Area": <Flame className="w-4 h-4" />, "Sea View": <Eye className="w-4 h-4" />,
  "Mountain View": <Eye className="w-4 h-4" />, "Desert View": <Eye className="w-4 h-4" />,
};

export default function PropertyDetail() {
  const [, params] = useRoute("/properties/:id");
  const [, navigate] = useLocation();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const id = Number(params?.id);
  const { user } = useAuth();

  const [activeImg, setActiveImg] = useState(0);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState("2");
  const [guestName, setGuestName] = useState(user?.name ?? "");
  const [guestEmail, setGuestEmail] = useState(user?.email ?? "");
  const [guestPhone, setGuestPhone] = useState(user?.phone ?? "");
  const [notes, setNotes] = useState("");
  const [bookingError, setBookingError] = useState("");
  const [policies, setPolicies] = useState<EffectivePolicy[]>([]);

  const { data: property, isLoading } = useGetProperty(id, { query: { enabled: !!id } } as any);
  const { data: reviews } = useListReviews({ propertyId: id }, { query: { enabled: !!id } } as any);
  const createBooking = useCreateBooking();
  const { isFavorite, toggleFavorite } = useFavorites();

  useEffect(() => {
    if (!id) return;
    apiFetch<EffectivePolicy[]>(`/properties/${id}/policies`).then(setPolicies).catch(() => {});
  }, [id]);

  const nights = checkIn && checkOut
    ? Math.max(0, Math.ceil((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / (1000 * 60 * 60 * 24)))
    : 0;
  const totalPrice = nights * (property?.pricePerNight ?? 0);
  const estimatedRewardPoints = Math.max(0, Math.round(totalPrice * 10));

  const handleBook = async () => {
    if (!checkIn || !checkOut || !guestName || !guestEmail) {
      setBookingError(t("fill_required"));
      return;
    }
    if (!user) {
      navigate("/login");
      return;
    }
    setBookingError("");
    try {
      const booking = await createBooking.mutateAsync({
        data: {
          propertyId: id,
          userId: user.id,
          guestName,
          guestEmail,
          guestPhone: guestPhone || undefined,
          checkIn,
          checkOut,
          guests: Number(guests),
          notes: notes || undefined,
        },
      } as any);
      // Redirect to payment page — booking status is pending_payment
      navigate(`/payment/${(booking as any).id}`);
    } catch {
      setBookingError(t("booking_failed"));
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 animate-pulse">
        <div className="h-96 bg-muted rounded-2xl mb-8" />
        <div className="grid grid-cols-3 gap-8">
          <div className="col-span-2 space-y-4"><div className="h-8 bg-muted rounded w-2/3" /><div className="h-4 bg-muted rounded w-1/3" /><div className="h-32 bg-muted rounded" /></div>
          <div className="h-80 bg-muted rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 text-center">
        <h2 className="text-2xl font-bold text-foreground mb-2">{t("prop_not_found")}</h2>
        <Button onClick={() => navigate("/properties")}>{t("back_to_browse")}</Button>
      </div>
    );
  }

  const images = property.images?.length ? property.images : ["https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800"];
  const saved = isFavorite(property.id);

  return (
    <div className="min-h-screen bg-background pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <button onClick={() => navigate("/properties")}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm font-medium">{t("back_to_listings")}</span>
        </button>

        {/* Image Gallery */}
        <div className="grid grid-cols-4 gap-3 mb-8 rounded-2xl overflow-hidden h-80 md:h-[420px]">
          <div className="col-span-3 relative cursor-pointer" onClick={() => setActiveImg(0)}>
            <img src={images[activeImg] || images[0]} alt={property.name} className="w-full h-full object-cover"
              onError={(e) => { (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800"; }} />
          </div>
          <div className="grid grid-rows-3 gap-3">
            {images.slice(0, 3).map((img, i) => (
              <div key={i} className={`relative cursor-pointer rounded-lg overflow-hidden ${activeImg === i ? "ring-2 ring-primary" : ""}`} onClick={() => setActiveImg(i)}>
                <img src={img} alt="" className="w-full h-full object-cover hover:opacity-90 transition-opacity"
                  onError={(e) => { (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600"; }} />
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left: Details */}
          <div className="lg:col-span-2 space-y-8">
            <div>
              <div className="flex items-start justify-between gap-4 mb-3">
                <div>
                  <Badge variant="secondary" className="mb-2">{TYPE_KEYS[property.type] ? t(TYPE_KEYS[property.type]) : property.type}</Badge>
                  <h1 className="text-3xl font-bold text-foreground">{property.name}</h1>
                  {property.nameAr && <p className="text-lg text-muted-foreground mt-1" dir="rtl">{property.nameAr}</p>}
                </div>
                <div className="text-right shrink-0 flex flex-col items-end gap-2">
                  <button
                    type="button"
                    onClick={() => toggleFavorite(property.id)}
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-full text-sm font-bold"
                    style={{ background: saved ? "rgba(244,63,94,0.12)" : "rgba(201,119,78,0.10)", color: saved ? "#f43f5e" : "#C9774E", border: "1px solid rgba(var(--ink-rgb),0.10)" }}
                  >
                    <Heart className={`w-4 h-4 ${saved ? "fill-current" : ""}`} />
                    {saved ? (lang === "ar" ? "محفوظ" : "Saved") : (lang === "ar" ? "حفظ" : "Save")}
                  </button>
                  <div className="flex items-center gap-1 justify-end">
                    <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
                    <span className="text-xl font-bold">{property.rating.toFixed(1)}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{property.reviewCount} {t("reviews_label")}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 text-muted-foreground">
                <MapPin className="w-4 h-4" />
                <span>{property.address}, {property.city}</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 py-5 border-y border-border">
              <div className="text-center"><Users className="w-5 h-5 mx-auto mb-1 text-primary" /><p className="font-semibold text-foreground">{property.maxGuests}</p><p className="text-xs text-muted-foreground">{t("max_guests")}</p></div>
              <div className="text-center"><Bed className="w-5 h-5 mx-auto mb-1 text-primary" /><p className="font-semibold text-foreground">{property.bedrooms}</p><p className="text-xs text-muted-foreground">{t("bedrooms")}</p></div>
              <div className="text-center"><Bath className="w-5 h-5 mx-auto mb-1 text-primary" /><p className="font-semibold text-foreground">{property.bathrooms}</p><p className="text-xs text-muted-foreground">{t("bathrooms")}</p></div>
            </div>

            <div>
              <h2 className="text-xl font-bold text-foreground mb-3">{t("about_prop")}</h2>
              <p className="text-muted-foreground leading-relaxed">{property.description}</p>
            </div>

            {property.amenities?.length > 0 && (
              <div>
                <h2 className="text-xl font-bold text-foreground mb-4">{t("amenities")}</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {property.amenities.map((amenity) => (
                    <div key={amenity} className="flex items-center gap-2 text-sm text-foreground bg-secondary/50 rounded-lg px-3 py-2.5">
                      <span className="text-primary">{AMENITY_ICONS[amenity] ?? <CheckCircle className="w-4 h-4" />}</span>
                      {amenity}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Host card */}
            <div className="rounded-2xl p-5" style={{ background: "rgba(201,119,78,0.07)", border: "1px solid rgba(201,119,78,0.18)" }}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-base shrink-0" style={{ background: "#C9774E", color: "#1A140F" }}>
                  {property.hostName?.[0] ?? "H"}
                </div>
                <div>
                  <h2 className="font-bold text-foreground">{t("hosted_by")} {property.hostName}</h2>
                  <p className="text-sm text-muted-foreground">{t("verified_host")}</p>
                </div>
              </div>
            </div>

            {/* ── Reservation & Cancellation Policies (dynamic from DB) ── */}
            {policies.length > 0 && (() => {
              const isAr = lang === "ar";
              const CANCEL_COLORS: Record<string, { bg: string; border: string; dot: string; text: string; sub: string }> = {
                cancel_full:    { bg: "#f0fdf4", border: "#bbf7d0", dot: "#16a34a", text: "#15803d", sub: "#166534" },
                cancel_partial: { bg: "#fefce8", border: "#fde68a", dot: "#d97706", text: "#92400e", sub: "#78350f" },
                cancel_none:    { bg: "#fef2f2", border: "#fecaca", dot: "#dc2626", text: "#991b1b", sub: "#7f1d1d" },
              };
              const CAT_META: Record<string, { icon: React.ReactNode; label: string; labelAr: string }> = {
                checkin:      { icon: <Clock className="w-4 h-4 shrink-0" style={{ color: "#C9774E" }} />,        label: "Check-in / Check-out",     labelAr: "تسجيل الوصول والمغادرة" },
                reservation:  { icon: <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: "#C9774E" }} />, label: "Reservation Conditions",   labelAr: "شروط الحجز" },
                cancellation: { icon: <AlertTriangle className="w-4 h-4 shrink-0" style={{ color: "#C9774E" }} />, label: "Cancellation Policy",    labelAr: "سياسة الإلغاء" },
              };

              const enabled = policies.filter(p => p.isEnabled);
              const byCategory = (cat: string) => enabled.filter(p => p.category === cat).sort((a, b) => a.sortOrder - b.sortOrder);
              const checkin = byCategory("checkin");
              const reservation = byCategory("reservation");
              const cancellation = byCategory("cancellation");

              return (
                <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid rgba(var(--ink-rgb),0.10)" }}>
                  <div className="flex items-center gap-3 px-5 py-4" style={{ background: "linear-gradient(135deg, #2A1D14 0%, #14110D 100%)" }}>
                    <FileText className="w-5 h-5 shrink-0" style={{ color: "#C9774E" }} />
                    <h2 className="font-bold" style={{ color: "#F5EDE4" }}>
                      {t("policies_title")}
                    </h2>
                  </div>

                  <div className="divide-y" style={{ background: "var(--surface)", borderColor: "rgba(var(--ink-rgb),0.08)" }}>

                    {/* Check-in / Check-out */}
                    {checkin.length > 0 && (
                      <div className="px-5 py-4">
                        <div className="flex items-center gap-2 mb-3">
                          {CAT_META.checkin.icon}
                          <h3 className="font-semibold text-sm uppercase tracking-wide" style={{ color: "var(--ink)" }}>
                            {isAr ? CAT_META.checkin.labelAr : CAT_META.checkin.label}
                          </h3>
                        </div>
                        {/* Render first two checkin policies as time cards if they look like times */}
                        {checkin.slice(0, 2).every(p => ["checkin_time", "checkout_time"].includes(p.slug)) ? (
                          <>
                            <div className="grid grid-cols-2 gap-3">
                              {checkin.slice(0, 2).map(p => (
                                <div key={p.id} className="rounded-xl p-3 text-center" style={{ background: "rgba(var(--ink-rgb),0.04)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                                  <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: "var(--ink-soft)" }}>
                                    {isAr ? p.titleAr : p.titleEn}
                                  </p>
                                  <p className="font-bold" style={{ color: "var(--ink)" }}>
                                    {isAr ? p.effectiveDescriptionAr : p.effectiveDescriptionEn}
                                  </p>
                                </div>
                              ))}
                            </div>
                            {checkin.slice(2).map(p => (
                              <p key={p.id} className="text-xs mt-2" style={{ color: "var(--ink-soft)" }}>
                                {isAr ? p.effectiveDescriptionAr : p.effectiveDescriptionEn}
                              </p>
                            ))}
                          </>
                        ) : (
                          <ul className="space-y-2">
                            {checkin.map(p => (
                              <li key={p.id} className="flex items-start gap-2 text-sm" style={{ color: "var(--ink)" }}>
                                <CheckCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: "#C9774E" }} />
                                {isAr ? p.effectiveDescriptionAr : p.effectiveDescriptionEn}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}

                    {/* Reservation conditions */}
                    {reservation.length > 0 && (
                      <div className="px-5 py-4">
                        <div className="flex items-center gap-2 mb-3">
                          {CAT_META.reservation.icon}
                          <h3 className="font-semibold text-sm uppercase tracking-wide" style={{ color: "var(--ink)" }}>
                            {isAr ? CAT_META.reservation.labelAr : CAT_META.reservation.label}
                          </h3>
                        </div>
                        <ul className="space-y-2">
                          {reservation.map(p => (
                            <li key={p.id} className="flex items-start gap-2 text-sm" style={{ color: "var(--ink)" }}>
                              <CheckCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: "#C9774E" }} />
                              {isAr ? p.effectiveDescriptionAr : p.effectiveDescriptionEn}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Cancellation */}
                    {cancellation.length > 0 && (
                      <div className="px-5 py-4">
                        <div className="flex items-center gap-2 mb-3">
                          {CAT_META.cancellation.icon}
                          <h3 className="font-semibold text-sm uppercase tracking-wide" style={{ color: "var(--ink)" }}>
                            {isAr ? CAT_META.cancellation.labelAr : CAT_META.cancellation.label}
                          </h3>
                        </div>
                        <div className="space-y-2">
                          {cancellation.filter(p => p.slug !== "cancel_service_fee").map(p => {
                            const colors = CANCEL_COLORS[p.slug] ?? { bg: "#f5f5f5", border: "#e5e5e5", dot: "#6b7280", text: "#374151", sub: "#4b5563" };
                            return (
                              <div key={p.id} className="rounded-xl p-3 flex items-start gap-3"
                                style={{ background: colors.bg, border: `1px solid ${colors.border}` }}>
                                <div className="w-2.5 h-2.5 rounded-full mt-1 shrink-0" style={{ background: colors.dot }} />
                                <p className="text-sm" style={{ color: colors.sub }}>
                                  {isAr ? p.effectiveDescriptionAr : p.effectiveDescriptionEn}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                        {cancellation.filter(p => p.slug === "cancel_service_fee").map(p => (
                          <p key={p.id} className="text-xs mt-3 flex items-start gap-1.5" style={{ color: "var(--ink-soft)" }}>
                            <span className="shrink-0 mt-0.5">ⓘ</span>
                            {isAr ? p.effectiveDescriptionAr : p.effectiveDescriptionEn}
                          </p>
                        ))}
                      </div>
                    )}

                  </div>
                </div>
              );
            })()}

            <div className="space-y-5">
              <h2 className="text-xl font-bold text-foreground">{t("reviews_title")} ({property.reviewCount})</h2>
              <ReviewSummary
                rating={property.rating}
                reviewCount={property.reviewCount}
                reviews={(reviews ?? []) as BasicReview[]}
                lang={lang}
              />
              <ReviewsPanel reviews={(reviews ?? []) as BasicReview[]} lang={lang} />
            </div>
          </div>

          {/* Right: Booking Card */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 bg-card border border-card-border rounded-2xl p-6 shadow-lg">
              <div className="mb-4">
                <span className="text-2xl font-bold text-foreground"><Price amount={property.pricePerNight} iconHeight={20} /></span>
                <span className="text-muted-foreground"> {t("per_night")}</span>
              </div>
              <div className="space-y-3 mb-4">
                <div>
                  <Label className="text-xs font-semibold text-muted-foreground uppercase mb-1 block">{t("check_in_label")}</Label>
                  <DatePickerInput
                    value={checkIn}
                    onChange={setCheckIn}
                    placeholder={t("datepicker_check_in")}
                    minDate={new Date().toISOString().split("T")[0]}
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-muted-foreground uppercase mb-1 block">{t("check_out_label")}</Label>
                  <DatePickerInput
                    value={checkOut}
                    onChange={setCheckOut}
                    placeholder={t("datepicker_check_out")}
                    minDate={checkIn || new Date().toISOString().split("T")[0]}
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-muted-foreground uppercase mb-1 block">{t("guests_label")}</Label>
                  <Input type="number" value={guests} onChange={(e) => setGuests(e.target.value)} min="1" max={property.maxGuests} />
                </div>
                <div className="border-t border-border pt-3">
                  <Label className="text-xs font-semibold text-muted-foreground uppercase mb-1 block">{t("full_name")}</Label>
                  <Input placeholder={t("full_name_ph")} value={guestName} onChange={(e) => setGuestName(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-muted-foreground uppercase mb-1 block">{t("email_label")}</Label>
                  <Input type="email" placeholder={t("email_ph")} value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-muted-foreground uppercase mb-1 block">{t("phone_label")}</Label>
                  <Input placeholder={t("phone_ph")} value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-muted-foreground uppercase mb-1 block">{t("notes_label")}</Label>
                  <Textarea placeholder={t("notes_ph")} value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
                </div>
              </div>
              {nights > 0 && (
                <div className="bg-secondary/50 rounded-xl p-3 mb-4 space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground"><Price amount={property.pricePerNight} /> × {nights} {nights === 1 ? t("night_label") : t("nights_label")}</span>
                    <span className="font-medium"><Price amount={totalPrice} /></span>
                  </div>
                  <div className="flex justify-between font-bold border-t border-border pt-2">
                    <span>{t("total_label")}</span>
                    <span className="text-primary"><Price amount={totalPrice} /></span>
                  </div>
                  <p className="text-xs text-muted-foreground">+ {t("service_fee_label")} applied at checkout</p>
                </div>
              )}
              <div className="rounded-xl p-3 mb-4" style={{ background: "rgba(201,119,78,0.10)", border: "1px solid rgba(201,119,78,0.22)" }}>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold" style={{ color: "var(--ink)" }}>{lang === "ar" ? "مكافآت هذا الحجز" : "Rewards for this booking"}</p>
                    <p className="text-xs mt-0.5" style={{ color: "var(--ink-soft)" }}>
                      {nights > 0
                        ? (lang === "ar"
                          ? `ستكسب ${estimatedRewardPoints} نقطة بعد اكتمال الإقامة.`
                          : `You will earn ${estimatedRewardPoints} points after this stay is completed.`)
                        : (lang === "ar"
                          ? "اختر التواريخ لرؤية النقاط المتوقعة."
                          : "Select dates to see estimated points.")}
                    </p>
                  </div>
                  <Star className="w-5 h-5 fill-amber-400 text-amber-400 shrink-0" />
                </div>
              </div>
              {bookingError && <p className="text-destructive text-sm mb-3">{bookingError}</p>}
              <Button onClick={handleBook} className="w-full bg-primary hover:bg-primary/90 text-white font-semibold" disabled={createBooking.isPending}>
                {createBooking.isPending ? t("booking_pending_lbl") : t("reserve_now")}
              </Button>
              <p className="text-xs text-muted-foreground text-center mt-2">{t("no_charge")}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
