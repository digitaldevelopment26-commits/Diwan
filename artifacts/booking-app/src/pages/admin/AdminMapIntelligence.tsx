import { useCallback, useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useLocation } from "wouter";
import { MapPin, Star, ExternalLink, Building2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/contexts/LanguageContext";
import { tr, trf } from "@/i18n/translations";
import Price from "@/components/Price";
import AdminLayout, { AdminPageHeader } from "@/components/admin/AdminLayout";
import AdminKpiCard from "@/components/admin/AdminKpiCard";
import { insightLabelKey, performanceColor } from "@/lib/mapAdmin";

delete (L.Icon.Default.prototype as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

type MapMarker = {
  id: number;
  name: string;
  city: string;
  status: string;
  pricePerNight: number;
  rating: number;
  latitude: number | null;
  longitude: number | null;
  ownerName: string;
  bookingCount: number;
  revenue: number;
  occupancyRate: number;
  performance: "high" | "mid" | "low";
  hasCoords: boolean;
};

type MapPayload = {
  kpis: {
    totalProperties: number;
    withCoordinates: number;
    approved: number;
    pending: number;
    inactive: number;
    highPerforming: number;
    lowPerforming: number;
    cities: number;
  };
  markers: MapMarker[];
  locationInsights: Array<{
    city: string;
    propertyCount: number;
    bookings: number;
    revenue: number;
    cancelRate: number;
    demandLevel: string;
    supplyLevel: string;
    insight: string;
  }>;
};

function markerIcon(color: string) {
  return new L.DivIcon({
    className: "",
    html: `<div style="background:${color};border:2px solid #E8C170;border-radius:50% 50% 50% 0;width:24px;height:24px;transform:rotate(-45deg);box-shadow:0 2px 5px rgba(0,0,0,0.3);"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 24],
    popupAnchor: [0, -28],
  });
}

function FitBounds({ markers }: { markers: MapMarker[] }) {
  const map = useMap();
  useEffect(() => {
    const valid = markers.filter((m) => m.latitude && m.longitude);
    if (valid.length === 0) {
      map.setView([22.5, 57.5], 6);
      return;
    }
    if (valid.length === 1) {
      map.setView([valid[0].latitude!, valid[0].longitude!], 10);
      return;
    }
    map.fitBounds(L.latLngBounds(valid.map((m) => [m.latitude!, m.longitude!])), { padding: [40, 40] });
  }, [markers, map]);
  return null;
}

export default function AdminMapIntelligence() {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [, navigate] = useLocation();
  const [data, setData] = useState<MapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [perfFilter, setPerfFilter] = useState("all");

  const load = useCallback(() => {
    setLoading(true);
    apiFetch<MapPayload>("/admin/map/intelligence")
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    if (!data) return [];
    return data.markers.filter((m) => {
      const matchStatus = statusFilter === "all" || m.status === statusFilter;
      const matchPerf = perfFilter === "all" || m.performance === perfFilter;
      return matchStatus && matchPerf && m.hasCoords;
    });
  }, [data, statusFilter, perfFilter]);

  const k = data?.kpis;

  return (
    <AdminLayout>
      <AdminPageHeader eyebrow={t("admin_portal_pro")} title={t("admin_mod_map_title")} subtitle={t("admin_mod_map_desc")} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {k && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <AdminKpiCard label={t("admin_stat_props")} value={k.totalProperties} icon={<Building2 className="w-4 h-4" />} />
            <AdminKpiCard label={t("admin_map_on_map")} value={k.withCoordinates} icon={<MapPin className="w-4 h-4" />} />
            <AdminKpiCard label={t("admin_map_high_perf")} value={k.highPerforming} icon={<Star className="w-4 h-4" />} status="good" />
            <AdminKpiCard label={t("admin_map_low_perf")} value={k.lowPerforming} icon={<Star className="w-4 h-4" />} status={k.lowPerforming > 0 ? "warning" : "good"} />
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {["all", "approved", "pending", "inactive"].map((s) => (
            <button key={s} type="button" onClick={() => setStatusFilter(s)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold border"
              style={{ background: statusFilter === s ? "#C9774E" : "var(--surface)", color: statusFilter === s ? "#1A140F" : "var(--ink-soft)", borderColor: "rgba(var(--ink-rgb),0.08)" }}>
              {s === "all" ? t("admin_all") : s === "approved" ? t("admin_approved") : s === "pending" ? t("admin_pending") : t("admin_inactive")}
            </button>
          ))}
          <select value={perfFilter} onChange={(e) => setPerfFilter(e.target.value)} className="text-xs font-bold px-3 py-1.5 rounded-xl border outline-none" style={{ borderColor: "rgba(var(--ink-rgb),0.08)", background: "var(--surface)", color: "var(--ink-soft)" }}>
            <option value="all">{t("admin_map_all_perf")}</option>
            <option value="high">{t("admin_map_high_perf")}</option>
            <option value="mid">{t("admin_map_mid_perf")}</option>
            <option value="low">{t("admin_map_low_perf")}</option>
          </select>
        </div>

        <div className="grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 rounded-2xl overflow-hidden min-h-[420px]" style={{ border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            {loading ? (
              <div className="h-full flex items-center justify-center min-h-[420px]" style={{ color: "var(--ink-soft)" }}>{t("admin_loading")}</div>
            ) : filtered.length === 0 ? (
              <div className="h-full flex items-center justify-center min-h-[420px]" style={{ color: "var(--ink-soft)", background: "var(--surface)" }}>{t("map_no_coords")}</div>
            ) : (
              <MapContainer center={[22.5, 57.5]} zoom={6} style={{ height: 420, width: "100%" }}>
                <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <FitBounds markers={filtered} />
                {filtered.map((m) => (
                  <Marker key={m.id} position={[m.latitude!, m.longitude!]} icon={markerIcon(performanceColor(m.performance))}>
                    <Popup>
                      <p className="font-bold text-sm">{m.name}</p>
                      <p className="text-xs">{m.ownerName} · {m.status}</p>
                      <p className="text-xs"><Price amount={m.pricePerNight} /> · {m.rating.toFixed(1)}★</p>
                      <p className="text-xs">{m.bookingCount} {t("admin_bookings_count")} · <Price amount={m.revenue} /></p>
                      <p className="text-xs">{t("admin_kpi_occupancy")}: {m.occupancyRate}%</p>
                      <button type="button" className="text-xs font-bold mt-2 flex items-center gap-1" style={{ color: "#C9774E" }} onClick={() => navigate(`/admin/properties`)}>
                        <ExternalLink className="w-3 h-3" />{t("map_view_details")}
                      </button>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            )}
            {data && (
              <p className="text-xs px-4 py-2" style={{ color: "var(--ink-soft)", background: "var(--surface)" }}>
                {trf("map_props_shown", lang, { shown: filtered.length, total: data.markers.length })}
              </p>
            )}
          </div>

          <div className="rounded-2xl p-4 space-y-3" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <p className="text-sm font-bold" style={{ color: "var(--ink)" }}>{t("admin_map_location_insights")}</p>
            {(data?.locationInsights ?? []).slice(0, 8).map((row) => (
              <div key={row.city} className="text-sm py-2" style={{ borderBottom: "1px solid rgba(var(--ink-rgb),0.06)" }}>
                <div className="flex justify-between">
                  <span className="font-semibold" style={{ color: "var(--ink)" }}>{row.city}</span>
                  <Price amount={row.revenue} />
                </div>
                <p className="text-xs" style={{ color: "var(--ink-soft)" }}>
                  {row.propertyCount} {t("admin_stat_props").toLowerCase()} · {row.bookings} {t("admin_bookings_count")}
                </p>
                <p className="text-[10px] font-bold mt-1" style={{ color: "#C9774E" }}>
                  {t(insightLabelKey(row.insight) as Parameters<typeof tr>[0])}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
