import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Gift, Tag, Users, Trash2 } from "lucide-react";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import { apiFetch } from "@/lib/api";
import OwnerLayout, { OwnerPageHeader } from "@/components/owner/OwnerLayout";
import AdminKpiCard from "@/components/admin/AdminKpiCard";
import Price from "@/components/Price";
import { Button } from "@/components/ui/button";
import { ownerSelectClass, ownerFieldClass } from "@/lib/ownerFormStyles";

type Promotion = {
  id: number;
  title: string;
  titleAr: string | null;
  promotionType: string;
  discountPercent: number | null;
  fixedDiscount: number | null;
  startDate: string;
  endDate: string;
  minNights: number;
  maxRedemptions: number | null;
  redemptionCount: number;
  stackable: boolean;
  fundedBy: string;
  active: boolean;
  propertyId: number;
  propertyName: string;
  createdAt: string;
};

type Overview = {
  properties: Array<{ id: number; name: string }>;
  promotions: Promotion[];
  kpis: { total: number; active: number; ownerFunded: number; totalRedemptions: number };
};

const PROMO_TYPES = ["percentage", "fixed", "weekend", "weekday_fill", "last_minute", "early_bird", "loyalty"] as const;

const PROMO_TYPE_KEY: Record<string, Parameters<typeof tr>[0]> = {
  percentage: "owner_promo_type_percentage",
  fixed: "owner_promo_type_fixed",
  weekend: "owner_promo_type_weekend",
  weekday_fill: "owner_promo_type_weekday_fill",
  last_minute: "owner_promo_type_last_minute",
  early_bird: "owner_promo_type_early_bird",
  loyalty: "owner_promo_type_loyalty",
};

function isLive(p: Promotion): boolean {
  const today = new Date().toISOString().slice(0, 10);
  return p.active && p.startDate <= today && p.endDate >= today;
}

export default function OwnerPromotions() {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [propertyId, setPropertyId] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    propertyId: "",
    title: "",
    promotionType: "percentage",
    discountPercent: "10",
    fixedDiscount: "",
    startDate: "",
    endDate: "",
    minNights: "1",
    maxRedemptions: "",
    stackable: false,
    fundedBy: "owner",
  });

  const load = useCallback(() => {
    setLoading(true);
    const q = propertyId !== "all" ? `?propertyId=${propertyId}` : "";
    apiFetch<Overview>(`/owner/promotions/overview${q}`)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [propertyId]);

  useEffect(() => { load(); }, [load]);

  const impactEstimate = useMemo(() => {
    const pct = Number(form.discountPercent) || 0;
    const fixed = Number(form.fixedDiscount) || 0;
    if (form.promotionType === "fixed" && fixed > 0) return fixed * 3;
    if (pct > 0) return Math.round(45 * (pct / 100) * 100) / 100;
    return 0;
  }, [form.discountPercent, form.fixedDiscount, form.promotionType]);

  const createPromo = async () => {
    if (!form.propertyId || !form.title.trim() || !form.startDate || !form.endDate) return;
    setSaving(true);
    try {
      await apiFetch("/owner/promotions", {
        method: "POST",
        body: JSON.stringify({
          propertyId: Number(form.propertyId),
          title: form.title,
          promotionType: form.promotionType,
          discountPercent: form.discountPercent ? Number(form.discountPercent) : null,
          fixedDiscount: form.fixedDiscount ? Number(form.fixedDiscount) : null,
          startDate: form.startDate,
          endDate: form.endDate,
          minNights: Number(form.minNights) || 1,
          maxRedemptions: form.maxRedemptions ? Number(form.maxRedemptions) : null,
          stackable: form.stackable,
          fundedBy: form.fundedBy,
        }),
      });
      setShowForm(false);
      setForm({ propertyId: "", title: "", promotionType: "percentage", discountPercent: "10", fixedDiscount: "", startDate: "", endDate: "", minNights: "1", maxRedemptions: "", stackable: false, fundedBy: "owner" });
      load();
    } finally {
      setSaving(false);
    }
  };

  const togglePromo = async (p: Promotion) => {
    await apiFetch(`/owner/promotions/${p.id}`, {
      method: "PATCH",
      body: JSON.stringify({ active: !p.active }),
    });
    load();
  };

  const deletePromo = async (id: number) => {
    if (!confirm(t("owner_promo_delete_confirm"))) return;
    await apiFetch(`/owner/promotions/${id}`, { method: "DELETE" });
    load();
  };

  const k = data?.kpis;
  return (
    <OwnerLayout>
      <OwnerPageHeader
        eyebrow={t("owner_portal_pro")}
        title={t("owner_mod_promotions_title")}
        subtitle={t("owner_mod_promotions_desc")}
        actions={
          <Button size="sm" className="rounded-xl" onClick={() => setShowForm(true)}>
            <Plus className="w-3.5 h-3.5 me-1" />{t("owner_mod_promotions_cta")}
          </Button>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)}
          className={ownerSelectClass}>
          <option value="all">{t("owner_filter_all_props")}</option>
          {(data?.properties ?? []).map((p) => (
            <option key={p.id} value={String(p.id)}>{p.name}</option>
          ))}
        </select>

        {k && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <AdminKpiCard label={t("owner_promo_total")} value={k.total} icon={<Gift className="w-4 h-4" />} />
            <AdminKpiCard label={t("owner_promo_active")} value={k.active} icon={<Tag className="w-4 h-4" />} status={k.active > 0 ? "good" : "warning"} />
            <AdminKpiCard label={t("owner_promo_owner_funded")} value={k.ownerFunded} icon={<Users className="w-4 h-4" />} />
            <AdminKpiCard label={t("owner_promo_redemptions")} value={k.totalRedemptions} icon={<Tag className="w-4 h-4" />} />
          </div>
        )}

        <div className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
          {loading ? (
            <p className="p-4 text-sm opacity-60">{t("admin_loading")}</p>
          ) : (data?.promotions.length ?? 0) === 0 ? (
            <p className="p-4 text-sm opacity-60">{t("owner_promo_none")}</p>
          ) : (
            <div className="divide-y" style={{ borderColor: "rgba(var(--ink-rgb),0.06)" }}>
              {data!.promotions.map((p) => (
                <div key={p.id} className="px-4 py-3 flex flex-wrap items-start gap-3 justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold px-2 py-0.5 rounded-lg" style={{ background: "rgba(201,119,78,0.12)", color: "#C9774E" }}>
                        {t(PROMO_TYPE_KEY[p.promotionType] ?? "owner_promo_type_percentage")}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-lg"
                        style={{ background: isLive(p) ? "rgba(34,197,94,0.12)" : "rgba(var(--ink-rgb),0.06)" }}>
                        {isLive(p) ? t("owner_promo_live") : p.active ? t("owner_promo_scheduled") : t("owner_promo_disabled")}
                      </span>
                      <span className="text-xs opacity-60">
                        {p.fundedBy === "platform" ? t("owner_promo_funded_platform") : t("owner_promo_funded_owner")}
                      </span>
                    </div>
                    <p className="text-sm font-medium">{lang === "ar" && p.titleAr ? p.titleAr : p.title}</p>
                    <p className="text-xs opacity-60">
                      {p.propertyName}
                      {p.discountPercent != null && <> · {p.discountPercent}%</>}
                      {p.fixedDiscount != null && <> · <Price amount={p.fixedDiscount} iconHeight={12} /></>}
                      <> · {p.startDate} → {p.endDate}</>
                      {p.minNights > 1 && <> · min {p.minNights}n</>}
                      {p.maxRedemptions != null && <> · {p.redemptionCount}/{p.maxRedemptions}</>}
                      {p.stackable && <> · {t("owner_promo_stackable")}</>}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" className="rounded-xl text-xs" onClick={() => togglePromo(p)}>
                      {p.active ? t("owner_promo_disable") : t("owner_promo_enable")}
                    </Button>
                    <button type="button" onClick={() => deletePromo(p.id)} className="p-2 rounded-xl opacity-60 hover:opacity-100">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.45)" }}>
          <div className="w-full max-w-md rounded-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.12)" }}>
            <h3 className="font-semibold">{t("owner_promo_create")}</h3>
            <select value={form.propertyId} onChange={(e) => setForm((f) => ({ ...f, propertyId: e.target.value }))}
              className={ownerFieldClass}>
              <option value="">{t("owner_filter_all_props")}</option>
              {(data?.properties ?? []).map((p) => (
                <option key={p.id} value={String(p.id)}>{p.name}</option>
              ))}
            </select>
            <input placeholder={t("owner_promo_title")} value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className={ownerFieldClass} />
            <select value={form.promotionType} onChange={(e) => setForm((f) => ({ ...f, promotionType: e.target.value }))}
              className={ownerFieldClass}>
              {PROMO_TYPES.map((pt) => (
                <option key={pt} value={pt}>{t(PROMO_TYPE_KEY[pt])}</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" min={0} max={100} placeholder={t("owner_promo_discount_pct")} value={form.discountPercent}
                onChange={(e) => setForm((f) => ({ ...f, discountPercent: e.target.value }))} className={ownerFieldClass} />
              <input type="number" min={0} step={0.5} placeholder={t("owner_promo_fixed")} value={form.fixedDiscount}
                onChange={(e) => setForm((f) => ({ ...f, fixedDiscount: e.target.value }))} className={ownerFieldClass} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                className={ownerFieldClass} />
              <input type="date" value={form.endDate} onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                className={ownerFieldClass} />
            </div>
            <input type="number" min={1} placeholder={t("owner_promo_min_nights")} value={form.minNights}
              onChange={(e) => setForm((f) => ({ ...f, minNights: e.target.value }))} className={ownerFieldClass} />
            <input type="number" min={1} placeholder={t("owner_promo_max_redemptions")} value={form.maxRedemptions}
              onChange={(e) => setForm((f) => ({ ...f, maxRedemptions: e.target.value }))} className={ownerFieldClass} />
            <select value={form.fundedBy} onChange={(e) => setForm((f) => ({ ...f, fundedBy: e.target.value }))}
              className={ownerFieldClass}>
              <option value="owner">{t("owner_promo_funded_owner")}</option>
              <option value="platform">{t("owner_promo_funded_platform")}</option>
            </select>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={form.stackable} onChange={(e) => setForm((f) => ({ ...f, stackable: e.target.checked }))} />
              {t("owner_promo_stackable")}
            </label>
            {impactEstimate > 0 && (
              <p className="text-xs rounded-xl px-3 py-2" style={{ background: "rgba(234,179,8,0.12)", color: "#854d0e" }}>
                {t("owner_promo_impact_est")}: <Price amount={impactEstimate} iconHeight={12} /> {t("owner_promo_impact_est_sub")}
              </p>
            )}
            <div className="flex gap-2 justify-end">
              <Button variant="outline" className="rounded-xl" onClick={() => setShowForm(false)}>{t("admin_cancel")}</Button>
              <Button className="rounded-xl" disabled={saving || !form.propertyId || !form.title.trim()} onClick={createPromo}>
                {t("owner_mod_promotions_cta")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </OwnerLayout>
  );
}
