import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  DollarSign, TrendingUp, CreditCard, Download, ChevronRight,
  AlertTriangle, RefreshCw, Building2, MapPin, Users,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import Price from "@/components/Price";
import AdminLayout, { AdminPageHeader } from "@/components/admin/AdminLayout";
import AdminKpiCard from "@/components/admin/AdminKpiCard";
import PayoutDetailSheet, { type PayoutRow } from "@/components/admin/PayoutDetailSheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { exportCsv, payoutStatusStyle } from "@/lib/financeAdmin";

type FinanceOverview = {
  kpis: {
    grossBookingValue: number;
    platformCommission: number;
    ownerPayoutAmount: number;
    netPlatformRevenue: number;
    refunds: number;
    refundCount: number;
    cancelledRevenue: number;
    pendingPayments: number;
    failedPayments: number;
    paidBookings: number;
    pendingPayouts: number;
    pendingPayoutAmount: number;
    completedPayouts: number;
    completedPayoutAmount: number;
    onHoldPayouts: number;
  };
  monthlyTrend: Array<{ month: string; revenue: number; commission: number; bookings: number }>;
  paymentMethods: Array<{ method: string; count: number; amount: number }>;
};

type FinanceReports = {
  byProperty: Array<{ propertyId: number; propertyName: string | null; city: string | null; total: number; revenue: number; commission: number }>;
  byOwner: Array<{ ownerId: number | null; ownerName: string | null; properties: number; bookings: number; revenue: number; commission: number }>;
  byLocation: Array<{ city: string | null; bookings: number; revenue: number }>;
  byMonth: Array<{ month: string; bookings: number; revenue: number }>;
  refunds: Array<{ id: number; bookingId: number; amount: number; createdAt: string; guestName: string; propertyName: string | null }>;
  cancelled: Array<{ id: number; guestName: string; totalPrice: number; status: string; createdAt: string; propertyName: string | null }>;
};

type PaymentLog = {
  id: number;
  amount: number;
  method: string;
  status: string;
  transactionRef: string | null;
  createdAt: string;
  bookingId: number;
  guestName: string | null;
  propertyName: string | null;
};

export default function AdminFinance() {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);

  const [overview, setOverview] = useState<FinanceOverview | null>(null);
  const [payouts, setPayouts] = useState<PayoutRow[]>([]);
  const [reports, setReports] = useState<FinanceReports | null>(null);
  const [payments, setPayments] = useState<PaymentLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [payoutFilter, setPayoutFilter] = useState("all");
  const [selectedPayout, setSelectedPayout] = useState<PayoutRow | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, po, rep, pay] = await Promise.all([
        apiFetch<FinanceOverview>("/admin/finance/overview"),
        apiFetch<PayoutRow[]>(`/admin/finance/payouts${payoutFilter !== "all" ? `?status=${payoutFilter}` : ""}`),
        apiFetch<FinanceReports>("/admin/finance/reports"),
        apiFetch<PaymentLog[]>("/admin/finance/payments"),
      ]);
      setOverview(ov);
      setPayouts(po);
      setReports(rep);
      setPayments(pay);
    } catch {
      setOverview(null);
    } finally {
      setLoading(false);
    }
  }, [payoutFilter]);

  useEffect(() => { load(); }, [load]);

  const filteredPayouts = useMemo(() => payouts, [payouts]);

  const exportPayouts = () => {
    exportCsv(
      `diwan-payouts-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Booking", "Owner", "Property", "Gross", "Commission", "Net", "Status"],
      filteredPayouts.map((p) => [
        String(p.bookingId),
        p.ownerName,
        p.propertyName,
        String(p.grossAmount),
        String(p.commissionAmount),
        String(p.netAmount),
        p.status,
      ]),
    );
  };

  const k = overview?.kpis;

  return (
    <AdminLayout>
      <AdminPageHeader
        eyebrow={t("admin_portal_pro")}
        title={t("admin_mod_finance_title")}
        subtitle={t("admin_mod_finance_desc")}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {loading && !overview ? (
          <div className="text-center py-16" style={{ color: "var(--ink-soft)" }}>{t("admin_loading")}</div>
        ) : (
          <Tabs defaultValue="overview">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex-1" />
              <Button size="sm" variant="outline" onClick={() => load()} className="rounded-xl">
                <RefreshCw className="w-3.5 h-3.5 me-1" />{t("admin_fin_refresh")}
              </Button>
            </div>
            <TabsList className="w-full flex flex-wrap h-auto gap-1 mb-6" style={{ background: "rgba(var(--ink-rgb),0.04)" }}>
              {(["overview", "payouts", "reports", "payments"] as const).map((tab) => (
                <TabsTrigger key={tab} value={tab} className="text-xs flex-1 min-w-[5rem]">
                  {t(`admin_fin_tab_${tab}` as Parameters<typeof tr>[0])}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="overview" className="space-y-6 mt-0">
              {k && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <AdminKpiCard label={t("admin_fin_gross")} priceAmount={k.grossBookingValue} icon={<DollarSign className="w-4 h-4" />} />
                  <AdminKpiCard label={t("admin_kpi_commission")} priceAmount={k.platformCommission} icon={<TrendingUp className="w-4 h-4" />} status="good" />
                  <AdminKpiCard label={t("admin_fin_owner_payouts")} priceAmount={k.ownerPayoutAmount} icon={<Users className="w-4 h-4" />} />
                  <AdminKpiCard label={t("admin_fin_net_revenue")} priceAmount={k.netPlatformRevenue} icon={<DollarSign className="w-4 h-4" />} status="good" />
                  <AdminKpiCard label={t("admin_fin_refunds")} priceAmount={k.refunds} subtitle={`${k.refundCount} ${t("admin_fin_txns")}`} icon={<RefreshCw className="w-4 h-4" />} status={k.refundCount > 0 ? "warning" : "good"} />
                  <AdminKpiCard label={t("admin_fin_cancelled_rev")} priceAmount={k.cancelledRevenue} icon={<AlertTriangle className="w-4 h-4" />} />
                  <AdminKpiCard label={t("admin_fin_pending_payments")} value={k.pendingPayments} icon={<CreditCard className="w-4 h-4" />} status={k.pendingPayments > 0 ? "warning" : "good"} />
                  <AdminKpiCard label={t("admin_fin_failed_payments")} value={k.failedPayments} icon={<AlertTriangle className="w-4 h-4" />} status={k.failedPayments > 0 ? "critical" : "good"} />
                  <AdminKpiCard label={t("admin_fin_paid_bookings")} value={k.paidBookings} icon={<CreditCard className="w-4 h-4" />} />
                  <AdminKpiCard label={t("admin_kpi_payouts")} value={k.pendingPayouts} priceAmount={k.pendingPayoutAmount} icon={<DollarSign className="w-4 h-4" />} status={k.pendingPayouts > 0 ? "warning" : "good"} />
                  <AdminKpiCard label={t("admin_fin_completed_payouts")} value={k.completedPayouts} priceAmount={k.completedPayoutAmount} icon={<TrendingUp className="w-4 h-4" />} status="good" />
                  <AdminKpiCard label={t("admin_fin_on_hold")} value={k.onHoldPayouts} icon={<AlertTriangle className="w-4 h-4" />} status={k.onHoldPayouts > 0 ? "warning" : "good"} />
                </div>
              )}

              {overview && overview.monthlyTrend.length > 0 && (
                <div className="rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                  <p className="text-sm font-bold mb-3" style={{ color: "var(--ink)" }}>{t("admin_fin_monthly_trend")}</p>
                  <ChartContainer config={{ revenue: { label: "Revenue", color: "#C9774E" }, commission: { label: "Commission", color: "#854d0e" } }} className="h-56 w-full">
                    <BarChart data={overview.monthlyTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(var(--ink-rgb),0.08)" />
                      <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="revenue" fill="#C9774E" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="commission" fill="#d4a574" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ChartContainer>
                </div>
              )}

              {overview && overview.paymentMethods.length > 0 && (
                <div className="rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                  <p className="text-sm font-bold mb-3" style={{ color: "var(--ink)" }}>{t("admin_fin_payment_methods")}</p>
                  <div className="space-y-2">
                    {overview.paymentMethods.map((m) => (
                      <div key={m.method} className="flex justify-between text-sm py-1.5" style={{ borderBottom: "1px solid rgba(var(--ink-rgb),0.06)" }}>
                        <span className="capitalize font-medium" style={{ color: "var(--ink)" }}>{m.method}</span>
                        <span className="font-bold" style={{ color: "#C9774E" }}>{m.count} · <Price amount={m.amount} /></span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="payouts" className="mt-0 space-y-4">
              <div className="flex flex-wrap gap-2 items-center justify-between">
                <div className="flex flex-wrap gap-2">
                  {["all", "pending", "approved", "on_hold", "paid", "failed"].map((s) => (
                    <button key={s} type="button" onClick={() => setPayoutFilter(s)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold border"
                      style={{ background: payoutFilter === s ? "#C9774E" : "var(--surface)", color: payoutFilter === s ? "#1A140F" : "var(--ink-soft)", borderColor: "rgba(var(--ink-rgb),0.08)" }}>
                      {s === "all" ? t("admin_all") : t(`admin_fin_payout_${s}` as Parameters<typeof tr>[0])}
                    </button>
                  ))}
                </div>
                <Button size="sm" variant="outline" onClick={exportPayouts} className="rounded-xl">
                  <Download className="w-3.5 h-3.5 me-1" />{t("admin_fin_export")}
                </Button>
              </div>

              <div className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[800px]">
                    <thead>
                      <tr style={{ background: "rgba(var(--ink-rgb),0.04)", borderBottom: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                        {[t("admin_fin_payout_ref"), t("admin_col_user"), t("property_col"), t("admin_fin_gross"), t("admin_owner_net_payout"), t("status_col"), ""].map((h) => (
                          <th key={h || "go"} className="text-start px-3 py-3 text-[10px] font-bold uppercase" style={{ color: "var(--ink-soft)" }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredPayouts.map((p, i) => {
                        const sl = payoutStatusStyle(p.status);
                        return (
                          <tr key={p.id} className="cursor-pointer hover:bg-black/[0.02]" style={{ borderBottom: i < filteredPayouts.length - 1 ? "1px solid rgba(var(--ink-rgb),0.06)" : "none" }}
                            onClick={() => { setSelectedPayout(p); setDrawerOpen(true); }}>
                            <td className="px-3 py-3 text-sm font-semibold" style={{ color: "var(--ink)" }}>#{p.bookingId}</td>
                            <td className="px-3 py-3 text-sm" style={{ color: "var(--ink)" }}>{p.ownerName}</td>
                            <td className="px-3 py-3 text-sm" style={{ color: "var(--ink-soft)" }}>{p.propertyName}</td>
                            <td className="px-3 py-3 text-sm"><Price amount={p.grossAmount} /></td>
                            <td className="px-3 py-3 text-sm"><Price amount={p.netAmount} /></td>
                            <td className="px-3 py-3">
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: sl.bg, color: sl.color }}>
                                {t(`admin_fin_payout_${p.status}` as Parameters<typeof tr>[0])}
                              </span>
                            </td>
                            <td className="px-3 py-3"><ChevronRight className="w-4 h-4" style={{ color: "#C9774E" }} /></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {filteredPayouts.length === 0 && (
                  <div className="text-center py-12 text-sm" style={{ color: "var(--ink-soft)" }}>{t("admin_fin_no_payouts")}</div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="reports" className="mt-0 space-y-6">
              {reports && (
                <>
                  <ReportSection title={t("admin_revenue_by_prop")} icon={<Building2 className="w-4 h-4" />}
                    rows={reports.byProperty.map((r) => ({ label: r.propertyName ?? `#${r.propertyId}`, sub: r.city ?? "", amount: r.revenue, extra: `${r.total} ${t("admin_bookings_count")}` }))} />
                  <ReportSection title={t("admin_fin_by_owner")} icon={<Users className="w-4 h-4" />}
                    rows={reports.byOwner.map((r) => ({ label: r.ownerName ?? "—", sub: `${r.properties} ${t("admin_owner_props").toLowerCase()}`, amount: r.revenue, extra: <Price amount={r.commission} /> }))} />
                  <ReportSection title={t("admin_fin_by_location")} icon={<MapPin className="w-4 h-4" />}
                    rows={reports.byLocation.map((r) => ({ label: r.city ?? "—", sub: `${r.bookings} ${t("admin_bookings_count")}`, amount: r.revenue }))} />
                  <div className="grid md:grid-cols-2 gap-4">
                    <MiniList title={t("admin_fin_refund_report")} items={reports.refunds.map((r) => ({ primary: r.guestName, secondary: r.propertyName ?? "", amount: r.amount }))} empty={t("admin_fin_no_refunds")} />
                    <MiniList title={t("admin_fin_cancelled_report")} items={reports.cancelled.map((r) => ({ primary: r.guestName, secondary: r.propertyName ?? "", amount: r.totalPrice }))} empty={t("admin_no_bookings")} />
                  </div>
                </>
              )}
            </TabsContent>

            <TabsContent value="payments" className="mt-0">
              <div className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px]">
                    <thead>
                      <tr style={{ background: "rgba(var(--ink-rgb),0.04)", borderBottom: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                        {[t("admin_bk_col_id"), t("property_col"), t("admin_bk_payment"), t("admin_fin_amount"), t("status_col"), t("admin_col_joined")].map((h) => (
                          <th key={h} className="text-start px-3 py-3 text-[10px] font-bold uppercase" style={{ color: "var(--ink-soft)" }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {payments.map((p, i) => (
                        <tr key={p.id} style={{ borderBottom: i < payments.length - 1 ? "1px solid rgba(var(--ink-rgb),0.06)" : "none" }}>
                          <td className="px-3 py-3 text-sm" style={{ color: "var(--ink)" }}>#{p.bookingId}</td>
                          <td className="px-3 py-3 text-sm" style={{ color: "var(--ink-soft)" }}>{p.propertyName ?? "—"}</td>
                          <td className="px-3 py-3 text-sm capitalize" style={{ color: "var(--ink-soft)" }}>{p.method}</td>
                          <td className="px-3 py-3 text-sm"><Price amount={p.amount} /></td>
                          <td className="px-3 py-3 text-sm capitalize" style={{ color: "var(--ink)" }}>{p.status}</td>
                          <td className="px-3 py-3 text-xs" style={{ color: "var(--ink-soft)" }}>
                            {new Date(p.createdAt).toLocaleDateString(lang === "ar" ? "ar-OM" : "en-GB")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {payments.length === 0 && <div className="text-center py-12 text-sm" style={{ color: "var(--ink-soft)" }}>{t("admin_no_payment_data")}</div>}
              </div>
            </TabsContent>
          </Tabs>
        )}
      </div>

      <PayoutDetailSheet payout={selectedPayout} open={drawerOpen} onOpenChange={setDrawerOpen} onUpdated={load} />
    </AdminLayout>
  );
}

function ReportSection({ title, icon, rows }: {
  title: string;
  icon: React.ReactNode;
  rows: Array<{ label: string; sub: string; amount: number; extra?: ReactNode | string }>;
}) {
  const total = rows.reduce((s, r) => s + r.amount, 0);
  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
      <div className="px-4 py-3 flex items-center gap-2" style={{ borderBottom: "1px solid rgba(var(--ink-rgb),0.08)" }}>
        <span style={{ color: "#C9774E" }}>{icon}</span>
        <h3 className="text-sm font-bold" style={{ color: "var(--ink)" }}>{title}</h3>
      </div>
      <div className="divide-y" style={{ borderColor: "rgba(var(--ink-rgb),0.06)" }}>
        {rows.map((r, i) => {
          const pct = total > 0 ? (r.amount / total) * 100 : 0;
          return (
            <div key={i} className="px-4 py-3">
              <div className="flex justify-between mb-1.5 text-sm">
                <div>
                  <span className="font-semibold" style={{ color: "var(--ink)" }}>{r.label}</span>
                  <span className="text-xs ms-2" style={{ color: "var(--ink-soft)" }}>{r.sub}</span>
                </div>
                <div className="text-end">
                  <Price amount={r.amount} />
                  {r.extra && <span className="text-xs block" style={{ color: "var(--ink-soft)" }}>{r.extra}</span>}
                </div>
              </div>
              <div className="h-1.5 rounded-full" style={{ background: "rgba(var(--ink-rgb),0.08)" }}>
                <div className="h-1.5 rounded-full" style={{ width: `${pct}%`, background: "#C9774E" }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MiniList({ title, items, empty }: { title: string; items: Array<{ primary: string; secondary: string; amount: number }>; empty: string }) {
  return (
    <div className="rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
      <p className="text-sm font-bold mb-3" style={{ color: "var(--ink)" }}>{title}</p>
      {items.length === 0 ? (
        <p className="text-sm" style={{ color: "var(--ink-soft)" }}>{empty}</p>
      ) : items.map((item, i) => (
        <div key={i} className="flex justify-between text-sm py-1.5" style={{ borderBottom: "1px solid rgba(var(--ink-rgb),0.06)" }}>
          <div>
            <p className="font-medium" style={{ color: "var(--ink)" }}>{item.primary}</p>
            <p className="text-xs" style={{ color: "var(--ink-soft)" }}>{item.secondary}</p>
          </div>
          <Price amount={item.amount} />
        </div>
      ))}
    </div>
  );
}
