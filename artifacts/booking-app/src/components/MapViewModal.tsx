import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { X, ExternalLink } from "lucide-react";
import { useLang } from "@/contexts/LanguageContext";
import { tr, trf, type TKey } from "@/i18n/translations";
import Price from "@/components/Price";
import { useLocation } from "wouter";

// Fix Leaflet default marker icon broken in Vite builds
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const brandIcon = new L.DivIcon({
  className: "",
  html: `<div style="
    background:#C9774E;
    border:2.5px solid #E8C170;
    border-radius:50% 50% 50% 0;
    width:28px;height:28px;
    transform:rotate(-45deg);
    box-shadow:0 2px 6px rgba(0,0,0,0.35);
  "></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -32],
});

interface Property {
  id: number;
  name: string;
  nameAr?: string | null;
  type: string;
  city: string;
  pricePerNight: number;
  latitude?: number | null;
  longitude?: number | null;
  images?: string[];
  rating?: number | null;
}

interface Props {
  properties: Property[];
  onClose: () => void;
}

function FitBounds({ properties }: { properties: Property[] }) {
  const map = useMap();
  useEffect(() => {
    const valid = properties.filter(p => p.latitude && p.longitude);
    if (valid.length === 0) {
      map.setView([22.5, 57.5], 6);
      return;
    }
    if (valid.length === 1) {
      map.setView([valid[0].latitude!, valid[0].longitude!], 10);
      return;
    }
    const bounds = L.latLngBounds(valid.map(p => [p.latitude!, p.longitude!]));
    map.fitBounds(bounds, { padding: [48, 48] });
  }, [properties, map]);
  return null;
}

export default function MapViewModal({ properties, onClose }: Props) {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [, navigate] = useLocation();

  const withCoords = properties.filter(p => p.latitude && p.longitude);

  // Close on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const TYPE_KEYS: Record<string, TKey> = {
    chalet: "type_chalet",
    villa: "type_villa",
    hotel: "type_hotel",
    apartment: "type_apartment",
  };
  const typeLabel = (type: string) => TYPE_KEYS[type] ? t(TYPE_KEYS[type]) : type;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col"
      style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(2px)" }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="relative flex flex-col m-3 sm:m-6 rounded-2xl overflow-hidden shadow-2xl flex-1"
        style={{ minHeight: 0 }}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 shrink-0"
          style={{ background: "linear-gradient(135deg, #2A1D14 0%, #14110D 100%)" }}>
          <div>
            <h2 className="text-white font-semibold text-base" >
              {t("map_view")}
            </h2>
            <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.6)" }}>
              {trf("map_props_shown", lang, { shown: withCoords.length, total: properties.length })}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 transition-colors hover:bg-white/15"
            style={{ color: "white" }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Map */}
        <div className="flex-1 min-h-0">
          {withCoords.length === 0 ? (
            <div className="h-full flex items-center justify-center" style={{ background: "#1F1B17" }}>
              <p className="text-sm text-muted-foreground">
                {t("map_no_coords")}
              </p>
            </div>
          ) : (
            <MapContainer
              center={[22.5, 57.5]}
              zoom={6}
              style={{ height: "100%", width: "100%" }}
              zoomControl={true}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <FitBounds properties={withCoords} />
              {withCoords.map(p => (
                <Marker
                  key={p.id}
                  position={[p.latitude!, p.longitude!]}
                  icon={brandIcon}
                >
                  <Popup maxWidth={240} className="diwan-popup">
                    {p.images?.[0] && (
                      <img
                        src={p.images[0]}
                        alt={p.name}
                        style={{ width: "calc(100% + 38px)", height: 110, objectFit: "cover", borderRadius: "6px 6px 0 0", margin: "-14px -19px 10px" }}
                      />
                    )}
                    <div style={{ padding: "2px 0" }}>
                      <span style={{
                        display: "inline-block", background: "#F4E7D0", color: "#7A5A35",
                        fontSize: 10, fontWeight: 600, padding: "2px 7px", borderRadius: 99, marginBottom: 5
                      }}>
                        {typeLabel(p.type).toUpperCase()}
                      </span>
                      <p style={{ fontWeight: 700, fontSize: 14, color: "#1F2A27", margin: "0 0 2px", lineHeight: 1.3 }}>
                        {lang === "ar" && p.nameAr ? p.nameAr : p.name}
                      </p>
                      <p style={{ fontSize: 12, color: "#7A5A35", margin: "0 0 6px" }}>📍 {p.city}</p>
                      <p style={{ fontSize: 13, fontWeight: 700, color: "#C9774E", margin: "0 0 8px" }}>
                        <Price amount={p.pricePerNight} iconHeight={12} /> <span style={{ fontWeight: 400, fontSize: 11, color: "#7A5A35" }}>{t("per_night")}</span>
                      </p>
                      <button
                        onClick={() => { onClose(); navigate(`/properties/${p.id}`); }}
                        style={{
                          width: "100%", background: "linear-gradient(135deg, #C9774E 0%, #A85D38 100%)", color: "#1A140F",
                          border: "none", borderRadius: 8, padding: "7px 0",
                          fontSize: 12, fontWeight: 600, cursor: "pointer",
                          display: "flex", alignItems: "center", justifyContent: "center", gap: 5
                        }}
                      >
                        <ExternalLink size={12} />
                        {t("map_view_details")}
                      </button>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          )}
        </div>
      </div>
    </div>
  );
}
