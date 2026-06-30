import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { CheckCircle, XCircle, Calendar, ExternalLink, MessageSquare } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { tr, trf, type TKey } from "@/i18n/translations";
import { apiFetch } from "@/lib/api";
import Price from "@/components/Price";
import OwnerLayout, { OwnerPageHeader } from "@/components/owner/OwnerLayout";

interface Booking {
  id: number; guestName: string; guestEmail: string; checkIn: string; checkOut: string;
  guests: number; totalPrice: number; status: string; paymentStatus: string; createdAt: string;
  notes?: string | null;
  property?: { name: string; city: string } | null;
}

const STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  confirmed: { bg: "#dcfce7", color: "#166534" },
  pending: { bg: "#fef9c3", color: "#854d0e" },
  held: { bg: "#fef9c3", color: "#854d0e" },
  pending_payment: { bg: "#fef9c3", color: "#854d0e" },
  cancelled: { bg: "#fee2e2", color: "#991b1b" },
  completed: { bg: "#dbeafe", color: "#1e40af" },
};

const TABS = ["all", "pending", "confirmed", "upcoming", "staying", "completed", "cancelled", "payment_issues"] as const;
type Tab = (typeof TABS)[number];

const TAB_KEYS: Record<Tab, TKey> = {
  all: "filter_all",
  pending: "owner_tab_pending",
  confirmed: "status_confirmed",
  upcoming: "owner_tab_upcoming",
  staying: "owner_tab_staying",
  completed: "status_completed",
  cancelled: "status_cancelled",
  payment_issues: "owner_tab_payment_issues",
};

const PAYMENT_KEYS: Record<string, TKey> = {
  pending: "pmt_pending",
  paid: "pmt_paid",
  failed: "pmt_failed",
  refunded: "pmt_refunded",
  cancelled: "pmt_cancelled",
};

function daysUntil(dateStr: string): number {
  const d = new Date(dateStr);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  d.setHours(0, 0, 0, 0);
  return Math.ceil((d.getTime() - now.getTime()) / 86400000);
}

function filterBooking(b: Booking, tab: Tab, today: string): boolean {
  const isStaying = b.checkIn <= today && b.checkOut >= today && ["confirmed", "completed"].includes(b.status);
  const isUpcoming = b.checkIn > today && ["confirmed", "pending", "held", "pending_payment"].includes(b.status);
  const paymentIssue = ["failed", "pending"].includes(b.paymentStatus) && !["cancelled", "expired"].includes(b.status);

  switch (tab) {
    case "all": return true;
    case "pending": return ["pending", "held", "pending_payment"].includes(b.status);
    case "confirmed": return b.status === "confirmed";
    case "upcoming": return isUpcoming;
    case "staying": return isStaying;
    case "completed": return b.status === "completed";
    case "cancelled": return b.status === "cancelled";
    case "payment_issues": return paymentIssue;
    default: return true;
  }
}

export default function OwnerBookings() {
  const { user } = useAuth();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [, navigate] = useLocation();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("all");

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qTab = params.get("tab");
    if (qTab && TABS.includes(qTab as Tab)) setTab(qTab as Tab);
  }, []);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ id: number }[]>(`/properties?ownerId=${user.id}`).then((props) => {
      const ids = props.map((p) => p.id);
      if (ids.length === 0) { setLoading(false); return; }
      return apiFetch<Booking[]>(`/bookings?propertyIds=${ids.join(",")}`);
    }).then((data) => {
      if (data) setBookings(data);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [user]);

  const filtered = useMemo(
    () => bookings.filter((b) => filterBooking(b, tab, today)),
    [bookings, tab, today],
  );

  const handleAction = async (id: number, action: "approve" | "cancel") => {
    const endpoint = action === "approve" ? `/bookings/${id}/approve` : `/bookings/${id}/cancel`;
    const updated = await apiFetch<Booking>(endpoint, { method: "PATCH" });
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status: updated.status } : b)));
  };

  const statusLabel = (status: string) => {
    const map: Record<string, TKey> = {
      pending: "status_pending", confirmed: "status_confirmed",
      cancelled: "status_cancelled", completed: "status_completed",
      held: "owner_tab_pending", pending_payment: "owner_tab_pending",
    };
    const key = map[status];
    return key ? t(key) : status;
  };

  const paymentLabel = (status: string) => {
    const key = PAYMENT_KEYS[status];
    return key ? t(key) : status;
  };

  const tabCount = (tb: Tab) => bookings.filter((b) => filterBooking(b, tb, today)).length;

  return (
    <OwnerLayout>
      <OwnerPageHeader
        eyebrow={t("owner_portal_pro")}
        title={t("owner_nav_bookings")}
        subtitle={trf("owner_bookings_sub", lang, { n: bookings.length })}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
          {TABS.map((s) => (
            <button key={s} type="button" onClick={() => setTab(s)}
              className="px-3 py-1.5 rounded-full text-xs font-bold shrink-0 transition-all"
              style={{ background: tab === s ? "#C9774E" : "var(--surface)", color: tab === s ? "#1A140F" : "var(--ink-soft)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              {t(TAB_KEYS[s])}
              <span className="ms-1.5 opacity-70">({tabCount(s)})</span>
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-16" style={{ color: "var(--ink-soft)" }}>{t("admin_loading")}</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <Calendar className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p className="font-medium" style={{ color: "var(--ink-soft)" }}>{t("owner_no_bookings")}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((b) => {
              const sc = STATUS_STYLE[b.status] ?? STATUS_STYLE.pending;
              const nights = Math.max(1, Math.ceil((new Date(b.checkOut).getTime() - new Date(b.checkIn).getTime()) / 86400000));
              const checkInDays = daysUntil(b.checkIn);
              const payoutEst = Math.round(b.totalPrice * 0.88 * 100) / 100;
              return (
                <div key={b.id} className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className="text-xs font-bold" style={{ color: "var(--ink-soft)" }}>#{b.id}</span>
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full" style={{ background: sc.bg, color: sc.color }}>{statusLabel(b.status)}</span>
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: "rgba(var(--ink-rgb),0.08)", color: "var(--ink-soft)" }}>{paymentLabel(b.paymentStatus)}</span>
                        {checkInDays >= 0 && checkInDays <= 14 && b.status === "confirmed" && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: "#dbeafe", color: "#1e40af" }}>
                            {trf("owner_checkin_in", lang, { n: checkInDays })}
                          </span>
                        )}
                      </div>
                      <p className="font-bold" style={{ color: "var(--ink)" }}>{b.guestName}</p>
                      <p className="text-xs mt-1" style={{ color: "var(--ink-soft)" }}>
                        {b.property?.name} · {b.checkIn} → {b.checkOut} · {nights} {nights === 1 ? t("nights_short") : t("nights_pl")} · {b.guests} {b.guests === 1 ? t("guest_s") : t("guest_p")}
                      </p>
                      <p className="text-xs mt-1" style={{ color: "var(--ink-soft)" }}>
                        {t("owner_est_payout")}: <Price amount={payoutEst} />
                      </p>
                    </div>
                    <div className="text-end space-y-2">
                      <p className="text-xl font-bold" style={{ color: "var(--gold)" }}><Price amount={b.totalPrice} iconHeight={18} /></p>
                      <div className="flex flex-wrap gap-2 justify-end">
                        <button type="button" onClick={() => navigate(`/owner/bookings/${b.id}`)}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold"
                          style={{ background: "rgba(201,119,78,0.12)", color: "#C9774E" }}>
                          <ExternalLink className="w-3.5 h-3.5" />{t("owner_view_detail")}
                        </button>
                        <button type="button" onClick={() => navigate("/owner/messages")}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold"
                          style={{ background: "rgba(var(--ink-rgb),0.06)", color: "var(--ink-soft)" }}>
                          <MessageSquare className="w-3.5 h-3.5" />{t("owner_nav_messages")}
                        </button>
                        {["pending", "held", "pending_payment"].includes(b.status) && (
                          <>
                            <button type="button" onClick={() => handleAction(b.id, "approve")}
                              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold"
                              style={{ background: "#dcfce7", color: "#166534" }}>
                              <CheckCircle className="w-3.5 h-3.5" />{t("owner_approve")}
                            </button>
                            <button type="button" onClick={() => handleAction(b.id, "cancel")}
                              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold"
                              style={{ background: "#fee2e2", color: "#991b1b" }}>
                              <XCircle className="w-3.5 h-3.5" />{t("admin_cancel")}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </OwnerLayout>
  );
}
