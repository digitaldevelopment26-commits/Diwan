import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { Award, Clock, Copy, CreditCard, Gift, ShieldCheck, Sparkles, Star, TrendingUp } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/contexts/LanguageContext";
import Price from "@/components/Price";

type LoyaltyTier = {
  id: number;
  slug: string;
  nameEn: string;
  nameAr: string;
  rewardPercentage: number;
  maxRedemptionPercentage: number;
  requiredCompletedBookings: number;
  requiredYearlySpend: number;
  benefits?: Array<{ en?: string; ar?: string }>;
  color?: string | null;
};

type LoyaltyProfile = {
  completedBookings: number;
  yearlySpend: number;
  lifetimeSpend: number;
  availableCreditAmount: number;
  pendingCreditAmount: number;
  redeemedCreditAmount: number;
  expiredCreditAmount: number;
  referralCode?: string | null;
};

type RewardsResponse = {
  programName: { en: string; ar: string };
  profile: LoyaltyProfile;
  currentTier?: LoyaltyTier | null;
  nextTier?: LoyaltyTier | null;
  tiers: LoyaltyTier[];
  balances: {
    available: number;
    pending: number;
    redeemed: number;
    expired: number;
    currency: string;
  };
};

type RewardTransaction = {
  id: number;
  type: string;
  status: string;
  amount: number;
  description?: string | null;
  createdAt: string;
};

const copy = {
  en: {
    eyebrow: "Diwan Rewards",
    title: "Rewards Wallet",
    subtitle: "Track your tier, booking credit, pending rewards, and member benefits.",
    available: "Available credit",
    pending: "Pending credit",
    redeemed: "Redeemed",
    expired: "Expired",
    currentTier: "Current tier",
    nextTier: "Next tier",
    progress: "Tier progress",
    completedBookings: "Completed bookings",
    yearlySpend: "Yearly spend",
    memberBenefits: "Member benefits",
    referral: "Referral code",
    copyCode: "Copy code",
    earnMore: "Book stays to earn more rewards",
    browse: "Browse stays",
    transactions: "Reward activity",
    noTransactions: "No reward transactions yet. Completed paid bookings will appear here.",
    pendingNote: "Rewards become usable after the stay is completed and the confirmation window closes.",
    walletReady: "Wallet ready",
    creditLine: "Use available credit at checkout when eligible.",
  },
  ar: {
    eyebrow: "مكافآت الديوان",
    title: "محفظة المكافآت",
    subtitle: "تابع مستواك ورصيد حجوزاتك والمكافآت المعلقة ومزايا الأعضاء.",
    available: "الرصيد المتاح",
    pending: "الرصيد المعلق",
    redeemed: "المستخدم",
    expired: "المنتهي",
    currentTier: "المستوى الحالي",
    nextTier: "المستوى التالي",
    progress: "تقدم المستوى",
    completedBookings: "الحجوزات المكتملة",
    yearlySpend: "الإنفاق السنوي",
    memberBenefits: "مزايا العضوية",
    referral: "رمز الدعوة",
    copyCode: "نسخ الرمز",
    earnMore: "احجز إقامات أكثر لكسب مكافآت",
    browse: "تصفح الإقامات",
    transactions: "نشاط المكافآت",
    noTransactions: "لا توجد عمليات مكافآت بعد. ستظهر الحجوزات المدفوعة المكتملة هنا.",
    pendingNote: "تصبح المكافآت قابلة للاستخدام بعد اكتمال الإقامة وانتهاء فترة التأكيد.",
    walletReady: "المحفظة جاهزة",
    creditLine: "استخدم الرصيد المتاح في صفحة الدفع عند توفر الشروط.",
  },
};

export default function CustomerRewards() {
  const [, navigate] = useLocation();
  const { lang } = useLang();
  const c = copy[lang];
  const [data, setData] = useState<RewardsResponse | null>(null);
  const [transactions, setTransactions] = useState<RewardTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      apiFetch<RewardsResponse>("/rewards/profile"),
      apiFetch<RewardTransaction[]>("/rewards/transactions?limit=8").catch(() => []),
    ])
      .then(([profile, tx]) => {
        if (!mounted) return;
        setData(profile);
        setTransactions(tx);
      })
      .finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, []);

  const tierName = (tier?: LoyaltyTier | null) => {
    if (!tier) return lang === "ar" ? "عضو" : "Member";
    return lang === "ar" ? tier.nameAr : tier.nameEn;
  };

  const progress = useMemo(() => {
    if (!data?.nextTier) return 100;
    const byBookings = data.nextTier.requiredCompletedBookings
      ? (data.profile.completedBookings / data.nextTier.requiredCompletedBookings) * 100
      : 0;
    const bySpend = data.nextTier.requiredYearlySpend
      ? (data.profile.yearlySpend / data.nextTier.requiredYearlySpend) * 100
      : 0;
    return Math.min(100, Math.max(byBookings, bySpend));
  }, [data]);

  const programName = data?.programName?.[lang] ?? c.eyebrow;

  return (
    <div className="min-h-screen pb-16" style={{ background: "var(--page-gradient)" }}>
      <section className="px-4 sm:px-6 lg:px-8 py-8" style={{ background: "linear-gradient(135deg, #2A1D14 0%, #14110D 100%)" }}>
        <div className="max-w-6xl mx-auto flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div>
            <p className="text-xs font-bold tracking-[0.3em] uppercase mb-2" style={{ color: "#C9774E" }}>{programName}</p>
            <h1 className="text-3xl sm:text-4xl font-bold text-white">{c.title}</h1>
            <p className="mt-2 max-w-2xl text-sm" style={{ color: "rgba(245,237,228,0.68)" }}>{c.subtitle}</p>
          </div>
          <button
            onClick={() => navigate("/properties")}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold"
            style={{ background: "linear-gradient(135deg, #C9774E, #A85D38)", color: "#1A140F" }}
          >
            <Sparkles className="w-4 h-4" /> {c.browse}
          </button>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <div key={i} className="h-32 rounded-2xl animate-pulse bg-white/10" />)}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <RewardStat label={c.available} amount={data?.balances.available ?? 0} icon={<CreditCard />} color="#166534" />
              <RewardStat label={c.pending} amount={data?.balances.pending ?? 0} icon={<Clock />} color="#854d0e" />
              <RewardStat label={c.redeemed} amount={data?.balances.redeemed ?? 0} icon={<Gift />} color="#1e40af" />
              <RewardStat label={c.expired} amount={data?.balances.expired ?? 0} icon={<ShieldCheck />} color="#6b7280" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-6 mb-6">
              <section className="rounded-2xl p-6" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <div className="flex items-start justify-between gap-4 mb-6">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.25em]" style={{ color: "#C9774E" }}>{c.currentTier}</p>
                    <h2 className="mt-1 text-3xl font-bold" style={{ color: "var(--ink)" }}>{tierName(data?.currentTier)}</h2>
                    <p className="text-sm mt-1" style={{ color: "var(--ink-soft)" }}>{c.creditLine}</p>
                  </div>
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: "rgba(232,193,112,0.12)", color: "var(--gold)" }}>
                    <Award className="w-7 h-7" />
                  </div>
                </div>

                <div className="mb-4">
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span style={{ color: "var(--ink-soft)" }}>{c.progress}</span>
                    <span className="font-bold" style={{ color: "var(--gold)" }}>{Math.round(progress)}%</span>
                  </div>
                  <div className="h-3 rounded-full overflow-hidden" style={{ background: "rgba(var(--ink-rgb),0.08)" }}>
                    <div className="h-full rounded-full" style={{ width: `${progress}%`, background: "linear-gradient(90deg, #C9774E, #E8C170)" }} />
                  </div>
                  <p className="text-xs mt-2" style={{ color: "var(--ink-soft)" }}>
                    {data?.nextTier ? `${c.nextTier}: ${tierName(data.nextTier)}` : c.walletReady}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <MiniMetric label={c.completedBookings} value={data?.profile.completedBookings ?? 0} />
                  <MiniMetric label={c.yearlySpend} value={<Price amount={data?.profile.yearlySpend ?? 0} iconHeight={14} />} />
                </div>
              </section>

              <section className="rounded-2xl p-6" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <h2 className="font-bold text-lg mb-4" style={{ color: "var(--ink)" }}>{c.memberBenefits}</h2>
                <div className="space-y-3">
                  {(data?.currentTier?.benefits?.length ? data.currentTier.benefits : [
                    { en: "Earn booking credit on paid stays", ar: "اكسب رصيداً على الإقامات المدفوعة" },
                    { en: "Redeem eligible credit at checkout", ar: "استخدم الرصيد المؤهل عند الدفع" },
                    { en: "Unlock higher earning rates as you book", ar: "افتح نسب مكافآت أعلى مع الحجوزات" },
                  ]).map((benefit, index) => (
                    <div key={index} className="flex items-center gap-3 text-sm" style={{ color: "var(--ink)" }}>
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400 shrink-0" />
                      <span>{lang === "ar" ? benefit.ar : benefit.en}</span>
                    </div>
                  ))}
                </div>
                {data?.profile.referralCode && (
                  <button
                    onClick={() => navigator.clipboard?.writeText(data.profile.referralCode ?? "")}
                    className="mt-5 w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm"
                    style={{ background: "rgba(201,119,78,0.10)", color: "var(--ink)" }}
                  >
                    <span><span style={{ color: "var(--ink-soft)" }}>{c.referral}: </span><b>{data.profile.referralCode}</b></span>
                    <span className="flex items-center gap-1 font-bold" style={{ color: "#C9774E" }}><Copy className="w-4 h-4" /> {c.copyCode}</span>
                  </button>
                )}
              </section>
            </div>

            <section className="rounded-2xl p-6 mb-6" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <h2 className="font-bold text-lg mb-5" style={{ color: "var(--ink)" }}>{lang === "ar" ? "مسار المستويات" : "Tier path"}</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {(data?.tiers?.length ? data.tiers : []).map((tier) => {
                  const active = data?.currentTier?.id === tier.id;
                  return (
                    <div key={tier.id} className="rounded-2xl p-4" style={{ background: active ? "rgba(201,119,78,0.14)" : "rgba(var(--ink-rgb),0.04)", border: active ? "1px solid rgba(201,119,78,0.45)" : "1px solid rgba(var(--ink-rgb),0.08)" }}>
                      <p className="text-xs font-bold uppercase tracking-[0.2em]" style={{ color: active ? "#C9774E" : "var(--ink-soft)" }}>{active ? (lang === "ar" ? "مستواك" : "Current") : (lang === "ar" ? "مستوى" : "Level")}</p>
                      <h3 className="font-bold mt-1" style={{ color: "var(--ink)" }}>{tierName(tier)}</h3>
                      <p className="text-xs mt-2" style={{ color: "var(--ink-soft)" }}>
                        {tier.requiredCompletedBookings > 0
                          ? `${tier.requiredCompletedBookings} ${lang === "ar" ? "حجوزات مكتملة" : "completed bookings"}`
                          : (lang === "ar" ? "مستوى البداية" : "Starting level")}
                      </p>
                      <p className="text-xs mt-1" style={{ color: "var(--gold)" }}>{tier.rewardPercentage}% {lang === "ar" ? "رصيد مكافآت" : "reward credit"}</p>
                    </div>
                  );
                })}
              </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              <section className="rounded-2xl p-6" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <h2 className="font-bold text-lg mb-4" style={{ color: "var(--ink)" }}>{lang === "ar" ? "كيف تعمل المكافآت؟" : "How rewards work"}</h2>
                <div className="space-y-3">
                  {(lang === "ar"
                    ? ["احجز إقامة مؤهلة من خلال التطبيق.", "بعد اكتمال الإقامة تحصل على نقاط ورصيد مكافآت.", "كلما زادت حجوزاتك ارتفع مستواك.", "يمكن استخدام الرصيد المؤهل للحصول على خصومات.", "الحجوزات الملغاة أو المستردة لا تكسب نقاطاً."]
                    : ["Book an eligible stay through the app.", "After the stay is completed, you earn points and reward credit.", "The more you book, the higher your level becomes.", "Eligible credit can be used for discounts.", "Cancelled or refunded bookings do not earn points."]).map((step, index) => (
                    <div key={step} className="flex gap-3">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0" style={{ background: "rgba(201,119,78,0.14)", color: "#C9774E" }}>{index + 1}</div>
                      <p className="text-sm pt-1" style={{ color: "var(--ink)" }}>{step}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl p-6" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <h2 className="font-bold text-lg mb-4" style={{ color: "var(--ink)" }}>{lang === "ar" ? "قواعد النقاط" : "Points rules"}</h2>
                <div className="space-y-3">
                  {(lang === "ar"
                    ? ["اكسب 10 نقاط مقابل كل 1 ر.ع من الحجوزات المؤهلة.", "تصبح النقاط متاحة بعد اكتمال الإقامة.", "يمكن أن تزيد نسبة المكافآت حسب المستوى.", "الاسترداد أو الإلغاء يعكس النقاط حسب السياسة."]
                    : ["Earn 10 points for every 1 OMR spent on eligible bookings.", "Points become available after the stay is completed.", "Higher tiers can earn a better reward rate.", "Refunds and cancellations reverse points according to policy."]).map((rule) => (
                    <div key={rule} className="flex items-start gap-3 text-sm" style={{ color: "var(--ink)" }}>
                      <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "#C9774E" }} />
                      <span>{rule}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-5 rounded-xl p-4" style={{ background: "rgba(201,119,78,0.10)" }}>
                  <p className="text-xs mb-1" style={{ color: "var(--ink-soft)" }}>{lang === "ar" ? "رصيدك بالنقاط التقريبية" : "Approximate points balance"}</p>
                  <p className="text-2xl font-bold" style={{ color: "var(--ink)" }}>{Math.round((data?.balances.available ?? 0) * 100).toLocaleString(lang === "ar" ? "ar-OM" : "en-OM")} {lang === "ar" ? "نقطة" : "points"}</p>
                </div>
              </section>
            </div>

            <section className="rounded-2xl overflow-hidden mb-6" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <div className="px-6 py-4" style={{ borderBottom: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <h2 className="font-bold text-lg" style={{ color: "var(--ink)" }}>{lang === "ar" ? "مقارنة المزايا" : "Benefits comparison"}</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[680px]">
                  <thead>
                    <tr style={{ color: "var(--ink-soft)" }}>
                      <th className="text-start px-6 py-3">{lang === "ar" ? "الميزة" : "Benefit"}</th>
                      {(data?.tiers ?? []).map((tier) => <th key={tier.id} className="text-center px-4 py-3">{tierName(tier)}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      [lang === "ar" ? "كسب رصيد المكافآت" : "Reward credit earning", "reward"],
                      [lang === "ar" ? "العروض الخاصة بالأعضاء" : "Member-only offers", "offers"],
                      [lang === "ar" ? "حد استخدام أعلى" : "Higher redemption limit", "redeem"],
                      [lang === "ar" ? "دعم أولوية" : "Priority support", "support"],
                    ].map(([label, key]) => (
                      <tr key={key} style={{ borderTop: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                        <td className="px-6 py-3 font-semibold" style={{ color: "var(--ink)" }}>{label}</td>
                        {(data?.tiers ?? []).map((tier, index) => (
                          <td key={tier.id} className="text-center px-4 py-3" style={{ color: "var(--ink)" }}>
                            {key === "reward" ? `${tier.rewardPercentage}%` : index > 0 || key === "offers" ? "✓" : "—"}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <h2 className="font-bold text-lg" style={{ color: "var(--ink)" }}>{c.transactions}</h2>
                <span className="text-xs" style={{ color: "var(--ink-soft)" }}>{c.pendingNote}</span>
              </div>
              {transactions.length === 0 ? (
                <div className="p-8 text-center" style={{ color: "var(--ink-soft)" }}>
                  <TrendingUp className="w-10 h-10 mx-auto mb-3 opacity-40" />
                  {c.noTransactions}
                </div>
              ) : (
                <div className="divide-y" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }}>
                  {transactions.map((tx) => (
                    <div key={tx.id} className="px-6 py-4 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-semibold text-sm" style={{ color: "var(--ink)" }}>{tx.description || tx.type}</p>
                        <p className="text-xs" style={{ color: "var(--ink-soft)" }}>{tx.status} · {new Date(tx.createdAt).toLocaleDateString(lang === "ar" ? "ar-OM" : "en-OM")}</p>
                      </div>
                      <p className="font-bold" style={{ color: tx.amount >= 0 ? "#22c55e" : "#f87171" }}>
                        {tx.amount >= 0 ? "+" : ""}<Price amount={tx.amount} iconHeight={14} />
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

function RewardStat({ label, amount, icon, color }: { label: string; amount: number; icon: React.ReactNode; color: string }) {
  return (
    <div className="rounded-2xl p-5 text-white" style={{ background: color, boxShadow: "0 4px 16px rgba(0,0,0,0.18)" }}>
      <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-3" style={{ background: "rgba(255,255,255,0.15)" }}>
        {icon}
      </div>
      <p className="text-2xl font-bold"><Price amount={amount} iconHeight={16} /></p>
      <p className="text-xs mt-1 opacity-80">{label}</p>
    </div>
  );
}

function MiniMetric({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl p-4" style={{ background: "rgba(var(--ink-rgb),0.04)" }}>
      <p className="text-xs mb-1" style={{ color: "var(--ink-soft)" }}>{label}</p>
      <p className="text-xl font-bold" style={{ color: "var(--ink)" }}>{value}</p>
    </div>
  );
}
