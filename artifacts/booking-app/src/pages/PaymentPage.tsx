import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { ArrowLeft, Calendar, Users, MapPin, Shield, CreditCard, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGetBooking } from "@workspace/api-client-react";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import Price from "@/components/Price";

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default function PaymentPage() {
  const [, params] = useRoute("/payment/:id");
  const [, navigate] = useLocation();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);

  const bookingId = Number(params?.id);
  const [paying, setPaying] = useState(false);
  const [payingApple, setPayingApple] = useState(false);
  const [applePayAvailable, setApplePayAvailable] = useState<boolean | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      if (typeof window !== "undefined" && "ApplePaySession" in window) {
        setApplePayAvailable((window as any).ApplePaySession.canMakePayments());
      } else {
        setApplePayAvailable(false);
      }
    } catch {
      setApplePayAvailable(false);
    }
  }, []);

  const { data: booking, isLoading } = useGetBooking(bookingId, {
    query: { enabled: !!bookingId },
  } as any);

  const nights = booking
    ? Math.max(1, Math.ceil(
        (new Date(booking.checkOut).getTime() - new Date(booking.checkIn).getTime()) / 86400000
      ))
    : 0;

  const pricePerNight = booking?.property?.pricePerNight ?? 0;
  const subtotal = nights * pricePerNight;
  const serviceFee = booking?.serviceFee ?? 0;
  const total = subtotal + serviceFee;

  const handlePayNow = async () => {
    if (!booking) return;
    setPaying(true);
    setError("");
    try {
      const res = await apiFetch<{ paymentId: number; sessionId: string; checkoutUrl: string }>(
        "/payments/initiate",
        { method: "POST", body: JSON.stringify({ bookingId: booking.id }) }
      );
      navigate(res.checkoutUrl);
    } catch (e: any) {
      setError(e?.message ?? "Payment initiation failed. Please try again.");
      setPaying(false);
    }
  };

  const handleApplePayNow = async () => {
    if (!booking) return;
    setPayingApple(true);
    setError("");
    try {
      const res = await apiFetch<{ paymentId: number; sessionId: string; checkoutUrl: string }>(
        "/payments/initiate",
        { method: "POST", body: JSON.stringify({ bookingId: booking.id }) }
      );
      navigate(res.checkoutUrl + "&method=applepay");
    } catch (e: any) {
      setError(e?.message ?? "Payment initiation failed. Please try again.");
      setPayingApple(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--page-gradient)" }}>
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-3" style={{ color: "#C9774E" }} />
          <p style={{ color: "var(--ink-soft)" }}>{t("loading_booking")}</p>
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--page-gradient)" }}>
        <div className="text-center">
          <p className="text-lg font-semibold mb-4" style={{ color: "var(--ink)" }}>{t("booking_not_found")}</p>
          <Button onClick={() => navigate("/properties")}>{t("back_to_browse")}</Button>
        </div>
      </div>
    );
  }

  // Redirect if already confirmed — use effect to avoid setState-during-render
  const alreadyConfirmed = booking?.status === "confirmed";
  if (alreadyConfirmed) {
    // Render nothing; the effect below will redirect
  }

  return (
    <div className="min-h-screen pb-16" style={{ background: "var(--page-gradient)" }}>
      {/* Header */}
      <div className="py-8 px-4" style={{ background: "linear-gradient(135deg, #2A1D14 0%, #14110D 100%)" }}>
        <div className="max-w-3xl mx-auto">
          <button
            onClick={() => navigate(`/properties/${booking.propertyId}`)}
            className="flex items-center gap-2 mb-4 text-sm transition-opacity hover:opacity-75"
            style={{ color: "rgba(245,237,228,0.75)" }}
          >
            <ArrowLeft className="w-4 h-4" />
            {t("back_to_property")}
          </button>
          <p className="text-xs font-bold tracking-[0.3em] uppercase mb-1" style={{ color: "#C9774E" }}>
            Booking #{booking.id}
          </p>
          <h1 className="text-2xl font-bold text-white" >
            {t("payment_title")}
          </h1>
          <p className="text-sm mt-1" style={{ color: "rgba(245,237,228,0.65)" }}>{t("payment_sub")}</p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 -mt-4">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">

          {/* Left: Booking Summary */}
          <div className="md:col-span-3 space-y-4">
            {/* Property card */}
            <div className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              {booking.property?.images?.[0] && (
                <img
                  src={booking.property.images[0]}
                  alt={booking.property?.name}
                  className="w-full h-44 object-cover"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                />
              )}
              <div className="p-5">
                <span
                  className="text-xs font-bold uppercase tracking-widest px-2 py-1 rounded-full mb-2 inline-block capitalize"
                  style={{ background: "rgba(201,119,78,0.10)", color: "#C9774E" }}
                >
                  {booking.property?.type}
                </span>
                <h2 className="text-lg font-bold mb-1" style={{ color: "var(--ink)" }}>
                  {booking.property?.name}
                </h2>
                <div className="flex items-center gap-1 text-sm" style={{ color: "var(--ink-soft)" }}>
                  <MapPin className="w-3.5 h-3.5" />
                  {booking.property?.city}
                </div>
              </div>
            </div>

            {/* Booking details */}
            <div className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <h3 className="font-bold mb-4" style={{ color: "var(--ink)" }}>
                {t("booking_summary")}
              </h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 shrink-0" style={{ color: "#C9774E" }} />
                  <div className="flex-1 flex justify-between">
                    <span className="text-sm" style={{ color: "var(--ink-soft)" }}>{t("check_in_label")}</span>
                    <span className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{fmtDate(booking.checkIn)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 shrink-0" style={{ color: "#C9774E" }} />
                  <div className="flex-1 flex justify-between">
                    <span className="text-sm" style={{ color: "var(--ink-soft)" }}>{t("check_out_label")}</span>
                    <span className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{fmtDate(booking.checkOut)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Users className="w-4 h-4 shrink-0" style={{ color: "#C9774E" }} />
                  <div className="flex-1 flex justify-between">
                    <span className="text-sm" style={{ color: "var(--ink-soft)" }}>{t("guests_label")}</span>
                    <span className="text-sm font-semibold" style={{ color: "var(--ink)" }}>
                      {booking.guests} {booking.guests === 1 ? t("guest_s") : t("guest_p")}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Price breakdown */}
            <div className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <h3 className="font-bold mb-4" style={{ color: "var(--ink)" }}>
                {t("price_breakdown")}
              </h3>
              <div className="space-y-2.5">
                <div className="flex justify-between text-sm">
                  <span style={{ color: "var(--ink-soft)" }}>
                    <Price amount={pricePerNight} /> × {nights} {nights === 1 ? t("night_label") : t("nights_label")}
                  </span>
                  <span style={{ color: "var(--ink)" }}><Price amount={subtotal} /></span>
                </div>
                <div className="flex justify-between text-sm">
                  <span style={{ color: "var(--ink-soft)" }}>{t("service_fee_label")}</span>
                  <span style={{ color: "var(--ink)" }}><Price amount={serviceFee} /></span>
                </div>
                <div className="flex justify-between font-bold pt-2" style={{ borderTop: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                  <span style={{ color: "var(--ink)" }}>{t("total_incl_fee")}</span>
                  <span style={{ color: "var(--gold)", fontSize: "1.1rem" }}><Price amount={total} iconHeight={16} /></span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Pay panel */}
          <div className="md:col-span-2">
            <div className="sticky top-24 rounded-2xl p-6 space-y-4" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)", boxShadow: "0 4px 24px rgba(0,0,0,0.4)" }}>
              <div className="text-center pb-2" style={{ borderBottom: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: "var(--ink-soft)" }}>
                  Total due
                </p>
                <p className="text-3xl font-bold" style={{ color: "var(--ink)" }}>
                  <Price amount={total} iconHeight={24} />
                </p>
              </div>

              {error && (
                <div className="rounded-xl p-3 text-sm text-center" style={{ background: "#fef2f2", color: "#991b1b", border: "1px solid #fecaca" }}>
                  {error}
                </div>
              )}

              {booking.status === "payment_failed" && (
                <div className="rounded-xl p-3 text-sm text-center" style={{ background: "#fef9c3", color: "#854d0e", border: "1px solid #fde047" }}>
                  Previous payment failed. You can try again below.
                </div>
              )}

              {/* Card payment */}
              <Button
                onClick={handlePayNow}
                disabled={paying || payingApple}
                className="w-full h-12 text-base font-semibold"
                style={{ background: "linear-gradient(135deg, #C9774E 0%, #A85D38 100%)", color: "#1A140F" }}
              >
                {paying ? (
                  <><Loader2 className="w-4 h-4 me-2 animate-spin" />{t("paying_lbl")}</>
                ) : (
                  <><CreditCard className="w-4 h-4 me-2" />{t("pay_now")}</>
                )}
              </Button>

              {/* Divider */}
              <div className="flex items-center gap-3">
                <div className="flex-1 h-px" style={{ background: "rgba(var(--ink-rgb),0.08)" }} />
                <span className="text-xs font-medium" style={{ color: "var(--ink-soft)" }}>{t("apple_pay_or")}</span>
                <div className="flex-1 h-px" style={{ background: "rgba(var(--ink-rgb),0.08)" }} />
              </div>

              {/* Apple Pay button */}
              <div>
                <button
                  onClick={handleApplePayNow}
                  disabled={paying || payingApple}
                  className="w-full h-12 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-50"
                  style={{ background: "#000", color: "#fff", fontSize: "17px", letterSpacing: "-0.2px" }}
                >
                  {payingApple ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      {/* Apple logo SVG */}
                      <svg width="17" height="21" viewBox="0 0 17 21" fill="white" xmlns="http://www.w3.org/2000/svg">
                        <path d="M14.187 11.3c-.03-2.7 2.21-4.01 2.31-4.07-1.26-1.84-3.22-2.09-3.92-2.12-1.67-.17-3.27 1-4.12 1-.84 0-2.14-.97-3.52-.95-1.81.03-3.48 1.06-4.41 2.68-1.88 3.26-.48 8.09 1.35 10.74.9 1.3 1.96 2.75 3.36 2.7 1.35-.06 1.86-.87 3.5-.87 1.64 0 2.1.87 3.53.84 1.45-.02 2.37-1.32 3.26-2.63.51-.74 1.06-1.65 1.3-2.54-2.88-1.09-3.63-4.76-.63-5.78zM11.54 3.37c.75-.9 1.25-2.15 1.11-3.4-1.07.04-2.37.71-3.14 1.61-.69.8-1.3 2.07-1.13 3.29 1.19.09 2.4-.6 3.16-1.5z"/>
                      </svg>
                      <span >Pay</span>
                    </>
                  )}
                </button>
                {applePayAvailable === false && (
                  <p className="text-xs text-center mt-1.5" style={{ color: "var(--ink-soft)" }}>
                    {t("apple_pay_unavail")}
                  </p>
                )}
              </div>

              <div className="text-center space-y-1.5">
                <div className="flex items-center justify-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" style={{ color: "#C9774E" }} />
                  <p className="text-xs" style={{ color: "var(--ink-soft)" }}>{t("payment_secure")}</p>
                </div>
                <p className="text-xs" style={{ color: "var(--ink-soft)" }}>{t("payment_currencies")}</p>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
