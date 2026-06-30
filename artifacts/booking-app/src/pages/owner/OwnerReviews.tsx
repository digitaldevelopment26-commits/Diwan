import { useCallback, useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Star, MessageSquare, Flag, ChevronRight } from "lucide-react";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import { apiFetch } from "@/lib/api";
import OwnerLayout, { OwnerPageHeader } from "@/components/owner/OwnerLayout";
import AdminKpiCard from "@/components/admin/AdminKpiCard";
import { Button } from "@/components/ui/button";
import { ratingAlertLevel } from "@/lib/reviewAdmin";
import { ownerHeaderSelectClass } from "@/lib/ownerFormStyles";

type Review = {
  id: number;
  propertyId: number;
  bookingId: number | null;
  rating: number;
  comment: string | null;
  guestName: string;
  ownerReply: string | null;
  createdAt: string;
  propertyName: string;
};

type Overview = {
  stats: { total: number; avgRating: number; needingReply: number; lowRating: number };
  distribution: Array<{ rating: number; count: number }>;
  properties: Array<{ id: number; name: string; rating: number; reviewCount: number }>;
  reviews: Review[];
};

export default function OwnerReviews() {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [, navigate] = useLocation();
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [propertyId, setPropertyId] = useState("all");
  const [needsReplyOnly, setNeedsReplyOnly] = useState(false);
  const [selected, setSelected] = useState<Review | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    const q = new URLSearchParams();
    if (propertyId !== "all") q.set("propertyId", propertyId);
    if (needsReplyOnly) q.set("needsReply", "true");
    apiFetch<Overview>(`/owner/reviews/overview?${q}`)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [propertyId, needsReplyOnly]);

  useEffect(() => { load(); }, [load]);

  const saveReply = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await apiFetch(`/owner/reviews/${selected.id}`, {
        method: "PATCH",
        body: JSON.stringify({ ownerReply: replyDraft }),
      });
      setSelected(null);
      load();
    } finally {
      setSaving(false);
    }
  };

  const reportReview = async (id: number) => {
    if (!confirm(t("owner_rev_report_confirm"))) return;
    await apiFetch(`/owner/reviews/${id}`, { method: "PATCH", body: JSON.stringify({ report: true }) });
    setSelected(null);
    load();
  };

  const s = data?.stats;
  const maxDist = Math.max(1, ...(data?.distribution.map((d) => d.count) ?? [1]));

  return (
    <OwnerLayout>
      <OwnerPageHeader
        eyebrow={t("owner_portal_pro")}
        title={t("owner_mod_reviews_title")}
        subtitle={t("owner_mod_reviews_desc")}
        actions={
          <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)}
            className={ownerHeaderSelectClass}>
            <option value="all">{t("owner_filter_all_props")}</option>
            {(data?.properties ?? []).map((p) => (
              <option key={p.id} value={String(p.id)}>{p.name}</option>
            ))}
          </select>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {s && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <AdminKpiCard label={t("owner_rev_total")} value={s.total} icon={<Star className="w-4 h-4" />} />
            <AdminKpiCard label={t("owner_kpi_rating")} value={s.avgRating.toFixed(1)} icon={<Star className="w-4 h-4 fill-amber-400 text-amber-400" />} status={s.avgRating < 4 && s.total > 0 ? "warning" : "good"} />
            <AdminKpiCard label={t("owner_rev_need_reply")} value={s.needingReply} icon={<MessageSquare className="w-4 h-4" />} status={s.needingReply > 0 ? "warning" : "good"} />
            <AdminKpiCard label={t("owner_rev_low")} value={s.lowRating} icon={<Flag className="w-4 h-4" />} status={s.lowRating > 0 ? "critical" : "good"} />
          </div>
        )}

        {data && (
          <section className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <h2 className="text-sm font-bold mb-4" style={{ color: "var(--ink)" }}>{t("owner_rev_distribution")}</h2>
            <div className="flex items-end gap-2 h-24">
              {data.distribution.map((d) => (
                <div key={d.rating} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full rounded-t-md" style={{ height: `${(d.count / maxDist) * 100}%`, minHeight: d.count > 0 ? 8 : 2, background: "#C9774E" }} />
                  <span className="text-[10px] font-bold" style={{ color: "var(--ink-soft)" }}>{d.rating}★</span>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setNeedsReplyOnly(false)}
            className="px-3 py-1.5 rounded-xl text-xs font-bold border"
            style={{ background: !needsReplyOnly ? "#C9774E" : "var(--surface)", color: !needsReplyOnly ? "#1A140F" : "var(--ink-soft)", borderColor: "rgba(var(--ink-rgb),0.08)" }}>
            {t("filter_all")}
          </button>
          <button type="button" onClick={() => setNeedsReplyOnly(true)}
            className="px-3 py-1.5 rounded-xl text-xs font-bold border"
            style={{ background: needsReplyOnly ? "#C9774E" : "var(--surface)", color: needsReplyOnly ? "#1A140F" : "var(--ink-soft)", borderColor: "rgba(var(--ink-rgb),0.08)" }}>
            {t("owner_rev_need_reply")}
          </button>
        </div>

        {loading ? (
          <p className="text-center py-16" style={{ color: "var(--ink-soft)" }}>{t("admin_loading")}</p>
        ) : (
          <div className="space-y-3">
            {(data?.reviews ?? []).map((r) => {
              const alert = ratingAlertLevel(r.rating);
              return (
                <button key={r.id} type="button" onClick={() => { setSelected(r); setReplyDraft(r.ownerReply ?? ""); }}
                  className="w-full rounded-2xl p-4 text-start flex flex-wrap gap-3 justify-between"
                  style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      <span className="font-bold text-sm" style={{ color: alert === "low" ? "#991b1b" : "var(--ink)" }}>{r.rating}/5</span>
                      {!r.ownerReply && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: "#fef9c3", color: "#854d0e" }}>{t("owner_rev_need_reply")}</span>}
                    </div>
                    <p className="text-sm line-clamp-2" style={{ color: "var(--ink)" }}>{r.comment || "—"}</p>
                    <p className="text-xs mt-1" style={{ color: "var(--ink-soft)" }}>{r.guestName} · {r.propertyName}</p>
                    {r.ownerReply && <p className="text-xs mt-2 p-2 rounded-lg" style={{ background: "rgba(201,119,78,0.08)", color: "var(--ink-soft)" }}>{r.ownerReply}</p>}
                  </div>
                  <ChevronRight className="w-4 h-4 shrink-0" style={{ color: "#C9774E" }} />
                </button>
              );
            })}
            {(data?.reviews.length ?? 0) === 0 && (
              <p className="text-center py-12 text-sm" style={{ color: "var(--ink-soft)" }}>{t("owner_rev_none")}</p>
            )}
          </div>
        )}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40">
          <div className="w-full max-w-lg rounded-2xl p-5" style={{ background: "var(--surface)" }}>
            <div className="flex items-center gap-2 mb-3">
              <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
              <h3 className="font-bold text-lg" style={{ color: "var(--ink)" }}>{selected.rating}/5 · {selected.guestName}</h3>
            </div>
            <p className="text-sm mb-4" style={{ color: "var(--ink-soft)" }}>{selected.comment || "—"}</p>
            <p className="text-xs mb-3" style={{ color: "var(--ink-soft)" }}>{selected.propertyName}</p>
            <textarea value={replyDraft} onChange={(e) => setReplyDraft(e.target.value)} rows={4} placeholder={t("owner_rev_reply_ph")}
              className="w-full rounded-xl px-3 py-2 text-sm border resize-y mb-4" style={{ borderColor: "rgba(var(--ink-rgb),0.16)", color: "var(--ink)" }} />
            <div className="flex flex-wrap gap-2">
              <Button className="rounded-xl flex-1" onClick={saveReply} disabled={saving}>{t("owner_rev_save_reply")}</Button>
              {selected.bookingId && (
                <Button variant="outline" className="rounded-xl" onClick={() => navigate(`/owner/bookings/${selected.bookingId}`)}>{t("owner_view_detail")}</Button>
              )}
              <Button variant="outline" className="rounded-xl" onClick={() => reportReview(selected.id)} style={{ color: "#991b1b" }}>
                <Flag className="w-3.5 h-3.5 me-1" />{t("owner_rev_report")}
              </Button>
              <Button variant="outline" className="rounded-xl" onClick={() => setSelected(null)}>{t("admin_cancel")}</Button>
            </div>
          </div>
        </div>
      )}
    </OwnerLayout>
  );
}
