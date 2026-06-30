import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { DollarSign, CreditCard, TrendingDown, Download, ChevronRight } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import { apiFetch } from "@/lib/api";
import Price from "@/components/Price";
import OwnerLayout, { OwnerPageHeader } from "@/components/owner/OwnerLayout";
import AdminKpiCard from "@/components/admin/AdminKpiCard";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Button } from "@/components/ui/button";
import { exportCsv, payoutStatusStyle } from "@/lib/financeAdmin";
import { ownerHeaderSelectClass } from "@/lib/ownerFormStyles";

type EarningsOverview = {
  properties: Array<{ id: number; name: string }>;
  kpis: {
    grossBookingValue: number;
    periodGross: number;
    platformCommission: number;
    ownerDiscounts: number;
    refunds: number;
    refundCount: number;
    netOwnerEarnings: number;
    pendingPayouts: number;
    pendingPayoutAmount: number;
    completedPayouts: number;
    completedPayoutAmount: number;
    failedPayouts: number;
    onHoldPayouts: number;
  };
  monthlyTrend: Array<{ month: string; revenue: number; bookings: number }>;
};

type PayoutRow = {
  id: number;
  bookingId: number;
  propertyId: number;
  grossAmount: number;
  commissionAmount: number;
  netAmount: number;
  status: string;
  bankStatus: string;
  payoutDate: string | null;
  createdAt: string;
  propertyName: string;
  guestName: string;
  checkIn: string;
  checkOut: string;
};

const PAYOUT_STATUS_KEYS: Record<string, Parameters<typeof tr>[0]> = {
  pending: "owner_pay_pending",
  approved: "owner_pay_approved",
  paid: "owner_pay_paid",
  failed: "owner_pay_failed",
  on_hold: "owner_pay_on_hold",
};

export default function OwnerEarnings() {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [, navigate] = useLocation();
  const [overview, setOverview] = useState<EarningsOverview | null>(null);
  const [payouts, setPayouts] = useState<PayoutRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [propertyId, setPropertyId] = useState("all");
  const [range, setRange] = useState("30d");
  const [statusFilter, setStatusFilter] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ range });
      if (propertyId !== "all") q.set("propertyId", propertyId);
      const pq = new URLSearchParams();
      if (propertyId !== "all") pq.set("propertyId", propertyId);
      if (statusFilter !== "all") pq.set("status", statusFilter);
      const [ov, po] = await Promise.all([
        apiFetch<EarningsOverview>(`/owner/earnings/overview?${q}`),
        apiFetch<PayoutRow[]>(`/owner/earnings/payouts?${pq}`),
      ]);
      setOverview(ov);
      setPayouts(po);
    } catch {
      setOverview(null);
      setPayouts([]);
    } finally {
      setLoading(false);
    }
  }, [propertyId, range, statusFilter]);

  useEffect(() => { load(); }, [load]);

  const chartData = useMemo(
    () => (overview?.monthlyTrend ?? []).map((m) => ({
      month: m.month.slice(5),
      revenue: Math.round(m.revenue * 100) / 100,
    })),
    [overview?.monthlyTrend],
  );

  const k = overview?.kpis;

  const kpiCards = k ? [
    { label: t("owner_earn_gross"), priceAmount: k.grossBookingValue, subtitle: t("owner_earn_all_time"), icon: <DollarSign className="w-4 h-4" />, status: "good" as const },
    { label: t("owner_earn_net"), priceAmount: k.netOwnerEarnings, subtitle: t("owner_earn_after_fees"), icon: <TrendingDown className="w-4 h-4" />, status: "good" as const },
    { label: t("owner_earn_pending"), value: k.pendingPayouts, subtitle: k.pendingPayoutAmount > 0 ? undefined : t("owner_earn_none_pending"), priceAmount: k.pendingPayoutAmount > 0 ? k.pendingPayoutAmount : undefined, icon: <CreditCard className="w-4 h-4" />, status: k.pendingPayouts > 0 ? "warning" as const : "good" as const },
    { label: t("owner_earn_completed"), value: k.completedPayouts, priceAmount: k.completedPayoutAmount, subtitle: t("owner_earn_paid_out"), icon: <CreditCard className="w-4 h-4" />, status: "good" as const },
  ] : [];

  const exportPayouts = () => {
    exportCsv(
      `owner-payouts-${new Date().toISOString().slice(0, 10)}.csv`,
      ["ID", "Booking", "Property", "Guest", "Gross", "Commission", "Net", "Status", "Check-in"],
      payouts.map((p) => [
        String(p.id), String(p.bookingId), p.propertyName, p.guestName,
        String(p.grossAmount), String(p.commissionAmount), String(p.netAmount),
        p.status, p.checkIn,
      ]),
    );
  };

  return (
    <OwnerLayout>
      <OwnerPageHeader
        eyebrow={t("owner_portal_pro")}
        title={t("owner_mod_earnings_title")}
        subtitle={t("owner_mod_earnings_desc")}
        actions={
          <>
            <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)}
              className={ownerHeaderSelectClass}>
              <option value="all">{t("owner_filter_all_props")}</option>
              {(overview?.properties ?? []).map((p) => (
                <option key={p.id} value={String(p.id)}>{p.name}</option>
              ))}
            </select>
            <select value={range} onChange={(e) => setRange(e.target.value)}
              className={ownerHeaderSelectClass}>
              <option value="7d">{t("owner_range_7d")}</option>
              <option value="30d">{t("owner_range_30d")}</option>
              <option value="90d">{t("owner_range_90d")}</option>
            </select>
            <Button size="sm" variant="outline" className="rounded-xl" onClick={exportPayouts}>
              <Download className="w-3.5 h-3.5 me-1" />{t("owner_earn_export")}
            </Button>
          </>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 rounded-2xl animate-pulse" style={{ background: "rgba(var(--ink-rgb),0.06)" }} />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {kpiCards.map((card) => (
                <AdminKpiCard key={card.label} {...card} />
              ))}
            </div>

            {k && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                {[
                  { label: t("owner_platform_commission"), amount: k.platformCommission },
                  { label: t("owner_discounts"), amount: k.ownerDiscounts },
                  { label: t("owner_earn_refunds"), amount: k.refunds, sub: `${k.refundCount}` },
                  { label: t("owner_earn_period"), amount: k.periodGross },
                ].map((row) => (
                  <div key={row.label} className="text-center p-2">
                    <p className="text-lg font-bold"><Price amount={row.amount} /></p>
                    <p className="text-xs font-semibold" style={{ color: "var(--ink-soft)" }}>{row.label}</p>
                  </div>
                ))}
              </div>
            )}

            {chartData.length > 0 && (
              <section className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <h2 className="text-base font-bold mb-4" style={{ color: "var(--ink)" }}>{t("owner_earn_monthly")}</h2>
                <ChartContainer config={{ revenue: { label: t("total_revenue"), color: "#C9774E" } }} className="h-52 w-full">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} />
                    <YAxis tickLine={false} axisLine={false} width={40} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="revenue" fill="#C9774E" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ChartContainer>
              </section>
            )}

            <section className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <div className="flex flex-wrap gap-2 items-center justify-between mb-4">
                <h2 className="text-base font-bold" style={{ color: "var(--ink)" }}>{t("owner_earn_payouts")}</h2>
                <div className="flex flex-wrap gap-2">
                  {["all", "pending", "approved", "paid", "on_hold", "failed"].map((s) => (
                    <button key={s} type="button" onClick={() => setStatusFilter(s)}
                      className="px-3 py-1 rounded-full text-xs font-bold"
                      style={{ background: statusFilter === s ? "#C9774E" : "rgba(var(--ink-rgb),0.04)", color: statusFilter === s ? "#1A140F" : "var(--ink-soft)" }}>
                      {s === "all" ? t("filter_all") : t(PAYOUT_STATUS_KEYS[s] ?? "owner_pay_pending")}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px]">
                  <thead>
                    <tr style={{ borderBottom: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                      {[t("owner_earn_payout_id"), t("owner_nav_properties"), t("owner_guest_name"), t("owner_earn_gross"), t("owner_net_payout"), t("owner_payout_status"), ""].map((h) => (
                        <th key={h} className="text-start px-3 py-2 text-[10px] font-bold uppercase" style={{ color: "var(--ink-soft)" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {payouts.map((p) => {
                      const ps = payoutStatusStyle(p.status);
                      const statusKey = PAYOUT_STATUS_KEYS[p.status];
                      return (
                        <tr key={p.id} style={{ borderBottom: "1px solid rgba(var(--ink-rgb),0.06)" }}>
                          <td className="px-3 py-3 text-sm font-bold" style={{ color: "var(--ink)" }}>#{p.id}</td>
                          <td className="px-3 py-3 text-xs" style={{ color: "var(--ink-soft)" }}>{p.propertyName}</td>
                          <td className="px-3 py-3 text-sm" style={{ color: "var(--ink)" }}>{p.guestName}</td>
                          <td className="px-3 py-3 text-sm"><Price amount={p.grossAmount} /></td>
                          <td className="px-3 py-3 text-sm font-bold" style={{ color: "#C9774E" }}><Price amount={p.netAmount} /></td>
                          <td className="px-3 py-3">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: ps.bg, color: ps.color }}>
                              {statusKey ? t(statusKey) : p.status}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-end">
                            <button type="button" onClick={() => navigate(`/owner/bookings/${p.bookingId}`)} className="text-xs font-bold flex items-center gap-1 ms-auto" style={{ color: "#C9774E" }}>
                              {t("owner_view_detail")}<ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {payouts.length === 0 && (
                  <p className="text-center py-12 text-sm" style={{ color: "var(--ink-soft)" }}>{t("owner_earn_no_payouts")}</p>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </OwnerLayout>
  );
}
