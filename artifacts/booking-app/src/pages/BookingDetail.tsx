import { useRoute, useLocation } from "wouter";
import { ArrowLeft, Calendar, Users, MapPin, Clock, CheckCircle, XCircle, AlertCircle, Star, Navigation, Copy, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useGetBooking, useCancelBooking } from "@workspace/api-client-react";
import { useState } from "react";
import { useLang } from "@/contexts/LanguageContext";
import { tr, trf } from "@/i18n/translations";
import Price from "@/components/Price";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { RatingStars } from "@/components/ReviewExperience";

export default function BookingDetail() {
  const [, routeParams] = useRoute("/bookings/:id");
  const [, navigate] = useLocation();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const id = Number(routeParams?.id);
  const [confirming, setConfirming] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmationSaved, setConfirmationSaved] = useState(false);
  const [confirmationRefCopied, setConfirmationRefCopied] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [categoryRatings, setCategoryRatings] = useState<Record<string, number>>({
    cleanliness: 5,
    location: 5,
    value: 5,
    communication: 5,
    checkin: 5,
    facilities: 5,
  });
  const [reviewComment, setReviewComment] = useState("");
  const [reviewStatus, setReviewStatus] = useState<"idle" | "submitting" | "submitted" | "error">("idle");
  const { user } = useAuth();

  const { data: booking, isLoading, refetch } = useGetBooking(id, { query: { enabled: !!id } as any });
  const cancelBooking = useCancelBooking();

  const STATUS_CONFIG: Record<string, { icon: React.ReactNode; color: string; labelKey: Parameters<typeof tr>[0] }> = {
    confirmed:       { icon: <CheckCircle className="w-5 h-5" />, color: "text-green-600 bg-green-50 border-green-200", labelKey: "status_confirmed" },
    pending_payment: { icon: <AlertCircle className="w-5 h-5" />, color: "text-amber-600 bg-amber-50 border-amber-200", labelKey: "status_pending_payment" },
    payment_failed:  { icon: <XCircle className="w-5 h-5" />,    color: "text-red-600 bg-red-50 border-red-200",       labelKey: "status_payment_failed" },
    cancelled:       { icon: <XCircle className="w-5 h-5" />,    color: "text-red-600 bg-red-50 border-red-200",       labelKey: "status_cancelled" },
    completed:       { icon: <CheckCircle className="w-5 h-5" />, color: "text-blue-600 bg-blue-50 border-blue-200",   labelKey: "status_completed" },
  };

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString(lang === "ar" ? "ar-OM-u-nu-latn" : "en-OM", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  });

  const getNights = (checkIn: string, checkOut: string) =>
    Math.max(1, Math.ceil((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / (1000 * 60 * 60 * 24)));

  const handleCancel = async () => {
    await cancelBooking.mutateAsync({ id } as any);
    await refetch();
    setConfirming(false);
  };

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 animate-pulse">
        <div className="h-8 bg-muted rounded w-32 mb-8" />
        <div className="h-48 bg-muted rounded-2xl mb-6" />
        <div className="h-64 bg-muted rounded-2xl" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <h2 className="text-2xl font-bold mb-2">{t("booking_not_found")}</h2>
        <Button onClick={() => navigate("/bookings")}>{t("back_to_bookings")}</Button>
      </div>
    );
  }

  const nights = getNights(booking.checkIn, booking.checkOut);
  const status = STATUS_CONFIG[booking.status] || STATUS_CONFIG.pending;
  const image = (booking.property as any)?.images?.[0] || "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800";

  const prop = booking?.property as any;
  const mapsUrl = prop?.latitude && prop?.longitude
    ? `https://maps.google.com/?q=${prop.latitude},${prop.longitude}`
    : `https://maps.google.com/?q=${encodeURIComponent(`${prop?.address ?? ""}, ${prop?.city ?? ""}, Oman`)}`;

  const handleCopyAddress = async () => {
    const text = [prop?.address, prop?.city, "Oman"].filter(Boolean).join(", ");
    try { await navigator.clipboard.writeText(text); } catch { /* fallback silent */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const rewardPoints = Math.max(0, Math.round((booking.totalPrice ?? 0) * 10));
  const checkedOut = new Date(booking.checkOut).getTime() < Date.now();
  const pastStay = booking.status === "completed" || (booking.status === "confirmed" && (booking as any).paymentStatus === "paid" && checkedOut);
  const canReview = (
    pastStay
  ) && reviewStatus !== "submitted";
  const confirmationNumber = `DIWAN-${String(booking.id).padStart(6, "0")}`;

  const handleBookAgain = () => {
    if (booking.propertyId) navigate(`/properties/${booking.propertyId}`);
  };

  const handleCopyConfirmationRef = async () => {
    try {
      await navigator.clipboard.writeText(confirmationNumber);
      setConfirmationRefCopied(true);
      setTimeout(() => setConfirmationRefCopied(false), 2000);
    } catch {
      setConfirmationRefCopied(false);
    }
  };

  const handleSaveConfirmation = async () => {
    const prop = booking.property as any;
    const confirmationText = [
      `${t("bd_confirmation_title")} #${booking.id}`,
      `${t("pay_success_ref")}: ${confirmationNumber}`,
      `${t("status_col")}: ${booking.status}`,
      `${t("property_col")}: ${prop?.name || booking.propertyId}`,
      `${t("check_in_label")}: ${formatDate(booking.checkIn)}`,
      `${t("check_out_label")}: ${formatDate(booking.checkOut)}`,
      `${t("guests_label")}: ${booking.guests}`,
      `${t("total_label")}: ${new Intl.NumberFormat(lang === "ar" ? "ar-OM-u-nu-latn" : "en-OM", { style: "currency", currency: "OMR" }).format(booking.totalPrice)}`,
      prop?.address ? `${t("owner_address")}: ${[prop.address, prop.city, "Oman"].filter(Boolean).join(", ")}` : null,
      booking.guestPhone ? `${t("bd_phone")}: ${booking.guestPhone}` : null,
    ].filter(Boolean).join("\n");

    try {
      await navigator.clipboard.writeText(confirmationText);
      setConfirmationSaved(true);
      setTimeout(() => setConfirmationSaved(false), 2500);
    } catch {
      setConfirmationSaved(false);
    }
  };

  const submitReview = async () => {
    if (!user || !booking.propertyId) return;
    setReviewStatus("submitting");
    try {
      await apiFetch("/reviews", {
        method: "POST",
        body: JSON.stringify({
          propertyId: booking.propertyId,
          bookingId: booking.id,
          rating: reviewRating,
          comment: [
            reviewComment,
            "",
            "Category ratings:",
            ...Object.entries(categoryRatings).map(([key, value]) => `${key}: ${value}/5`),
          ].join("\n").trim(),
          guestName: booking.guestName || user.name,
        }),
      });
      setReviewStatus("submitted");
    } catch {
      setReviewStatus("error");
    }
  };

  return (
    <div className="min-h-screen bg-background pb-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button onClick={() => navigate("/bookings")} className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm font-medium">{t("back_to_bookings")}</span>
        </button>

        {/* Booking identity */}
        <div className="bg-card border border-card-border rounded-2xl overflow-hidden mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-5">
            <div className={`shrink-0 w-12 h-12 rounded-2xl border flex items-center justify-center ${status.color}`}>
              {status.icon}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <p className="text-xs font-bold uppercase tracking-[0.22em]" style={{ color: "#C9774E" }}>
                  {t("pay_success_ref")}
                </p>
                <span className={`inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-full border ${status.color}`}>
                  {t(status.labelKey)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <p className="text-2xl sm:text-3xl font-bold font-mono tracking-wide text-foreground" dir="ltr">
                  {confirmationNumber}
                </p>
                <button
                  type="button"
                  onClick={handleCopyConfirmationRef}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors"
                  style={{
                    borderColor: confirmationRefCopied ? "#C9774E" : "rgba(var(--ink-rgb), 0.14)",
                    color: confirmationRefCopied ? "#C9774E" : "var(--muted-foreground)",
                    background: confirmationRefCopied ? "rgba(201,119,78,0.08)" : "transparent",
                  }}
                >
                  <Copy className="w-3.5 h-3.5" />
                  {confirmationRefCopied ? t("copied_label") : t("bd_copy_ref")}
                </button>
              </div>

              <p className="text-sm text-muted-foreground mt-2">
                <span className="font-medium text-foreground/80">{trf("bd_booking_id_label", lang, { id: booking.id })}</span>
                <span className="mx-2 text-muted-foreground/40">·</span>
                {t("bd_confirmation_hint")}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-card border border-card-border rounded-2xl p-5 mb-6">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-[0.25em] uppercase mb-2" style={{ color: "#C9774E" }}>
                {t("bd_stay_summary")}
              </p>
              <h2 className="text-2xl font-bold text-foreground">
                {pastStay
                  ? t("bd_stay_completed")
                  : booking.status === "cancelled"
                    ? t("bd_booking_canceled")
                    : t("bd_current_booking")}
              </h2>
              <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
                {pastStay
                  ? t("bd_stay_completed_sub")
                  : t("bd_current_booking_sub")}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {booking.propertyId && (
                <Button onClick={handleBookAgain} className="gap-2">
                  <RefreshCw className="w-4 h-4" />
                  {t("bd_book_again")}
                </Button>
              )}
              <Button variant="outline" onClick={handleSaveConfirmation} className="gap-2">
                <Copy className="w-4 h-4" />
                {confirmationSaved ? t("bd_confirmation_saved") : t("bd_save_confirmation")}
              </Button>
              {pastStay && canReview && (
                <Button variant="outline" onClick={() => document.getElementById("review")?.scrollIntoView({ behavior: "smooth", block: "start" })} className="gap-2">
                  <Star className="w-4 h-4" />
                  {t("bd_write_review")}
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 mt-5">
            <div className="rounded-xl border border-border p-3 bg-muted/30">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">{t("check_in_label")}</p>
              <p className="font-semibold text-foreground">{formatDate(booking.checkIn)}</p>
            </div>
            <div className="rounded-xl border border-border p-3 bg-muted/30">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">{t("check_out_label")}</p>
              <p className="font-semibold text-foreground">{formatDate(booking.checkOut)}</p>
            </div>
            <div className="rounded-xl border border-border p-3 bg-muted/30">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">{t("location_label")}</p>
              <p className="font-semibold text-foreground line-clamp-2">{[prop?.address, prop?.city, "Oman"].filter(Boolean).join(", ")}</p>
            </div>
            <div className="rounded-xl border border-border p-3 bg-muted/30">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">{t("total_label")}</p>
              <p className="font-semibold text-foreground"><Price amount={booking.totalPrice} /></p>
            </div>
          </div>
        </div>

        {/* Property Card */}
        {booking.property && (
          <div className="bg-card border border-card-border rounded-2xl overflow-hidden mb-6 cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => navigate(`/properties/${booking.propertyId}`)}>
            <div className="flex gap-0">
              <div className="w-36 shrink-0">
                <img src={image} alt={(booking.property as any)?.name} className="w-full h-full object-cover"
                  onError={(e) => { (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=400"; }} />
              </div>
              <div className="p-4 flex-1">
                <h3 className="font-bold text-foreground text-lg">{(booking.property as any)?.name}</h3>
                <div className="flex items-center gap-1 text-muted-foreground mt-1 mb-2">
                  <MapPin className="w-3.5 h-3.5" /><span className="text-sm">{(booking.property as any)?.city}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span className="text-sm font-medium">{(booking.property as any)?.rating?.toFixed(1)}</span>
                  <span className="text-sm text-muted-foreground">({(booking.property as any)?.reviewCount} {t("reviews_label")})</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Reservation Details */}
        <div className="bg-card border border-card-border rounded-2xl p-6 mb-6">
          <h2 className="text-lg font-bold text-foreground mb-5">{t("reservation_details")}</h2>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Calendar className="w-4 h-4" /><span className="text-xs uppercase font-semibold tracking-wide">{t("check_in_label")}</span>
              </div>
              <p className="font-semibold text-foreground">{formatDate(booking.checkIn)}</p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Calendar className="w-4 h-4" /><span className="text-xs uppercase font-semibold tracking-wide">{t("check_out_label")}</span>
              </div>
              <p className="font-semibold text-foreground">{formatDate(booking.checkOut)}</p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Clock className="w-4 h-4" /><span className="text-xs uppercase font-semibold tracking-wide">{t("duration")}</span>
              </div>
              <p className="font-semibold text-foreground">{nights} {nights !== 1 ? t("nights_pl") : t("nights_short")}</p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Users className="w-4 h-4" /><span className="text-xs uppercase font-semibold tracking-wide">{t("guests_label")}</span>
              </div>
              <p className="font-semibold text-foreground">{booking.guests} {booking.guests !== 1 ? t("guest_p") : t("guest_s")}</p>
            </div>
          </div>
        </div>

        {/* Location */}
        {prop?.address && (
          <div className="bg-card border border-card-border rounded-2xl p-6 mb-6">
            <h2 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
              <MapPin className="w-5 h-5" style={{ color: "#C9774E" }} />
              {t("location_label")}
            </h2>

            {/* Address text */}
            <p className="text-sm font-semibold text-foreground mb-0.5">{prop.address}</p>
            <p className="text-sm text-muted-foreground mb-5">{prop.city}{prop.city ? ", Oman" : "Oman"}</p>

            {/* Map preview tile (OpenStreetMap, no API key needed) */}
            {prop.latitude && prop.longitude && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block mb-5 rounded-xl overflow-hidden border border-border relative group"
                style={{ height: 148 }}
              >
                {/* OSM tile at zoom 14: tile coords from lat/lng */}
                {(() => {
                  const z = 13;
                  const lat = prop.latitude as number;
                  const lng = prop.longitude as number;
                  const n = Math.pow(2, z);
                  const tileX = Math.floor(((lng + 180) / 360) * n);
                  const latRad = (lat * Math.PI) / 180;
                  const tileY = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n);
                  const src = `https://tile.openstreetmap.org/${z}/${tileX}/${tileY}.png`;
                  return (
                    <img
                      src={src}
                      alt="map"
                      className="w-full h-full object-cover"
                      style={{ filter: "saturate(0.85) brightness(0.97)" }}
                      onError={(e) => { (e.target as HTMLImageElement).closest("a")!.style.display = "none"; }}
                    />
                  );
                })()}
                {/* pin marker overlay */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-6 h-6 rounded-full border-2 border-white shadow-lg flex items-center justify-center" style={{ background: "#C9774E" }}>
                    <div className="w-2 h-2 rounded-full bg-white" />
                  </div>
                </div>
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors" />
                <div className="absolute bottom-2 end-2 text-[10px] text-gray-500 bg-white/80 px-1.5 py-0.5 rounded">
                  © OpenStreetMap
                </div>
              </a>
            )}

            {/* Action buttons */}
            <div className="flex gap-3">
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-semibold text-sm transition-all hover:opacity-90 active:scale-95"
                style={{ background: "linear-gradient(135deg, #C9774E 0%, #A85D38 100%)", color: "#1A140F" }}
              >
                <Navigation className="w-4 h-4" />
                {t("get_directions")}
              </a>
              <button
                onClick={handleCopyAddress}
                className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-semibold text-sm border transition-all active:scale-95"
                style={{
                  borderColor: copied ? "#C9774E" : "var(--border)",
                  color: copied ? "#C9774E" : "var(--foreground)",
                  background: copied ? "rgba(201,119,78,0.07)" : "transparent" }}
              >
                <Copy className="w-4 h-4" />
                {copied ? t("copied_label") : t("copy_address")}
              </button>
            </div>
          </div>
        )}

        {/* Guest Info */}
        <div className="bg-card border border-card-border rounded-2xl p-6 mb-6">
          <h2 className="text-lg font-bold text-foreground mb-4">{t("guest_info")}</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t("name_label")}</span>
              <span className="font-medium text-foreground">{booking.guestName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t("email_label")}</span>
              <span className="font-medium text-foreground">{booking.guestEmail}</span>
            </div>
            {booking.guestPhone && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("phone_label")}</span>
                <span className="font-medium text-foreground">{booking.guestPhone}</span>
              </div>
            )}
            {booking.notes && (
              <div className="pt-2 border-t border-border">
                <span className="text-muted-foreground block mb-1">{t("notes_label")}</span>
                <span className="font-medium text-foreground">{booking.notes}</span>
              </div>
            )}
          </div>
        </div>

        {/* Price Summary */}
        <div className="bg-card border border-card-border rounded-2xl p-6 mb-6">
          <h2 className="text-lg font-bold text-foreground mb-4">{t("price_summary")}</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground"><Price amount={booking.totalPrice / nights} /> × {nights} {t("nights_pl")}</span>
              <span className="font-medium"><Price amount={booking.totalPrice} /></span>
            </div>
            <div className="flex justify-between font-bold text-base pt-2 border-t border-border">
              <span>{t("total_label")}</span>
              <span className="text-primary"><Price amount={booking.totalPrice} /></span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="bg-card border border-card-border rounded-2xl p-5">
            <p className="text-xs font-bold tracking-[0.25em] uppercase mb-2" style={{ color: "#C9774E" }}>
              {t("bd_rewards")}
            </p>
            <h2 className="text-lg font-bold text-foreground mb-1">
              {booking.status === "cancelled"
                ? t("bd_no_points")
                : trf("bd_estimated_points", lang, { n: rewardPoints })}
            </h2>
            <p className="text-sm text-muted-foreground">
              {booking.status === "completed"
                ? t("bd_points_completed")
                : t("bd_points_pending")}
            </p>
          </div>

          <div id="review" className="bg-card border border-card-border rounded-2xl p-5 scroll-mt-24">
            <p className="text-xs font-bold tracking-[0.25em] uppercase mb-2" style={{ color: "#C9774E" }}>
              {t("bd_stay_review")}
            </p>
            {reviewStatus === "submitted" ? (
              <div>
                <h2 className="text-lg font-bold text-foreground mb-1">{t("bd_thank_you")}</h2>
                <p className="text-sm text-muted-foreground">{t("bd_review_submitted")}</p>
              </div>
            ) : canReview ? (
              <div className="space-y-3">
                <h2 className="text-lg font-bold text-foreground">{t("bd_rate_stay")}</h2>
                <p className="text-sm text-muted-foreground">
                  {t("bd_rate_stay_sub")}
                </p>
                <div className="rounded-xl p-3" style={{ background: "rgba(201,119,78,0.08)" }}>
                  <p className="text-xs font-bold mb-2" style={{ color: "var(--ink)" }}>{t("bd_overall_rating")}</p>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button key={value} onClick={() => setReviewRating(value)} type="button" aria-label={`Rate ${value}`}>
                        <Star className={`w-7 h-7 ${value <= reviewRating ? "fill-amber-400 text-amber-400" : "text-muted"}`} />
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    ["cleanliness", t("bd_cleanliness")],
                    ["location", t("location_label")],
                    ["value", t("bd_value_money")],
                    ["communication", t("bd_communication")],
                    ["checkin", t("bd_checkin_experience")],
                    ["facilities", t("bd_facilities")],
                  ].map(([key, label]) => (
                    <div key={key} className="rounded-xl px-3 py-2" style={{ background: "rgba(var(--ink-rgb),0.04)" }}>
                      <p className="text-xs font-semibold mb-1" style={{ color: "var(--ink)" }}>{label}</p>
                      <div className="flex gap-0.5">
                        {[1, 2, 3, 4, 5].map((value) => (
                          <button key={value} type="button" onClick={() => setCategoryRatings((prev) => ({ ...prev, [key]: value }))}>
                            <Star className={`w-4 h-4 ${value <= (categoryRatings[key] ?? 5) ? "fill-amber-400 text-amber-400" : "text-muted"}`} />
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <Textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  className="min-h-24 rounded-xl bg-background"
                  style={{ borderColor: "rgba(var(--ink-rgb), 0.16)" }}
                  placeholder={t("bd_review_placeholder")}
                />
                {reviewStatus === "error" && <p className="text-sm text-red-500">{t("bd_review_error")}</p>}
                <Button onClick={submitReview} disabled={reviewStatus === "submitting"} className="w-full">
                  {reviewStatus === "submitting" ? t("bd_submitting") : t("bd_submit_review")}
                </Button>
              </div>
            ) : (
              <div>
                <h2 className="text-lg font-bold text-foreground mb-1">{t("bd_review_after_checkout")}</h2>
                <div className="mb-2"><RatingStars rating={(booking.property as any)?.rating ?? 0} /></div>
                <p className="text-sm text-muted-foreground">{t("bd_review_after_checkout_sub")}</p>
              </div>
            )}
          </div>
        </div>

        {/* Cancel */}
        {(booking.status === "confirmed" || booking.status === "pending_payment") && (
          <div>
            {confirming ? (
              <div className="bg-red-50 border border-red-200 rounded-2xl p-5">
                <p className="font-semibold text-red-700 mb-1">{t("cancel_confirm_q")}</p>
                <p className="text-sm text-red-600 mb-4">{t("cancel_confirm_sub")}</p>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setConfirming(false)} className="flex-1">{t("keep_booking")}</Button>
                  <Button onClick={handleCancel} disabled={cancelBooking.isPending} className="flex-1 bg-red-600 hover:bg-red-700 text-white">
                    {cancelBooking.isPending ? t("cancelling") : t("yes_cancel")}
                  </Button>
                </div>
              </div>
            ) : (
              <Button variant="outline" onClick={() => setConfirming(true)} className="w-full text-destructive border-destructive/30 hover:bg-destructive/5">
                {t("cancel_booking")}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
