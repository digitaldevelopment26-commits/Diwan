import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, Plus, Edit2, Trash2, Lock, Unlock, PenLine } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";

interface Policy {
  id: number;
  slug: string;
  category: string;
  titleEn: string;
  titleAr: string;
  descriptionEn: string;
  descriptionAr: string;
  isMandatory: boolean;
  isHostEditable: boolean;
  sortOrder: number;
}

type Category = "checkin" | "reservation" | "cancellation";

const EMPTY_FORM = {
  slug: "", category: "reservation" as Category,
  titleEn: "", titleAr: "",
  descriptionEn: "", descriptionAr: "",
  isMandatory: false, isHostEditable: true, sortOrder: 0,
};

export default function ManagePolicies() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);

  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [activeCategory, setActiveCategory] = useState<Category>("checkin");

  const CATEGORY_META: Record<Category, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
    checkin:      { label: t("admin_pol_checkin"),      color: "#C9774E", bg: "rgba(201,119,78,0.10)", icon: <Lock className="w-4 h-4" /> },
    reservation:  { label: t("admin_pol_reservation"),  color: "#60a5fa", bg: "rgba(96,165,250,0.10)", icon: <PenLine className="w-4 h-4" /> },
    cancellation: { label: t("admin_pol_cancellation"), color: "#fca5a5", bg: "rgba(248,113,113,0.10)", icon: <Trash2 className="w-4 h-4" /> },
  };

  const load = () => {
    setLoading(true);
    apiFetch<Policy[]>("/admin/policies")
      .then(setPolicies)
      .catch(() => toast({ title: "Failed to load policies", variant: "destructive" }))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, category: activeCategory, sortOrder: policies.filter(p => p.category === activeCategory).length * 10 });
    setShowForm(true);
  };

  const openEdit = (p: Policy) => {
    setEditingId(p.id);
    setForm({
      slug: p.slug, category: p.category as Category,
      titleEn: p.titleEn, titleAr: p.titleAr,
      descriptionEn: p.descriptionEn, descriptionAr: p.descriptionAr,
      isMandatory: p.isMandatory, isHostEditable: p.isHostEditable,
      sortOrder: p.sortOrder,
    });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.slug || !form.titleEn || !form.titleAr || !form.descriptionEn || !form.descriptionAr) {
      toast({ title: "All fields are required", variant: "destructive" }); return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await apiFetch(`/admin/policies/${editingId}`, { method: "PATCH", body: JSON.stringify(form) });
        toast({ title: "Policy updated" });
      } else {
        await apiFetch("/admin/policies", { method: "POST", body: JSON.stringify(form) });
        toast({ title: "Policy created" });
      }
      setShowForm(false);
      load();
    } catch { toast({ title: "Save failed", variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleDelete = async (p: Policy) => {
    if (p.isMandatory) { toast({ title: "Cannot delete a mandatory policy", variant: "destructive" }); return; }
    if (!confirm(`Delete "${p.titleEn}"? This cannot be undone.`)) return;
    try {
      await apiFetch(`/admin/policies/${p.id}`, { method: "DELETE" });
      toast({ title: "Policy deleted" });
      load();
    } catch { toast({ title: "Delete failed", variant: "destructive" }); }
  };

  const toggleField = async (p: Policy, field: "isMandatory" | "isHostEditable") => {
    try {
      await apiFetch(`/admin/policies/${p.id}`, {
        method: "PATCH",
        body: JSON.stringify({ [field]: !p[field] }),
      });
      load();
    } catch { toast({ title: "Update failed", variant: "destructive" }); }
  };

  const categorised = (cat: Category) => policies.filter(p => p.category === cat).sort((a, b) => a.sortOrder - b.sortOrder);
  const categories: Category[] = ["checkin", "reservation", "cancellation"];

  return (
    <div className="min-h-screen pb-16" style={{ background: "var(--page-gradient)" }}>
      {/* Header */}
      <div className="py-8 px-4 sm:px-6 lg:px-8" style={{ background: "linear-gradient(135deg, #2A1D14 0%, #14110D 100%)" }}>
        <div className="max-w-5xl mx-auto">
          <button onClick={() => navigate("/admin/dashboard")} className="flex items-center gap-2 text-sm mb-4" style={{ color: "rgba(245,237,228,0.7)" }}>
            <ArrowLeft className="w-4 h-4" /> {t("admin_back_dash")}
          </button>
          <p className="text-xs font-bold tracking-[0.3em] uppercase mb-1" style={{ color: "#C9774E" }}>{t("admin_super_admin")}</p>
          <h1 className="text-3xl font-bold text-white" >{t("admin_manage_policies")}</h1>
          <p className="mt-1 text-sm" style={{ color: "rgba(245,237,228,0.65)" }}>{t("admin_policies_sub")}</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">

        {/* Category tabs */}
        <div className="flex gap-2 flex-wrap">
          {categories.map(cat => (
            <button key={cat} onClick={() => setActiveCategory(cat)}
              className="px-4 py-2 rounded-xl text-sm font-semibold transition-all"
              style={activeCategory === cat
                ? { background: "#C9774E", color: "#1A140F" }
                : { background: "var(--surface)", color: "var(--ink-soft)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              {CATEGORY_META[cat].label}
            </button>
          ))}
        </div>

        {/* Add policy button */}
        <div className="flex justify-end">
          <button onClick={openAdd}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold"
            style={{ background: "linear-gradient(135deg, var(--gold) 0%, #C9774E 100%)", color: "#1A140F" }}>
            <Plus className="w-4 h-4" /> {t("admin_add_policy")}
          </button>
        </div>

        {/* Inline form */}
        {showForm && (
          <div className="rounded-2xl p-6 space-y-4" style={{ background: "var(--surface)", border: "2px solid #C9774E" }}>
            <h3 className="font-bold text-lg" style={{ color: "var(--ink)" }}>
              {editingId ? t("admin_edit_policy") : t("admin_new_policy")}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1 uppercase tracking-wide" style={{ color: "var(--ink-soft)" }}>{t("admin_pol_slug")}</label>
                <input className="w-full border rounded-lg px-3 py-2 text-sm" style={{ borderColor: "rgba(var(--ink-rgb),0.15)", background: "rgba(var(--ink-rgb),0.05)", color: "var(--ink)" }}
                  placeholder="e.g. res_no_smoking"
                  value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1 uppercase tracking-wide" style={{ color: "var(--ink-soft)" }}>{t("admin_pol_category")}</label>
                <select className="w-full border rounded-lg px-3 py-2 text-sm" style={{ borderColor: "rgba(var(--ink-rgb),0.15)", background: "rgba(var(--ink-rgb),0.05)", color: "var(--ink)" }}
                  value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value as Category }))}>
                  <option value="checkin">{t("admin_pol_checkin")}</option>
                  <option value="reservation">{t("admin_pol_reservation")}</option>
                  <option value="cancellation">{t("admin_pol_cancellation")}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1 uppercase tracking-wide" style={{ color: "var(--ink-soft)" }}>{t("admin_pol_title_en")}</label>
                <input className="w-full border rounded-lg px-3 py-2 text-sm" style={{ borderColor: "rgba(var(--ink-rgb),0.15)", background: "rgba(var(--ink-rgb),0.05)", color: "var(--ink)" }}
                  value={form.titleEn} onChange={e => setForm(f => ({ ...f, titleEn: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1 uppercase tracking-wide" style={{ color: "var(--ink-soft)" }}>{t("admin_pol_title_ar")}</label>
                <input className="w-full border rounded-lg px-3 py-2 text-sm text-right" style={{ borderColor: "rgba(var(--ink-rgb),0.15)", background: "rgba(var(--ink-rgb),0.05)", color: "var(--ink)" }} dir="rtl"
                  value={form.titleAr} onChange={e => setForm(f => ({ ...f, titleAr: e.target.value }))} />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold mb-1 uppercase tracking-wide" style={{ color: "var(--ink-soft)" }}>{t("admin_pol_desc_en")}</label>
                <textarea className="w-full border rounded-lg px-3 py-2 text-sm" rows={2} style={{ borderColor: "rgba(var(--ink-rgb),0.15)", background: "rgba(var(--ink-rgb),0.05)", color: "var(--ink)" }}
                  value={form.descriptionEn} onChange={e => setForm(f => ({ ...f, descriptionEn: e.target.value }))} />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold mb-1 uppercase tracking-wide" style={{ color: "var(--ink-soft)" }}>{t("admin_pol_desc_ar")}</label>
                <textarea className="w-full border rounded-lg px-3 py-2 text-sm text-right" rows={2} dir="rtl" style={{ borderColor: "rgba(var(--ink-rgb),0.15)", background: "rgba(var(--ink-rgb),0.05)", color: "var(--ink)" }}
                  value={form.descriptionAr} onChange={e => setForm(f => ({ ...f, descriptionAr: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1 uppercase tracking-wide" style={{ color: "var(--ink-soft)" }}>{t("admin_pol_sort")}</label>
                <input type="number" className="w-full border rounded-lg px-3 py-2 text-sm" style={{ borderColor: "rgba(var(--ink-rgb),0.15)", background: "rgba(var(--ink-rgb),0.05)", color: "var(--ink)" }}
                  value={form.sortOrder} onChange={e => setForm(f => ({ ...f, sortOrder: Number(e.target.value) }))} />
              </div>
            </div>

            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.isMandatory} onChange={e => setForm(f => ({ ...f, isMandatory: e.target.checked }))} />
                <span className="text-sm font-medium" style={{ color: "var(--ink)" }}>{t("admin_pol_mandatory_chk")}</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.isHostEditable} onChange={e => setForm(f => ({ ...f, isHostEditable: e.target.checked }))} />
                <span className="text-sm font-medium" style={{ color: "var(--ink)" }}>{t("admin_pol_host_editable")}</span>
              </label>
            </div>

            <div className="flex gap-3">
              <button onClick={handleSave} disabled={saving}
                className="px-5 py-2 rounded-xl text-sm font-semibold disabled:opacity-50"
                style={{ background: "linear-gradient(135deg, #C9774E 0%, #A85D38 100%)", color: "#1A140F" }}>
                {saving ? t("admin_saving") : t("admin_pol_save")}
              </button>
              <button onClick={() => setShowForm(false)}
                className="px-5 py-2 rounded-xl text-sm font-semibold"
                style={{ background: "rgba(var(--ink-rgb),0.08)", color: "var(--ink-soft)" }}>
                {t("admin_cancel")}
              </button>
            </div>
          </div>
        )}

        {/* Policies list for active category */}
        {loading ? (
          <div className="text-center py-12 text-muted-foreground">{t("admin_loading")}</div>
        ) : (
          <div className="space-y-3">
            {categorised(activeCategory).length === 0 ? (
              <div className="rounded-2xl p-8 text-center" style={{ background: "var(--surface)", border: "1px dashed rgba(var(--ink-rgb),0.08)" }}>
                <p className="text-muted-foreground">{t("admin_pol_no_policies")}</p>
              </div>
            ) : categorised(activeCategory).map(p => (
              <div key={p.id} className="rounded-2xl p-5" style={{ background: "var(--surface)", border: `1px solid ${p.isMandatory ? "#fde68a" : "rgba(var(--ink-rgb),0.08)"}` }}>
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="font-bold" style={{ color: "var(--ink)" }}>{p.titleEn}</span>
                      <span className="text-xs" style={{ color: "var(--ink-soft)" }}>/ {p.titleAr}</span>
                      {p.isMandatory && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: "#fef3c7", color: "#92400e" }}>
                          <Lock className="w-3 h-3" /> {t("admin_pol_mandatory")}
                        </span>
                      )}
                      {p.isHostEditable && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: "#dcfce7", color: "#166534" }}>
                          <PenLine className="w-3 h-3" /> {t("admin_pol_host_badge")}
                        </span>
                      )}
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: "rgba(var(--ink-rgb),0.08)", color: "var(--ink-soft)" }}>#{p.sortOrder}</span>
                    </div>
                    <p className="text-sm mb-0.5" style={{ color: "var(--ink)" }}>{p.descriptionEn}</p>
                    <p className="text-xs" style={{ color: "var(--ink-soft)" }} dir="rtl">{p.descriptionAr}</p>
                    <p className="text-xs mt-1 font-mono" style={{ color: "#9ca3af" }}>{p.slug}</p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button onClick={() => toggleField(p, "isMandatory")}
                      title={p.isMandatory ? "Make optional" : "Make mandatory"}
                      className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:bg-white/5"
                      style={{ color: p.isMandatory ? "#d97706" : "#9ca3af" }}>
                      {p.isMandatory ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                    </button>
                    <button onClick={() => toggleField(p, "isHostEditable")}
                      title={p.isHostEditable ? "Make read-only" : "Allow host edits"}
                      className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:bg-white/5"
                      style={{ color: p.isHostEditable ? "#16a34a" : "#9ca3af" }}>
                      <PenLine className="w-4 h-4" />
                    </button>
                    <button onClick={() => openEdit(p)} title="Edit"
                      className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:bg-white/5"
                      style={{ color: "#60a5fa" }}>
                      <Edit2 className="w-4 h-4" />
                    </button>
                    {!p.isMandatory && (
                      <button onClick={() => handleDelete(p)} title="Delete"
                        className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:bg-red-500/10"
                        style={{ color: "#dc2626" }}>
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Legend */}
        <div className="rounded-xl p-4 flex flex-wrap gap-4 text-xs" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
          <span className="flex items-center gap-1.5"><Lock className="w-3.5 h-3.5" style={{ color: "#d97706" }} /><b>{t("admin_pol_mandatory")}</b> — {t("admin_pol_legend_mand").split(" — ")[1]}</span>
          <span className="flex items-center gap-1.5"><PenLine className="w-3.5 h-3.5" style={{ color: "#16a34a" }} /><b>{t("admin_pol_host_badge")}</b> — {t("admin_pol_legend_edit").split(" — ")[1]}</span>
          <span className="flex items-center gap-1.5"><Unlock className="w-3.5 h-3.5" style={{ color: "#9ca3af" }} /><b>{t("admin_pol_optional")}</b> — {t("admin_pol_legend_opt").split(" — ")[1]}</span>
        </div>
      </div>
    </div>
  );
}
