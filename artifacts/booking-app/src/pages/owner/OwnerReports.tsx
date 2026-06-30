import { useCallback, useEffect, useMemo, useState } from "react";
import { BarChart3, Download, TrendingUp, AlertTriangle, Star } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import { apiFetch } from "@/lib/api";
import Price from "@/components/Price";
import OwnerLayout, { OwnerPageHeader } from "@/components/owner/OwnerLayout";
import AdminKpiCard from "@/components/admin/AdminKpiCard";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Button } from "@/components/ui/button";
import { exportCsv } from "@/lib/financeAdmin";
import { ownerHeaderSelectClass } from "@/lib/ownerFormStyles";

type ReportsOverview = {
  properties: Array<{ id: number; name: string }>;
  range: string;
  kpis: {
    totalRevenue: number;
    totalBookings: number;
    occupancyRate: number;
    avgNightlyRate: number;
    cancellationRate: number;
    avgRating: number;
  };
  revenueByMonth: Array<{ month: string; revenue: number; bookings: number }>;
  bookingsByProperty: Array<{ propertyId: number; propertyName: string; bookings: number; revenue: number; cancelled: number }>;
  occupancyTrend: Array<{ month: string; nights: number; bookings: number }>;
  cancellationTrend: Array<{ month: string; cancelled: number; total: number }>;
  avgNightlyTrend: Array<{ month: string; avgNightly: number }>;
  reviewScoreTrend: Array<{ month: string; avgRating: number; count: number }>;
  promotionPerformance: Array<{ id: number; title: string; propertyName: string; redemptionCount: number; discountPercent: number | null; active: boolean }>;
  topProperties: Array<{ propertyId: number; propertyName: string; bookings: number; revenue: number }>;
  lowProperties: Array<{ propertyId: number; propertyName: string; bookings: number; revenue: number }>;
  exportReady: { csv: boolean; pdf: boolean };
};

export default function OwnerReports() {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [data, setData] = useState<ReportsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [propertyId, setPropertyId] = useState("all");
  const [range, setRange] = useState("90d");

  const load = useCallback(() => {
    setLoading(true);
    const q = new URLSearchParams({ range });
    if (propertyId !== "all") q.set("propertyId", propertyId);
    apiFetch<ReportsOverview>(`/owner/reports/overview?${q}`)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [propertyId, range]);

  useEffect(() => { load(); }, [load]);

  const revenueChart = useMemo(() => data?.revenueByMonth.map((r) => ({
    month: r.month.slice(5),
    revenue: Math.round(r.revenue * 100) / 100,
    bookings: r.bookings,
  })) ?? [], [data]);

  const exportRevenue = () => {
    if (!data?.revenueByMonth.length) return;
    exportCsv(
      `owner-revenue-${range}.csv`,
      ["month", "revenue", "bookings"],
      data.revenueByMonth.map((r) => [r.month, String(r.revenue), String(r.bookings)]),
    );
  };

  const k = data?.kpis;

  return (
    <OwnerLayout>
      <OwnerPageHeader
        eyebrow={t("owner_portal_pro")}
        title={t("owner_mod_reports_title")}
        subtitle={t("owner_mod_reports_desc")}
        actions={
          <div className="flex flex-wrap gap-2">
            <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)}
              className={ownerHeaderSelectClass}>
              <option value="all">{t("owner_filter_all_props")}</option>
              {(data?.properties ?? []).map((p) => (
                <option key={p.id} value={String(p.id)}>{p.name}</option>
              ))}
            </select>
            <select value={range} onChange={(e) => setRange(e.target.value)}
              className={ownerHeaderSelectClass}>
              <option value="7d">{t("owner_range_7d")}</option>
              <option value="30d">{t("owner_range_30d")}</option>
              <option value="90d">{t("owner_range_90d")}</option>
            </select>
            <Button size="sm" variant="outline" className="rounded-xl" onClick={exportRevenue} disabled={!data?.exportReady.csv}>
              <Download className="w-3.5 h-3.5 me-1" />{t("owner_rep_export_csv")}
            </Button>
          </div>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {loading ? (
          <p className="text-center py-16 opacity-60">{t("admin_loading")}</p>
        ) : (
          <>
            {k && (
              <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
                <AdminKpiCard label={t("owner_rep_revenue")} priceAmount={k.totalRevenue} icon={<BarChart3 className="w-4 h-4" />} />
                <AdminKpiCard label={t("owner_rep_bookings")} value={k.totalBookings} icon={<TrendingUp className="w-4 h-4" />} />
                <AdminKpiCard label={t("owner_rep_occupancy")} value={`${k.occupancyRate}%`} icon={<TrendingUp className="w-4 h-4" />} />
                <AdminKpiCard label={t("owner_rep_avg_nightly")} priceAmount={k.avgNightlyRate} icon={<BarChart3 className="w-4 h-4" />} />
                <AdminKpiCard label={t("owner_rep_cancel_rate")} value={`${k.cancellationRate}%`} icon={<AlertTriangle className="w-4 h-4" />} status={k.cancellationRate > 15 ? "warning" : "good"} />
                <AdminKpiCard label={t("owner_rep_avg_rating")} value={k.avgRating} icon={<Star className="w-4 h-4" />} />
              </div>
            )}

            {revenueChart.length > 0 && (
              <div className="rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <h3 className="font-semibold text-sm mb-4">{t("owner_rep_revenue_monthly")}</h3>
                <ChartContainer config={{ revenue: { label: t("owner_rep_revenue"), color: "#C9774E" } }} className="h-[220px] w-full">
                  <BarChart data={revenueChart}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} />
                    <YAxis tickLine={false} axisLine={false} width={48} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="revenue" fill="#C9774E" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ChartContainer>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <ReportTable
                title={t("owner_rep_by_property")}
                rows={(data?.bookingsByProperty ?? []).map((p) => ({
                  label: p.propertyName,
                  cols: [String(p.bookings), <Price key="r" amount={p.revenue} iconHeight={12} />],
                }))}
                headers={[t("owner_rep_bookings"), t("owner_rep_revenue")]}
                empty={t("owner_rep_no_data")}
              />
              <ReportTable
                title={t("owner_rep_top_props")}
                rows={(data?.topProperties ?? []).map((p) => ({
                  label: p.propertyName,
                  cols: [String(p.bookings), <Price key="r" amount={p.revenue} iconHeight={12} />],
                }))}
                headers={[t("owner_rep_bookings"), t("owner_rep_revenue")]}
                empty={t("owner_rep_no_data")}
              />
            </div>

            {(data?.avgNightlyTrend.length ?? 0) > 0 && (
              <div className="rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <h3 className="font-semibold text-sm mb-4">{t("owner_rep_nightly_trend")}</h3>
                <ChartContainer config={{ avgNightly: { label: t("owner_rep_avg_nightly"), color: "#1e40af" } }} className="h-[180px] w-full">
                  <LineChart data={data!.avgNightlyTrend.map((r) => ({ month: r.month.slice(5), avgNightly: Math.round(r.avgNightly * 100) / 100 }))}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} />
                    <YAxis tickLine={false} axisLine={false} width={48} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Line type="monotone" dataKey="avgNightly" stroke="#1e40af" strokeWidth={2} dot={false} />
                  </LineChart>
                </ChartContainer>
              </div>
            )}

            {(data?.promotionPerformance.length ?? 0) > 0 && (
              <ReportTable
                title={t("owner_rep_promo_perf")}
                rows={data!.promotionPerformance.map((p) => ({
                  label: p.title,
                  cols: [p.propertyName, String(p.redemptionCount), p.discountPercent != null ? `${p.discountPercent}%` : "—"],
                }))}
                headers={[t("owner_filter_all_props"), t("owner_promo_redemptions"), t("owner_promo_discount_pct")]}
                empty={t("owner_rep_no_data")}
              />
            )}

            {data && !data.exportReady.pdf && (
              <p className="text-xs opacity-50 text-center">{t("owner_rep_pdf_soon")}</p>
            )}
          </>
        )}
      </div>
    </OwnerLayout>
  );
}

function ReportTable({
  title,
  headers,
  rows,
  empty,
}: {
  title: string;
  headers: string[];
  rows: Array<{ label: string; cols: React.ReactNode[] }>;
  empty: string;
}) {
  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
      <div className="px-4 py-3 border-b" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }}>
        <h3 className="font-semibold text-sm">{title}</h3>
      </div>
      {rows.length === 0 ? (
        <p className="p-4 text-sm opacity-60">{empty}</p>
      ) : (
        <div className="divide-y" style={{ borderColor: "rgba(var(--ink-rgb),0.06)" }}>
          {rows.map((row, i) => (
            <div key={i} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-medium">{row.label}</span>
              <div className="flex gap-4 text-xs opacity-80">
                {headers.map((h, j) => (
                  <span key={h} className="text-end min-w-[4rem]">
                    <span className="block opacity-50 text-[10px]">{h}</span>
                    {row.cols[j]}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
