import { useState } from "react";
import { useLocation } from "wouter";
import { XCircle, RefreshCw, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGetBooking, useCancelBooking } from "@workspace/api-client-react";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";

export default function PaymentFailedPage() {
  const [, navigate] = useLocation();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);

  const sp = new URLSearchParams(window.location.search);
  const bookingId = Number(sp.get("bookingId") ?? "0");

  const { data: booking } = useGetBooking(bookingId, {
    query: { enabled: !!bookingId },
  } as any);

  const cancelBooking = useCancelBooking();
  const [cancelling, setCancelling] = useState(false);

  const handleCancel = async () => {
    if (!booking) return;
    setCancelling(true);
    try {
      await cancelBooking.mutateAsync({ id: booking.id });
      navigate("/bookings");
    } catch {
      setCancelling(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-16" style={{ background: "var(--page-gradient)" }}>
      <div className="w-full max-w-md">
        <div className="rounded-3xl overflow-hidden shadow-xl" style={{ background: "var(--surface)", border: "1px solid rgba(248,113,113,0.25)" }}>
          {/* Red top bar */}
          <div className="py-10 px-6 text-center" style={{ background: "linear-gradient(135deg, #7f1d1d 0%, #991b1b 100%)" }}>
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4"
              style={{ background: "rgba(255,255,255,0.15)" }}
            >
              <XCircle className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white" >
              {t("pay_failed_title")}
            </h1>
            <p className="text-sm mt-2" style={{ color: "rgba(255,255,255,0.8)" }}>
              {t("pay_failed_sub")}
            </p>
          </div>

          <div className="p-6 space-y-4">
            {booking && (
              <div
                className="rounded-2xl p-4 text-center"
                style={{ background: "rgba(var(--ink-rgb),0.04)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}
              >
                <p className="text-xs uppercase tracking-widest mb-1" style={{ color: "var(--ink-soft)" }}>Booking reference</p>
                <p className="text-xl font-bold font-mono" style={{ color: "var(--ink)" }}>
                  DW-{String(booking.id).padStart(6, "0")}
                </p>
                <p className="text-sm mt-1" style={{ color: "var(--ink-soft)" }}>{booking.property?.name}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <Button
                onClick={() => navigate(`/payment/${bookingId}`)}
                className="h-11 font-semibold"
                style={{ background: "linear-gradient(135deg, #C9774E 0%, #A85D38 100%)", color: "#1A140F" }}
              >
                <RefreshCw className="w-4 h-4 me-2" />
                {t("retry_payment_btn")}
              </Button>
              <Button
                variant="outline"
                className="h-11"
                style={{ borderColor: "rgba(248,113,113,0.3)", color: "#fca5a5" }}
                onClick={handleCancel}
                disabled={cancelling}
              >
                {cancelling
                  ? <><Loader2 className="w-4 h-4 me-2 animate-spin" />{t("cancelling")}</>
                  : t("cancel_booking_btn")
                }
              </Button>
            </div>

            <button
              className="w-full text-sm text-center py-1 transition-opacity hover:opacity-60"
              style={{ color: "var(--ink-soft)" }}
              onClick={() => navigate("/properties")}
            >
              {t("back_to_browse")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
