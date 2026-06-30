import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Plus, Edit, Layers, Trash2, CheckCircle, Clock, XCircle, FileText } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { tr, type TKey } from "@/i18n/translations";
import { apiFetch } from "@/lib/api";
import Price from "@/components/Price";
import OwnerLayout, { OwnerPageHeader } from "@/components/owner/OwnerLayout";
import { computeOwnerListingQuality, QUALITY_STATUS_COLOR } from "@/lib/ownerListingQuality";

interface Property {
  id: number; name: string; nameAr?: string | null; description?: string; type: string; city: string;
  pricePerNight: number; status: string; images: string[]; rating: number; reviewCount?: number;
  amenities?: string[]; latitude?: number | null; longitude?: number | null;
}

const STATUS_KEYS: Record<string, { key: TKey; bg: string; color: string; icon: React.ReactNode }> = {
  approved: { key: "admin_approved", bg: "#dcfce7", color: "#166534", icon: <CheckCircle className="w-3 h-3" /> },
  pending:  { key: "admin_pending",  bg: "#fef9c3", color: "#854d0e", icon: <Clock className="w-3 h-3" /> },
  inactive: { key: "admin_inactive", bg: "#fee2e2", color: "#991b1b", icon: <XCircle className="w-3 h-3" /> },
};

const TYPE_KEYS: Record<string, TKey> = {
  chalet: "type_chalet",
  villa: "type_villa",
  hotel: "type_hotel",
  apartment: "type_apartment",
};

export default function MyProperties() {
  const { user } = useAuth();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [, navigate] = useLocation();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  const loadProperties = () => {
    if (!user) return;
    apiFetch<Property[]>(`/properties?ownerId=${user.id}`)
      .then(setProperties)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadProperties(); }, [user]);

  const handleDelete = async (id: number) => {
    if (!confirm(t("owner_delete_confirm"))) return;
    try {
      await apiFetch(`/properties/${id}`, { method: "DELETE" });
      setProperties(prev => prev.filter(p => p.id !== id));
    } catch {
      alert(t("owner_delete_failed"));
    }
  };

  return (
    <OwnerLayout>
      <OwnerPageHeader
        eyebrow={t("owner_portal_pro")}
        title={t("owner_nav_properties")}
        actions={
          <button type="button" onClick={() => navigate("/owner/properties/new")}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold"
            style={{ background: "linear-gradient(135deg, #C9774E 0%, #A85D38 100%)", color: "#1A140F" }}>
            <Plus className="w-4 h-4" /> {t("owner_add_property")}
          </button>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {loading ? (
          <div className="text-center py-16 text-muted-foreground">{t("admin_loading")}</div>
        ) : properties.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: "rgba(201,119,78,0.10)" }}>
              <Layers className="w-8 h-8" style={{ color: "#C9774E" }} />
            </div>
            <p className="text-lg font-bold mb-2" style={{ color: "var(--ink)" }}>{t("owner_no_properties")}</p>
            <p className="text-sm mb-4" style={{ color: "var(--ink-soft)" }}>{t("owner_no_properties_sub")}</p>
            <button onClick={() => navigate("/owner/properties/new")}
              className="px-5 py-2.5 rounded-xl text-sm font-bold" style={{ background: "linear-gradient(135deg, #C9774E 0%, #A85D38 100%)", color: "#1A140F" }}>
              {t("owner_add_first")}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {properties.map(prop => {
              const sc = STATUS_KEYS[prop.status] ?? STATUS_KEYS.pending;
              const typeLabel = TYPE_KEYS[prop.type] ? t(TYPE_KEYS[prop.type]) : prop.type;
              const displayName = lang === "ar" && prop.nameAr ? prop.nameAr : prop.name;
              const quality = computeOwnerListingQuality({
                description: prop.description ?? "",
                nameAr: prop.nameAr,
                amenities: prop.amenities ?? [],
                images: prop.images ?? [],
                pricePerNight: prop.pricePerNight,
                latitude: prop.latitude,
                longitude: prop.longitude,
                policyCount: prop.status === "approved" ? 1 : 0,
                reviewCount: prop.reviewCount ?? 0,
                rating: prop.rating,
              });
              return (
                <div key={prop.id} className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)", boxShadow: "0 2px 8px rgba(0,0,0,0.25)" }}>
                  <div className="relative h-44 overflow-hidden bg-muted">
                    {prop.images?.[0] ? (
                      <img src={prop.images[0]} alt={displayName} className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center" style={{ background: "rgba(201,119,78,0.08)" }}>
                        <Layers className="w-10 h-10 opacity-20" />
                      </div>
                    )}
                    <div className="absolute top-3 start-3">
                      <span className="flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full" style={{ background: sc.bg, color: sc.color }}>
                        {sc.icon} {t(sc.key)}
                      </span>
                    </div>
                  </div>
                  <div className="p-4">
                    <p className="font-bold" style={{ color: "var(--ink)" }}>{displayName}</p>
                    <p className="text-xs mt-0.5" style={{ color: "var(--ink-soft)" }}>{prop.city} · {typeLabel} · ★ {prop.rating.toFixed(1)}</p>
                    <div className="flex items-center gap-2 my-2">
                      <span className="text-xs font-bold" style={{ color: QUALITY_STATUS_COLOR[quality.status] }}>
                        {t("owner_listing_quality")}: {quality.score}%
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold" style={{ background: "rgba(var(--ink-rgb),0.06)", color: "var(--ink-soft)" }}>
                        {t(`owner_quality_${quality.status}` as TKey)}
                      </span>
                    </div>
                    {quality.improvements.length > 0 && (
                      <p className="text-[11px] mb-2" style={{ color: "var(--ink-soft)" }}>
                        {t(quality.improvements[0])}
                      </p>
                    )}
                    <p className="text-sm font-bold mb-4" style={{ color: "var(--gold)" }}><Price amount={prop.pricePerNight} /> {t("per_night")}</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button onClick={() => navigate(`/owner/properties/${prop.id}/edit`)}
                        className="flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-bold"
                        style={{ background: "rgba(201,119,78,0.10)", color: "#C9774E" }}>
                        <Edit className="w-3.5 h-3.5" /> {t("rm_edit")}
                      </button>
                      <button onClick={() => navigate(`/owner/properties/${prop.id}/rooms`)}
                        className="flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-bold"
                        style={{ background: "rgba(232,193,112,0.10)", color: "var(--gold)" }}>
                        <Layers className="w-3.5 h-3.5" /> {t("owner_rooms")}
                      </button>
                      <button onClick={() => navigate(`/owner/properties/${prop.id}/policies`)}
                        className="flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-bold"
                        style={{ background: "rgba(96,165,250,0.10)", color: "#60a5fa" }}>
                        <FileText className="w-3.5 h-3.5" /> {t("owner_policies")}
                      </button>
                      <button onClick={() => handleDelete(prop.id)}
                        className="flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-bold"
                        style={{ background: "rgba(248,113,113,0.10)", color: "#fca5a5" }}>
                        <Trash2 className="w-3.5 h-3.5" /> {t("rm_delete")}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </OwnerLayout>
  );
}
