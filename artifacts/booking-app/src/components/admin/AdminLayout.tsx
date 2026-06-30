import { useState } from "react";
import { useLocation } from "wouter";
import {
  LayoutDashboard,
  Calendar,
  Building2,
  Users,
  UserCog,
  CreditCard,
  Star,
  Gift,
  Headphones,
  BarChart3,
  Map,
  Shield,
  Settings,
  FileText,
  ScrollText,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";

type NavItem = {
  href: string;
  labelKey: Parameters<typeof tr>[0];
  icon: React.ReactNode;
  match?: (path: string) => boolean;
};

const NAV: NavItem[] = [
  { href: "/admin/dashboard", labelKey: "admin_nav_dashboard", icon: <LayoutDashboard className="w-4 h-4" /> },
  { href: "/admin/bookings", labelKey: "admin_nav_bookings", icon: <Calendar className="w-4 h-4" /> },
  { href: "/admin/properties", labelKey: "admin_nav_properties", icon: <Building2 className="w-4 h-4" /> },
  { href: "/admin/owners", labelKey: "admin_nav_owners", icon: <UserCog className="w-4 h-4" /> },
  { href: "/admin/customers", labelKey: "admin_nav_customers", icon: <Users className="w-4 h-4" /> },
  { href: "/admin/finance", labelKey: "admin_nav_finance", icon: <CreditCard className="w-4 h-4" /> },
  { href: "/admin/reviews", labelKey: "admin_nav_reviews", icon: <Star className="w-4 h-4" /> },
  { href: "/admin/rewards", labelKey: "admin_nav_rewards", icon: <Gift className="w-4 h-4" /> },
  { href: "/admin/support", labelKey: "admin_nav_support", icon: <Headphones className="w-4 h-4" /> },
  { href: "/admin/reports", labelKey: "admin_nav_reports", icon: <BarChart3 className="w-4 h-4" /> },
  { href: "/admin/map", labelKey: "admin_nav_map", icon: <Map className="w-4 h-4" /> },
  { href: "/admin/admin-users", labelKey: "admin_nav_admin_users", icon: <Shield className="w-4 h-4" /> },
  {
    href: "/admin/home-settings",
    labelKey: "admin_nav_settings",
    icon: <Settings className="w-4 h-4" />,
    match: (p) => p.startsWith("/admin/home-settings") || p.startsWith("/admin/payment-settings") || p.startsWith("/admin/policies"),
  },
  { href: "/admin/audit", labelKey: "admin_nav_audit", icon: <ScrollText className="w-4 h-4" /> },
];

const SETTINGS_LINKS: NavItem[] = [
  { href: "/admin/home-settings", labelKey: "admin_ql_home", icon: <Settings className="w-3.5 h-3.5" /> },
  { href: "/admin/payment-settings", labelKey: "pay_settings_title", icon: <CreditCard className="w-3.5 h-3.5" /> },
  { href: "/admin/policies", labelKey: "admin_ql_policies", icon: <FileText className="w-3.5 h-3.5" /> },
];

function isActive(path: string, item: NavItem) {
  if (item.match) return item.match(path);
  return path === item.href || (item.href !== "/admin/dashboard" && path.startsWith(item.href));
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [path, navigate] = useLocation();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [mobileOpen, setMobileOpen] = useState(false);

  const NavButton = ({ item }: { item: NavItem }) => {
    const active = isActive(path, item);
    return (
      <button
        type="button"
        onClick={() => { navigate(item.href); setMobileOpen(false); }}
        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors"
        style={{
          background: active ? "rgba(201,119,78,0.14)" : "transparent",
          color: active ? "var(--ink)" : "var(--ink-soft)",
        }}
      >
        <span style={{ color: active ? "#C9774E" : "var(--ink-soft)" }}>{item.icon}</span>
        <span className="flex-1 text-start">{t(item.labelKey)}</span>
        {active && <ChevronRight className="w-3.5 h-3.5 opacity-50" />}
      </button>
    );
  };

  const sidebar = (
    <div className="flex flex-col h-full">
      <div className="px-4 py-5 border-b" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }}>
        <p className="text-[10px] font-bold tracking-[0.28em] uppercase mb-1" style={{ color: "#C9774E" }}>
          {t("admin_portal_pro")}
        </p>
        <p className="text-sm font-bold" style={{ color: "var(--ink)" }}>{t("admin_command_center")}</p>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {NAV.filter((n) => n.href !== "/admin/home-settings").map((item) => (
          <NavButton key={item.href} item={item} />
        ))}

        <div className="pt-2">
          <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--ink-soft)" }}>
            {t("admin_nav_settings")}
          </p>
          {SETTINGS_LINKS.map((item) => (
            <NavButton key={item.href} item={item} />
          ))}
        </div>
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen flex" style={{ background: "var(--page-gradient)" }}>
      <aside
        className="hidden lg:flex w-64 shrink-0 border-e flex-col sticky top-0 h-screen"
        style={{ background: "var(--surface)", borderColor: "rgba(var(--ink-rgb),0.08)" }}
      >
        {sidebar}
      </aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <button type="button" className="flex-1 bg-black/40" onClick={() => setMobileOpen(false)} aria-label="Close menu" />
          <aside className="w-72 h-full shadow-xl" style={{ background: "var(--surface)" }}>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header
          className="lg:hidden sticky top-0 z-40 flex items-center gap-3 px-4 py-3 border-b"
          style={{ background: "var(--surface)", borderColor: "rgba(var(--ink-rgb),0.08)" }}
        >
          <button type="button" onClick={() => setMobileOpen(true)} className="p-2 rounded-lg" style={{ color: "var(--ink)" }}>
            <Menu className="w-5 h-5" />
          </button>
          <span className="text-sm font-bold" style={{ color: "var(--ink)" }}>{t("admin_portal_pro")}</span>
          {mobileOpen && (
            <button type="button" onClick={() => setMobileOpen(false)} className="ms-auto p-2">
              <X className="w-5 h-5" />
            </button>
          )}
        </header>

        <main className="flex-1 pb-16">{children}</main>
      </div>
    </div>
  );
}

export function AdminPageHeader({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="px-4 sm:px-6 lg:px-8 py-8" style={{ background: "linear-gradient(135deg, #2A1D14 0%, #14110D 100%)" }}>
      <div className="max-w-7xl mx-auto">
        {eyebrow && (
          <p className="text-xs font-bold tracking-[0.3em] uppercase mb-1" style={{ color: "#C9774E" }}>{eyebrow}</p>
        )}
        <h1 className="text-2xl sm:text-3xl font-bold text-white">{title}</h1>
        {subtitle && (
          <p className="mt-1 text-sm" style={{ color: "rgba(245,237,228,0.65)" }}>{subtitle}</p>
        )}
      </div>
    </div>
  );
}
