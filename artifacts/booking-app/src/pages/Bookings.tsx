import { useMemo, useState } from "react";
import { useLocation } from "wouter";
import { Calendar, MapPin, Users, ChevronRight, Clock, Award, Star, ArrowRight, RefreshCw, Copy, BadgeCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useListBookings } from "@workspace/api-client-react";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import Price from "@/components/Price";
import { useAuth } from "@/contexts/AuthContext";

type TabKey = "active" | "past" | "cancelled";

const STATUS_STYLES: Record<string, string> = {
  confirmed: "bg-green-100 text-green-700 border-green-200",
  pending: "bg-amber-100 text-amber-700 border-amber-200",
  pending_payment: "bg-amber-100 text-amber-700 border-amber-200",
  held: "bg-amber-100 text-amber-700 border-amber-200",
  cancelled: "bg-red-100 text-red-700 border-red-200",
  refunded: "bg-red-100 text-red-700 border-red-200",
  partially_refunded: "bg-red-100 text-red-700 border-red-200",
  completed: "bg-blue-100 text-blue-700 border-blue-200",
  payment_failed: "bg-slate-100 text-slate-700 border-slate-200",
  expired: "bg-slate-100 text-slate-700 border-slate-200",
};

const STATUS_KEY_MAP: Record<string, Parameters<typeof tr>[0]> = {
  confirmed: "status_confirmed",
  pending: "status_pending",
  pending_payment: "status_pending_payment",
  cancelled: "status_cancelled",
  completed: "status_completed",
  payment_failed: "status_payment_failed",
};

const CANCELLATION_STATUSES = new Set(["cancelled", "refunded", "partially_refunded"]);

export default function Bookings() {
  const [, navigate] = useLocation();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabKey>("active");
  const { data: bookings, isLoading } = useListBookings(
    { userId: user?.id } as any,
    { query: { enabled: !!user?.id } as any },
  );

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString(lang === "ar" ? "ar-OM-u-nu-latn" : "en-OM", { day: "numeric", month: "short", year: "numeric" });

  const getNights = (checkIn: string, checkOut: string) =>
    Math.max(1, Math.ceil((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / (1000 * 60 * 60 * 24)));

  const checkedOut = (booking: any) => new Date(booking.checkOut).getTime() < Date.now();
  const isPastBooking = (booking: any) =>
    booking.status === "completed" || (booking.status === "confirmed" && booking.paymentStatus === "paid" && checkedOut(booking));
  const isCancelledBooking = (booking: any) =>
    CANCELLATION_STATUSES.has(booking.status) || booking.status === "payment_failed";

  const groupedBookings = useMemo(() => {
    const list = [...(bookings ?? [])].sort((a, b) => new Date(b.checkIn).getTime() - new Date(a.checkIn).getTime());
    return {
      active: list.filter((booking) => !isPastBooking(booking) && !isCancelledBooking(booking)),
      past: list.filter((booking) => isPastBooking(booking)),
      cancelled: list.filter((booking) => isCancelledBooking(booking)),
    };
  }, [bookings]);

  const visibleBookings = groupedBookings[activeTab];
  const tabMeta: Array<{ key: TabKey; label: string; count: number }> = [
    { key: "active", label: lang === "ar" ? "النشطة" : "Active", count: groupedBookings.active.length },
    { key: "past", label: lang === "ar" ? "السابقة" : "Past", count: groupedBookings.past.length },
    { key: "cancelled", label: lang === "ar" ? "الملغاة" : "Canceled", count: groupedBookings.cancelled.length },
  ];

  const handleSaveConfirmation = async (booking: any) => {
    const prop = booking.property as any;
    const nights = getNights(booking.checkIn, booking.checkOut);
    const summary = [
      `${lang === "ar" ? "تأكيد الحجز" : "Booking confirmation"} #${booking.id}`,
      `${lang === "ar" ? "المنشأة" : "Property"}: ${prop?.name || booking.propertyId}`,
      `${lang === "ar" ? "الحالة" : "Status"}: ${booking.status}`,
      `${lang === "ar" ? "الوصول" : "Check-in"}: ${formatDate(booking.checkIn)}`,
      `${lang === "ar" ? "المغادرة" : "Check-out"}: ${formatDate(booking.checkOut)}`,
      `${lang === "ar" ? "الليالي" : "Nights"}: ${nights}`,
      `${lang === "ar" ? "الضيوف" : "Guests"}: ${booking.guests}`,
      `${lang === "ar" ? "الإجمالي" : "Total"}: ${booking.totalPrice}`,
      prop?.address ? `${lang === "ar" ? "العنوان" : "Address"}: ${[prop.address, prop.city, "Oman"].filter(Boolean).join(", ")}` : null,
      booking.guestPhone ? `${lang === "ar" ? "الهاتف" : "Phone"}: ${booking.guestPhone}` : null,
    ].filter(Boolean).join("\n");

    try {
      await navigator.clipboard.writeText(summary);
    } catch {
      // Silent fallback; the button still gives a visible confirmation state below.
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-white border-b border-border py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold text-foreground">{t("my_bookings")}</h1>
          <p className="text-muted-foreground mt-1">{t("bookings_sub")}</p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-wrap gap-2 mb-6 border-b border-border">
          {tabMeta.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`relative px-4 py-3 text-sm font-semibold transition-colors ${
                activeTab === tab.key
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span>{tab.label}</span>
              <span className="ms-2 text-xs text-muted-foreground">({tab.count})</span>
              <span
                className={`absolute inset-x-0 -bottom-px h-0.5 rounded-full transition-opacity ${
                  activeTab === tab.key ? "opacity-100" : "opacity-0"
                }`}
                style={{ background: "#C9774E" }}
              />
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-card rounded-2xl border border-card-border p-5 animate-pulse">
                <div className="flex gap-4">
                  <div className="w-24 h-20 bg-muted rounded-lg shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-muted rounded w-1/2" />
                    <div className="h-3 bg-muted rounded w-1/3" />
                    <div className="h-3 bg-muted rounded w-2/3" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : visibleBookings.length === 0 ? (
          <div className="text-center py-24">
            <Calendar className="w-14 h-14 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-foreground mb-2">
              {activeTab === "active"
                ? (lang === "ar" ? "لا توجد حجوزات نشطة" : "No active bookings")
                : activeTab === "past"
                  ? (lang === "ar" ? "لا توجد حجوزات سابقة" : "No past bookings")
                  : (lang === "ar" ? "لا توجد حجوزات ملغاة" : "No canceled bookings")}
            </h3>
            <p className="text-muted-foreground mb-6">
              {activeTab === "active"
                ? (lang === "ar" ? "ستظهر حجوزاتك الحالية هنا." : "Your current stays will appear here.")
                : activeTab === "past"
                  ? (lang === "ar" ? "ستظهر الإقامات المكتملة هنا." : "Your completed stays will appear here.")
                  : (lang === "ar" ? "ستظهر الحجوزات الملغاة هنا." : "Your canceled bookings will appear here.")}
            </p>
            <Button onClick={() => navigate("/properties")}>{t("browse_props")}</Button>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleBookings.map((booking) => {
              const bookingStatus = booking.status as string;
              const image = (booking.property as any)?.images?.[0] || "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=400";
              const nights = getNights(booking.checkIn, booking.checkOut);
              const statusLabel = STATUS_KEY_MAP[bookingStatus] ? t(STATUS_KEY_MAP[bookingStatus]) : bookingStatus;
              const past = isPastBooking(booking);
              const reviewAllowed = past && !CANCELLATION_STATUSES.has(bookingStatus) && bookingStatus !== "payment_failed";

              return (
                <div
                  key={booking.id}
                  className="bg-card rounded-2xl border border-card-border hover:shadow-md transition-all group overflow-hidden"
                >
                  <div className="flex gap-0">
                    <div
                      className="w-28 md:w-36 shrink-0 cursor-pointer"
                      onClick={() => navigate(`/bookings/${booking.id}`)}
                    >
                      <img
                        src={image}
                        alt={(booking.property as any)?.name || ""}
                        className="w-full h-full object-cover min-h-[180px]"
                        onError={(e) => { (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=400"; }}
                      />
                    </div>
                    <div className="flex-1 p-4 md:p-5">
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div>
                          <h3 className="font-bold text-foreground text-lg leading-tight">
                            {(booking.property as any)?.name || `Property #${booking.propertyId}`}
                          </h3>
                          {(booking.property as any)?.city && (
                            <div className="flex items-center gap-1 text-muted-foreground mt-0.5">
                              <MapPin className="w-3.5 h-3.5" />
                              <span className="text-sm">{(booking.property as any).city}</span>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${STATUS_STYLES[bookingStatus] || "bg-gray-100 text-gray-700"}`}>
                            {statusLabel}
                          </span>
                          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-3">
                        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{formatDate(booking.checkIn)}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{nights} {nights !== 1 ? t("nights_pl") : t("nights_short")}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <Users className="w-3.5 h-3.5" />
                          <span>{booking.guests} {booking.guests !== 1 ? t("guest_p") : t("guest_s")}</span>
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">{t("booking_num")}{booking.id}</span>
                        <span className="font-bold text-foreground"><Price amount={booking.totalPrice} /></span>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full" style={{ background: "rgba(201,119,78,0.12)", color: "#C9774E" }}>
                          <Award className="w-3 h-3" />
                          {CANCELLATION_STATUSES.has(bookingStatus) || bookingStatus === "payment_failed"
                            ? (lang === "ar" ? "لا نقاط" : "No points")
                            : past
                              ? (lang === "ar" ? "النقاط مكتسبة" : "Points earned")
                              : (lang === "ar" ? `${Math.round(booking.totalPrice * 10)} نقطة متوقعة` : `${Math.round(booking.totalPrice * 10)} points expected`)}
                        </span>

                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            navigate(`/bookings/${booking.id}`);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full"
                          style={{ background: "rgba(var(--ink-rgb),0.06)", color: "var(--ink-soft)" }}
                        >
                          <ArrowRight className="w-3 h-3" />
                          {lang === "ar" ? "عرض التفاصيل" : "View details"}
                        </button>

                        {reviewAllowed && (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              navigate(`/bookings/${booking.id}#review`);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full"
                            style={{ background: "#fef9c3", color: "#854d0e" }}
                          >
                            <Star className="w-3 h-3" />
                            {lang === "ar" ? "اكتب تقييماً" : "Write review"}
                          </button>
                        )}

                        {past && booking.propertyId && (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              navigate(`/properties/${booking.propertyId}`);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full"
                            style={{ background: "rgba(201,119,78,0.12)", color: "#C9774E" }}
                          >
                            <RefreshCw className="w-3 h-3" />
                            {lang === "ar" ? "احجز مرة أخرى" : "Book again"}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-8 rounded-2xl border border-border bg-white px-5 py-4 flex items-start gap-3">
          <BadgeCheck className="w-5 h-5 mt-0.5" style={{ color: "#C9774E" }} />
          <div>
            <p className="font-semibold text-foreground">
              {lang === "ar" ? "نصيحة سريعة" : "Quick note"}
            </p>
            <p className="text-sm text-muted-foreground">
              {lang === "ar"
                ? "افتح أي حجز سابق للوصول إلى التفاصيل الكاملة، نسخ التأكيد، إعادة الحجز، والتقييم من نفس المكان."
                : "Open any past booking to see the full details, copy the confirmation, book again, and write a review from the same place."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
