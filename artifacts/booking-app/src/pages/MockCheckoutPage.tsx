import { useState } from "react";
import { useLocation } from "wouter";
import { ShieldCheck, Loader2, CreditCard, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import Price from "@/components/Price";

export default function MockCheckoutPage() {
  const [, navigate] = useLocation();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);

  const sp = new URLSearchParams(window.location.search);
  const bookingId = sp.get("bookingId") ?? "";
  const paymentId = sp.get("paymentId") ?? "";
  const amount = parseFloat(sp.get("amount") ?? "0");
  const currency = sp.get("currency") ?? "OMR";
  const isApplePay = sp.get("method") === "applepay";

  const [loading, setLoading] = useState<"pay" | "decline" | null>(null);
  const [error, setError] = useState("");

  const simulate = async (status: "success" | "failed" | "cancelled") => {
    setLoading(status === "success" ? "pay" : "decline");
    setError("");
    try {
      const res = await apiFetch<{ success: boolean; redirectUrl: string }>(
        "/payments/mock-simulate",
        {
          method: "POST",
          body: JSON.stringify({
            bookingId: Number(bookingId),
            paymentId: Number(paymentId),
            status,
          }),
        }
      );
      navigate(res.redirectUrl);
    } catch (e: any) {
      setError(e?.message ?? "Something went wrong.");
      setLoading(null);
    }
  };

  const handleCancel = async () => {
    setLoading("decline");
    setError("");
    try {
      const res = await apiFetch<{ success: boolean; redirectUrl: string }>(
        "/payments/mock-simulate",
        {
          method: "POST",
          body: JSON.stringify({
            bookingId: Number(bookingId),
            paymentId: Number(paymentId),
            status: "cancelled",
          }),
        }
      );
      navigate(res.redirectUrl);
    } catch {
      navigate(`/payment/${bookingId}`);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "var(--page-gradient)" }}>
      <div className="w-full max-w-md rounded-3xl overflow-hidden shadow-2xl">
        {/* Mock badge header */}
        <div className="px-6 py-4 text-center" style={{ background: "#14110D" }}>
          <p className="text-xs font-bold tracking-[0.35em] uppercase" style={{ color: "#C9774E" }}>
            Demo Environment
          </p>
          <h1 className="text-xl font-bold text-white mt-1" >
            {t("mock_checkout_title")}
          </h1>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6" style={{ background: "var(--surface)" }}>
          <div className="rounded-2xl p-4 text-center" style={{ background: "rgba(var(--ink-rgb),0.04)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <p className="text-xs uppercase tracking-widest mb-1" style={{ color: "var(--ink-soft)" }}>Total Due</p>
            <p className="text-4xl font-bold" style={{ color: "var(--ink)" }}>
              {currency === "OMR" ? <Price amount={amount} iconHeight={28} /> : `${currency} ${amount.toFixed(3)}`}
            </p>
            <p className="text-xs mt-1" style={{ color: "var(--ink-soft)" }}>Booking #{bookingId}</p>
          </div>

          <div
            className="rounded-xl p-3 text-xs text-center"
            style={{ background: "#fef9c3", color: "#854d0e", border: "1px solid #fde047" }}
          >
            {isApplePay ? t("apple_pay_demo_note") : t("mock_checkout_sub")}
          </div>

          {/* Payment method illustration */}
          {isApplePay ? (
            /* Apple Pay sheet simulation */
            <div className="rounded-2xl overflow-hidden" style={{ background: "#1C1C1E", border: "1px solid #3A3A3C" }}>
              {/* Sheet header */}
              <div className="px-5 pt-5 pb-3 text-center" style={{ borderBottom: "1px solid #3A3A3C" }}>
                <div className="flex items-center justify-center gap-2 mb-1">
                  <svg width="20" height="25" viewBox="0 0 17 21" fill="white" xmlns="http://www.w3.org/2000/svg">
                    <path d="M14.187 11.3c-.03-2.7 2.21-4.01 2.31-4.07-1.26-1.84-3.22-2.09-3.92-2.12-1.67-.17-3.27 1-4.12 1-.84 0-2.14-.97-3.52-.95-1.81.03-3.48 1.06-4.41 2.68-1.88 3.26-.48 8.09 1.35 10.74.9 1.3 1.96 2.75 3.36 2.7 1.35-.06 1.86-.87 3.5-.87 1.64 0 2.1.87 3.53.84 1.45-.02 2.37-1.32 3.26-2.63.51-.74 1.06-1.65 1.3-2.54-2.88-1.09-3.63-4.76-.63-5.78zM11.54 3.37c.75-.9 1.25-2.15 1.11-3.4-1.07.04-2.37.71-3.14 1.61-.69.8-1.3 2.07-1.13 3.29 1.19.09 2.4-.6 3.16-1.5z"/>
                  </svg>
                  <span className="text-white font-semibold text-base" >Pay</span>
                </div>
                <p className="text-xs" style={{ color: "rgba(255,255,255,0.45)" }}>Diwan Stays · Booking #{bookingId}</p>
              </div>
              {/* Card row */}
              <div className="px-5 py-4 flex items-center gap-3" style={{ borderBottom: "1px solid #3A3A3C" }}>
                <div className="w-10 h-7 rounded-md flex items-center justify-center" style={{ background: "#2C2C2E" }}>
                  <svg width="22" height="16" viewBox="0 0 38 24" fill="none">
                    <rect width="38" height="24" rx="4" fill="#2C2C2E"/>
                    <circle cx="14" cy="12" r="7" fill="#EB001B" opacity="0.9"/>
                    <circle cx="24" cy="12" r="7" fill="#F79E1B" opacity="0.9"/>
                    <path d="M19 6.8a7 7 0 0 1 0 10.4A7 7 0 0 1 19 6.8z" fill="#FF5F00"/>
                  </svg>
                </div>
                <div className="flex-1">
                  <p className="text-white text-sm font-medium">Mastercard •••• 4242</p>
                  <p className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>Expires 12/28</p>
                </div>
                <svg width="8" height="13" viewBox="0 0 8 13" fill="none"><path d="M1 1l6 5.5L1 12" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" strokeLinecap="round"/></svg>
              </div>
              {/* Face ID prompt */}
              <div className="px-5 py-4 flex items-center justify-between">
                <p className="text-sm" style={{ color: "rgba(255,255,255,0.65)" }}>Confirm with Face ID</p>
                {/* Face ID icon */}
                <div className="relative w-8 h-8">
                  <svg viewBox="0 0 36 36" fill="none" className="w-8 h-8">
                    <rect x="1" y="1" width="10" height="10" rx="3" stroke="white" strokeWidth="2" fill="none" opacity="0.6"/>
                    <rect x="25" y="1" width="10" height="10" rx="3" stroke="white" strokeWidth="2" fill="none" opacity="0.6"/>
                    <rect x="1" y="25" width="10" height="10" rx="3" stroke="white" strokeWidth="2" fill="none" opacity="0.6"/>
                    <rect x="25" y="25" width="10" height="10" rx="3" stroke="white" strokeWidth="2" fill="none" opacity="0.6"/>
                    <path d="M14 13v2a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-2" stroke="white" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.9"/>
                    <circle cx="14.5" cy="20" r="1.2" fill="white" opacity="0.9"/>
                    <circle cx="21.5" cy="20" r="1.2" fill="white" opacity="0.9"/>
                    <path d="M14 23.5c1 1.2 2.5 1.8 4 1.8s3-0.6 4-1.8" stroke="white" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.9"/>
                    <line x1="18" y1="11" x2="18" y2="15" stroke="white" strokeWidth="1.5" strokeLinecap="round" opacity="0.9"/>
                  </svg>
                </div>
              </div>
            </div>
          ) : (
            /* Standard credit card illustration */
            <div
              className="rounded-2xl p-5 relative overflow-hidden"
              style={{ background: "linear-gradient(135deg, #2A1D14 0%, #14110D 100%)" }}
            >
              <div
                className="absolute top-0 right-0 w-32 h-32 rounded-full -translate-y-8 translate-x-8"
                style={{ background: "rgba(201,119,78,0.15)" }}
              />
              <CreditCard className="w-8 h-8 text-white mb-3 opacity-80" />
              <p className="text-white text-lg tracking-widest font-mono">•••• •••• •••• 4242</p>
              <div className="flex justify-between mt-3">
                <div>
                  <p className="text-xs" style={{ color: "rgba(255,255,255,0.5)" }}>CARDHOLDER</p>
                  <p className="text-sm text-white font-semibold">TEST CARD</p>
                </div>
                <div className="text-right">
                  <p className="text-xs" style={{ color: "rgba(255,255,255,0.5)" }}>EXPIRES</p>
                  <p className="text-sm text-white font-semibold">12/28</p>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl p-3 text-sm text-center" style={{ background: "#fef2f2", color: "#991b1b", border: "1px solid #fecaca" }}>
              {error}
            </div>
          )}

          {/* Action buttons */}
          <div className="space-y-3">
            {isApplePay ? (
              /* Apple Pay confirm button */
              <button
                className="w-full h-12 rounded-xl text-base font-semibold flex items-center justify-center gap-2 transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-50"
                style={{ background: "#000", color: "#fff" }}
                onClick={() => simulate("success")}
                disabled={loading !== null}
              >
                {loading === "pay" ? (
                  <><Loader2 className="w-4 h-4 animate-spin" />{t("paying_lbl")}</>
                ) : (
                  <>
                    <svg width="15" height="18" viewBox="0 0 17 21" fill="white" xmlns="http://www.w3.org/2000/svg">
                      <path d="M14.187 11.3c-.03-2.7 2.21-4.01 2.31-4.07-1.26-1.84-3.22-2.09-3.92-2.12-1.67-.17-3.27 1-4.12 1-.84 0-2.14-.97-3.52-.95-1.81.03-3.48 1.06-4.41 2.68-1.88 3.26-.48 8.09 1.35 10.74.9 1.3 1.96 2.75 3.36 2.7 1.35-.06 1.86-.87 3.5-.87 1.64 0 2.1.87 3.53.84 1.45-.02 2.37-1.32 3.26-2.63.51-.74 1.06-1.65 1.3-2.54-2.88-1.09-3.63-4.76-.63-5.78zM11.54 3.37c.75-.9 1.25-2.15 1.11-3.4-1.07.04-2.37.71-3.14 1.61-.69.8-1.3 2.07-1.13 3.29 1.19.09 2.4-.6 3.16-1.5z"/>
                    </svg>
                    {t("apple_pay_auth")}
                  </>
                )}
              </button>
            ) : (
              <Button
                className="w-full h-12 text-base font-bold"
                style={{ background: "linear-gradient(135deg, #C9774E 0%, #A85D38 100%)", color: "#1A140F" }}
                onClick={() => simulate("success")}
                disabled={loading !== null}
              >
                {loading === "pay"
                  ? <><Loader2 className="w-4 h-4 me-2 animate-spin" />{t("paying_lbl")}</>
                  : <><ShieldCheck className="w-4 h-4 me-2" />{t("mock_pay_btn")} {currency === "OMR" ? <Price amount={amount} className="ms-1" /> : `${currency} ${amount.toFixed(3)}`}</>
                }
              </Button>
            )}
            <Button
              variant="outline"
              className="w-full h-10"
              style={{ borderColor: "#fecaca", color: "#991b1b" }}
              onClick={() => simulate("failed")}
              disabled={loading !== null}
            >
              <XCircle className="w-4 h-4 me-2" />
              {t("mock_decline_btn")}
            </Button>
            <button
              className="w-full text-sm text-center py-2 transition-opacity hover:opacity-60"
              style={{ color: "var(--ink-soft)" }}
              onClick={handleCancel}
              disabled={loading !== null}
            >
              {t("mock_cancel_btn")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
