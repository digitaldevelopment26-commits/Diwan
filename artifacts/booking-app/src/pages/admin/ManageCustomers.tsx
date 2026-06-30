import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, ChevronRight, Gift, Shield } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import Price from "@/components/Price";
import AdminLayout, { AdminPageHeader } from "@/components/admin/AdminLayout";
import CustomerDetailSheet from "@/components/admin/CustomerDetailSheet";
import { computeCustomerMetrics } from "@/lib/userAdmin";

type CustomerRow = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  status: string;
  createdAt: string;
  totalBookings: number;
  completedStays: number;
  cancelledBookings: number;
  totalSpend: number;
  averageBookingValue: number;
  reviewCount: number;
  refundCount: number;
  loyaltyTier: string | null;
  availableCredit: number;
};

const RISK_COLOR: Record<string, string> = {
  low: "#166534",
  medium: "#854d0e",
  high: "#991b1b",
};

export default function ManageCustomers() {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);

  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [riskFilter, setRiskFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    apiFetch<CustomerRow[]>("/admin/customers/overview")
      .then(setCustomers)
      .catch(() => apiFetch<Array<{ id: number; name: string; email: string; phone?: string | null; status: string; createdAt: string; role: string }>>("/admin/users")
        .then((users) => setCustomers(
          users.filter((u) => u.role === "customer").map((u) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            phone: u.phone ?? null,
            status: u.status,
            createdAt: u.createdAt,
            totalBookings: 0, completedStays: 0, cancelledBookings: 0, totalSpend: 0,
            averageBookingValue: 0, reviewCount: 0, refundCount: 0, loyaltyTier: null, availableCredit: 0,
          })),
        )))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const enriched = useMemo(() => customers.map((c) => ({
    ...c,
    metrics: computeCustomerMetrics({
      totalBookings: c.totalBookings,
      completedStays: c.completedStays,
      cancelledBookings: c.cancelledBookings,
      totalSpend: c.totalSpend,
      reviewCount: c.reviewCount,
      refundCount: c.refundCount,
      status: c.status,
      loyaltyTier: c.loyaltyTier,
      availableCredit: c.availableCredit,
    }),
  })), [customers]);

  const filtered = useMemo(() => enriched.filter((c) => {
    const q = search.toLowerCase();
    const matchSearch = !q || c.name.toLowerCase().includes(q) || (c.email ?? "").toLowerCase().includes(q);
    const matchStatus = statusFilter === "all" || c.status === statusFilter;
    const matchRisk = riskFilter === "all" || c.metrics.riskLevel === riskFilter;
    return matchSearch && matchStatus && matchRisk;
  }), [enriched, search, statusFilter, riskFilter]);

  const highRisk = enriched.filter((c) => c.metrics.riskLevel === "high").length;

  const openDetail = (id: number) => {
    setSelectedId(id);
    setDrawerOpen(true);
  };

  const filterLabels: Record<string, string> = {
    all: t("admin_all"),
    active: t("admin_status_active"),
    inactive: t("admin_status_inactive"),
  };

  return (
    <AdminLayout>
      <AdminPageHeader
        eyebrow={t("admin_portal_pro")}
        title={t("admin_manage_customers")}
        subtitle={`${highRisk} ${t("admin_customer_high_risk")} · ${filtered.length} ${t("admin_customer_shown")}`}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="flex flex-wrap gap-3 mb-4">
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl border flex-1 min-w-48" style={{ background: "var(--surface)", borderColor: "rgba(var(--ink-rgb),0.08)" }}>
            <Search className="w-4 h-4 shrink-0" style={{ color: "var(--ink-soft)" }} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("admin_search_customers")}
              className="flex-1 text-sm outline-none bg-transparent" style={{ color: "var(--ink)" }} />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          {["all", "active", "inactive"].map((s) => (
            <button key={s} type="button" onClick={() => setStatusFilter(s)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold border"
              style={{ background: statusFilter === s ? "#C9774E" : "var(--surface)", color: statusFilter === s ? "#1A140F" : "var(--ink-soft)", borderColor: "rgba(var(--ink-rgb),0.08)" }}>
              {filterLabels[s]}
            </button>
          ))}
          <select value={riskFilter} onChange={(e) => setRiskFilter(e.target.value)} className="text-xs font-bold px-3 py-1.5 rounded-xl border outline-none" style={{ borderColor: "rgba(var(--ink-rgb),0.08)", background: "var(--surface)", color: "var(--ink-soft)" }}>
            <option value="all">{t("admin_customer_all_risk")}</option>
            <option value="low">{t("admin_customer_risk_low")}</option>
            <option value="medium">{t("admin_customer_risk_medium")}</option>
            <option value="high">{t("admin_customer_risk_high")}</option>
          </select>
        </div>

        {loading ? (
          <div className="text-center py-16" style={{ color: "var(--ink-soft)" }}>{t("admin_loading")}</div>
        ) : (
          <div className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px]">
                <thead>
                  <tr style={{ background: "rgba(var(--ink-rgb),0.04)", borderBottom: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                    {[t("admin_col_user"), t("admin_stat_bookings"), t("admin_customer_total_spend"), t("admin_customer_tier"), t("admin_customer_risk"), t("admin_col_status"), ""].map((h) => (
                      <th key={h || "go"} className="text-start px-3 py-3 text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--ink-soft)" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c, i) => (
                    <tr key={c.id} className="cursor-pointer hover:bg-black/[0.02]" style={{ borderBottom: i < filtered.length - 1 ? "1px solid rgba(var(--ink-rgb),0.06)" : "none" }} onClick={() => openDetail(c.id)}>
                      <td className="px-3 py-3">
                        <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{c.name}</p>
                        <p className="text-[11px]" style={{ color: "var(--ink-soft)" }}>{c.email}</p>
                      </td>
                      <td className="px-3 py-3 text-sm" style={{ color: "var(--ink)" }}>
                        {c.totalBookings}
                        {c.completedStays > 0 && <span className="text-[10px] block" style={{ color: "var(--ink-soft)" }}>{c.completedStays} {t("admin_customer_completed").toLowerCase()}</span>}
                      </td>
                      <td className="px-3 py-3 text-sm"><Price amount={c.totalSpend} /></td>
                      <td className="px-3 py-3 text-sm" style={{ color: "var(--ink-soft)" }}>
                        <span className="flex items-center gap-1">{c.loyaltyTier ?? "—"} {c.availableCredit > 0 && <Gift className="w-3 h-3" style={{ color: "#C9774E" }} />}</span>
                      </td>
                      <td className="px-3 py-3">
                        <span className="text-xs font-bold flex items-center gap-1" style={{ color: RISK_COLOR[c.metrics.riskLevel] }}>
                          <Shield className="w-3 h-3" />{c.metrics.riskScore}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: c.status === "active" ? "#dcfce7" : "#fee2e2", color: c.status === "active" ? "#166534" : "#991b1b" }}>
                          {c.status === "active" ? t("admin_status_active") : t("admin_status_inactive")}
                        </span>
                      </td>
                      <td className="px-3 py-3"><ChevronRight className="w-4 h-4" style={{ color: "#C9774E" }} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filtered.length === 0 && <div className="text-center py-12 text-sm" style={{ color: "var(--ink-soft)" }}>{t("admin_no_customers")}</div>}
          </div>
        )}
      </div>

      <CustomerDetailSheet customerId={selectedId} open={drawerOpen} onOpenChange={setDrawerOpen} onUpdated={load} />
    </AdminLayout>
  );
}
