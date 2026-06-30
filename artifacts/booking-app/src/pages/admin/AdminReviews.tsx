import { useCallback, useEffect, useState } from "react";
import { Star, ChevronRight, AlertTriangle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import AdminLayout, { AdminPageHeader } from "@/components/admin/AdminLayout";
import AdminKpiCard from "@/components/admin/AdminKpiCard";
import ReviewDetailSheet, { type ReviewRow } from "@/components/admin/ReviewDetailSheet";
import { ratingAlertLevel, reviewStatusStyle } from "@/lib/reviewAdmin";

type Overview = {
  stats: { total: number; pending: number; approved: number; hidden: number; reported: number; rejected: number; lowRating: number; avgRating: number };
  propertyAverages: Array<{ propertyId: number; propertyName: string | null; avgRating: number; count: number }>;
  ownerAverages: Array<{ ownerId: number | null; ownerName: string | null; avgRating: number; count: number }>;
  reviews: ReviewRow[];
};

export default function AdminReviews() {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState<ReviewRow | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    const q = statusFilter !== "all" ? `?status=${statusFilter}` : "";
    apiFetch<Overview>(`/admin/reviews/overview${q}`)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  useEffect(() => { load(); }, [load]);

  const s = data?.stats;

  return (
    <AdminLayout>
      <AdminPageHeader eyebrow={t("admin_portal_pro")} title={t("admin_mod_reviews_title")} subtitle={t("admin_mod_reviews_desc")} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {s && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <AdminKpiCard label={t("reviews_title")} value={s.total} icon={<Star className="w-4 h-4" />} />
            <AdminKpiCard label={t("admin_kpi_avg_rating")} value={s.avgRating.toFixed(1)} icon={<Star className="w-4 h-4 fill-amber-400 text-amber-400" />} status={s.avgRating < 4 ? "warning" : "good"} />
            <AdminKpiCard label={t("admin_rev_pending")} value={s.pending} icon={<AlertTriangle className="w-4 h-4" />} status={s.pending > 0 ? "warning" : "good"} />
            <AdminKpiCard label={t("admin_rev_low_alerts")} value={s.lowRating} icon={<AlertTriangle className="w-4 h-4" />} status={s.lowRating > 0 ? "critical" : "good"} />
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-4">
          <MiniRank title={t("admin_rev_low_props")} items={(data?.propertyAverages ?? []).map((p) => ({ name: p.propertyName ?? "—", score: p.avgRating, count: p.count }))} low />
          <MiniRank title={t("admin_rev_top_owners")} items={(data?.ownerAverages ?? []).map((o) => ({ name: o.ownerName ?? "—", score: o.avgRating, count: o.count }))} />
        </div>

        <div className="flex flex-wrap gap-2">
          {["all", "pending", "approved", "hidden", "reported", "rejected"].map((st) => (
            <button key={st} type="button" onClick={() => setStatusFilter(st)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold border"
              style={{ background: statusFilter === st ? "#C9774E" : "var(--surface)", color: statusFilter === st ? "#1A140F" : "var(--ink-soft)", borderColor: "rgba(var(--ink-rgb),0.08)" }}>
              {st === "all" ? t("admin_all") : t(`admin_rev_status_${st}` as Parameters<typeof tr>[0])}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-16" style={{ color: "var(--ink-soft)" }}>{t("admin_loading")}</div>
        ) : (
          <div className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <table className="w-full min-w-[700px]">
              <thead>
                <tr style={{ background: "rgba(var(--ink-rgb),0.04)", borderBottom: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                  {[t("reviews_title"), t("property_col"), t("admin_rev_customer"), t("status_col"), ""].map((h) => (
                    <th key={h || "go"} className="text-start px-3 py-3 text-[10px] font-bold uppercase" style={{ color: "var(--ink-soft)" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(data?.reviews ?? []).map((r, i) => {
                  const sl = reviewStatusStyle(r.status);
                  const alert = ratingAlertLevel(r.rating);
                  return (
                    <tr key={r.id} className="cursor-pointer hover:bg-black/[0.02]" style={{ borderBottom: i < (data?.reviews.length ?? 0) - 1 ? "1px solid rgba(var(--ink-rgb),0.06)" : "none" }}
                      onClick={() => { setSelected(r); setDrawerOpen(true); }}>
                      <td className="px-3 py-3">
                        <span className="flex items-center gap-1 text-sm font-bold" style={{ color: alert === "low" ? "#991b1b" : "var(--ink)" }}>
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />{r.rating}/5
                        </span>
                        <p className="text-xs line-clamp-1" style={{ color: "var(--ink-soft)" }}>{r.comment || "—"}</p>
                      </td>
                      <td className="px-3 py-3 text-sm" style={{ color: "var(--ink)" }}>{r.propertyName}</td>
                      <td className="px-3 py-3 text-sm" style={{ color: "var(--ink-soft)" }}>{r.guestName}</td>
                      <td className="px-3 py-3">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: sl.bg, color: sl.color }}>
                          {t(`admin_rev_status_${r.status}` as Parameters<typeof tr>[0])}
                        </span>
                      </td>
                      <td className="px-3 py-3"><ChevronRight className="w-4 h-4" style={{ color: "#C9774E" }} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {(data?.reviews.length ?? 0) === 0 && <div className="text-center py-12 text-sm" style={{ color: "var(--ink-soft)" }}>{t("admin_rev_none")}</div>}
          </div>
        )}
      </div>

      <ReviewDetailSheet review={selected} open={drawerOpen} onOpenChange={setDrawerOpen} onUpdated={load} />
    </AdminLayout>
  );
}

function MiniRank({ title, items, low }: { title: string; items: Array<{ name: string; score: number; count: number }>; low?: boolean }) {
  return (
    <div className="rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
      <p className="text-sm font-bold mb-3" style={{ color: "var(--ink)" }}>{title}</p>
      {items.length === 0 ? <p className="text-xs" style={{ color: "var(--ink-soft)" }}>—</p> : items.map((item, i) => (
        <div key={i} className="flex justify-between text-sm py-1.5" style={{ borderBottom: "1px solid rgba(var(--ink-rgb),0.06)" }}>
          <span style={{ color: "var(--ink)" }}>{item.name}</span>
          <span className="font-bold" style={{ color: low && item.score < 3 ? "#991b1b" : "#C9774E" }}>{item.score.toFixed(1)} ({item.count})</span>
        </div>
      ))}
    </div>
  );
}
