import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Search, CheckCircle, XCircle, Clock, LayoutGrid, List, ChevronRight, Star } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import Price from "@/components/Price";
import AdminLayout, { AdminPageHeader } from "@/components/admin/AdminLayout";
import PropertyDetailSheet from "@/components/admin/PropertyDetailSheet";
import {
  computePropertyHealth,
  type PropertyAdminInput,
  type PropertyPerformance,
} from "@/lib/propertyAdmin";

type PropertyOverview = PropertyAdminInput & {
  id: number;
  hostName: string;
  featured: boolean;
  reviewCount: number;
  rating: number;
  images: string[];
  status: string;
  createdAt: string;
  performance: PropertyPerformance;
};

const STATUS_LABEL: Record<string, { bg: string; color: string; icon: ReactNode }> = {
  approved: { bg: "#dcfce7", color: "#166534", icon: <CheckCircle className="w-3 h-3" /> },
  pending:  { bg: "#fef9c3", color: "#854d0e", icon: <Clock className="w-3 h-3" /> },
  inactive: { bg: "#fee2e2", color: "#991b1b", icon: <XCircle className="w-3 h-3" /> },
};

const HEALTH_RING: Record<string, string> = {
  excellent: "#166534",
  good: "#C9774E",
  fair: "#854d0e",
  needs_work: "#991b1b",
};

export default function ManageProperties() {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);

  const [properties, setProperties] = useState<PropertyOverview[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [healthFilter, setHealthFilter] = useState("all");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    apiFetch<PropertyOverview[]>("/admin/properties/overview")
      .then(setProperties)
      .catch(() => apiFetch<PropertyOverview[]>("/properties").then((list) => setProperties(
        list.map((p) => ({
          ...p,
          performance: {
            bookingCount: 0, revenue: 0, cancelledCount: 0, lastBookingAt: null,
            occupancyRate: 0, policyCount: 0, ownerVerified: !!p.ownerId,
          },
        })),
      )))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const enriched = useMemo(() => properties.map((p) => ({
    ...p,
    health: computePropertyHealth(p, p.performance),
  })), [properties]);

  const types = useMemo(() => [...new Set(properties.map((p) => p.type))].sort(), [properties]);

  const filtered = useMemo(() => enriched.filter((p) => {
    const q = search.toLowerCase();
    const matchSearch = !q || p.name.toLowerCase().includes(q) || p.city.toLowerCase().includes(q) || p.hostName.toLowerCase().includes(q);
    const matchStatus = statusFilter === "all" || p.status === statusFilter;
    const matchType = typeFilter === "all" || p.type === typeFilter;
    const matchHealth = healthFilter === "all"
      || (healthFilter === "good" && p.health.score >= 70)
      || (healthFilter === "fair" && p.health.score >= 50 && p.health.score < 70)
      || (healthFilter === "low" && p.health.score < 50);
    return matchSearch && matchStatus && matchType && matchHealth;
  }), [enriched, search, statusFilter, typeFilter, healthFilter]);

  const pendingCount = properties.filter((p) => p.status === "pending").length;

  const openDetail = (id: number) => {
    setSelectedId(id);
    setDrawerOpen(true);
  };

  const statusText = (s: string) => {
    if (s === "approved") return t("admin_approved");
    if (s === "pending") return t("admin_pending");
    if (s === "inactive") return t("admin_inactive");
    return s;
  };

  const filterLabels: Record<string, string> = {
    all: t("admin_all"),
    pending: t("admin_pending"),
    approved: t("admin_approved"),
    inactive: t("admin_inactive"),
  };

  return (
    <AdminLayout>
      <AdminPageHeader
        eyebrow={t("admin_portal_pro")}
        title={t("admin_prop_center_title")}
        subtitle={`${pendingCount} ${t("admin_pending_approval")} · ${filtered.length} ${t("admin_prop_shown")}`}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="flex flex-wrap gap-3 mb-4">
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl border flex-1 min-w-48" style={{ background: "var(--surface)", borderColor: "rgba(var(--ink-rgb),0.08)" }}>
            <Search className="w-4 h-4 shrink-0" style={{ color: "var(--ink-soft)" }} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("admin_search_props")}
              className="flex-1 text-sm outline-none bg-transparent" style={{ color: "var(--ink)" }} />
          </div>
          <div className="flex gap-1 rounded-xl p-1" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <button type="button" onClick={() => setViewMode("grid")} className="p-2 rounded-lg" style={{ background: viewMode === "grid" ? "rgba(201,119,78,0.15)" : "transparent", color: viewMode === "grid" ? "#C9774E" : "var(--ink-soft)" }}>
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => setViewMode("table")} className="p-2 rounded-lg" style={{ background: viewMode === "table" ? "rgba(201,119,78,0.15)" : "transparent", color: viewMode === "table" ? "#C9774E" : "var(--ink-soft)" }}>
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          {["all", "pending", "approved", "inactive"].map((s) => (
            <button key={s} type="button" onClick={() => setStatusFilter(s)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold border"
              style={{ background: statusFilter === s ? "#C9774E" : "var(--surface)", color: statusFilter === s ? "#1A140F" : "var(--ink-soft)", borderColor: "rgba(var(--ink-rgb),0.08)" }}>
              {filterLabels[s]}
            </button>
          ))}
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="text-xs font-bold px-3 py-1.5 rounded-xl border outline-none" style={{ borderColor: "rgba(var(--ink-rgb),0.08)", background: "var(--surface)", color: "var(--ink-soft)" }}>
            <option value="all">{t("admin_prop_all_types")}</option>
            {types.map((ty) => <option key={ty} value={ty}>{ty}</option>)}
          </select>
          <select value={healthFilter} onChange={(e) => setHealthFilter(e.target.value)} className="text-xs font-bold px-3 py-1.5 rounded-xl border outline-none" style={{ borderColor: "rgba(var(--ink-rgb),0.08)", background: "var(--surface)", color: "var(--ink-soft)" }}>
            <option value="all">{t("admin_prop_all_health")}</option>
            <option value="good">{t("admin_prop_health_good")}</option>
            <option value="fair">{t("admin_prop_health_fair")}</option>
            <option value="low">{t("admin_prop_health_needs_work")}</option>
          </select>
        </div>

        {loading ? (
          <div className="text-center py-16" style={{ color: "var(--ink-soft)" }}>{t("admin_loading")}</div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map(({ health, ...prop }) => {
              const sl = STATUS_LABEL[prop.status] ?? STATUS_LABEL.pending;
              return (
                <button key={prop.id} type="button" onClick={() => openDetail(prop.id)}
                  className="rounded-2xl overflow-hidden text-start transition-all hover:-translate-y-0.5 hover:shadow-md"
                  style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                  <div className="relative h-36 bg-muted">
                    {prop.images?.[0] ? (
                      <img src={prop.images[0]} alt={prop.name} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs" style={{ color: "var(--ink-soft)" }}>{t("admin_no_image")}</div>
                    )}
                    <div className="absolute top-2 start-2 flex gap-1.5">
                      <span className="flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: sl.bg, color: sl.color }}>
                        {sl.icon} {statusText(prop.status)}
                      </span>
                      {prop.featured && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: "rgba(201,119,78,0.9)", color: "#1A140F" }}>{t("admin_prop_featured")}</span>
                      )}
                    </div>
                    <div className="absolute bottom-2 end-2 px-2 py-1 rounded-lg text-xs font-bold" style={{ background: "rgba(255,255,255,0.92)", color: HEALTH_RING[health.status] }}>
                      {health.score}/100
                    </div>
                  </div>
                  <div className="p-4">
                    <p className="font-bold text-sm" style={{ color: "var(--ink)" }}>{prop.name}</p>
                    <p className="text-xs mb-2" style={{ color: "var(--ink-soft)" }}>
                      {prop.city} · {prop.type} · <Price amount={prop.pricePerNight} iconHeight={11} />/{t("admin_night")}
                    </p>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px]" style={{ color: "var(--ink-soft)" }}>
                      <span>{t("admin_host_label")}: {prop.hostName}</span>
                      <span className="flex items-center gap-0.5"><Star className="w-3 h-3 fill-amber-400 text-amber-400" />{prop.rating.toFixed(1)}</span>
                      <span>{prop.performance.bookingCount} {t("admin_prop_bookings").toLowerCase()}</span>
                      <span><Price amount={prop.performance.revenue} iconHeight={10} /></span>
                    </div>
                  </div>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="col-span-3 text-center py-12 text-sm" style={{ color: "var(--ink-soft)" }}>{t("admin_no_props")}</div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px]">
                <thead>
                  <tr style={{ background: "rgba(var(--ink-rgb),0.04)", borderBottom: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                    {[t("property_col"), t("location_label"), t("admin_prop_health"), t("admin_stat_bookings"), t("admin_total_revenue"), t("status_col"), ""].map((h) => (
                      <th key={h || "go"} className="text-start px-3 py-3 text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--ink-soft)" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(({ health, ...prop }, i) => {
                    const sl = STATUS_LABEL[prop.status] ?? STATUS_LABEL.pending;
                    return (
                      <tr key={prop.id} className="cursor-pointer hover:bg-black/[0.02]" style={{ borderBottom: i < filtered.length - 1 ? "1px solid rgba(var(--ink-rgb),0.06)" : "none" }} onClick={() => openDetail(prop.id)}>
                        <td className="px-3 py-3">
                          <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{prop.name}</p>
                          <p className="text-[11px]" style={{ color: "var(--ink-soft)" }}>{prop.hostName}</p>
                        </td>
                        <td className="px-3 py-3 text-sm" style={{ color: "var(--ink-soft)" }}>{prop.city}</td>
                        <td className="px-3 py-3 text-sm font-bold" style={{ color: HEALTH_RING[health.status] }}>{health.score}</td>
                        <td className="px-3 py-3 text-sm" style={{ color: "var(--ink)" }}>{prop.performance.bookingCount}</td>
                        <td className="px-3 py-3 text-sm"><Price amount={prop.performance.revenue} /></td>
                        <td className="px-3 py-3">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: sl.bg, color: sl.color }}>{statusText(prop.status)}</span>
                        </td>
                        <td className="px-3 py-3"><ChevronRight className="w-4 h-4" style={{ color: "#C9774E" }} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {filtered.length === 0 && <div className="text-center py-12 text-sm" style={{ color: "var(--ink-soft)" }}>{t("admin_no_props")}</div>}
          </div>
        )}
      </div>

      <PropertyDetailSheet
        propertyId={selectedId}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onUpdated={load}
      />
    </AdminLayout>
  );
}
