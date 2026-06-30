import { useCallback, useEffect, useState } from "react";
import { ScrollText, Download, Shield } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import AdminLayout, { AdminPageHeader } from "@/components/admin/AdminLayout";
import AdminKpiCard from "@/components/admin/AdminKpiCard";
import { Button } from "@/components/ui/button";
import { exportCsv } from "@/lib/financeAdmin";

type AuditLog = {
  id: number;
  source: string;
  action: string;
  entityType: string;
  entityId: number | null;
  summary: string | null;
  adminName: string | null;
  createdAt: string;
};

type Overview = {
  stats: { total: number; today: number };
  actionBreakdown: Array<{ action: string; count: number }>;
  logs: AuditLog[];
};

export default function AdminAuditLogs() {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState("all");

  const load = useCallback(() => {
    setLoading(true);
    const q = actionFilter !== "all" ? `?action=${actionFilter}` : "";
    apiFetch<Overview>(`/admin/audit/overview${q}`)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [actionFilter]);

  useEffect(() => { load(); }, [load]);

  const exportLogs = () => {
    if (!data) return;
    exportCsv(
      `diwan-audit-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Time", "Admin", "Action", "Entity", "Summary"],
      data.logs.map((l) => [
        new Date(l.createdAt).toISOString(),
        l.adminName ?? "—",
        l.action,
        `${l.entityType}${l.entityId ? `#${l.entityId}` : ""}`,
        l.summary ?? "",
      ]),
    );
  };

  return (
    <AdminLayout>
      <AdminPageHeader eyebrow={t("admin_portal_pro")} title={t("admin_mod_audit_title")} subtitle={t("admin_mod_audit_desc")} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {data && (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            <AdminKpiCard label={t("admin_audit_total")} value={data.stats.total} icon={<ScrollText className="w-4 h-4" />} />
            <AdminKpiCard label={t("admin_audit_today")} value={data.stats.today} icon={<Shield className="w-4 h-4" />} />
            <AdminKpiCard label={t("admin_audit_actions")} value={data.actionBreakdown.length} icon={<ScrollText className="w-4 h-4" />} />
          </div>
        )}

        <div className="flex flex-wrap gap-2 items-center justify-between">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setActionFilter("all")}
              className="px-3 py-1.5 rounded-xl text-xs font-bold border"
              style={{ background: actionFilter === "all" ? "#C9774E" : "var(--surface)", color: actionFilter === "all" ? "#1A140F" : "var(--ink-soft)", borderColor: "rgba(var(--ink-rgb),0.08)" }}>
              {t("admin_all")}
            </button>
            {["review_moderate", "support_update", "payout_update", "manual_credit", "manual_debit"].map((a) => (
              <button key={a} type="button" onClick={() => setActionFilter(a)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold border"
                style={{ background: actionFilter === a ? "#C9774E" : "var(--surface)", color: actionFilter === a ? "#1A140F" : "var(--ink-soft)", borderColor: "rgba(var(--ink-rgb),0.08)" }}>
                {t(`admin_audit_action_${a}` as Parameters<typeof tr>[0])}
              </button>
            ))}
          </div>
          <Button size="sm" variant="outline" onClick={exportLogs} className="rounded-xl">
            <Download className="w-3.5 h-3.5 me-1" />{t("admin_fin_export")}
          </Button>
        </div>

        {loading ? (
          <div className="text-center py-16" style={{ color: "var(--ink-soft)" }}>{t("admin_loading")}</div>
        ) : (
          <div className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <table className="w-full min-w-[700px]">
              <thead>
                <tr style={{ background: "rgba(var(--ink-rgb),0.04)", borderBottom: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                  {[t("admin_col_joined"), t("admin_col_user"), t("admin_audit_action_col"), t("admin_audit_entity"), t("admin_audit_summary")].map((h) => (
                    <th key={h} className="text-start px-3 py-3 text-[10px] font-bold uppercase" style={{ color: "var(--ink-soft)" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(data?.logs ?? []).map((l, i) => (
                  <tr key={`${l.source}-${l.id}`} style={{ borderBottom: i < (data?.logs.length ?? 0) - 1 ? "1px solid rgba(var(--ink-rgb),0.06)" : "none" }}>
                    <td className="px-3 py-3 text-xs whitespace-nowrap" style={{ color: "var(--ink-soft)" }}>
                      {new Date(l.createdAt).toLocaleString(lang === "ar" ? "ar-OM" : "en-GB")}
                    </td>
                    <td className="px-3 py-3 text-sm" style={{ color: "var(--ink)" }}>{l.adminName ?? "—"}</td>
                    <td className="px-3 py-3">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: "rgba(201,119,78,0.12)", color: "#C9774E" }}>{l.action}</span>
                    </td>
                    <td className="px-3 py-3 text-xs" style={{ color: "var(--ink-soft)" }}>{l.entityType}{l.entityId ? ` #${l.entityId}` : ""}</td>
                    <td className="px-3 py-3 text-sm" style={{ color: "var(--ink)" }}>{l.summary ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {(data?.logs.length ?? 0) === 0 && <div className="text-center py-12 text-sm" style={{ color: "var(--ink-soft)" }}>{t("admin_audit_none")}</div>}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
