import { useCallback, useEffect, useState } from "react";
import { Headphones, ChevronRight, AlertTriangle } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import AdminLayout, { AdminPageHeader } from "@/components/admin/AdminLayout";
import AdminKpiCard from "@/components/admin/AdminKpiCard";
import SupportTicketSheet, { type TicketRow } from "@/components/admin/SupportTicketSheet";
import { ticketPriorityStyle, ticketStatusStyle } from "@/lib/supportAdmin";

type Overview = {
  stats: { total: number; open: number; inProgress: number; escalated: number; resolved: number; critical: number };
  tickets: TicketRow[];
};

export default function AdminSupport() {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState<TicketRow | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    const q = statusFilter !== "all" ? `?status=${statusFilter}` : "";
    apiFetch<Overview>(`/admin/support/overview${q}`)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  useEffect(() => { load(); }, [load]);

  const s = data?.stats;

  return (
    <AdminLayout>
      <AdminPageHeader eyebrow={t("admin_portal_pro")} title={t("admin_mod_support_title")} subtitle={t("admin_mod_support_desc")} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {s && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <AdminKpiCard label={t("admin_sup_total")} value={s.total} icon={<Headphones className="w-4 h-4" />} />
            <AdminKpiCard label={t("admin_sup_open")} value={s.open} icon={<Headphones className="w-4 h-4" />} status={s.open > 0 ? "warning" : "good"} />
            <AdminKpiCard label={t("admin_sup_escalated")} value={s.escalated} icon={<AlertTriangle className="w-4 h-4" />} status={s.escalated > 0 ? "critical" : "good"} />
            <AdminKpiCard label={t("admin_sup_resolved")} value={s.resolved} icon={<Headphones className="w-4 h-4" />} status="good" />
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {["all", "open", "in_progress", "escalated", "resolved", "closed"].map((st) => (
            <button key={st} type="button" onClick={() => setStatusFilter(st)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold border"
              style={{ background: statusFilter === st ? "#C9774E" : "var(--surface)", color: statusFilter === st ? "#1A140F" : "var(--ink-soft)", borderColor: "rgba(var(--ink-rgb),0.08)" }}>
              {st === "all" ? t("admin_all") : t(`admin_sup_status_${st}` as Parameters<typeof tr>[0])}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-16" style={{ color: "var(--ink-soft)" }}>{t("admin_loading")}</div>
        ) : (
          <div className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <table className="w-full min-w-[800px]">
              <thead>
                <tr style={{ background: "rgba(var(--ink-rgb),0.04)", borderBottom: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                  {[t("admin_sup_ticket"), t("admin_sup_type_label"), t("admin_sup_priority_label"), t("status_col"), ""].map((h) => (
                    <th key={h || "go"} className="text-start px-3 py-3 text-[10px] font-bold uppercase" style={{ color: "var(--ink-soft)" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(data?.tickets ?? []).map((tk, i) => {
                  const ps = ticketPriorityStyle(tk.priority);
                  const ss = ticketStatusStyle(tk.status);
                  return (
                    <tr key={tk.id} className="cursor-pointer hover:bg-black/[0.02]" style={{ borderBottom: i < (data?.tickets.length ?? 0) - 1 ? "1px solid rgba(var(--ink-rgb),0.06)" : "none" }}
                      onClick={() => { setSelected(tk); setDrawerOpen(true); }}>
                      <td className="px-3 py-3">
                        <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{tk.ticketNumber}</p>
                        <p className="text-xs line-clamp-1" style={{ color: "var(--ink-soft)" }}>{tk.subject}</p>
                      </td>
                      <td className="px-3 py-3 text-xs" style={{ color: "var(--ink-soft)" }}>{t(`admin_sup_type_${tk.type}` as Parameters<typeof tr>[0])}</td>
                      <td className="px-3 py-3">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: ps.bg, color: ps.color }}>
                          {t(`admin_sup_priority_${tk.priority}` as Parameters<typeof tr>[0])}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: ss.bg, color: ss.color }}>
                          {t(`admin_sup_status_${tk.status}` as Parameters<typeof tr>[0])}
                        </span>
                      </td>
                      <td className="px-3 py-3"><ChevronRight className="w-4 h-4" style={{ color: "#C9774E" }} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {(data?.tickets.length ?? 0) === 0 && <div className="text-center py-12 text-sm" style={{ color: "var(--ink-soft)" }}>{t("admin_sup_none")}</div>}
          </div>
        )}
      </div>

      <SupportTicketSheet ticket={selected} open={drawerOpen} onOpenChange={setDrawerOpen} onUpdated={load} />
    </AdminLayout>
  );
}
