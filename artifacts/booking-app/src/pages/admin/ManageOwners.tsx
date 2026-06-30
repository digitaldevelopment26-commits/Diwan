import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, ChevronRight, Star, Building2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import Price from "@/components/Price";
import AdminLayout, { AdminPageHeader } from "@/components/admin/AdminLayout";
import OwnerDetailSheet from "@/components/admin/OwnerDetailSheet";
import { computeOwnerMetrics } from "@/lib/userAdmin";

type OwnerRow = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  status: string;
  createdAt: string;
  propertyTotal: number;
  propertyApproved: number;
  propertyPending: number;
  avgRating: number;
  bookingCount: number;
  revenue: number;
  cancelledCount: number;
  pendingPayout: number;
  commissionOwed: number;
  netPayout: number;
};

export default function ManageOwners() {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);

  const [owners, setOwners] = useState<OwnerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [verifyFilter, setVerifyFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    apiFetch<OwnerRow[]>("/admin/owners/overview")
      .then(setOwners)
      .catch(() => apiFetch<Array<{ id: number; name: string; email: string; phone?: string | null; status: string; createdAt: string; role: string }>>("/admin/users")
        .then((users) => setOwners(
          users.filter((u) => u.role === "owner").map((u) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            phone: u.phone ?? null,
            status: u.status,
            createdAt: u.createdAt,
            propertyTotal: 0, propertyApproved: 0, propertyPending: 0, avgRating: 0,
            bookingCount: 0, revenue: 0, cancelledCount: 0, pendingPayout: 0,
            commissionOwed: 0, netPayout: 0,
          })),
        )))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const enriched = useMemo(() => owners.map((o) => ({
    ...o,
    metrics: computeOwnerMetrics({
      propertyTotal: o.propertyTotal,
      propertyApproved: o.propertyApproved,
      propertyPending: o.propertyPending,
      bookingCount: o.bookingCount,
      revenue: o.revenue,
      cancelledCount: o.cancelledCount,
      avgRating: o.avgRating,
      pendingPayout: o.pendingPayout,
      status: o.status,
      hasPhone: !!o.phone,
    }),
  })), [owners]);

  const filtered = useMemo(() => enriched.filter((o) => {
    const q = search.toLowerCase();
    const matchSearch = !q || o.name.toLowerCase().includes(q) || (o.email ?? "").toLowerCase().includes(q);
    const matchStatus = statusFilter === "all" || o.status === statusFilter;
    const matchVerify = verifyFilter === "all" || o.metrics.verificationStatus === verifyFilter;
    return matchSearch && matchStatus && matchVerify;
  }), [enriched, search, statusFilter, verifyFilter]);

  const pendingVerify = enriched.filter((o) => o.metrics.verificationStatus === "pending").length;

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
        title={t("admin_manage_owners")}
        subtitle={`${pendingVerify} ${t("admin_owner_pending_verify")} · ${filtered.length} ${t("admin_owner_shown")}`}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="flex flex-wrap gap-3 mb-4">
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl border flex-1 min-w-48" style={{ background: "var(--surface)", borderColor: "rgba(var(--ink-rgb),0.08)" }}>
            <Search className="w-4 h-4 shrink-0" style={{ color: "var(--ink-soft)" }} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("admin_search_owners")}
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
          <select value={verifyFilter} onChange={(e) => setVerifyFilter(e.target.value)} className="text-xs font-bold px-3 py-1.5 rounded-xl border outline-none" style={{ borderColor: "rgba(var(--ink-rgb),0.08)", background: "var(--surface)", color: "var(--ink-soft)" }}>
            <option value="all">{t("admin_owner_all_verify")}</option>
            <option value="verified">{t("admin_owner_verify_verified")}</option>
            <option value="pending">{t("admin_owner_verify_pending")}</option>
            <option value="unverified">{t("admin_owner_verify_unverified")}</option>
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
                    {[t("admin_col_user"), t("admin_owner_props"), t("admin_stat_bookings"), t("admin_total_revenue"), t("admin_owner_net_payout"), t("admin_col_status"), ""].map((h) => (
                      <th key={h || "go"} className="text-start px-3 py-3 text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--ink-soft)" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((o, i) => (
                    <tr key={o.id} className="cursor-pointer hover:bg-black/[0.02]" style={{ borderBottom: i < filtered.length - 1 ? "1px solid rgba(var(--ink-rgb),0.06)" : "none" }} onClick={() => openDetail(o.id)}>
                      <td className="px-3 py-3">
                        <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{o.name}</p>
                        <p className="text-[11px]" style={{ color: "var(--ink-soft)" }}>{o.email}</p>
                        <span className="text-[10px] font-bold" style={{ color: o.metrics.verificationStatus === "verified" ? "#166534" : "#854d0e" }}>
                          {t(`admin_owner_verify_${o.metrics.verificationStatus}` as Parameters<typeof tr>[0])}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-sm" style={{ color: "var(--ink)" }}>
                        <span className="flex items-center gap-1"><Building2 className="w-3.5 h-3.5" />{o.propertyApproved}/{o.propertyTotal}</span>
                        {o.propertyPending > 0 && <span className="text-[10px] block" style={{ color: "#854d0e" }}>{o.propertyPending} {t("admin_pending")}</span>}
                      </td>
                      <td className="px-3 py-3 text-sm" style={{ color: "var(--ink)" }}>{o.bookingCount}</td>
                      <td className="px-3 py-3 text-sm"><Price amount={o.revenue} /></td>
                      <td className="px-3 py-3 text-sm"><Price amount={o.netPayout} /></td>
                      <td className="px-3 py-3">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: o.status === "active" ? "#dcfce7" : "#fee2e2", color: o.status === "active" ? "#166534" : "#991b1b" }}>
                          {o.status === "active" ? t("admin_status_active") : t("admin_status_inactive")}
                        </span>
                        {o.avgRating > 0 && (
                          <span className="flex items-center gap-0.5 text-[10px] mt-1" style={{ color: "var(--ink-soft)" }}>
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />{o.avgRating.toFixed(1)}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3"><ChevronRight className="w-4 h-4" style={{ color: "#C9774E" }} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filtered.length === 0 && <div className="text-center py-12 text-sm" style={{ color: "var(--ink-soft)" }}>{t("admin_no_owners")}</div>}
          </div>
        )}
      </div>

      <OwnerDetailSheet ownerId={selectedId} open={drawerOpen} onOpenChange={setDrawerOpen} onUpdated={load} />
    </AdminLayout>
  );
}
