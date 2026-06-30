import { useCallback, useEffect, useState } from "react";
import { Gift, Users, TrendingUp, Star } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import Price from "@/components/Price";
import AdminLayout, { AdminPageHeader } from "@/components/admin/AdminLayout";
import AdminKpiCard from "@/components/admin/AdminKpiCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type Dashboard = {
  overview: { programName: string; members: number; availableCreditAmount: number; pendingCreditAmount: number };
  tiers: Array<{
    id: number; slug: string; nameEn: string; nameAr: string;
    requiredCompletedBookings: number; requiredLifetimeSpend: number;
    rewardPercentage: number; isActive: boolean; sortOrder: number;
  }>;
  transactions: Array<{ id: number; userId: number; type: string; status: string; amount: number; descriptionEn: string | null; createdAt: string }>;
  topProfiles: Array<{ userId: number; userName: string | null; availableCredit: number; lifetimeSpend: number; tierName: string | null; tierSlug: string | null }>;
};

export default function AdminRewards() {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [data, setData] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [adjustUserId, setAdjustUserId] = useState("");
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustReason, setAdjustReason] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    apiFetch<Dashboard>("/admin/loyalty/dashboard")
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const adjust = async () => {
    const userId = Number(adjustUserId);
    const amount = Number(adjustAmount);
    if (!userId || !amount) return;
    setSaving(true);
    try {
      await apiFetch("/admin/loyalty/manual-adjustment", {
        method: "POST",
        body: JSON.stringify({ userId, amount, reason: adjustReason || t("admin_rew_manual_reason") }),
      });
      setAdjustUserId("");
      setAdjustAmount("");
      load();
    } finally {
      setSaving(false);
    }
  };

  const o = data?.overview;

  return (
    <AdminLayout>
      <AdminPageHeader eyebrow={t("admin_portal_pro")} title={t("admin_mod_rewards_title")} subtitle={t("admin_mod_rewards_desc")} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {loading && !data ? (
          <div className="text-center py-16" style={{ color: "var(--ink-soft)" }}>{t("admin_loading")}</div>
        ) : (
          <Tabs defaultValue="overview">
            <TabsList className="mb-6 flex flex-wrap h-auto gap-1" style={{ background: "rgba(var(--ink-rgb),0.04)" }}>
              {(["overview", "tiers", "activity"] as const).map((tab) => (
                <TabsTrigger key={tab} value={tab} className="text-xs">{t(`admin_rew_tab_${tab}` as Parameters<typeof tr>[0])}</TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="overview" className="space-y-6 mt-0">
              {o && (
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                  <AdminKpiCard label={t("admin_rew_members")} value={o.members} icon={<Users className="w-4 h-4" />} />
                  <AdminKpiCard label={t("admin_customer_available_credit")} priceAmount={o.availableCreditAmount} icon={<Gift className="w-4 h-4" />} />
                  <AdminKpiCard label={t("admin_rew_pending_credit")} priceAmount={o.pendingCreditAmount} icon={<TrendingUp className="w-4 h-4" />} />
                </div>
              )}

              <div className="rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <p className="text-sm font-bold mb-3" style={{ color: "var(--ink)" }}>{t("admin_rew_manual_adjust")}</p>
                <div className="flex flex-wrap gap-2 items-end">
                  <Input type="number" placeholder={t("admin_rew_user_id")} value={adjustUserId} onChange={(e) => setAdjustUserId(e.target.value)} className="w-28 rounded-xl" />
                  <Input type="number" step="0.1" placeholder="± OMR" value={adjustAmount} onChange={(e) => setAdjustAmount(e.target.value)} className="w-28 rounded-xl" />
                  <Input placeholder={t("admin_rew_reason")} value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} className="flex-1 min-w-40 rounded-xl" />
                  <Button size="sm" disabled={saving} onClick={adjust}>{t("admin_customer_apply_credit")}</Button>
                </div>
              </div>

              <div className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <p className="px-4 py-3 text-sm font-bold" style={{ color: "var(--ink)", borderBottom: "1px solid rgba(var(--ink-rgb),0.08)" }}>{t("admin_rew_top_members")}</p>
                {(data?.topProfiles ?? []).map((p, i) => (
                  <div key={p.userId} className="flex justify-between px-4 py-3 text-sm" style={{ borderBottom: i < (data?.topProfiles.length ?? 0) - 1 ? "1px solid rgba(var(--ink-rgb),0.06)" : "none" }}>
                    <div>
                      <p className="font-semibold" style={{ color: "var(--ink)" }}>{p.userName ?? `#${p.userId}`}</p>
                      <p className="text-xs" style={{ color: "var(--ink-soft)" }}>{p.tierName ?? t("admin_customer_no_tier")}</p>
                    </div>
                    <div className="text-end">
                      <p className="font-bold" style={{ color: "#C9774E" }}>{p.availableCredit.toFixed(2)} OMR</p>
                      <p className="text-xs"><Price amount={p.lifetimeSpend} /></p>
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="tiers" className="mt-0">
              <div className="grid md:grid-cols-2 gap-4">
                {(data?.tiers ?? []).map((tier) => (
                  <div key={tier.id} className="rounded-2xl p-4" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                    <div className="flex items-center gap-2 mb-2">
                      <Star className="w-4 h-4" style={{ color: "#C9774E" }} />
                      <p className="font-bold" style={{ color: "var(--ink)" }}>{lang === "ar" ? tier.nameAr : tier.nameEn}</p>
                      {!tier.isActive && <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: "#fee2e2", color: "#991b1b" }}>{t("admin_inactive")}</span>}
                    </div>
                    <p className="text-xs" style={{ color: "var(--ink-soft)" }}>
                      {tier.requiredCompletedBookings} {t("admin_bookings_count")} · <Price amount={tier.requiredLifetimeSpend} /> · {tier.rewardPercentage}% {t("admin_rew_reward_pct")}
                    </p>
                  </div>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="activity" className="mt-0">
              <div className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                {(data?.transactions ?? []).map((tx, i) => (
                  <div key={tx.id} className="flex justify-between px-4 py-3 text-sm" style={{ borderBottom: i < (data?.transactions.length ?? 0) - 1 ? "1px solid rgba(var(--ink-rgb),0.06)" : "none" }}>
                    <div>
                      <p className="font-medium" style={{ color: "var(--ink)" }}>{tx.type} · #{tx.userId}</p>
                      <p className="text-xs" style={{ color: "var(--ink-soft)" }}>{tx.descriptionEn}</p>
                    </div>
                    <span className="font-bold" style={{ color: tx.amount >= 0 ? "#166534" : "#991b1b" }}>{tx.amount >= 0 ? "+" : ""}{tx.amount.toFixed(2)}</span>
                  </div>
                ))}
                {(data?.transactions.length ?? 0) === 0 && <div className="text-center py-12 text-sm" style={{ color: "var(--ink-soft)" }}>{t("admin_rew_no_txns")}</div>}
              </div>
            </TabsContent>
          </Tabs>
        )}
      </div>
    </AdminLayout>
  );
}
