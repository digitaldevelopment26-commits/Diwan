import { useCallback, useEffect, useState } from "react";
import { Plus, Percent, TrendingUp, Trash2, Lightbulb } from "lucide-react";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import { apiFetch } from "@/lib/api";
import OwnerLayout, { OwnerPageHeader } from "@/components/owner/OwnerLayout";
import AdminKpiCard from "@/components/admin/AdminKpiCard";
import Price from "@/components/Price";
import { Button } from "@/components/ui/button";
import { ownerSelectClass, ownerFieldClass } from "@/lib/ownerFormStyles";

type Property = { id: number; name: string; pricePerNight: number; status: string; city: string | null };
type Rule = {
  id: number;
  propertyId: number;
  ruleType: string;
  label: string | null;
  pricePerNight: number | null;
  discountPercent: number | null;
  minNights: number;
  startDate: string | null;
  endDate: string | null;
  daysOfWeek: string | null;
  active: boolean;
};

type Overview = {
  properties: Property[];
  rules: Rule[];
  kpis: {
    propertyCount: number;
    activeRules: number;
    avgBasePrice: number;
    missingWeekendRules: number;
    benchmarkPlaceholder: number;
  };
  insights: Array<{ key: string; href?: string }>;
};

const RULE_TYPES = ["weekend", "seasonal", "holiday", "long_stay", "last_minute", "early_bird"] as const;

const RULE_TYPE_KEY: Record<string, Parameters<typeof tr>[0]> = {
  weekend: "owner_price_rule_weekend",
  seasonal: "owner_price_rule_seasonal",
  holiday: "owner_price_rule_holiday",
  long_stay: "owner_price_rule_long_stay",
  last_minute: "owner_price_rule_last_minute",
  early_bird: "owner_price_rule_early_bird",
};

export default function OwnerPricing() {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [propertyId, setPropertyId] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [baseEdits, setBaseEdits] = useState<Record<number, string>>({});
  const [form, setForm] = useState({
    propertyId: "",
    ruleType: "weekend",
    label: "",
    pricePerNight: "",
    discountPercent: "",
    minNights: "1",
    startDate: "",
    endDate: "",
    daysOfWeek: "",
  });

  const load = useCallback(() => {
    setLoading(true);
    const q = propertyId !== "all" ? `?propertyId=${propertyId}` : "";
    apiFetch<Overview>(`/owner/pricing/overview${q}`)
      .then((d) => {
        setData(d);
        const edits: Record<number, string> = {};
        d.properties.forEach((p) => { edits[p.id] = String(p.pricePerNight); });
        setBaseEdits(edits);
      })
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [propertyId]);

  useEffect(() => { load(); }, [load]);

  const saveBasePrice = async (id: number) => {
    const val = Number(baseEdits[id]);
    if (!val || val <= 0) return;
    setSaving(true);
    try {
      await apiFetch(`/owner/pricing/properties/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ pricePerNight: val }),
      });
      load();
    } finally {
      setSaving(false);
    }
  };

  const createRule = async () => {
    if (!form.propertyId) return;
    setSaving(true);
    try {
      await apiFetch("/owner/pricing/rules", {
        method: "POST",
        body: JSON.stringify({
          propertyId: Number(form.propertyId),
          ruleType: form.ruleType,
          label: form.label || null,
          pricePerNight: form.pricePerNight ? Number(form.pricePerNight) : null,
          discountPercent: form.discountPercent ? Number(form.discountPercent) : null,
          minNights: Number(form.minNights) || 1,
          startDate: form.startDate || null,
          endDate: form.endDate || null,
          daysOfWeek: form.daysOfWeek || null,
        }),
      });
      setShowForm(false);
      setForm({ propertyId: "", ruleType: "weekend", label: "", pricePerNight: "", discountPercent: "", minNights: "1", startDate: "", endDate: "", daysOfWeek: "" });
      load();
    } finally {
      setSaving(false);
    }
  };

  const toggleRule = async (rule: Rule) => {
    await apiFetch(`/owner/pricing/rules/${rule.id}`, {
      method: "PATCH",
      body: JSON.stringify({ active: !rule.active }),
    });
    load();
  };

  const deleteRule = async (id: number) => {
    if (!confirm(t("owner_price_delete_confirm"))) return;
    await apiFetch(`/owner/pricing/rules/${id}`, { method: "DELETE" });
    load();
  };

  const k = data?.kpis;
  const filteredRules = data?.rules ?? [];
  const revenueImpact = k ? Math.round(k.avgBasePrice * 0.06 * 100) / 100 : 0;

  return (
    <OwnerLayout>
      <OwnerPageHeader
        eyebrow={t("owner_portal_pro")}
        title={t("owner_mod_pricing_title")}
        subtitle={t("owner_mod_pricing_desc")}
        actions={
          <Button size="sm" className="rounded-xl" onClick={() => setShowForm(true)}>
            <Plus className="w-3.5 h-3.5 me-1" />{t("owner_price_add_rule")}
          </Button>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="flex flex-wrap gap-2">
          <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)}
            className={ownerSelectClass}>
            <option value="all">{t("owner_filter_all_props")}</option>
            {(data?.properties ?? []).map((p) => (
              <option key={p.id} value={String(p.id)}>{p.name}</option>
            ))}
          </select>
        </div>

        {k && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <AdminKpiCard label={t("owner_price_avg_base")} priceAmount={k.avgBasePrice} icon={<Percent className="w-4 h-4" />} />
            <AdminKpiCard label={t("owner_price_active_rules")} value={k.activeRules} icon={<TrendingUp className="w-4 h-4" />} status={k.activeRules > 0 ? "good" : "warning"} />
            <AdminKpiCard label={t("owner_price_benchmark")} priceAmount={k.benchmarkPlaceholder} subtitle={t("owner_price_benchmark_sub")} icon={<TrendingUp className="w-4 h-4" />} />
            <AdminKpiCard label={t("owner_price_revenue_impact")} priceAmount={revenueImpact} subtitle={t("owner_price_revenue_impact_sub")} icon={<Lightbulb className="w-4 h-4" />} status="good" />
          </div>
        )}

        {(data?.insights?.length ?? 0) > 0 && (
          <div className="rounded-2xl p-4 space-y-2" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <p className="text-xs font-bold uppercase tracking-wider opacity-60">{t("owner_price_insights")}</p>
            {data!.insights.map((ins) => (
              <p key={ins.key} className="text-sm flex items-center gap-2">
                <Lightbulb className="w-3.5 h-3.5 shrink-0" style={{ color: "#C9774E" }} />
                {t(ins.key as Parameters<typeof tr>[0])}
              </p>
            ))}
          </div>
        )}

        <div className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
          <div className="px-4 py-3 border-b" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }}>
            <h3 className="font-semibold text-sm">{t("owner_price_base")}</h3>
          </div>
          {loading ? (
            <p className="p-4 text-sm opacity-60">{t("admin_loading")}</p>
          ) : (data?.properties.length ?? 0) === 0 ? (
            <p className="p-4 text-sm opacity-60">{t("owner_no_properties")}</p>
          ) : (
            <div className="divide-y" style={{ borderColor: "rgba(var(--ink-rgb),0.06)" }}>
              {data!.properties.map((p) => (
                <div key={p.id} className="px-4 py-3 flex flex-wrap items-center gap-3 justify-between">
                  <div>
                    <p className="font-medium text-sm">{p.name}</p>
                    {p.city && <p className="text-xs opacity-60">{p.city}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      step={0.5}
                      value={baseEdits[p.id] ?? ""}
                      onChange={(e) => setBaseEdits((prev) => ({ ...prev, [p.id]: e.target.value }))}
                      className={`${ownerFieldClass} w-28 py-1.5`}
                    />
                    <Button size="sm" variant="outline" className="rounded-xl text-xs" disabled={saving} onClick={() => saveBasePrice(p.id)}>
                      {t("owner_price_save_base")}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
          <div className="px-4 py-3 border-b flex items-center justify-between" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }}>
            <h3 className="font-semibold text-sm">{t("owner_price_rules")}</h3>
            {k && k.missingWeekendRules > 0 && (
              <span className="text-xs px-2 py-1 rounded-lg" style={{ background: "rgba(234,179,8,0.15)", color: "#854d0e" }}>
                {t("owner_price_missing_weekend").replace("{n}", String(k.missingWeekendRules))}
              </span>
            )}
          </div>
          {filteredRules.length === 0 ? (
            <p className="p-4 text-sm opacity-60">{t("owner_price_no_rules")}</p>
          ) : (
            <div className="divide-y" style={{ borderColor: "rgba(var(--ink-rgb),0.06)" }}>
              {filteredRules.map((rule) => {
                const prop = data?.properties.find((p) => p.id === rule.propertyId);
                return (
                  <div key={rule.id} className="px-4 py-3 flex flex-wrap items-start gap-3 justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold px-2 py-0.5 rounded-lg" style={{ background: "rgba(201,119,78,0.12)", color: "#C9774E" }}>
                          {t(RULE_TYPE_KEY[rule.ruleType] ?? "owner_price_rule_weekend")}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded-lg ${rule.active ? "" : "opacity-50"}`}
                          style={{ background: rule.active ? "rgba(34,197,94,0.12)" : "rgba(var(--ink-rgb),0.06)" }}>
                          {rule.active ? t("owner_price_active") : t("owner_price_inactive")}
                        </span>
                      </div>
                      <p className="text-sm font-medium">{rule.label || prop?.name}</p>
                      <p className="text-xs opacity-60">
                        {prop?.name}
                        {rule.pricePerNight != null && <> · <Price amount={rule.pricePerNight} iconHeight={12} />/night</>}
                        {rule.discountPercent != null && <> · {rule.discountPercent}% off</>}
                        {rule.minNights > 1 && <> · min {rule.minNights} nights</>}
                        {rule.startDate && <> · {rule.startDate}{rule.endDate ? ` → ${rule.endDate}` : ""}</>}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="outline" className="rounded-xl text-xs" onClick={() => toggleRule(rule)}>
                        {rule.active ? t("owner_price_inactive") : t("owner_price_active")}
                      </Button>
                      <button type="button" onClick={() => deleteRule(rule.id)} className="p-2 rounded-xl opacity-60 hover:opacity-100">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.45)" }}>
          <div className="w-full max-w-md rounded-2xl p-5 space-y-4" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.12)" }}>
            <h3 className="font-semibold">{t("owner_price_add_rule")}</h3>
            <select value={form.propertyId} onChange={(e) => setForm((f) => ({ ...f, propertyId: e.target.value }))}
              className={ownerFieldClass}>
              <option value="">{t("owner_filter_all_props")}</option>
              {(data?.properties ?? []).map((p) => (
                <option key={p.id} value={String(p.id)}>{p.name}</option>
              ))}
            </select>
            <select value={form.ruleType} onChange={(e) => setForm((f) => ({ ...f, ruleType: e.target.value }))}
              className={ownerFieldClass}>
              {RULE_TYPES.map((rt) => (
                <option key={rt} value={rt}>{t(RULE_TYPE_KEY[rt])}</option>
              ))}
            </select>
            <input placeholder={t("owner_price_label")} value={form.label} onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
              className={ownerFieldClass} />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" min={0} step={0.5} placeholder={t("owner_price_night_omr")} value={form.pricePerNight}
                onChange={(e) => setForm((f) => ({ ...f, pricePerNight: e.target.value }))} className={ownerFieldClass} />
              <input type="number" min={0} max={100} placeholder={t("owner_price_discount_pct")} value={form.discountPercent}
                onChange={(e) => setForm((f) => ({ ...f, discountPercent: e.target.value }))} className={ownerFieldClass} />
            </div>
            <input type="number" min={1} placeholder={t("owner_price_min_nights")} value={form.minNights}
              onChange={(e) => setForm((f) => ({ ...f, minNights: e.target.value }))} className={ownerFieldClass} />
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                className={ownerFieldClass} />
              <input type="date" value={form.endDate} onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                className={ownerFieldClass} />
            </div>
            <input placeholder={t("owner_price_days_of_week")} value={form.daysOfWeek}
              onChange={(e) => setForm((f) => ({ ...f, daysOfWeek: e.target.value }))} className={ownerFieldClass} />
            <div className="flex gap-2 justify-end">
              <Button variant="outline" className="rounded-xl" onClick={() => setShowForm(false)}>{t("admin_cancel")}</Button>
              <Button className="rounded-xl" disabled={saving || !form.propertyId} onClick={createRule}>{t("owner_price_add_rule")}</Button>
            </div>
          </div>
        </div>
      )}
    </OwnerLayout>
  );
}
