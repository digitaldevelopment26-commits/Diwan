import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal, ChevronRight } from "lucide-react";
import { apiFetch } from "@/lib/api";
import Price from "@/components/Price";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import AdminLayout, { AdminPageHeader } from "@/components/admin/AdminLayout";
import BookingDetailSheet from "@/components/admin/BookingDetailSheet";
import {
  computeFinancials,
  getNights,
  matchesStatusGroup,
  type AdminBooking,
} from "@/lib/bookingAdmin";

const STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  confirmed: { bg: "#dcfce7", color: "#166534" },
  held: { bg: "#fef9c3", color: "#854d0e" },
  pending_payment: { bg: "#fef9c3", color: "#854d0e" },
  checked_in: { bg: "#dbeafe", color: "#1e40af" },
  completed: { bg: "#dbeafe", color: "#1e40af" },
  cancelled: { bg: "#fee2e2", color: "#991b1b" },
  expired: { bg: "#fee2e2", color: "#991b1b" },
  payment_failed: { bg: "#fee2e2", color: "#991b1b" },
  refunded: { bg: "#f3e8ff", color: "#7e22ce" },
};

const PMT_STYLE: Record<string, { bg: string; color: string }> = {
  paid: { bg: "#dcfce7", color: "#166534" },
  pending: { bg: "#fef9c3", color: "#854d0e" },
  failed: { bg: "#fee2e2", color: "#991b1b" },
  refunded: { bg: "#f3e8ff", color: "#7e22ce" },
};

export default function ManageBookings() {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);

  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [cityFilter, setCityFilter] = useState("all");
  const [checkInFrom, setCheckInFrom] = useState("");
  const [checkInTo, setCheckInTo] = useState("");
  const [amountMin, setAmountMin] = useState("");
  const [amountMax, setAmountMax] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const loadBookings = useCallback(() => {
    setLoading(true);
    apiFetch<AdminBooking[]>("/bookings")
      .then(setBookings)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { loadBookings(); }, [loadBookings]);

  const cities = useMemo(
    () => [...new Set(bookings.map((b) => b.property?.city).filter(Boolean))].sort() as string[],
    [bookings],
  );

  const filtered = useMemo(() => bookings.filter((b) => {
    const q = search.toLowerCase();
    const matchSearch = !q
      || b.guestName.toLowerCase().includes(q)
      || b.guestEmail.toLowerCase().includes(q)
      || String(b.id).includes(q)
      || (b.property?.name ?? "").toLowerCase().includes(q)
      || (b.guestPhone ?? "").includes(q);
    const matchStatus = matchesStatusGroup(b.status, statusFilter);
    const matchPayment = paymentFilter === "all" || b.paymentStatus === paymentFilter;
    const matchCity = cityFilter === "all" || b.property?.city === cityFilter;
    const matchCheckIn = (!checkInFrom || b.checkIn >= checkInFrom) && (!checkInTo || b.checkIn <= checkInTo);
    const min = amountMin ? Number(amountMin) : null;
    const max = amountMax ? Number(amountMax) : null;
    const matchAmount = (min == null || b.totalPrice >= min) && (max == null || b.totalPrice <= max);
    return matchSearch && matchStatus && matchPayment && matchCity && matchCheckIn && matchAmount;
  }), [bookings, search, statusFilter, paymentFilter, cityFilter, checkInFrom, checkInTo, amountMin, amountMax]);

  const openDetail = (id: number) => {
    setSelectedId(id);
    setDrawerOpen(true);
  };

  const statusFilters = [
    { key: "all", label: t("admin_all") },
    { key: "pending", label: t("admin_bk_filter_pending") },
    { key: "confirmed", label: t("admin_status_confirmed") },
    { key: "checked_in", label: t("admin_bk_status_checkin") },
    { key: "completed", label: t("admin_status_completed") },
    { key: "cancelled", label: t("admin_status_cancelled") },
    { key: "refunded", label: t("admin_bk_status_refunded") },
  ];

  const paymentFilters = [
    { key: "all", label: t("admin_all") },
    { key: "pending", label: t("admin_bk_pmt_pending") },
    { key: "paid", label: t("status_paid") },
    { key: "failed", label: t("status_failed") },
    { key: "refunded", label: t("status_refunded") },
  ];

  const formatDate = (v: string) =>
    new Date(v).toLocaleDateString(lang === "ar" ? "ar-OM-u-nu-latn" : "en-OM", { day: "numeric", month: "short", year: "numeric" });

  return (
    <AdminLayout>
      <AdminPageHeader
        eyebrow={t("admin_portal_pro")}
        title={t("admin_bk_center_title")}
        subtitle={`${filtered.length} / ${bookings.length} ${t("admin_bookings_count")}`}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {/* Toolbar */}
        <div className="flex flex-wrap gap-3 mb-4">
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl border flex-1 min-w-48" style={{ background: "var(--surface)", borderColor: "rgba(var(--ink-rgb),0.08)" }}>
            <Search className="w-4 h-4 shrink-0" style={{ color: "var(--ink-soft)" }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("admin_bk_search_placeholder")}
              className="flex-1 text-sm outline-none bg-transparent"
              style={{ color: "var(--ink)" }}
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border"
            style={{
              background: showFilters ? "rgba(201,119,78,0.12)" : "var(--surface)",
              borderColor: "rgba(var(--ink-rgb),0.08)",
              color: showFilters ? "#C9774E" : "var(--ink-soft)",
            }}
          >
            <SlidersHorizontal className="w-4 h-4" />
            {t("admin_bk_filters")}
          </button>
        </div>

        {/* Status chips */}
        <div className="flex gap-2 flex-wrap mb-4">
          {statusFilters.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setStatusFilter(s.key)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold border"
              style={{
                background: statusFilter === s.key ? "#C9774E" : "var(--surface)",
                color: statusFilter === s.key ? "#1A140F" : "var(--ink-soft)",
                borderColor: "rgba(var(--ink-rgb),0.08)",
              }}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Advanced filters */}
        {showFilters && (
          <div className="rounded-2xl p-4 mb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <div>
              <label className="text-[10px] font-bold uppercase mb-1 block" style={{ color: "var(--ink-soft)" }}>{t("admin_bk_filter_payment")}</label>
              <select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)} className="w-full text-sm px-3 py-2 rounded-lg border outline-none" style={{ borderColor: "rgba(var(--ink-rgb),0.12)", background: "hsl(var(--background))", color: "var(--ink)" }}>
                {paymentFilters.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase mb-1 block" style={{ color: "var(--ink-soft)" }}>{t("location_label")}</label>
              <select value={cityFilter} onChange={(e) => setCityFilter(e.target.value)} className="w-full text-sm px-3 py-2 rounded-lg border outline-none" style={{ borderColor: "rgba(var(--ink-rgb),0.12)", background: "hsl(var(--background))", color: "var(--ink)" }}>
                <option value="all">{t("admin_all")}</option>
                {cities.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase mb-1 block" style={{ color: "var(--ink-soft)" }}>{t("admin_bk_checkin_from")}</label>
              <input type="date" value={checkInFrom} onChange={(e) => setCheckInFrom(e.target.value)} className="w-full text-sm px-3 py-2 rounded-lg border outline-none" style={{ borderColor: "rgba(var(--ink-rgb),0.12)", background: "hsl(var(--background))", color: "var(--ink)" }} />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase mb-1 block" style={{ color: "var(--ink-soft)" }}>{t("admin_bk_checkin_to")}</label>
              <input type="date" value={checkInTo} onChange={(e) => setCheckInTo(e.target.value)} className="w-full text-sm px-3 py-2 rounded-lg border outline-none" style={{ borderColor: "rgba(var(--ink-rgb),0.12)", background: "hsl(var(--background))", color: "var(--ink)" }} />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase mb-1 block" style={{ color: "var(--ink-soft)" }}>{t("admin_bk_amount_min")}</label>
              <input type="number" min={0} value={amountMin} onChange={(e) => setAmountMin(e.target.value)} className="w-full text-sm px-3 py-2 rounded-lg border outline-none" style={{ borderColor: "rgba(var(--ink-rgb),0.12)", background: "hsl(var(--background))", color: "var(--ink)" }} />
            </div>
            <div>
              <label className="text-[10px] font-bold uppercase mb-1 block" style={{ color: "var(--ink-soft)" }}>{t("admin_bk_amount_max")}</label>
              <input type="number" min={0} value={amountMax} onChange={(e) => setAmountMax(e.target.value)} className="w-full text-sm px-3 py-2 rounded-lg border outline-none" style={{ borderColor: "rgba(var(--ink-rgb),0.12)", background: "hsl(var(--background))", color: "var(--ink)" }} />
            </div>
          </div>
        )}

        {loading ? (
          <div className="text-center py-16" style={{ color: "var(--ink-soft)" }}>{t("admin_loading")}</div>
        ) : (
          <div className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px]">
                <thead>
                  <tr style={{ background: "rgba(var(--ink-rgb),0.04)", borderBottom: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                    {[
                      t("admin_bk_col_id"),
                      t("admin_col_user"),
                      t("property_col"),
                      t("admin_host_label"),
                      t("dates_col"),
                      t("admin_bk_col_nights"),
                      t("total_col"),
                      t("admin_bk_commission"),
                      t("status_col"),
                      t("admin_bk_payment"),
                      "",
                    ].map((h) => (
                      <th key={h || "action"} className="text-start px-3 py-3 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap" style={{ color: "var(--ink-soft)" }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((b, i) => {
                    const sc = STATUS_STYLE[b.status] ?? { bg: "rgba(var(--ink-rgb),0.08)", color: "var(--ink)" };
                    const pc = PMT_STYLE[b.paymentStatus] ?? { bg: "rgba(var(--ink-rgb),0.08)", color: "var(--ink-soft)" };
                    const { commission } = computeFinancials(b);
                    const nights = b.numberOfNights || getNights(b.checkIn, b.checkOut);
                    return (
                      <tr
                        key={b.id}
                        className="cursor-pointer transition-colors hover:bg-black/[0.02]"
                        style={{ borderBottom: i < filtered.length - 1 ? "1px solid rgba(var(--ink-rgb),0.06)" : "none" }}
                        onClick={() => openDetail(b.id)}
                      >
                        <td className="px-3 py-3 text-xs font-bold whitespace-nowrap" style={{ color: "#C9774E" }}>#{b.id}</td>
                        <td className="px-3 py-3">
                          <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{b.guestName}</p>
                          <p className="text-[11px]" style={{ color: "var(--ink-soft)" }}>{b.guestEmail}</p>
                        </td>
                        <td className="px-3 py-3 text-sm" style={{ color: "var(--ink)" }}>
                          <p className="font-medium">{b.property?.name ?? "—"}</p>
                          <p className="text-[11px]" style={{ color: "var(--ink-soft)" }}>{b.property?.city}</p>
                        </td>
                        <td className="px-3 py-3 text-sm" style={{ color: "var(--ink-soft)" }}>{b.property?.hostName ?? "—"}</td>
                        <td className="px-3 py-3 text-xs whitespace-nowrap" style={{ color: "var(--ink-soft)" }}>
                          {formatDate(b.checkIn)} → {formatDate(b.checkOut)}
                        </td>
                        <td className="px-3 py-3 text-sm text-center" style={{ color: "var(--ink)" }}>{nights}</td>
                        <td className="px-3 py-3 text-sm font-bold whitespace-nowrap"><Price amount={b.totalPrice} /></td>
                        <td className="px-3 py-3 text-sm whitespace-nowrap" style={{ color: "var(--ink-soft)" }}><Price amount={commission} /></td>
                        <td className="px-3 py-3">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap" style={{ background: sc.bg, color: sc.color }}>{b.status}</span>
                        </td>
                        <td className="px-3 py-3">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: pc.bg, color: pc.color }}>{b.paymentStatus}</span>
                        </td>
                        <td className="px-3 py-3">
                          <ChevronRight className="w-4 h-4" style={{ color: "#C9774E" }} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {filtered.length === 0 && (
              <div className="text-center py-12 text-sm" style={{ color: "var(--ink-soft)" }}>{t("admin_no_bookings")}</div>
            )}
          </div>
        )}
      </div>

      <BookingDetailSheet
        bookingId={selectedId}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onUpdated={loadBookings}
      />
    </AdminLayout>
  );
}
