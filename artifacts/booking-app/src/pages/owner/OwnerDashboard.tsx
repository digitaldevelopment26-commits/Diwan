import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import {
  AlertTriangle,
  Building2,
  Calendar,
  DollarSign,
  Star,
  TrendingUp,
  Percent,
  Activity,
  ArrowRight,
  Plus,
  CreditCard,
} from "lucide-react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { tr, trf } from "@/i18n/translations";
import { apiFetch } from "@/lib/api";
import { ownerHeaderSelectClass } from "@/lib/ownerFormStyles";
import OwnerLayout, { OwnerPageHeader } from "@/components/owner/OwnerLayout";
import AdminKpiCard from "@/components/admin/AdminKpiCard";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

type DashboardData = {
  owner: { id: number; name: string };
  properties: Array<{ id: number; name: string; status: string }>;
  range: string;
  kpis: {
    totalRevenue: number;
    revenueChangePct: number;
    confirmedBookings: number;
    bookingsChangePct: number;
    pendingBookings: number;
    occupancyRate: number;
    averageNightlyRate: number;
    averageBookingValue: number;
    cancellationRate: number;
    averageRating: number;
    pendingPayouts: number;
    pendingPayoutAmount: number;
    listingsNeedingAttention: number;
  };
  healthSummary: { pendingBookings: number; pendingPayouts: number; listingsNeedingAttention: number };
  actionItems: Array<{ type: string; priority: string; count: number; href: string }>;
  insights: Array<{ key: string; href?: string }>;
  revenueTrend: Array<{ date: string; revenue: number; bookings: number }>;
};

const ACTION_KEYS: Record<string, Parameters<typeof tr>[0]> = {
  pending_bookings: "owner_action_pending_bookings",
  upcoming_checkins: "owner_action_upcoming_checkins",
  payment_issues: "owner_action_payment_issues",
  pending_approval: "owner_action_pending_approval",
  listing_quality: "owner_action_listing_quality",
  pending_payouts: "owner_action_pending_payouts",
};

const PRIORITY_STYLE: Record<string, { bg: string; color: string }> = {
  critical: { bg: "#fee2e2", color: "#991b1b" },
  high: { bg: "#ffedd5", color: "#9a3412" },
  medium: { bg: "#fef9c3", color: "#854d0e" },
  low: { bg: "#dbeafe", color: "#1e40af" },
};

export default function OwnerDashboard() {
  const { user } = useAuth();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [, navigate] = useLocation();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState("30d");
  const [propertyId, setPropertyId] = useState("all");

  const load = useCallback(() => {
    setLoading(true);
    const q = new URLSearchParams({ range });
    if (propertyId !== "all") q.set("propertyId", propertyId);
    apiFetch<DashboardData>(`/owner/dashboard?${q}`)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [range, propertyId]);

  useEffect(() => { load(); }, [load]);

  const sparkTrend = useMemo(
    () => (data?.revenueTrend ?? []).slice(-7).map((d) => d.revenue),
    [data?.revenueTrend],
  );

  const chartData = useMemo(
    () => (data?.revenueTrend ?? []).map((d) => ({
      date: d.date.slice(5),
      revenue: Math.round(d.revenue * 100) / 100,
    })),
    [data?.revenueTrend],
  );

  const k = data?.kpis;
  const firstName = user?.name?.split(" ")[0] ?? data?.owner.name?.split(" ")[0] ?? "";

  const healthMsg = data
    ? trf("owner_health_summary", lang, {
      pending: data.healthSummary.pendingBookings,
      payouts: data.healthSummary.pendingPayouts,
    })
    : "";

  const kpiCards = k ? [
    { label: t("owner_kpi_revenue"), priceAmount: k.totalRevenue, changePct: k.revenueChangePct, subtitle: t("owner_kpi_period"), status: "good" as const, icon: <DollarSign className="w-4 h-4" />, href: "/owner/earnings", trend: sparkTrend },
    { label: t("owner_kpi_confirmed"), value: k.confirmedBookings, changePct: k.bookingsChangePct, subtitle: `${k.pendingBookings} ${t("owner_kpi_pending")}`, status: k.pendingBookings > 0 ? "warning" as const : "good" as const, icon: <Calendar className="w-4 h-4" />, href: "/owner/bookings" },
    { label: t("owner_kpi_occupancy"), value: `${k.occupancyRate}%`, subtitle: t("owner_kpi_occupancy_sub"), status: k.occupancyRate < 40 ? "warning" as const : "good" as const, icon: <Activity className="w-4 h-4" />, href: "/owner/calendar" },
    { label: t("owner_kpi_avg_nightly"), priceAmount: k.averageNightlyRate, subtitle: t("owner_kpi_avg_nightly_sub"), status: "good" as const, icon: <Percent className="w-4 h-4" />, href: "/owner/pricing" },
    { label: t("owner_kpi_avg_booking"), priceAmount: k.averageBookingValue, subtitle: t("owner_kpi_avg_booking_sub"), status: "good" as const, icon: <TrendingUp className="w-4 h-4" />, href: "/owner/reports" },
    { label: t("owner_kpi_cancel_rate"), value: `${k.cancellationRate}%`, subtitle: t("owner_kpi_cancel_sub"), status: k.cancellationRate > 15 ? "warning" as const : "good" as const, icon: <AlertTriangle className="w-4 h-4" />, href: "/owner/reports" },
    { label: t("owner_kpi_rating"), value: k.averageRating.toFixed(1), subtitle: t("owner_kpi_rating_sub"), status: k.averageRating < 4 && k.averageRating > 0 ? "warning" as const : "good" as const, icon: <Star className="w-4 h-4" />, href: "/owner/reviews" },
    { label: t("owner_kpi_payouts"), value: k.pendingPayouts, subtitle: t("owner_kpi_listings_attention").replace("{n}", String(k.listingsNeedingAttention)), status: k.pendingPayouts > 0 ? "warning" as const : "good" as const, icon: <CreditCard className="w-4 h-4" />, href: "/owner/earnings" },
  ] : [];

  return (
    <OwnerLayout>
      <OwnerPageHeader
        eyebrow={t("owner_portal_pro")}
        title={trf("owner_welcome", lang, { name: firstName })}
        subtitle={healthMsg || t("owner_dash_sub")}
        actions={
          <>
            <select
              value={propertyId}
              onChange={(e) => setPropertyId(e.target.value)}
              className={ownerHeaderSelectClass}
            >
              <option value="all">{t("owner_filter_all_props")}</option>
              {(data?.properties ?? []).map((p) => (
                <option key={p.id} value={String(p.id)}>{p.name}</option>
              ))}
            </select>
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className={ownerHeaderSelectClass}
            >
              <option value="7d">{t("owner_range_7d")}</option>
              <option value="30d">{t("owner_range_30d")}</option>
              <option value="90d">{t("owner_range_90d")}</option>
            </select>
            <button
              type="button"
              onClick={() => navigate("/owner/properties/new")}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold"
              style={{ background: "linear-gradient(135deg, #C9774E, #A85D38)", color: "#1A140F" }}
            >
              <Plus className="w-4 h-4" />{t("owner_add_property")}
            </button>
          </>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-32 rounded-2xl animate-pulse" style={{ background: "rgba(var(--ink-rgb),0.06)" }} />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {kpiCards.map((card) => (
                <AdminKpiCard key={card.label} {...card} onClick={() => navigate(card.href)} />
              ))}
            </div>

            {(data?.actionItems.length ?? 0) > 0 && (
              <section className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <h2 className="text-lg font-bold mb-4" style={{ color: "var(--ink)" }}>{t("owner_action_queue")}</h2>
                <div className="space-y-2">
                  {data!.actionItems.map((item) => {
                    const ps = PRIORITY_STYLE[item.priority] ?? PRIORITY_STYLE.medium;
                    const labelKey = ACTION_KEYS[item.type];
                    return (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => navigate(item.href)}
                        className="w-full flex flex-wrap items-center gap-3 p-3 rounded-xl text-start transition-colors hover:bg-black/[0.02]"
                        style={{ border: "1px solid rgba(var(--ink-rgb),0.06)" }}
                      >
                        <span className="text-xs font-bold px-2 py-1 rounded-full uppercase" style={{ background: ps.bg, color: ps.color }}>
                          {item.priority}
                        </span>
                        <span className="flex-1 text-sm font-semibold" style={{ color: "var(--ink)" }}>
                          {labelKey ? trf(labelKey, lang, { n: item.count }) : item.type}
                        </span>
                        <ArrowRight className="w-4 h-4" style={{ color: "#C9774E" }} />
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <section className="lg:col-span-2 rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <h2 className="text-base font-bold mb-4" style={{ color: "var(--ink)" }}>{t("owner_chart_revenue")}</h2>
                {chartData.length === 0 ? (
                  <p className="text-sm py-8 text-center" style={{ color: "var(--ink-soft)" }}>{t("owner_no_chart_data")}</p>
                ) : (
                  <ChartContainer config={{ revenue: { label: t("total_revenue"), color: "#C9774E" } }} className="h-52 w-full">
                    <AreaChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="date" tickLine={false} axisLine={false} />
                      <YAxis tickLine={false} axisLine={false} width={40} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Area type="monotone" dataKey="revenue" stroke="#C9774E" fill="rgba(201,119,78,0.2)" strokeWidth={2} />
                    </AreaChart>
                  </ChartContainer>
                )}
              </section>

              <section className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <h2 className="text-base font-bold mb-4" style={{ color: "var(--ink)" }}>{t("owner_insights_title")}</h2>
                <div className="space-y-3">
                  {(data?.insights ?? []).map((ins) => (
                    <button
                      key={ins.key}
                      type="button"
                      onClick={() => ins.href && navigate(ins.href)}
                      className="w-full text-start p-3 rounded-xl text-sm"
                      style={{ background: "rgba(201,119,78,0.08)", color: "var(--ink)", border: "1px solid rgba(var(--ink-rgb),0.06)" }}
                    >
                      {t(ins.key as Parameters<typeof tr>[0])}
                    </button>
                  ))}
                </div>
              </section>
            </div>

            <section className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <h2 className="text-base font-bold mb-4" style={{ color: "var(--ink)" }}>{t("owner_quick_actions")}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { label: t("owner_action_manage"), sub: trf("owner_action_manage_sub", lang, { n: data?.properties.length ?? 0 }), href: "/owner/properties", icon: <Building2 /> },
                  { label: t("owner_action_bookings"), sub: trf("owner_action_bookings_sub", lang, { n: k?.confirmedBookings ?? 0 }), href: "/owner/bookings", icon: <Calendar /> },
                  { label: t("owner_nav_calendar"), sub: t("owner_action_calendar_sub"), href: "/owner/calendar", icon: <Activity /> },
                ].map((action) => (
                  <button
                    key={action.href}
                    type="button"
                    onClick={() => navigate(action.href)}
                    className="flex items-center gap-3 p-4 rounded-xl text-start"
                    style={{ background: "rgba(var(--ink-rgb),0.04)", border: "1px solid rgba(var(--ink-rgb),0.06)" }}
                  >
                    <span style={{ color: "#C9774E" }}>{action.icon}</span>
                    <div>
                      <p className="font-bold text-sm" style={{ color: "var(--ink)" }}>{action.label}</p>
                      <p className="text-xs" style={{ color: "var(--ink-soft)" }}>{action.sub}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </OwnerLayout>
  );
}
