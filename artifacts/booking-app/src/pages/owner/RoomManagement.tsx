import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { ArrowLeft, Plus, Edit, Trash2, X } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import Price from "@/components/Price";
import OwnerLayout, { OwnerPageHeader } from "@/components/owner/OwnerLayout";
import { Button } from "@/components/ui/button";
import { ownerFieldClass } from "@/lib/ownerFormStyles";

interface Room {
  id: number; name: string; nameAr?: string | null; type: string;
  maxGuests: number; bedrooms: number; bathrooms: number; pricePerNight: number;
  totalRooms: number; availableRooms: number; roomStatus: string; images: string[];
}

const ROOM_TYPES = ["single", "double", "suite", "family", "penthouse"];

export default function RoomManagement() {
  const [, navigate] = useLocation();
  const [, params] = useRoute("/owner/properties/:id/rooms");
  const propertyId = params?.id;
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);

  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editRoom, setEditRoom] = useState<Room | null>(null);
  const [form, setForm] = useState({ name: "", nameAr: "", type: "double", maxGuests: "2", bedrooms: "1", bathrooms: "1", pricePerNight: "", totalRooms: "1", availableRooms: "1" });
  const [saving, setSaving] = useState(false);

  const load = () => {
    if (!propertyId) return;
    apiFetch<Room[]>(`/rooms?propertyId=${propertyId}`)
      .then(setRooms).catch(() => {}).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, [propertyId]);

  const resetForm = () => {
    setForm({ name: "", nameAr: "", type: "double", maxGuests: "2", bedrooms: "1", bathrooms: "1", pricePerNight: "", totalRooms: "1", availableRooms: "1" });
    setEditRoom(null);
    setShowForm(false);
  };

  const openEdit = (room: Room) => {
    setForm({ name: room.name, nameAr: room.nameAr ?? "", type: room.type, maxGuests: String(room.maxGuests), bedrooms: String(room.bedrooms), bathrooms: String(room.bathrooms), pricePerNight: String(room.pricePerNight), totalRooms: String(room.totalRooms), availableRooms: String(room.availableRooms) });
    setEditRoom(room);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = { ...form, propertyId: Number(propertyId), maxGuests: Number(form.maxGuests), bedrooms: Number(form.bedrooms), bathrooms: Number(form.bathrooms), pricePerNight: Number(form.pricePerNight), totalRooms: Number(form.totalRooms), availableRooms: Number(form.availableRooms) };
      if (editRoom) {
        const updated = await apiFetch<Room>(`/rooms/${editRoom.id}`, { method: "PATCH", body: JSON.stringify(body) });
        setRooms(prev => prev.map(r => r.id === editRoom.id ? updated : r));
      } else {
        const created = await apiFetch<Room>("/rooms", { method: "POST", body: JSON.stringify(body) });
        setRooms(prev => [...prev, created]);
      }
      resetForm();
    } catch { alert(lang === "ar" ? "فشل الحفظ" : "Save failed"); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm(t("rm_delete_confirm"))) return;
    await apiFetch(`/rooms/${id}`, { method: "DELETE" });
    setRooms(prev => prev.filter(r => r.id !== id));
  };

  const handleToggleStatus = async (room: Room) => {
    const newStatus = room.roomStatus === "available" ? "unavailable" : "available";
    const updated = await apiFetch<Room>(`/rooms/${room.id}`, { method: "PATCH", body: JSON.stringify({ roomStatus: newStatus, available: newStatus === "available" }) });
    setRooms(prev => prev.map(r => r.id === room.id ? updated : r));
  };

  const f = (k: string) => (val: string) => setForm(prev => ({ ...prev, [k]: val }));
  const inputCls = "w-full px-3 py-2.5 rounded-xl border text-sm outline-none";
  const inputStyle = { borderColor: "rgba(var(--ink-rgb),0.15)", background: "rgba(var(--ink-rgb),0.05)", color: "var(--ink)" };

  return (
    <OwnerLayout>
      <OwnerPageHeader
        eyebrow={t("owner_portal_pro")}
        title={t("rm_title")}
        actions={
          <>
            <button type="button" onClick={() => navigate("/owner/properties")} className="flex items-center gap-1 text-xs font-semibold px-3 py-2 rounded-xl" style={{ color: "#F5EDE4", border: "1px solid rgba(245,237,228,0.12)" }}>
              <ArrowLeft className="w-3.5 h-3.5" /> {t("rm_my_props")}
            </button>
            <Button size="sm" className="rounded-xl" onClick={() => { resetForm(); setShowForm(true); }}>
              <Plus className="w-3.5 h-3.5 me-1" />{t("rm_add_room")}
            </Button>
          </>
        }
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Add/Edit Form */}
        {showForm && (
          <div className="rounded-2xl p-6 mb-6" style={{ background: "var(--surface)", border: "2px solid #C9774E" }}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold" style={{ color: "var(--ink)" }}>{editRoom ? t("rm_edit_room") : t("rm_add_new_room")}</h2>
              <button onClick={resetForm}><X className="w-5 h-5" style={{ color: "var(--ink-soft)" }} /></button>
            </div>
            <form onSubmit={handleSave} className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider mb-1" style={{ color: "var(--ink-soft)" }}>{t("rm_room_name")}</label>
                <input className={inputCls} style={inputStyle} value={form.name} onChange={e => f("name")(e.target.value)} placeholder={lang === "ar" ? "جناح ديلوكس" : "Deluxe Suite"} required />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-1" style={{ color: "var(--ink-soft)" }}>{t("rm_type")}</label>
                <select className={ownerFieldClass} value={form.type} onChange={e => f("type")(e.target.value)}>
                  {ROOM_TYPES.map(type => <option key={type} value={type}>{type.charAt(0).toUpperCase() + type.slice(1)}</option>)}
                </select>
              </div>
              {[
                { labelKey: "rm_price_night" as const, key: "pricePerNight", placeholder: "0.000" },
                { labelKey: "max_guests" as const,     key: "maxGuests",     placeholder: "2" },
                { labelKey: "bedrooms" as const,       key: "bedrooms",      placeholder: "1" },
                { labelKey: "bathrooms" as const,      key: "bathrooms",     placeholder: "1" },
                { labelKey: "rm_total_rooms" as const, key: "totalRooms",    placeholder: "1" },
                { labelKey: "rm_available_rooms" as const, key: "availableRooms", placeholder: "1" },
              ].map(fld => (
                <div key={fld.key}>
                  <label className="block text-xs font-bold uppercase tracking-wider mb-1" style={{ color: "var(--ink-soft)" }}>{t(fld.labelKey)}</label>
                  <input type="number" className={inputCls} style={inputStyle} value={form[fld.key as keyof typeof form]} onChange={e => f(fld.key)(e.target.value)} placeholder={fld.placeholder} min="0" step={fld.key === "pricePerNight" ? "0.001" : "1"} />
                </div>
              ))}
              <div className="sm:col-span-3 flex gap-3 mt-2">
                <button type="button" onClick={resetForm} className="flex-1 py-2.5 rounded-xl border text-sm font-bold" style={{ borderColor: "rgba(var(--ink-rgb),0.15)", color: "var(--ink-soft)" }}>{t("admin_cancel")}</button>
                <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-xl text-sm font-bold" style={{ background: "linear-gradient(135deg, #C9774E 0%, #A85D38 100%)", color: "#1A140F" }}>
                  {saving ? t("saving") : editRoom ? t("rm_save_changes") : t("rm_add_room")}
                </button>
              </div>
            </form>
          </div>
        )}

        {loading ? (
          <div className="text-center py-16 text-muted-foreground">{t("admin_loading")}</div>
        ) : rooms.length === 0 ? (
          <div className="text-center py-16">
            <p className="font-medium mb-2" style={{ color: "var(--ink-soft)" }}>{t("rm_no_rooms")}</p>
            <p className="text-sm" style={{ color: "var(--ink-soft)" }}>{t("rm_no_rooms_sub")}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {rooms.map(room => (
              <div key={room.id} className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-bold text-sm" style={{ color: "var(--ink)" }}>{lang === "ar" && room.nameAr ? room.nameAr : room.name}</p>
                    <p className="text-xs" style={{ color: "var(--ink-soft)" }}>{room.type} · {room.maxGuests} {t("guests_label")} · {room.bedrooms}BR</p>
                  </div>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: room.roomStatus === "available" ? "#dcfce7" : "#fee2e2", color: room.roomStatus === "available" ? "#166534" : "#991b1b" }}>
                    {room.roomStatus === "available" ? t("rm_status_available") : t("rm_status_unavailable")}
                  </span>
                </div>
                <p className="text-lg font-bold mb-1" style={{ color: "var(--gold)" }}><Price amount={room.pricePerNight} iconHeight={16} /><span className="text-xs font-normal">{t("rm_night_short")}</span></p>
                <p className="text-xs mb-4" style={{ color: "var(--ink-soft)" }}>
                  {t("rm_avail_of").replace("{a}", String(room.availableRooms)).replace("{t}", String(room.totalRooms))}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <button onClick={() => openEdit(room)} className="py-1.5 rounded-lg text-xs font-bold active:scale-95 transition-transform" style={{ background: "rgba(201,119,78,0.10)", color: "#C9774E" }}>
                    <Edit className="w-3 h-3 mx-auto mb-0.5" /> {t("rm_edit")}
                  </button>
                  <button onClick={() => handleToggleStatus(room)} className="py-1.5 rounded-lg text-xs font-bold active:scale-95 transition-transform" style={{ background: "rgba(232,193,112,0.10)", color: "var(--gold)" }}>
                    {room.roomStatus === "available" ? t("rm_disable") : t("rm_enable")}
                  </button>
                  <button onClick={() => handleDelete(room.id)} className="py-1.5 rounded-lg text-xs font-bold active:scale-95 transition-transform" style={{ background: "#fee2e2", color: "#991b1b" }}>
                    <Trash2 className="w-3 h-3 mx-auto mb-0.5" /> {t("rm_delete")}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </OwnerLayout>
  );
}
