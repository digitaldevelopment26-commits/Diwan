import { useEffect, useState } from "react";
import { TrendingUp, Building2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import Price from "@/components/Price";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import AdminLayout, { AdminPageHeader } from "@/components/admin/AdminLayout";

interface RevenueData {
  byProperty: { propertyId: number; propertyName: string | null; total: number; revenue: number }[];
  payments: { status: string; total: number; amount: number }[];
}

export default function AdminReports() {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [data, setData] = useState<RevenueData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<RevenueData>("/admin/revenue").then(setData).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const totalRevenue = data?.byProperty.reduce((s, p) => s + p.revenue, 0) ?? 0;

  return (
    <AdminLayout>
      <AdminPageHeader eyebrow={t("admin_portal_pro")} title={t("admin_reports_title")} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl p-6 text-white" style={{ background: "#C9774E" }}>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ background: "rgba(255,255,255,0.15)" }}>
              <TrendingUp className="w-5 h-5" />
            </div>
            <p className="text-3xl font-bold">{loading ? "—" : <Price amount={totalRevenue} iconHeight={20} />}</p>
            <p className="text-sm font-semibold mt-1">{t("admin_total_revenue")}</p>
            <p className="text-xs opacity-70">{t("admin_revenue_sub")}</p>
          </div>
          <div className="rounded-2xl p-6" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <h2 className="font-bold mb-4" style={{ color: "var(--ink)" }}>{t("admin_payment_status")}</h2>
            {(data?.payments ?? []).map((p, i) => (
              <div key={i} className="flex justify-between text-sm py-1.5" style={{ borderBottom: i < (data?.payments.length ?? 1) - 1 ? "1px solid rgba(var(--ink-rgb),0.08)" : "none" }}>
                <span className="font-medium capitalize" style={{ color: "var(--ink-soft)" }}>{p.status}</span>
                <span className="font-bold" style={{ color: "var(--gold)" }}>{p.total} · <Price amount={p.amount} /></span>
              </div>
            ))}
            {!data?.payments.length && !loading && <p className="text-sm text-muted-foreground">{t("admin_no_payment_data")}</p>}
          </div>
        </div>

        <div className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
          <div className="px-6 py-4" style={{ borderBottom: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <h2 className="font-bold" style={{ color: "var(--ink)" }}>{t("admin_revenue_by_prop")}</h2>
          </div>
          {loading ? (
            <div className="p-8 text-center text-muted-foreground">{t("admin_loading")}</div>
          ) : (
            <div className="divide-y" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }}>
              {(data?.byProperty ?? []).map((row, i) => {
                const pct = totalRevenue > 0 ? (row.revenue / totalRevenue) * 100 : 0;
                return (
                  <div key={i} className="px-6 py-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(201,119,78,0.10)" }}>
                          <Building2 className="w-4 h-4" style={{ color: "#C9774E" }} />
                        </div>
                        <span className="font-semibold text-sm" style={{ color: "var(--ink)" }}>{row.propertyName ?? `#${row.propertyId}`}</span>
                      </div>
                      <div className="text-end">
                        <span className="font-bold text-sm" style={{ color: "var(--gold)" }}><Price amount={row.revenue} /></span>
                        <span className="text-xs ms-2" style={{ color: "var(--ink-soft)" }}>({row.total} {t("admin_bookings_count")})</span>
                      </div>
                    </div>
                    <div className="h-2 rounded-full" style={{ background: "rgba(var(--ink-rgb),0.08)" }}>
                      <div className="h-2 rounded-full" style={{ width: `${pct}%`, background: "#C9774E" }} />
                    </div>
                  </div>
                );
              })}
              {!data?.byProperty.length && <div className="p-8 text-center text-sm text-muted-foreground">{t("admin_no_booking_data")}</div>}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
