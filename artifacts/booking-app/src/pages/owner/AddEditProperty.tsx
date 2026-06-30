import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { ArrowLeft, Plus, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { tr, type TKey } from "@/i18n/translations";
import { apiFetch } from "@/lib/api";
import OwnerLayout, { OwnerPageHeader } from "@/components/owner/OwnerLayout";
import { ownerFieldClass } from "@/lib/ownerFormStyles";

const TYPES = ["hotel", "chalet", "villa", "apartment"] as const;
const AMENITY_OPTS = ["WiFi", "Parking", "Kitchen", "Private Pool", "BBQ Area", "Sea View", "Mountain View", "Desert View", "Air Conditioning", "Gym", "Spa"];
const TYPE_KEYS: Record<string, TKey> = {
  hotel: "type_hotel",
  chalet: "type_chalet",
  villa: "type_villa",
  apartment: "type_apartment",
};

export default function AddEditProperty() {
  const { user } = useAuth();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [, navigate] = useLocation();
  const [, editParams] = useRoute("/owner/properties/:id/edit");
  const isEdit = !!editParams?.id;
  const propId = editParams?.id;

  const [form, setForm] = useState({
    name: "", nameAr: "", description: "", type: "chalet", city: "", address: "",
    pricePerNight: "", maxGuests: "2", bedrooms: "1", bathrooms: "1", hostName: "",
    latitude: "", longitude: "",
  });
  const [amenities, setAmenities] = useState<string[]>([]);
  const [images, setImages] = useState<string[]>([""]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isEdit || !propId) return;
    apiFetch<Record<string, unknown>>(`/properties/${propId}`).then(p => {
      setForm({
        name: String(p.name ?? ""), nameAr: String(p.nameAr ?? ""),
        description: String(p.description ?? ""), type: String(p.type ?? "chalet"),
        city: String(p.city ?? ""), address: String(p.address ?? ""),
        pricePerNight: String(p.pricePerNight ?? ""), maxGuests: String(p.maxGuests ?? "2"),
        bedrooms: String(p.bedrooms ?? "1"), bathrooms: String(p.bathrooms ?? "1"),
        hostName: String(p.hostName ?? ""),
        latitude: String(p.latitude ?? ""), longitude: String(p.longitude ?? ""),
      });
      setAmenities((p.amenities as string[]) ?? []);
      setImages(((p.images as string[]) ?? []).length > 0 ? (p.images as string[]) : [""]);
    }).catch(() => {});
  }, [isEdit, propId]);

  const f = (k: string) => (val: string) => setForm(prev => ({ ...prev, [k]: val }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.description || !form.city || !form.address || !form.pricePerNight) {
      setError(t("fill_required")); return;
    }
    setLoading(true); setError("");
    try {
      const body = {
        ...form,
        pricePerNight: Number(form.pricePerNight), maxGuests: Number(form.maxGuests),
        bedrooms: Number(form.bedrooms), bathrooms: Number(form.bathrooms),
        latitude: form.latitude ? Number(form.latitude) : undefined,
        longitude: form.longitude ? Number(form.longitude) : undefined,
        amenities, images: images.filter(Boolean),
        ownerId: user?.id, status: isEdit ? undefined : "pending",
      };
      if (isEdit) {
        await apiFetch(`/properties/${propId}`, { method: "PUT", body: JSON.stringify(body) });
      } else {
        await apiFetch("/properties", { method: "POST", body: JSON.stringify(body) });
      }
      navigate("/owner/properties");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t("owner_save_failed"));
    } finally { setLoading(false); }
  };

  const Field = ({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) => (
    <div>
      <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: "var(--ink-soft)" }}>
        {label}{required && " *"}
      </label>
      {children}
    </div>
  );

  const inputCls = "w-full px-4 py-2.5 rounded-xl border text-sm outline-none focus:ring-1";
  const inputStyle = { borderColor: "rgba(var(--ink-rgb),0.15)", background: "rgba(var(--ink-rgb),0.05)", color: "var(--ink)" };

  return (
    <OwnerLayout>
      <OwnerPageHeader
        eyebrow={t("owner_portal_pro")}
        title={isEdit ? t("owner_edit_property") : t("owner_add_new_property")}
        actions={
          <button type="button" onClick={() => navigate("/owner/properties")} className="flex items-center gap-2 text-sm font-semibold px-3 py-2 rounded-xl" style={{ color: "#F5EDE4", border: "1px solid rgba(245,237,228,0.12)" }}>
            <ArrowLeft className="w-4 h-4" /> {t("owner_back_properties")}
          </button>
        }
      />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {error && <div className="mb-4 px-4 py-3 rounded-xl text-sm" style={{ background: "rgba(248,113,113,0.10)", border: "1px solid rgba(248,113,113,0.3)", color: "#fca5a5" }}>{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="rounded-2xl p-6 space-y-4" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <h2 className="font-bold text-base" style={{ color: "var(--ink)" }}>{t("owner_basic_info")}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label={t("owner_prop_name")} required>
                <input className={inputCls} style={inputStyle} value={form.name} onChange={e => f("name")(e.target.value)} required />
              </Field>
              <Field label={t("owner_name_ar")}>
                <input className={inputCls} style={inputStyle} value={form.nameAr} onChange={e => f("nameAr")(e.target.value)} dir="rtl" />
              </Field>
            </div>
            <Field label={t("owner_description")} required>
              <textarea className={inputCls} style={inputStyle} rows={3} value={form.description} onChange={e => f("description")(e.target.value)} required />
            </Field>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <Field label={t("type_label")} required>
                <select className={ownerFieldClass} value={form.type} onChange={e => f("type")(e.target.value)}>
                  {TYPES.map(type => <option key={type} value={type}>{t(TYPE_KEYS[type])}</option>)}
                </select>
              </Field>
              <Field label={t("city_label")} required>
                <input className={inputCls} style={inputStyle} value={form.city} onChange={e => f("city")(e.target.value)} required />
              </Field>
              <Field label={t("owner_host_name")} required>
                <input className={inputCls} style={inputStyle} value={form.hostName} onChange={e => f("hostName")(e.target.value)} required />
              </Field>
            </div>
            <Field label={t("owner_address")} required>
              <input className={inputCls} style={inputStyle} value={form.address} onChange={e => f("address")(e.target.value)} required />
            </Field>
          </div>

          <div className="rounded-2xl p-6 space-y-4" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <h2 className="font-bold text-base" style={{ color: "var(--ink)" }}>{t("owner_pricing_capacity")}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: t("owner_price_night_omr"), key: "pricePerNight", required: true },
                { label: t("max_guests"), key: "maxGuests" },
                { label: t("bedrooms"), key: "bedrooms" },
                { label: t("bathrooms"), key: "bathrooms" },
              ].map(field => (
                <Field key={field.key} label={field.label} required={field.required}>
                  <input type="number" className={inputCls} style={inputStyle} value={form[field.key as keyof typeof form]} onChange={e => f(field.key)(e.target.value)} min="0" step={field.key === "pricePerNight" ? "0.001" : "1"} required={field.required} />
                </Field>
              ))}
            </div>
          </div>

          <div className="rounded-2xl p-6" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <h2 className="font-bold text-base mb-4" style={{ color: "var(--ink)" }}>{t("amenities")}</h2>
            <div className="flex flex-wrap gap-2">
              {AMENITY_OPTS.map(a => (
                <button key={a} type="button" onClick={() => setAmenities(prev => prev.includes(a) ? prev.filter(x => x !== a) : [...prev, a])}
                  className="px-3 py-1.5 rounded-full text-xs font-semibold border transition-all"
                  style={{ borderColor: amenities.includes(a) ? "#C9774E" : "rgba(var(--ink-rgb),0.15)", background: amenities.includes(a) ? "#C9774E" : "transparent", color: amenities.includes(a) ? "#1A140F" : "var(--ink-soft)" }}>
                  {a}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl p-6" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <h2 className="font-bold text-base mb-4" style={{ color: "var(--ink)" }}>{t("owner_images_urls")}</h2>
            <div className="space-y-2">
              {images.map((img, i) => (
                <div key={i} className="flex gap-2">
                  <input className={inputCls + " flex-1"} style={inputStyle} value={img} onChange={e => { const n = [...images]; n[i] = e.target.value; setImages(n); }} />
                  <button type="button" onClick={() => setImages(prev => prev.filter((_, j) => j !== i))} className="p-2 rounded-lg text-red-400 hover:bg-red-500/10"><X className="w-4 h-4" /></button>
                </div>
              ))}
              <button type="button" onClick={() => setImages(prev => [...prev, ""])} className="flex items-center gap-1 text-sm font-semibold" style={{ color: "var(--gold)" }}>
                <Plus className="w-4 h-4" /> {t("owner_add_image_url")}
              </button>
            </div>
          </div>

          <div className="flex gap-3">
            <button type="button" onClick={() => navigate("/owner/properties")} className="flex-1 py-3 rounded-xl border text-sm font-bold" style={{ borderColor: "rgba(var(--ink-rgb),0.15)", color: "var(--ink-soft)" }}>
              {t("admin_cancel")}
            </button>
            <button type="submit" disabled={loading} className="flex-1 py-3 rounded-xl text-sm font-bold" style={{ background: loading ? "rgba(var(--ink-rgb),0.10)" : "linear-gradient(135deg, #C9774E 0%, #A85D38 100%)", color: loading ? "var(--ink-soft)" : "#1A140F", opacity: loading ? 0.7 : 1 }}>
              {loading ? t("saving") : isEdit ? t("rm_save_changes") : t("owner_submit_approval")}
            </button>
          </div>
        </form>
      </div>
    </OwnerLayout>
  );
}
