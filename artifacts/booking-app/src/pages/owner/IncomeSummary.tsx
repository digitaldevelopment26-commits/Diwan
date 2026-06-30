import { useEffect, useState } from "react";
import { TrendingUp, Calendar, CheckCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch } from "@/lib/api";
import Price from "@/components/Price";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import OwnerLayout, { OwnerPageHeader } from "@/components/owner/OwnerLayout";

interface OwnerStats {
  properties: { total: number; approved: number; pending: number };
  bookings: { total: number; confirmed: number; pending: number; cancelled: number; revenue: number };
}

export default function IncomeSummary() {
  const { user } = useAuth();
  const { formatPriceValue } = useCurrency();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);

  const [stats, setStats] = useState<OwnerStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    apiFetch<OwnerStats>(`/admin/owner-stats?ownerId=${user.id}`)
      .then(setStats).catch(() => {}).finally(() => setLoading(false));
  }, [user]);

  if (loading) return (
    <OwnerLayout>
      <div className="flex items-center justify-center py-24" style={{ color: "var(--ink-soft)" }}>{t("admin_loading")}</div>
    </OwnerLayout>
  );

  const revenue = stats?.bookings.revenue ?? 0;
  const confirmed = stats?.bookings.confirmed ?? 0;
  const avgPerBooking = confirmed > 0 ? revenue / confirmed : 0;

  return (
    <OwnerLayout>
      <OwnerPageHeader eyebrow={t("owner_portal_pro")} title={t("income_title")} />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Revenue cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              labelKey: "total_revenue" as const,
              priceAmount: revenue,
              icon: <TrendingUp className="w-6 h-6" />,
              bg: "#C9774E",
              sub: t("income_non_cancelled"),
            },
            {
              labelKey: "income_confirmed_bkgs" as const,
              value: String(confirmed),
              icon: <CheckCircle className="w-6 h-6" />,
              bg: "#166534",
              sub: t("income_avg_each").replace("{v}", formatPriceValue(avgPerBooking)),
            },
            {
              labelKey: "total_bookings" as const,
              value: String(stats?.bookings.total ?? 0),
              icon: <Calendar className="w-6 h-6" />,
              bg: "#A85D38",
              sub: t("income_cancelled_count").replace("{n}", String(stats?.bookings.cancelled ?? 0)),
            },
          ].map((card, i) => (
            <div key={i} className="rounded-2xl p-6 text-white" style={{ background: card.bg }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-4" style={{ background: "rgba(255,255,255,0.15)" }}>{card.icon}</div>
              <p className="text-3xl font-bold mb-1">{"priceAmount" in card ? <Price amount={card.priceAmount ?? 0} iconHeight={20} /> : card.value}</p>
              <p className="text-sm font-semibold">{t(card.labelKey)}</p>
              <p className="text-xs opacity-70 mt-0.5">{card.sub}</p>
            </div>
          ))}
        </div>

        {/* Breakdown */}
        <div className="rounded-2xl p-6" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
          <h2 className="font-bold text-lg mb-5" style={{ color: "var(--ink)" }}>{t("income_breakdown")}</h2>
          <div className="space-y-3">
            {[
              { labelKey: "confirmed" as const, count: stats?.bookings.confirmed ?? 0, color: "#22c55e" },
              { labelKey: "pending" as const,   count: stats?.bookings.pending ?? 0,   color: "var(--gold)" },
              { labelKey: "cancelled" as const, count: stats?.bookings.cancelled ?? 0, color: "#fca5a5" },
            ].map((row, i) => {
              const total = stats?.bookings.total || 1;
              const pct = Math.round((row.count / total) * 100);
              return (
                <div key={i}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-semibold" style={{ color: "var(--ink)" }}>{t(row.labelKey)}</span>
                    <span style={{ color: row.color }}>{row.count} ({pct}%)</span>
                  </div>
                  <div className="h-2 rounded-full" style={{ background: "rgba(var(--ink-rgb),0.08)" }}>
                    <div className="h-2 rounded-full transition-all" style={{ width: `${pct}%`, background: row.color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Properties */}
        <div className="rounded-2xl p-6" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
          <h2 className="font-bold text-lg mb-4" style={{ color: "var(--ink)" }}>{t("owner_prop_status")}</h2>
          <div className="grid grid-cols-3 gap-4 text-center">
            {[
              { labelKey: "status_total" as const,    value: stats?.properties.total ?? 0,    color: "#C9774E" },
              { labelKey: "status_approved" as const,  value: stats?.properties.approved ?? 0, color: "#22c55e" },
              { labelKey: "admin_pending" as const,    value: stats?.properties.pending ?? 0,  color: "var(--gold)" },
            ].map((item, i) => (
              <div key={i} className="rounded-xl p-4" style={{ background: "rgba(var(--ink-rgb),0.04)" }}>
                <p className="text-3xl font-bold" style={{ color: item.color }}>{item.value}</p>
                <p className="text-xs font-medium mt-1" style={{ color: "var(--ink-soft)" }}>{t(item.labelKey)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </OwnerLayout>
  );
}
