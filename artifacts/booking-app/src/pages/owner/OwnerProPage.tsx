import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Gift,
  MessageSquare,
  Percent,
  Settings,
  Star,
  TrendingUp,
  Wrench,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import { apiFetch } from "@/lib/api";
import Price from "@/components/Price";
import OwnerLayout, { OwnerPageHeader } from "@/components/owner/OwnerLayout";

type OwnerStats = {
  properties: { total: number; approved: number; pending: number };
  bookings: { total: number; confirmed: number; pending: number; cancelled: number; revenue: number };
};

type ModuleKey =
  | "calendar"
  | "messages"
  | "pricing"
  | "promotions"
  | "reviews"
  | "earnings"
  | "tasks"
  | "reports"
  | "settings";

const text = {
  en: {
    portal: "Owner Portal Pro",
    subtitle: "Professional tools for availability, revenue, operations, and guest experience.",
    propertyFilter: "All properties",
    range: "Next 30 days",
    quickActions: "Quick actions",
    actionQueue: "Action queue",
    insights: "Business insights",
    openBookings: "Open bookings",
    pendingPayout: "Pending payout",
    occupancy: "Occupancy",
    quality: "Listing quality",
    viewBookings: "View bookings",
    manageProperties: "Manage properties",
    addProperty: "Add property",
    calendar: {
      title: "Calendar",
      desc: "Manage availability, blocked dates, check-ins, check-outs, and pricing by property.",
      primary: "Block dates",
    },
    messages: {
      title: "Messages",
      desc: "Guest conversations, quick replies, booking-linked threads, and unread follow-ups.",
      primary: "Open inbox",
    },
    pricing: {
      title: "Pricing",
      desc: "Base price, weekend rates, seasonal rules, minimum stays, and pricing recommendations.",
      primary: "Update prices",
    },
    promotions: {
      title: "Promotions",
      desc: "Create owner-funded offers, last-minute deals, weekday fill offers, and loyalty deals.",
      primary: "Create offer",
    },
    reviews: {
      title: "Reviews",
      desc: "Track ratings, reply to reviews, and identify improvements that increase conversion.",
      primary: "Reply to reviews",
    },
    earnings: {
      title: "Earnings",
      desc: "Gross revenue, platform commission, deductions, refunds, and owner payout tracking.",
      primary: "View payouts",
    },
    tasks: {
      title: "Tasks",
      desc: "Cleaning, maintenance, check-in, restocking, and listing improvement task board.",
      primary: "Add task",
    },
    reports: {
      title: "Reports",
      desc: "Revenue, occupancy, cancellation, promotion, and property performance reports.",
      primary: "Export report",
    },
    settings: {
      title: "Settings",
      desc: "Owner profile, notifications, payout method, team placeholders, and property defaults.",
      primary: "Edit settings",
    },
  },
  ar: {
    portal: "بوابة المالك الاحترافية",
    subtitle: "أدوات احترافية للتوفر والإيرادات والعمليات وتجربة الضيوف.",
    propertyFilter: "كل العقارات",
    range: "آخر 30 يوماً",
    quickActions: "إجراءات سريعة",
    actionQueue: "قائمة المتابعة",
    insights: "رؤى الأعمال",
    openBookings: "الحجوزات المفتوحة",
    pendingPayout: "دفعة معلقة",
    occupancy: "الإشغال",
    quality: "جودة الإعلان",
    viewBookings: "عرض الحجوزات",
    manageProperties: "إدارة العقارات",
    addProperty: "إضافة عقار",
    calendar: {
      title: "التقويم",
      desc: "إدارة التوفر والأيام المحجوبة والوصول والمغادرة والتسعير حسب العقار.",
      primary: "حجب تواريخ",
    },
    messages: {
      title: "الرسائل",
      desc: "محادثات الضيوف والردود السريعة والمحادثات المرتبطة بالحجوزات.",
      primary: "فتح الرسائل",
    },
    pricing: {
      title: "التسعير",
      desc: "السعر الأساسي وأسعار نهاية الأسبوع والمواسم والحد الأدنى للإقامة.",
      primary: "تحديث الأسعار",
    },
    promotions: {
      title: "العروض",
      desc: "إنشاء عروض ممولة من المالك وعروض اللحظة الأخيرة وأيام الأسبوع والولاء.",
      primary: "إنشاء عرض",
    },
    reviews: {
      title: "التقييمات",
      desc: "متابعة التقييمات والرد عليها ومعرفة التحسينات التي تزيد الحجوزات.",
      primary: "الرد على التقييمات",
    },
    earnings: {
      title: "الأرباح",
      desc: "الإيراد الإجمالي وعمولة المنصة والخصومات والاستردادات ومدفوعات المالك.",
      primary: "عرض المدفوعات",
    },
    tasks: {
      title: "المهام",
      desc: "لوحة مهام للتنظيف والصيانة والوصول والمغادرة وتحسين الإعلانات.",
      primary: "إضافة مهمة",
    },
    reports: {
      title: "التقارير",
      desc: "تقارير الإيرادات والإشغال والإلغاءات والعروض وأداء العقارات.",
      primary: "تصدير تقرير",
    },
    settings: {
      title: "الإعدادات",
      desc: "ملف المالك والتنبيهات وطريقة الدفع والفريق والإعدادات الافتراضية.",
      primary: "تعديل الإعدادات",
    },
  },
};

const moduleIcons: Record<ModuleKey, React.ReactNode> = {
  calendar: <CalendarDays />,
  messages: <MessageSquare />,
  pricing: <Percent />,
  promotions: <Gift />,
  reviews: <Star />,
  earnings: <CreditCard />,
  tasks: <ClipboardCheck />,
  reports: <BarChart3 />,
  settings: <Settings />,
};

const MODULE_TITLE: Record<ModuleKey, Parameters<typeof tr>[0]> = {
  calendar: "owner_mod_calendar_title",
  messages: "owner_mod_messages_title",
  pricing: "owner_mod_pricing_title",
  promotions: "owner_mod_promotions_title",
  reviews: "owner_mod_reviews_title",
  earnings: "owner_mod_earnings_title",
  tasks: "owner_mod_tasks_title",
  reports: "owner_mod_reports_title",
  settings: "owner_mod_settings_title",
};

const MODULE_DESC: Record<ModuleKey, Parameters<typeof tr>[0]> = {
  calendar: "owner_mod_calendar_desc",
  messages: "owner_mod_messages_desc",
  pricing: "owner_mod_pricing_desc",
  promotions: "owner_mod_promotions_desc",
  reviews: "owner_mod_reviews_desc",
  earnings: "owner_mod_earnings_desc",
  tasks: "owner_mod_tasks_desc",
  reports: "owner_mod_reports_desc",
  settings: "owner_mod_settings_desc",
};

const MODULE_PRIMARY: Record<ModuleKey, Parameters<typeof tr>[0]> = {
  calendar: "owner_mod_calendar_cta",
  messages: "owner_mod_messages_cta",
  pricing: "owner_mod_pricing_cta",
  promotions: "owner_mod_promotions_cta",
  reviews: "owner_mod_reviews_cta",
  earnings: "owner_mod_earnings_cta",
  tasks: "owner_mod_tasks_cta",
  reports: "owner_mod_reports_cta",
  settings: "owner_mod_settings_cta",
};

export default function OwnerProPage({ module }: { module: ModuleKey }) {
  const { user } = useAuth();
  const { lang } = useLang();
  const [, navigate] = useLocation();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const ui = text[lang];
  const [stats, setStats] = useState<OwnerStats | null>(null);

  useEffect(() => {
    if (!user) return;
    apiFetch<OwnerStats>(`/admin/owner-stats?ownerId=${user.id}`)
      .then(setStats)
      .catch(() => {});
  }, [user]);

  const rows = useMemo(() => getRows(module, lang), [module, lang]);
  const insightRows = getInsights(module, lang, stats);

  return (
    <OwnerLayout>
      <OwnerPageHeader
        eyebrow={t("owner_portal_pro")}
        title={t(MODULE_TITLE[module])}
        subtitle={t(MODULE_DESC[module])}
        actions={
          <>
            <button type="button" className="px-4 py-2 rounded-xl text-sm font-semibold" style={{ background: "rgba(245,237,228,0.08)", color: "#F5EDE4", border: "1px solid rgba(245,237,228,0.12)" }}>{t("owner_filter_all_props")}</button>
            <button type="button" className="px-4 py-2 rounded-xl text-sm font-semibold" style={{ background: "rgba(245,237,228,0.08)", color: "#F5EDE4", border: "1px solid rgba(245,237,228,0.12)" }}>{t("owner_range_30d")}</button>
            <button type="button" className="px-4 py-2 rounded-xl text-sm font-bold" style={{ background: "linear-gradient(135deg, #C9774E, #A85D38)", color: "#1A140F" }}>{t(MODULE_PRIMARY[module])}</button>
          </>
        }
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Metric label={ui.openBookings} value={stats?.bookings.pending ?? 0} icon={<CalendarDays />} color="#854d0e" />
          <Metric label={ui.pendingPayout} value={<Price amount={Math.max(0, (stats?.bookings.revenue ?? 0) * 0.88)} iconHeight={16} />} icon={<CreditCard />} color="#166534" />
          <Metric label={ui.occupancy} value={`${Math.min(94, 42 + (stats?.bookings.confirmed ?? 0) * 8)}%`} icon={<TrendingUp />} color="#1e40af" />
          <Metric label={ui.quality} value={`${Math.min(98, 62 + (stats?.properties.approved ?? 0) * 7)}%`} icon={<CheckCircle2 />} color="#A85D38" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
          <section className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <h2 className="font-bold text-lg" style={{ color: "var(--ink)" }}>{t(MODULE_TITLE[module])}</h2>
              <span className="text-xs font-semibold px-3 py-1 rounded-full" style={{ background: "rgba(201,119,78,0.12)", color: "#C9774E" }}>Pro</span>
            </div>
            <div className="divide-y" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }}>
              {rows.map((row, index) => (
                <div key={index} className="px-6 py-4 grid grid-cols-1 md:grid-cols-[1fr_auto_auto] gap-3 md:items-center">
                  <div>
                    <p className="font-semibold text-sm" style={{ color: "var(--ink)" }}>{row.title}</p>
                    <p className="text-xs mt-1" style={{ color: "var(--ink-soft)" }}>{row.detail}</p>
                  </div>
                  <span className="text-xs font-bold px-3 py-1 rounded-full w-fit" style={{ background: row.statusBg, color: row.statusColor }}>{row.status}</span>
                  <button className="text-sm font-bold text-start md:text-end" style={{ color: "#C9774E" }}>{row.action}</button>
                </div>
              ))}
            </div>
          </section>

          <aside className="space-y-6">
            <section className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <h2 className="font-bold text-base mb-4" style={{ color: "var(--ink)" }}>{t("owner_action_queue")}</h2>
              <div className="space-y-3">
                {[
                  { label: lang === "ar" ? "حجوزات بانتظار المراجعة" : "Bookings awaiting review", value: stats?.bookings.pending ?? 0 },
                  { label: lang === "ar" ? "عقارات تحتاج اعتماد" : "Listings pending approval", value: stats?.properties.pending ?? 0 },
                  { label: lang === "ar" ? "رسائل غير مقروءة" : "Unread guest messages", value: module === "messages" ? 5 : 2 },
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between gap-3 p-3 rounded-xl" style={{ background: "rgba(var(--ink-rgb),0.04)" }}>
                    <span className="text-sm" style={{ color: "var(--ink)" }}>{item.label}</span>
                    <b style={{ color: "#C9774E" }}>{item.value}</b>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <h2 className="font-bold text-base mb-4" style={{ color: "var(--ink)" }}>{t("owner_quick_actions")}</h2>
              <div className="grid gap-2">
                <QuickAction label={ui.viewBookings} onClick={() => navigate("/owner/bookings")} />
                <QuickAction label={ui.manageProperties} onClick={() => navigate("/owner/properties")} />
                <QuickAction label={ui.addProperty} onClick={() => navigate("/owner/properties/new")} />
              </div>
            </section>

            <section className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <h2 className="font-bold text-base mb-4" style={{ color: "var(--ink)" }}>{t("owner_insights_title")}</h2>
              <div className="space-y-3">
                {insightRows.map((item) => (
                  <div key={item} className="flex gap-3 text-sm" style={{ color: "var(--ink)" }}>
                    <Wrench className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "#C9774E" }} />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </main>
    </OwnerLayout>
  );
}

function Metric({ label, value, icon, color }: { label: string; value: React.ReactNode; icon: React.ReactNode; color: string }) {
  return (
    <div className="rounded-2xl p-5 text-white" style={{ background: color, boxShadow: "0 4px 16px rgba(0,0,0,0.18)" }}>
      <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-3" style={{ background: "rgba(255,255,255,0.15)" }}>{icon}</div>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs mt-1 opacity-80">{label}</p>
    </div>
  );
}

function QuickAction({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full text-start px-4 py-3 rounded-xl text-sm font-semibold" style={{ background: "rgba(201,119,78,0.10)", color: "var(--ink)" }}>
      {label}
    </button>
  );
}

function getRows(module: ModuleKey, lang: "en" | "ar") {
  const en = {
    calendar: [
      ["Weekend availability", "3 high-demand weekends are still open next month.", "Needs update", "Block or price", "#fef9c3", "#854d0e"],
      ["Upcoming check-ins", "2 guests arriving in the next 7 days.", "Active", "View", "#dcfce7", "#166534"],
      ["Maintenance block", "Pool maintenance placeholder for Al Mouj Marina Villa.", "Draft", "Schedule", "#dbeafe", "#1e40af"],
    ],
    messages: [
      ["Late check-in request", "Guest asks for arrival after 10 PM.", "Unread", "Reply", "#fef9c3", "#854d0e"],
      ["Location details", "Quick reply template ready for upcoming booking.", "Ready", "Send", "#dcfce7", "#166534"],
      ["Admin escalation", "One conversation can be escalated to support.", "Optional", "Review", "#dbeafe", "#1e40af"],
    ],
    pricing: [
      ["Weekend rate", "Friday and Saturday prices can be 12% higher.", "Suggested", "Apply", "#fef9c3", "#854d0e"],
      ["Low-demand weekdays", "Add weekday fill discount to improve occupancy.", "Opportunity", "Create", "#dbeafe", "#1e40af"],
      ["Minimum stay", "Set 2-night minimum for peak weekends.", "Policy", "Edit", "#dcfce7", "#166534"],
    ],
    promotions: [
      ["Last-minute deal", "Fill open dates in the next 10 days.", "Recommended", "Create", "#fef9c3", "#854d0e"],
      ["Loyalty member offer", "Reward members can receive owner-approved deal.", "Available", "Configure", "#dcfce7", "#166534"],
      ["Khareef campaign", "Seasonal offer placeholder for Salalah stays.", "Draft", "Review", "#dbeafe", "#1e40af"],
    ],
    reviews: [
      ["Review response", "Replying improves guest trust and conversion.", "2 pending", "Reply", "#fef9c3", "#854d0e"],
      ["Rating trend", "Cleanliness is the strongest category.", "Positive", "View", "#dcfce7", "#166534"],
      ["Improvement", "Guests mention check-in instructions need clarity.", "Action", "Update", "#dbeafe", "#1e40af"],
    ],
    earnings: [
      ["Next payout", "Estimated payout after platform commission.", "Pending", "View", "#fef9c3", "#854d0e"],
      ["Completed payouts", "Track paid booking batches and deductions.", "Ready", "Open", "#dcfce7", "#166534"],
      ["Refund impact", "Refunds and owner-funded discounts appear here.", "Audited", "Inspect", "#dbeafe", "#1e40af"],
    ],
    tasks: [
      ["Cleaning task", "Prepare property before next check-in.", "Due today", "Complete", "#fef9c3", "#854d0e"],
      ["Photo update", "Add 4 more photos to improve listing quality.", "Open", "Start", "#dbeafe", "#1e40af"],
      ["Maintenance note", "AC filter inspection placeholder.", "Scheduled", "Edit", "#dcfce7", "#166534"],
    ],
    reports: [
      ["Revenue report", "Monthly revenue by property and booking status.", "Ready", "View", "#dcfce7", "#166534"],
      ["Occupancy report", "Occupancy and average nightly rate trend.", "Ready", "Open", "#dbeafe", "#1e40af"],
      ["Promotion report", "Measure deal performance and discount cost.", "Draft", "Prepare", "#fef9c3", "#854d0e"],
    ],
    settings: [
      ["Notification preferences", "Booking, message, payout, and review alerts.", "Enabled", "Edit", "#dcfce7", "#166534"],
      ["Payout method", "Bank details placeholder for owner payouts.", "Needs review", "Update", "#fef9c3", "#854d0e"],
      ["Property defaults", "Default policies and check-in instructions.", "Ready", "Manage", "#dbeafe", "#1e40af"],
    ],
  };

  const ar = {
    calendar: [["توفر نهاية الأسبوع", "3 نهايات أسبوع مطلوبة ما زالت مفتوحة.", "يحتاج تحديث", "تسعير", "#fef9c3", "#854d0e"], ["الوصول القادم", "ضيفان يصلان خلال 7 أيام.", "نشط", "عرض", "#dcfce7", "#166534"], ["حجب صيانة", "حجز صيانة تجريبي للعقار.", "مسودة", "جدولة", "#dbeafe", "#1e40af"]],
    messages: [["طلب وصول متأخر", "الضيف يطلب الوصول بعد 10 مساءً.", "غير مقروء", "رد", "#fef9c3", "#854d0e"], ["تفاصيل الموقع", "قالب رد سريع جاهز للحجز القادم.", "جاهز", "إرسال", "#dcfce7", "#166534"], ["تصعيد للمشرف", "يمكن تصعيد محادثة واحدة للدعم.", "اختياري", "مراجعة", "#dbeafe", "#1e40af"]],
    pricing: [["سعر نهاية الأسبوع", "يمكن رفع الجمعة والسبت بنسبة 12%.", "مقترح", "تطبيق", "#fef9c3", "#854d0e"], ["أيام الأسبوع", "أضف خصماً لتحسين الإشغال.", "فرصة", "إنشاء", "#dbeafe", "#1e40af"], ["الحد الأدنى", "حدد ليلتين في أوقات الذروة.", "سياسة", "تعديل", "#dcfce7", "#166534"]],
    promotions: [["عرض اللحظة الأخيرة", "املأ التواريخ المفتوحة خلال 10 أيام.", "موصى به", "إنشاء", "#fef9c3", "#854d0e"], ["عرض أعضاء الولاء", "عرض خاص لأعضاء المكافآت بموافقة المالك.", "متاح", "إعداد", "#dcfce7", "#166534"], ["حملة الخريف", "عرض موسمي تجريبي لإقامات صلالة.", "مسودة", "مراجعة", "#dbeafe", "#1e40af"]],
    reviews: [["رد على تقييم", "الرد يزيد ثقة الضيوف.", "2 بانتظار", "رد", "#fef9c3", "#854d0e"], ["اتجاه التقييم", "النظافة هي أقوى فئة.", "إيجابي", "عرض", "#dcfce7", "#166534"], ["تحسين", "الضيوف يذكرون تعليمات الوصول.", "إجراء", "تحديث", "#dbeafe", "#1e40af"]],
    earnings: [["الدفعة القادمة", "دفعة تقديرية بعد عمولة المنصة.", "معلقة", "عرض", "#fef9c3", "#854d0e"], ["مدفوعات مكتملة", "تابع دفعات الحجوزات والخصومات.", "جاهز", "فتح", "#dcfce7", "#166534"], ["أثر الاسترداد", "تظهر الاستردادات والخصومات هنا.", "مدقق", "فحص", "#dbeafe", "#1e40af"]],
    tasks: [["مهمة تنظيف", "تجهيز العقار قبل الوصول القادم.", "اليوم", "إكمال", "#fef9c3", "#854d0e"], ["تحديث الصور", "أضف 4 صور لتحسين الجودة.", "مفتوح", "بدء", "#dbeafe", "#1e40af"], ["ملاحظة صيانة", "فحص فلتر المكيف.", "مجدول", "تعديل", "#dcfce7", "#166534"]],
    reports: [["تقرير الإيرادات", "الإيراد الشهري حسب العقار.", "جاهز", "عرض", "#dcfce7", "#166534"], ["تقرير الإشغال", "اتجاه الإشغال ومتوسط السعر.", "جاهز", "فتح", "#dbeafe", "#1e40af"], ["تقرير العروض", "قياس أداء العروض والتكلفة.", "مسودة", "تجهيز", "#fef9c3", "#854d0e"]],
    settings: [["تفضيلات التنبيهات", "تنبيهات الحجوزات والرسائل والمدفوعات.", "مفعل", "تعديل", "#dcfce7", "#166534"], ["طريقة الدفع", "بيانات البنك لمدفوعات المالك.", "تحتاج مراجعة", "تحديث", "#fef9c3", "#854d0e"], ["إعدادات العقارات", "السياسات وتعليمات الوصول الافتراضية.", "جاهز", "إدارة", "#dbeafe", "#1e40af"]],
  };

  return (lang === "ar" ? ar[module] : en[module]).map(([title, detail, status, action, statusBg, statusColor]) => ({
    title,
    detail,
    status,
    action,
    statusBg,
    statusColor,
  }));
}

function getInsights(module: ModuleKey, lang: "en" | "ar", stats: OwnerStats | null) {
  if (lang === "ar") {
    return [
      `لديك ${stats?.bookings.pending ?? 0} حجوزات تحتاج متابعة.`,
      "إكمال الصور والسياسات يرفع جودة الإعلان.",
      module === "earnings" ? "راجع الاستردادات قبل الدفعة القادمة." : "تحديث التوفر للأيام القادمة يساعد على زيادة الحجوزات.",
    ];
  }
  return [
    `You have ${stats?.bookings.pending ?? 0} bookings needing attention.`,
    "Complete photos and policies to lift listing quality.",
    module === "earnings" ? "Review refunds before the next payout batch." : "Updating near-term availability can increase bookings.",
  ];
}
