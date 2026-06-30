import { useLocation } from "wouter";
import {
  BarChart3,
  CreditCard,
  Gift,
  Headphones,
  Map,
  ScrollText,
  Star,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import AdminLayout, { AdminPageHeader } from "@/components/admin/AdminLayout";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";

export type AdminModuleKey =
  | "finance"
  | "reviews"
  | "rewards"
  | "support"
  | "map"
  | "audit";

const MODULE_ICONS: Record<AdminModuleKey, React.ReactNode> = {
  finance: <CreditCard className="w-6 h-6" />,
  reviews: <Star className="w-6 h-6" />,
  rewards: <Gift className="w-6 h-6" />,
  support: <Headphones className="w-6 h-6" />,
  map: <Map className="w-6 h-6" />,
  audit: <ScrollText className="w-6 h-6" />,
};

const MODULE_TITLE: Record<AdminModuleKey, Parameters<typeof tr>[0]> = {
  finance: "admin_mod_finance_title",
  reviews: "admin_mod_reviews_title",
  rewards: "admin_mod_rewards_title",
  support: "admin_mod_support_title",
  map: "admin_mod_map_title",
  audit: "admin_mod_audit_title",
};

const MODULE_DESC: Record<AdminModuleKey, Parameters<typeof tr>[0]> = {
  finance: "admin_mod_finance_desc",
  reviews: "admin_mod_reviews_desc",
  rewards: "admin_mod_rewards_desc",
  support: "admin_mod_support_desc",
  map: "admin_mod_map_desc",
  audit: "admin_mod_audit_desc",
};

const MODULE_FEATURES: Record<AdminModuleKey, Parameters<typeof tr>[0][]> = {
  finance: ["admin_mod_finance_f1", "admin_mod_finance_f2", "admin_mod_finance_f3", "admin_mod_finance_f4"],
  reviews: ["admin_mod_reviews_f1", "admin_mod_reviews_f2", "admin_mod_reviews_f3", "admin_mod_reviews_f4"],
  rewards: ["admin_mod_rewards_f1", "admin_mod_rewards_f2", "admin_mod_rewards_f3", "admin_mod_rewards_f4"],
  support: ["admin_mod_support_f1", "admin_mod_support_f2", "admin_mod_support_f3", "admin_mod_support_f4"],
  map: ["admin_mod_map_f1", "admin_mod_map_f2", "admin_mod_map_f3", "admin_mod_map_f4"],
  audit: ["admin_mod_audit_f1", "admin_mod_audit_f2", "admin_mod_audit_f3", "admin_mod_audit_f4"],
};

const MODULE_CTA: Record<AdminModuleKey, { label: Parameters<typeof tr>[0]; href: string }> = {
  finance: { label: "admin_mod_finance_cta", href: "/admin/finance" },
  reviews: { label: "admin_mod_reviews_cta", href: "/admin/reviews" },
  rewards: { label: "admin_mod_rewards_cta", href: "/admin/rewards" },
  support: { label: "admin_mod_support_cta", href: "/admin/support" },
  map: { label: "admin_mod_map_cta", href: "/admin/map" },
  audit: { label: "admin_mod_audit_cta", href: "/admin/audit" },
};

export default function AdminProPage({ module }: { module: AdminModuleKey }) {
  const [, navigate] = useLocation();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const cta = MODULE_CTA[module];

  return (
    <AdminLayout>
      <AdminPageHeader
        eyebrow={t("admin_portal_pro")}
        title={t(MODULE_TITLE[module])}
        subtitle={t(MODULE_DESC[module])}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl p-6" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <div className="flex items-start gap-4 mb-6">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0" style={{ background: "rgba(201,119,78,0.12)", color: "#C9774E" }}>
                {MODULE_ICONS[module]}
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: "#C9774E" }}>{t("admin_coming_soon_badge")}</p>
                <h2 className="text-xl font-bold" style={{ color: "var(--ink)" }}>{t("admin_module_roadmap")}</h2>
                <p className="text-sm mt-1" style={{ color: "var(--ink-soft)" }}>{t("admin_module_roadmap_sub")}</p>
              </div>
            </div>

            <ul className="space-y-3">
              {MODULE_FEATURES[module].map((key) => (
                <li key={key} className="flex items-start gap-2 text-sm" style={{ color: "var(--ink)" }}>
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "#C9774E" }} />
                  {t(key)}
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={() => navigate(cta.href)}
              className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-opacity hover:opacity-90"
              style={{ background: "linear-gradient(135deg, #C9774E 0%, #A85D38 100%)", color: "#1A140F" }}
            >
              {t(cta.label)}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="rounded-2xl p-6" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="w-5 h-5" style={{ color: "#C9774E" }} />
              <h3 className="font-bold" style={{ color: "var(--ink)" }}>{t("admin_quick_links")}</h3>
            </div>
            <div className="space-y-2">
              {[
                { label: t("admin_nav_dashboard"), href: "/admin/dashboard" },
                { label: t("admin_nav_bookings"), href: "/admin/bookings" },
                { label: t("admin_nav_properties"), href: "/admin/properties" },
                { label: t("admin_nav_reports"), href: "/admin/reports" },
              ].map((link) => (
                <button
                  key={link.href}
                  type="button"
                  onClick={() => navigate(link.href)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-semibold text-start"
                  style={{ color: "var(--ink-soft)", background: "rgba(var(--ink-rgb),0.03)" }}
                >
                  {link.label}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
