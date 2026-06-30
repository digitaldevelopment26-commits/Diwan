import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { ChevronLeft, ChevronRight, CalendarDays, List, Lock, Wrench } from "lucide-react";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import { apiFetch } from "@/lib/api";
import Price from "@/components/Price";
import OwnerLayout, { OwnerPageHeader } from "@/components/owner/OwnerLayout";
import { Button } from "@/components/ui/button";
import { ownerHeaderSelectClass, ownerFieldClass } from "@/lib/ownerFormStyles";

type DayCell = {
  date: string;
  status: string;
  propertyId?: number;
  propertyName?: string;
  bookingId?: number;
  blockId?: number;
  guestName?: string;
  price?: number;
  note?: string;
};

type CalendarPayload = {
  month: string;
  properties: Array<{ id: number; name: string; pricePerNight: number; status: string }>;
  days: DayCell[];
  blocks: Array<{ id: number; propertyId: number; startDate: string; endDate: string; blockType: string; note: string | null }>;
  stats: { booked: number; blocked: number; available: number; pending: number };
};

const STATUS_STYLE: Record<string, { bg: string; color: string; label: string }> = {
  available: { bg: "#dcfce7", color: "#166534", label: "owner_cal_available" },
  booked: { bg: "#dbeafe", color: "#1e40af", label: "owner_cal_booked" },
  pending: { bg: "#fef9c3", color: "#854d0e", label: "owner_cal_pending" },
  blocked: { bg: "#fee2e2", color: "#991b1b", label: "owner_cal_blocked" },
  maintenance: { bg: "#ffedd5", color: "#9a3412", label: "owner_cal_maintenance" },
  check_in: { bg: "#e0e7ff", color: "#3730a3", label: "owner_cal_checkin" },
  check_out: { bg: "#f3e8ff", color: "#6b21a8", label: "owner_cal_checkout" },
};

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function OwnerCalendar() {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [, navigate] = useLocation();
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [propertyId, setPropertyId] = useState("all");
  const [view, setView] = useState<"month" | "list">("month");
  const [data, setData] = useState<CalendarPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [showBlock, setShowBlock] = useState(false);
  const [blockForm, setBlockForm] = useState({ startDate: "", endDate: "", note: "", blockType: "blocked" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    const q = new URLSearchParams({ month });
    if (propertyId !== "all") q.set("propertyId", propertyId);
    apiFetch<CalendarPayload>(`/owner/calendar?${q}`)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [month, propertyId]);

  useEffect(() => { load(); }, [load]);

  const cellsByDate = useMemo(() => {
    const map = new Map<string, DayCell[]>();
    for (const cell of data?.days ?? []) {
      const list = map.get(cell.date) ?? [];
      list.push(cell);
      map.set(cell.date, list);
    }
    return map;
  }, [data?.days]);

  const monthDays = useMemo(() => {
    const [y, m] = month.split("-").map(Number);
    const firstDow = new Date(y, m - 1, 1).getDay();
    const last = new Date(y, m, 0).getDate();
    const cells: Array<{ date: string | null; items: DayCell[] }> = [];
    for (let i = 0; i < firstDow; i++) cells.push({ date: null, items: [] });
    for (let d = 1; d <= last; d++) {
      const date = `${month}-${String(d).padStart(2, "0")}`;
      cells.push({ date, items: cellsByDate.get(date) ?? [] });
    }
    return cells;
  }, [month, cellsByDate]);

  const createBlock = async () => {
    const pid = propertyId !== "all" ? Number(propertyId) : data?.properties[0]?.id;
    if (!pid || !blockForm.startDate || !blockForm.endDate) return;
    setSaving(true);
    try {
      await apiFetch("/owner/calendar/blocks", {
        method: "POST",
        body: JSON.stringify({
          propertyId: pid,
          startDate: blockForm.startDate,
          endDate: blockForm.endDate,
          blockType: blockForm.blockType,
          note: blockForm.note || null,
        }),
      });
      setShowBlock(false);
      setBlockForm({ startDate: "", endDate: "", note: "", blockType: "blocked" });
      load();
    } finally {
      setSaving(false);
    }
  };

  const removeBlock = async (id: number) => {
    await apiFetch(`/owner/calendar/blocks/${id}`, { method: "DELETE" });
    load();
  };

  const primaryStatus = (items: DayCell[]) => {
    if (items.length === 0) return "available";
    const priority = ["maintenance", "blocked", "pending", "check_in", "check_out", "booked", "available"];
    for (const p of priority) {
      if (items.some((i) => i.status === p)) return p;
    }
    return items[0].status;
  };

  return (
    <OwnerLayout>
      <OwnerPageHeader
        eyebrow={t("owner_portal_pro")}
        title={t("owner_mod_calendar_title")}
        subtitle={t("owner_mod_calendar_desc")}
        actions={
          <>
            <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)}
              className={ownerHeaderSelectClass}>
              <option value="all">{t("owner_filter_all_props")}</option>
              {(data?.properties ?? []).map((p) => (
                <option key={p.id} value={String(p.id)}>{p.name}</option>
              ))}
            </select>
            <Button size="sm" className="rounded-xl" onClick={() => setShowBlock(true)} disabled={!data?.properties.length}>
              <Lock className="w-3.5 h-3.5 me-1" />{t("owner_mod_calendar_cta")}
            </Button>
          </>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {data && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: t("owner_cal_booked"), value: data.stats.booked, color: "#1e40af" },
              { label: t("owner_cal_pending"), value: data.stats.pending, color: "#854d0e" },
              { label: t("owner_cal_blocked"), value: data.stats.blocked, color: "#991b1b" },
              { label: t("owner_cal_available"), value: data.stats.available, color: "#166534" },
            ].map((s) => (
              <div key={s.label} className="rounded-xl p-4" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <p className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
                <p className="text-xs font-semibold" style={{ color: "var(--ink-soft)" }}>{s.label}</p>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setMonth(shiftMonth(month, -1))} className="p-2 rounded-lg" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-bold min-w-[120px] text-center" style={{ color: "var(--ink)" }}>{month}</span>
            <button type="button" onClick={() => setMonth(shiftMonth(month, 1))} className="p-2 rounded-lg" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setView("month")}
              className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1"
              style={{ background: view === "month" ? "#C9774E" : "var(--surface)", color: view === "month" ? "#1A140F" : "var(--ink-soft)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <CalendarDays className="w-3.5 h-3.5" />{t("owner_cal_month_view")}
            </button>
            <button type="button" onClick={() => setView("list")}
              className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1"
              style={{ background: view === "list" ? "#C9774E" : "var(--surface)", color: view === "list" ? "#1A140F" : "var(--ink-soft)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <List className="w-3.5 h-3.5" />{t("owner_cal_list_view")}
            </button>
          </div>
        </div>

        {loading ? (
          <p className="text-center py-16" style={{ color: "var(--ink-soft)" }}>{t("admin_loading")}</p>
        ) : view === "month" ? (
          <div className="rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <div className="grid grid-cols-7 gap-1 mb-2">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d} className="text-center text-[10px] font-bold py-1" style={{ color: "var(--ink-soft)" }}>{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {monthDays.map((cell, i) => {
                if (!cell.date) return <div key={`e-${i}`} className="min-h-[72px]" />;
                const status = primaryStatus(cell.items);
                const st = STATUS_STYLE[status] ?? STATUS_STYLE.available;
                const item = cell.items[0];
                return (
                  <button
                    key={cell.date}
                    type="button"
                    onClick={() => item?.bookingId && navigate(`/owner/bookings/${item.bookingId}`)}
                    className="min-h-[72px] rounded-lg p-1.5 text-start transition-colors hover:opacity-90"
                    style={{ background: st.bg, border: "1px solid rgba(var(--ink-rgb),0.06)" }}
                  >
                    <p className="text-xs font-bold" style={{ color: st.color }}>{cell.date.slice(8)}</p>
                    {item?.guestName && <p className="text-[9px] truncate mt-0.5" style={{ color: st.color }}>{item.guestName}</p>}
                    {item?.price != null && item.price > 0 && (
                      <p className="text-[9px] mt-0.5"><Price amount={item.price} iconHeight={10} /></p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <table className="w-full min-w-[640px]">
              <thead>
                <tr style={{ background: "rgba(var(--ink-rgb),0.04)" }}>
                  {[t("owner_cal_date"), t("owner_cal_status"), t("owner_nav_properties"), t("owner_guest_name"), ""].map((h) => (
                    <th key={h} className="text-start px-3 py-3 text-[10px] font-bold uppercase" style={{ color: "var(--ink-soft)" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(data?.days ?? []).filter((d) => d.status !== "available").map((d, i) => {
                  const st = STATUS_STYLE[d.status] ?? STATUS_STYLE.available;
                  return (
                    <tr key={`${d.date}-${i}`} style={{ borderTop: "1px solid rgba(var(--ink-rgb),0.06)" }}>
                      <td className="px-3 py-2 text-xs" style={{ color: "var(--ink)" }}>{d.date}</td>
                      <td className="px-3 py-2">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: st.bg, color: st.color }}>
                          {t(st.label as Parameters<typeof tr>[0])}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-xs" style={{ color: "var(--ink-soft)" }}>{d.propertyName ?? "—"}</td>
                      <td className="px-3 py-2 text-xs" style={{ color: "var(--ink)" }}>{d.guestName ?? d.note ?? "—"}</td>
                      <td className="px-3 py-2 text-end">
                        {d.bookingId && (
                          <button type="button" className="text-xs font-bold" style={{ color: "#C9774E" }} onClick={() => navigate(`/owner/bookings/${d.bookingId}`)}>
                            {t("owner_view_detail")}
                          </button>
                        )}
                        {d.blockId && (
                          <button type="button" className="text-xs font-bold ms-2" style={{ color: "#991b1b" }} onClick={() => removeBlock(d.blockId!)}>
                            {t("owner_cal_unblock")}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {(data?.days ?? []).filter((d) => d.status !== "available").length === 0 && (
              <p className="text-center py-12 text-sm" style={{ color: "var(--ink-soft)" }}>{t("owner_cal_no_events")}</p>
            )}
          </div>
        )}

        {(data?.blocks.length ?? 0) > 0 && (
          <section className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <h2 className="font-bold mb-3 flex items-center gap-2" style={{ color: "var(--ink)" }}>
              <Wrench className="w-4 h-4" style={{ color: "#C9774E" }} />{t("owner_cal_blocks")}
            </h2>
            <div className="space-y-2">
              {data!.blocks.map((b) => (
                <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl" style={{ background: "rgba(var(--ink-rgb),0.04)" }}>
                  <span className="text-sm" style={{ color: "var(--ink)" }}>{b.startDate} → {b.endDate} · {b.blockType}</span>
                  <button type="button" className="text-xs font-bold" style={{ color: "#991b1b" }} onClick={() => removeBlock(b.id)}>{t("owner_cal_unblock")}</button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {showBlock && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40">
          <div className="w-full max-w-md rounded-2xl p-5" style={{ background: "var(--surface)" }}>
            <h3 className="font-bold text-lg mb-4" style={{ color: "var(--ink)" }}>{t("owner_cal_block_title")}</h3>
            <div className="space-y-3">
              <input type="date" value={blockForm.startDate} onChange={(e) => setBlockForm((f) => ({ ...f, startDate: e.target.value }))}
                className="w-full rounded-xl px-3 py-2 text-sm border" style={{ borderColor: "rgba(var(--ink-rgb),0.16)", color: "var(--ink)" }} />
              <input type="date" value={blockForm.endDate} onChange={(e) => setBlockForm((f) => ({ ...f, endDate: e.target.value }))}
                className="w-full rounded-xl px-3 py-2 text-sm border" style={{ borderColor: "rgba(var(--ink-rgb),0.16)", color: "var(--ink)" }} />
              <select value={blockForm.blockType} onChange={(e) => setBlockForm((f) => ({ ...f, blockType: e.target.value }))}
                className={ownerFieldClass}>
                <option value="blocked">{t("owner_cal_blocked")}</option>
                <option value="maintenance">{t("owner_cal_maintenance")}</option>
              </select>
              <input type="text" value={blockForm.note} onChange={(e) => setBlockForm((f) => ({ ...f, note: e.target.value }))} placeholder={t("owner_cal_block_note")}
                className="w-full rounded-xl px-3 py-2 text-sm border" style={{ borderColor: "rgba(var(--ink-rgb),0.16)", color: "var(--ink)" }} />
            </div>
            <div className="flex gap-2 mt-5">
              <Button className="rounded-xl flex-1" onClick={createBlock} disabled={saving}>{t("owner_cal_block_save")}</Button>
              <Button variant="outline" className="rounded-xl" onClick={() => setShowBlock(false)}>{t("admin_cancel")}</Button>
            </div>
          </div>
        </div>
      )}
    </OwnerLayout>
  );
}
