import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import {
  AlertTriangle,
  Building2,
  Calendar,
  DollarSign,
  Star,
  TrendingUp,
  Users,
  ArrowRight,
  Activity,
} from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/contexts/LanguageContext";
import { tr, trf } from "@/i18n/translations";
import AdminLayout from "@/components/admin/AdminLayout";
import AdminKpiCard from "@/components/admin/AdminKpiCard";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import Price from "@/components/Price";

type DashboardData = {
  kpis: {
    grossBookingValue: number;
    platformCommission: number;
    platformNetRevenue: number;
    totalBookings: number;
    confirmedBookings: number;
    pendingBookings: number;
    cancelledBookings: number;
    activeProperties: number;
    pendingPropertyApprovals: number;
    activeOwners: number;
    activeCustomers: number;
    averageBookingValue: number;
    occupancyRate: number;
    averageRating: number;
    ownerResponseRate: number;
    refundRequests: number;
    pendingPayouts: number;
    revenueChangePct: number;
    bookingsChangePct: number;
  };
  revenueTrend: Array<{ date: string; revenue: number; bookings: number }>;
  statusDistribution: Array<{ status: string; count: number }>;
  topProperties: Array<{ propertyId: number; propertyName: string | null; city: string | null; bookings: number; revenue: number; rating: number }>;
  topOwners: Array<{ ownerId: number | null; ownerName: string | null; properties: number; revenue: number }>;
  recentBookings: Array<{ id: number; guestName: string; totalPrice: number; status: string; propertyName: string | null; createdAt: string }>;
  actionItems: Array<{ type: string; priority: "critical" | "high" | "medium" | "low"; count: number; href: string }>;
  activity: Array<{ type: string; id: string; title: string; subtitle: string; status: string; timestamp: string; href: string }>;
};

const PRIORITY_STYLE: Record<string, { bg: string; color: string }> = {
  critical: { bg: "#fee2e2", color: "#991b1b" },
  high: { bg: "#ffedd5", color: "#9a3412" },
  medium: { bg: "#fef9c3", color: "#854d0e" },
  low: { bg: "#dbeafe", color: "#1e40af" },
};

const ACTION_KEYS: Record<string, Parameters<typeof tr>[0]> = {
  property_approval: "admin_action_property_approval",
  pending_bookings: "admin_action_pending_bookings",
  payment_issues: "admin_action_payment_issues",
  refund_requests: "admin_action_refund_requests",
  pending_payouts: "admin_action_pending_payouts",
};

const ACTIVITY_KEYS: Record<string, Parameters<typeof tr>[0]> = {
  booking_created: "admin_activity_booking",
  user_registered: "admin_activity_user",
  property_submitted: "admin_activity_property_submitted",
  property_updated: "admin_activity_property_updated",
};

export default function AdminDashboard() {
  const [, navigate] = useLocation();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<DashboardData>("/admin/dashboard").then(setData).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const sparkTrend = useMemo(
    () => (data?.revenueTrend ?? []).slice(-7).map((d) => d.revenue),
    [data?.revenueTrend],
  );

  const chartRevenue = useMemo(
    () => (data?.revenueTrend ?? []).map((d) => ({
      date: d.date.slice(5),
      revenue: Math.round(d.revenue * 100) / 100,
      bookings: d.bookings,
    })),
    [data?.revenueTrend],
  );

  const chartStatus = useMemo(
    () => (data?.statusDistribution ?? []).map((s) => ({
      status: s.status,
      count: s.count,
    })),
    [data?.statusDistribution],
  );

  const k = data?.kpis;

  const kpiCards = k ? [
    { label: t("admin_kpi_gbv"), priceAmount: k.grossBookingValue, changePct: k.revenueChangePct, subtitle: t("admin_kpi_last_30"), status: "good" as const, icon: <DollarSign className="w-4 h-4" />, href: "/admin/reports", trend: sparkTrend },
    { label: t("admin_kpi_commission"), priceAmount: k.platformCommission, subtitle: t("admin_kpi_platform_share"), status: "good" as const, icon: <TrendingUp className="w-4 h-4" />, href: "/admin/finance" },
    { label: t("admin_kpi_bookings"), value: k.totalBookings, changePct: k.bookingsChangePct, subtitle: `${k.confirmedBookings} ${t("admin_confirmed_label")}`, status: k.pendingBookings > 5 ? "warning" as const : "good" as const, icon: <Calendar className="w-4 h-4" />, href: "/admin/bookings" },
    { label: t("admin_kpi_pending_props"), value: k.pendingPropertyApprovals, subtitle: `${k.activeProperties} ${t("admin_kpi_active")}`, status: k.pendingPropertyApprovals > 0 ? "warning" as const : "good" as const, icon: <Building2 className="w-4 h-4" />, href: "/admin/properties" },
    { label: t("admin_kpi_owners"), value: k.activeOwners, subtitle: `${k.activeCustomers} ${t("admin_customers_label")}`, status: "good" as const, icon: <Users className="w-4 h-4" />, href: "/admin/owners" },
    { label: t("admin_kpi_avg_rating"), value: k.averageRating.toFixed(1), subtitle: `${k.ownerResponseRate}% ${t("admin_kpi_response")}`, status: k.averageRating < 4 ? "warning" as const : "good" as const, icon: <Star className="w-4 h-4" />, href: "/admin/reviews" },
    { label: t("admin_kpi_avg_booking"), priceAmount: k.averageBookingValue, subtitle: `${k.occupancyRate}% ${t("admin_kpi_occupancy")}`, status: "good" as const, icon: <Activity className="w-4 h-4" />, href: "/admin/reports" },
    { label: t("admin_kpi_payouts"), value: k.pendingPayouts, subtitle: `${k.refundRequests} ${t("admin_kpi_refunds")}`, status: k.pendingPayouts > 0 ? "warning" as const : "good" as const, icon: <AlertTriangle className="w-4 h-4" />, href: "/admin/finance" },
  ] : [];

  const formatTime = (ts: string) =>
    new Date(ts).toLocaleString(lang === "ar" ? "ar-OM-u-nu-latn" : "en-OM", {
      month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
    });

  return (
    <AdminLayout>
      <div className="px-4 sm:px-6 lg:px-8 py-8 border-b" style={{ background: "linear-gradient(135deg, #2A1D14 0%, #14110D 100%)", borderColor: "rgba(var(--ink-rgb),0.08)" }}>
        <div className="max-w-7xl mx-auto">
          <p className="text-xs font-bold tracking-[0.3em] uppercase mb-1" style={{ color: "#C9774E" }}>{t("admin_portal_pro")}</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">{t("admin_dash_title")}</h1>
          <p className="mt-1 text-sm" style={{ color: "rgba(245,237,228,0.65)" }}>{t("admin_dash_pro_sub")}</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-32 rounded-2xl animate-pulse" style={{ background: "rgba(var(--ink-rgb),0.06)" }} />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {kpiCards.map((card) => (
                <AdminKpiCard
                  key={card.label}
                  {...card}
                  onClick={() => navigate(card.href)}
                />
              ))}
            </div>

            {(data?.actionItems.length ?? 0) > 0 && (
              <section className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <h2 className="text-lg font-bold mb-4" style={{ color: "var(--ink)" }}>{t("admin_needs_attention")}</h2>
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
                        <span className="text-xs font-bold" style={{ color: "#C9774E" }}>{t("admin_review_now")}</span>
                        <ArrowRight className="w-4 h-4" style={{ color: "#C9774E" }} />
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <section className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <h2 className="text-base font-bold mb-4" style={{ color: "var(--ink)" }}>{t("admin_chart_revenue")}</h2>
                {chartRevenue.length === 0 ? (
                  <p className="text-sm py-8 text-center" style={{ color: "var(--ink-soft)" }}>{t("admin_no_chart_data")}</p>
                ) : (
                  <ChartContainer config={{ revenue: { label: t("admin_stat_revenue"), color: "#C9774E" } }} className="h-52 w-full">
                    <AreaChart data={chartRevenue}>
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
                <h2 className="text-base font-bold mb-4" style={{ color: "var(--ink)" }}>{t("admin_chart_booking_status")}</h2>
                {chartStatus.length === 0 ? (
                  <p className="text-sm py-8 text-center" style={{ color: "var(--ink-soft)" }}>{t("admin_no_chart_data")}</p>
                ) : (
                  <ChartContainer config={{ count: { label: t("admin_stat_bookings"), color: "#A85D38" } }} className="h-52 w-full">
                    <BarChart data={chartStatus}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="status" tickLine={false} axisLine={false} />
                      <YAxis tickLine={false} axisLine={false} width={30} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="count" fill="#C9774E" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ChartContainer>
                )}
              </section>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <section className="lg:col-span-2 rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-bold" style={{ color: "var(--ink)" }}>{t("admin_recent_activity")}</h2>
                  <button type="button" onClick={() => navigate("/admin/bookings")} className="text-xs font-bold" style={{ color: "#C9774E" }}>{t("admin_view_all")}</button>
                </div>
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {(data?.activity ?? []).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.href)}
                      className="w-full flex items-start gap-3 p-3 rounded-xl text-start hover:bg-black/[0.02]"
                      style={{ border: "1px solid rgba(var(--ink-rgb),0.05)" }}
                    >
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: "rgba(201,119,78,0.1)", color: "#C9774E" }}>
                        <Activity className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate" style={{ color: "var(--ink)" }}>
                          {ACTIVITY_KEYS[item.type] ? t(ACTIVITY_KEYS[item.type]) : item.type}: {item.title}
                        </p>
                        <p className="text-xs truncate" style={{ color: "var(--ink-soft)" }}>{item.subtitle}</p>
                      </div>
                      <span className="text-[10px] shrink-0" style={{ color: "var(--ink-soft)" }}>{formatTime(item.timestamp)}</span>
                    </button>
                  ))}
                  {(data?.activity.length ?? 0) === 0 && (
                    <p className="text-sm text-center py-6" style={{ color: "var(--ink-soft)" }}>{t("admin_no_activity")}</p>
                  )}
                </div>
              </section>

              <section className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <h2 className="text-base font-bold mb-4" style={{ color: "var(--ink)" }}>{t("admin_top_properties")}</h2>
                <div className="space-y-3">
                  {(data?.topProperties ?? []).map((p, i) => (
                    <button
                      key={p.propertyId}
                      type="button"
                      onClick={() => navigate("/admin/properties")}
                      className="w-full flex items-center gap-3 text-start"
                    >
                      <span className="w-6 text-xs font-bold" style={{ color: "#C9774E" }}>{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate" style={{ color: "var(--ink)" }}>{p.propertyName ?? "—"}</p>
                        <p className="text-xs" style={{ color: "var(--ink-soft)" }}>{p.city} · {p.bookings} {t("admin_kpi_bookings").toLowerCase()}</p>
                      </div>
                      <span className="text-sm font-bold shrink-0"><Price amount={p.revenue} /></span>
                    </button>
                  ))}
                </div>
              </section>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <section className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <h2 className="text-base font-bold mb-4" style={{ color: "var(--ink)" }}>{t("admin_top_owners")}</h2>
                <div className="space-y-3">
                  {(data?.topOwners ?? []).map((o, i) => (
                    <div key={o.ownerId ?? i} className="flex items-center gap-3">
                      <span className="w-6 text-xs font-bold" style={{ color: "#C9774E" }}>{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate" style={{ color: "var(--ink)" }}>{o.ownerName ?? "—"}</p>
                        <p className="text-xs" style={{ color: "var(--ink-soft)" }}>{o.properties} {t("admin_stat_props").toLowerCase()}</p>
                      </div>
                      <span className="text-sm font-bold"><Price amount={o.revenue} /></span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-bold" style={{ color: "var(--ink)" }}>{t("admin_recent_bookings")}</h2>
                  <button type="button" onClick={() => navigate("/admin/bookings")} className="text-xs font-bold" style={{ color: "#C9774E" }}>{t("admin_view_all")}</button>
                </div>
                <div className="space-y-2">
                  {(data?.recentBookings ?? []).slice(0, 6).map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => navigate(`/bookings/${b.id}`)}
                      className="w-full flex items-center justify-between gap-2 p-2 rounded-lg text-start hover:bg-black/[0.02]"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate" style={{ color: "var(--ink)" }}>{b.guestName}</p>
                        <p className="text-xs truncate" style={{ color: "var(--ink-soft)" }}>{b.propertyName} · {b.status}</p>
                      </div>
                      <Price amount={b.totalPrice} />
                    </button>
                  ))}
                </div>
              </section>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
