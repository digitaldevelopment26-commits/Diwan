import { useLocation } from "wouter";
import { CheckCircle, Calendar, MapPin, Users, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGetBooking } from "@workspace/api-client-react";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import Price from "@/components/Price";

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default function PaymentSuccessPage() {
  const [, navigate] = useLocation();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);

  const sp = new URLSearchParams(window.location.search);
  const bookingId = Number(sp.get("bookingId") ?? "0");

  const { data: booking } = useGetBooking(bookingId, {
    query: { enabled: !!bookingId },
  } as any);

  const nights = booking
    ? Math.max(1, Math.ceil(
        (new Date(booking.checkOut).getTime() - new Date(booking.checkIn).getTime()) / 86400000
      ))
    : 0;

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-16" style={{ background: "var(--page-gradient)" }}>
      <div className="w-full max-w-lg">
        {/* Success card */}
        <div className="rounded-3xl overflow-hidden shadow-xl" style={{ background: "var(--surface)", border: "1px solid rgba(34,197,94,0.25)" }}>
          {/* Green top bar */}
          <div className="py-10 px-6 text-center" style={{ background: "linear-gradient(135deg, #064e3b 0%, #065f46 100%)" }}>
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4"
              style={{ background: "rgba(255,255,255,0.15)" }}
            >
              <CheckCircle className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white" >
              {t("pay_success_title")}
            </h1>
            <p className="text-sm mt-2" style={{ color: "rgba(255,255,255,0.8)" }}>
              {t("pay_success_sub")}
            </p>
          </div>

          <div className="p-6 space-y-5">
            {booking && (
              <>
                {/* Ref number */}
                <div className="text-center py-3 rounded-2xl" style={{ background: "rgba(var(--ink-rgb),0.04)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                  <p className="text-xs uppercase tracking-widest mb-1" style={{ color: "var(--ink-soft)" }}>
                    {t("pay_success_ref")}
                  </p>
                  <p className="text-xl font-bold font-mono" style={{ color: "var(--ink)" }}>
                    DW-{String(booking.id).padStart(6, "0")}
                  </p>
                </div>

                {/* Property */}
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "#C9774E" }} />
                  <div>
                    <p className="text-xs uppercase tracking-widest mb-0.5" style={{ color: "var(--ink-soft)" }}>Property</p>
                    <p className="font-semibold" style={{ color: "var(--ink)" }}>{booking.property?.name}</p>
                    <p className="text-sm" style={{ color: "var(--ink-soft)" }}>{booking.property?.city}</p>
                  </div>
                </div>

                {/* Dates */}
                <div className="flex items-start gap-3">
                  <Calendar className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "#C9774E" }} />
                  <div>
                    <p className="text-xs uppercase tracking-widest mb-0.5" style={{ color: "var(--ink-soft)" }}>Stay</p>
                    <p className="font-semibold" style={{ color: "var(--ink)" }}>
                      {fmtDate(booking.checkIn)} → {fmtDate(booking.checkOut)}
                    </p>
                    <p className="text-sm" style={{ color: "var(--ink-soft)" }}>
                      {nights} {nights === 1 ? t("night_label") : t("nights_label")}
                    </p>
                  </div>
                </div>

                {/* Guests */}
                <div className="flex items-start gap-3">
                  <Users className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "#C9774E" }} />
                  <div>
                    <p className="text-xs uppercase tracking-widest mb-0.5" style={{ color: "var(--ink-soft)" }}>Guests</p>
                    <p className="font-semibold" style={{ color: "var(--ink)" }}>
                      {booking.guests} {booking.guests === 1 ? t("guest_s") : t("guest_p")}
                    </p>
                  </div>
                </div>

                {/* Total paid */}
                <div
                  className="rounded-2xl p-4 flex justify-between items-center"
                  style={{ background: "rgba(var(--ink-rgb),0.04)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}
                >
                  <span className="text-sm font-semibold" style={{ color: "var(--ink-soft)" }}>Total Paid</span>
                  <span className="text-lg font-bold" style={{ color: "var(--gold)" }}>
                    <Price amount={(booking.totalPrice ?? 0) + (booking.serviceFee ?? 0)} iconHeight={18} />
                  </span>
                </div>
              </>
            )}

            <div className="grid grid-cols-2 gap-3 pt-2">
              <Button
                onClick={() => navigate(`/bookings/${bookingId}`)}
                className="h-11 font-semibold"
                style={{ background: "linear-gradient(135deg, #C9774E 0%, #A85D38 100%)", color: "#1A140F" }}
              >
                {t("view_booking_btn")}
                <ArrowRight className="w-4 h-4 ms-1" />
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate("/properties")}
                className="h-11"
                style={{ borderColor: "rgba(var(--ink-rgb),0.15)", color: "var(--ink-soft)" }}
              >
                {t("browse_more_btn")}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
