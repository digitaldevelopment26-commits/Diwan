import { useEffect, useState } from "react";
import { useRoute, useLocation } from "wouter";
import { ArrowLeft, Lock, ToggleLeft, ToggleRight, PenLine, Clock, ShieldCheck, AlertTriangle, Save } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import OwnerLayout, { OwnerPageHeader } from "@/components/owner/OwnerLayout";

interface EffectivePolicy {
  id: number;
  slug: string;
  category: string;
  titleEn: string;
  titleAr: string;
  isMandatory: boolean;
  isHostEditable: boolean;
  sortOrder: number;
  effectiveDescriptionEn: string;
  effectiveDescriptionAr: string;
  platformDescriptionEn: string;
  platformDescriptionAr: string;
  isEnabled: boolean;
  hasCustomOverride: boolean;
}

type Category = "checkin" | "reservation" | "cancellation";

const CATEGORY_META: Record<Category, { label: string; labelAr: string; color: string; bg: string; icon: React.ReactNode }> = {
  checkin:      { label: "Check-in / Check-out", labelAr: "تسجيل الوصول والمغادرة", color: "#C9774E", bg: "rgba(201,119,78,0.10)", icon: <Clock className="w-4 h-4" /> },
  reservation:  { label: "Reservation Conditions", labelAr: "شروط الحجز",            color: "#60a5fa", bg: "rgba(96,165,250,0.10)", icon: <ShieldCheck className="w-4 h-4" /> },
  cancellation: { label: "Cancellation Policy",    labelAr: "سياسة الإلغاء",         color: "#fca5a5", bg: "rgba(248,113,113,0.10)", icon: <AlertTriangle className="w-4 h-4" /> },
};

interface Override {
  policyId: number;
  customDescriptionEn: string | null;
  customDescriptionAr: string | null;
  isEnabled: boolean;
}

export default function PropertyPolicies() {
  const [, params] = useRoute("/owner/properties/:id/policies");
  const [, navigate] = useLocation();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const isAr = lang === "ar";
  const { toast } = useToast();
  const propertyId = Number(params?.id);

  const [policies, setPolicies] = useState<EffectivePolicy[]>([]);
  const [overrides, setOverrides] = useState<Map<number, Override>>(new Map());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [expandedEdits, setExpandedEdits] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!propertyId) return;
    apiFetch<EffectivePolicy[]>(`/properties/${propertyId}/policies`)
      .then(data => {
        setPolicies(data);
        const map = new Map<number, Override>();
        data.forEach(p => {
          map.set(p.id, {
            policyId: p.id,
            customDescriptionEn: p.hasCustomOverride ? p.effectiveDescriptionEn : null,
            customDescriptionAr: p.hasCustomOverride ? p.effectiveDescriptionAr : null,
            isEnabled: p.isEnabled,
          });
        });
        setOverrides(map);
      })
      .catch(() => toast({ title: t("owner_policies_load_failed"), variant: "destructive" }))
      .finally(() => setLoading(false));
  }, [propertyId]);

  const getOverride = (id: number): Override => overrides.get(id) ?? {
    policyId: id, customDescriptionEn: null, customDescriptionAr: null, isEnabled: true,
  };

  const setOverride = (id: number, patch: Partial<Override>) => {
    setOverrides(prev => {
      const next = new Map(prev);
      next.set(id, { ...getOverride(id), ...patch });
      return next;
    });
  };

  const toggleEnabled = (p: EffectivePolicy) => {
    if (p.isMandatory) return;
    setOverride(p.id, { isEnabled: !getOverride(p.id).isEnabled });
  };

  const toggleEditExpand = (id: number) => {
    setExpandedEdits(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = Array.from(overrides.values());
      await apiFetch(`/properties/${propertyId}/policies`, {
        method: "PATCH",
        body: JSON.stringify({ overrides: payload }),
      });
      toast({ title: t("owner_policies_saved") });
    } catch { toast({ title: t("owner_save_failed"), variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const categorised = (cat: Category) =>
    policies.filter(p => p.category === cat).sort((a, b) => a.sortOrder - b.sortOrder);

  const categories: Category[] = ["checkin", "reservation", "cancellation"];

  return (
    <OwnerLayout>
      <OwnerPageHeader
        eyebrow={t("owner_portal_pro")}
        title={t("policies_title")}
        subtitle={t("owner_policies_sub")}
        actions={
          <button type="button" onClick={() => navigate("/owner/properties")} className="flex items-center gap-2 text-sm font-semibold px-3 py-2 rounded-xl" style={{ color: "#F5EDE4", border: "1px solid rgba(245,237,228,0.12)" }}>
            <ArrowLeft className="w-4 h-4" /> {t("owner_back_properties")}
          </button>
        }
      />

      {loading ? (
        <div className="text-center py-16 text-muted-foreground">{t("admin_loading")}</div>
      ) : (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6" dir={isAr ? "rtl" : "ltr"}>

          {/* Legend */}
          <div className="rounded-xl p-4 flex flex-wrap gap-4 text-xs" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <span className="flex items-center gap-1.5"><Lock className="w-3.5 h-3.5" style={{ color: "#d97706" }} />
              {isAr ? "مُلزم بالمنصة — لا يمكن تعطيله" : "Platform-enforced — cannot be disabled"}</span>
            <span className="flex items-center gap-1.5"><PenLine className="w-3.5 h-3.5" style={{ color: "#16a34a" }} />
              {isAr ? "قابل للتخصيص — يمكنك تعديل النص" : "Customisable — you may edit the wording"}</span>
            <span className="flex items-center gap-1.5"><ToggleRight className="w-3.5 h-3.5" style={{ color: "#9ca3af" }} />
              {isAr ? "اختياري — يمكنك تفعيله أو تعطيله" : "Optional — you may enable or disable"}</span>
          </div>

          {categories.map(cat => {
            const items = categorised(cat);
            if (!items.length) return null;
            const meta = CATEGORY_META[cat];
            return (
              <div key={cat} className="rounded-2xl overflow-hidden" style={{ border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                {/* Category header */}
                <div className="flex items-center gap-2 px-5 py-3" style={{ background: meta.bg, borderBottom: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                  <span style={{ color: meta.color }}>{meta.icon}</span>
                  <span className="font-bold text-sm" style={{ color: meta.color }}>
                    {isAr ? meta.labelAr : meta.label}
                  </span>
                </div>

                <div className="divide-y" style={{ background: "var(--surface)", borderColor: "rgba(var(--ink-rgb),0.08)" }}>
                  {items.map(p => {
                    const ov = getOverride(p.id);
                    const isExpanded = expandedEdits.has(p.id);
                    const effectiveEn = ov.customDescriptionEn ?? p.platformDescriptionEn;
                    const effectiveAr = ov.customDescriptionAr ?? p.platformDescriptionAr;

                    return (
                      <div key={p.id} className="p-4" style={{ opacity: (!p.isMandatory && !ov.isEnabled) ? 0.5 : 1 }}>
                        <div className="flex items-start gap-3">
                          <div className="flex-1 min-w-0">
                            {/* Title + badges */}
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <span className="font-semibold text-sm" style={{ color: "var(--ink)" }}>
                                {isAr ? p.titleAr : p.titleEn}
                              </span>
                              {p.isMandatory && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: "#fef3c7", color: "#92400e" }}>
                                  <Lock className="w-3 h-3" /> {isAr ? "إلزامي" : "Mandatory"}
                                </span>
                              )}
                              {p.isHostEditable && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: "#dcfce7", color: "#166534" }}>
                                  <PenLine className="w-3 h-3" /> {isAr ? "قابل للتخصيص" : "Editable"}
                                </span>
                              )}
                            </div>
                            {/* Current effective description */}
                            <p className="text-sm" style={{ color: "var(--ink-soft)" }}>
                              {isAr ? effectiveAr : effectiveEn}
                            </p>
                            {ov.customDescriptionEn && (
                              <p className="text-xs mt-0.5" style={{ color: "var(--gold)" }}>
                                {isAr ? "✦ نص مخصص" : "✦ Custom wording"}
                              </p>
                            )}
                          </div>

                          {/* Action buttons */}
                          <div className="flex items-center gap-1 shrink-0">
                            {/* Edit wording (only if host-editable) */}
                            {p.isHostEditable && (
                              <button onClick={() => toggleEditExpand(p.id)}
                                className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:bg-white/5"
                                style={{ color: isExpanded ? "#16a34a" : "#9ca3af" }}
                                title={isAr ? "تخصيص النص" : "Customise wording"}>
                                <PenLine className="w-4 h-4" />
                              </button>
                            )}
                            {/* Toggle enabled (only if non-mandatory) */}
                            {!p.isMandatory ? (
                              <button onClick={() => toggleEnabled(p)}
                                className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
                                style={{ color: ov.isEnabled ? "#C9774E" : "#9ca3af" }}
                                title={ov.isEnabled ? (isAr ? "تعطيل" : "Disable") : (isAr ? "تفعيل" : "Enable")}>
                                {ov.isEnabled
                                  ? <ToggleRight className="w-5 h-5" />
                                  : <ToggleLeft className="w-5 h-5" />}
                              </button>
                            ) : (
                              <span className="w-8 h-8 flex items-center justify-center" style={{ color: "#d97706" }}>
                                <Lock className="w-4 h-4" />
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Inline edit area */}
                        {isExpanded && p.isHostEditable && (
                          <div className="mt-3 space-y-3 pt-3" style={{ borderTop: "1px dashed rgba(var(--ink-rgb),0.15)" }}>
                            <div>
                              <label className="block text-xs font-bold mb-1 uppercase tracking-wide" style={{ color: "var(--ink-soft)" }}>
                                {isAr ? "النص (إنجليزي)" : "Wording (English)"}
                              </label>
                              <textarea className="w-full border rounded-lg px-3 py-2 text-sm" rows={2} style={{ borderColor: "rgba(var(--ink-rgb),0.15)", background: "rgba(var(--ink-rgb),0.05)", color: "var(--ink)" }}
                                value={ov.customDescriptionEn ?? effectiveEn}
                                onChange={e => setOverride(p.id, { customDescriptionEn: e.target.value })} />
                              <button className="text-xs mt-1" style={{ color: "#9ca3af" }}
                                onClick={() => setOverride(p.id, { customDescriptionEn: null })}>
                                {isAr ? "إعادة الافتراضي" : "Reset to default"}
                              </button>
                            </div>
                            <div>
                              <label className="block text-xs font-bold mb-1 uppercase tracking-wide" style={{ color: "var(--ink-soft)" }}>
                                {isAr ? "النص (عربي)" : "Wording (Arabic)"}
                              </label>
                              <textarea className="w-full border rounded-lg px-3 py-2 text-sm" rows={2} dir="rtl" style={{ borderColor: "rgba(var(--ink-rgb),0.15)", background: "rgba(var(--ink-rgb),0.05)", color: "var(--ink)" }}
                                value={ov.customDescriptionAr ?? effectiveAr}
                                onChange={e => setOverride(p.id, { customDescriptionAr: e.target.value })} />
                              <button className="text-xs mt-1" style={{ color: "#9ca3af" }}
                                onClick={() => setOverride(p.id, { customDescriptionAr: null })}>
                                {isAr ? "إعادة الافتراضي" : "Reset to default"}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Save button */}
          <div className="flex justify-end pb-4">
            <button onClick={handleSave} disabled={saving}
              className="flex items-center gap-2 px-6 py-3 rounded-xl font-semibold disabled:opacity-50 transition-all"
              style={{ background: "linear-gradient(135deg, #C9774E 0%, #A85D38 100%)", color: "#1A140F" }}>
              <Save className="w-4 h-4" />
              {saving ? (isAr ? "جارٍ الحفظ…" : "Saving…") : (isAr ? "حفظ التغييرات" : "Save Changes")}
            </button>
          </div>
        </div>
      )}
    </OwnerLayout>
  );
}
