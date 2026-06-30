import { useCallback, useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  LayoutDashboard,
  Calendar,
  CalendarDays,
  Building2,
  MessageSquare,
  Percent,
  Gift,
  Star,
  CreditCard,
  ClipboardCheck,
  BarChart3,
  Settings,
  Menu,
  X,
  ChevronRight,
  MoreHorizontal,
  LogOut,
  Bell,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import { apiFetch } from "@/lib/api";

type NavItem = {
  href: string;
  labelKey: Parameters<typeof tr>[0];
  icon: React.ReactNode;
  match?: (path: string) => boolean;
};

const PRIMARY_NAV: NavItem[] = [
  { href: "/owner/dashboard", labelKey: "owner_nav_dashboard", icon: <LayoutDashboard className="w-4 h-4" /> },
  { href: "/owner/calendar", labelKey: "owner_nav_calendar", icon: <CalendarDays className="w-4 h-4" /> },
  { href: "/owner/bookings", labelKey: "owner_nav_bookings", icon: <Calendar className="w-4 h-4" />, match: (p) => p.startsWith("/owner/bookings") },
  { href: "/owner/properties", labelKey: "owner_nav_properties", icon: <Building2 className="w-4 h-4" />, match: (p) => p.startsWith("/owner/properties") },
  { href: "/owner/messages", labelKey: "owner_nav_messages", icon: <MessageSquare className="w-4 h-4" /> },
  { href: "/owner/pricing", labelKey: "owner_nav_pricing", icon: <Percent className="w-4 h-4" /> },
  { href: "/owner/promotions", labelKey: "owner_nav_promotions", icon: <Gift className="w-4 h-4" /> },
  { href: "/owner/reviews", labelKey: "owner_nav_reviews", icon: <Star className="w-4 h-4" /> },
  { href: "/owner/earnings", labelKey: "owner_nav_earnings", icon: <CreditCard className="w-4 h-4" />, match: (p) => p === "/owner/earnings" || p === "/owner/income" },
  { href: "/owner/tasks", labelKey: "owner_nav_tasks", icon: <ClipboardCheck className="w-4 h-4" /> },
  { href: "/owner/reports", labelKey: "owner_nav_reports", icon: <BarChart3 className="w-4 h-4" /> },
  { href: "/owner/settings", labelKey: "owner_nav_settings", icon: <Settings className="w-4 h-4" /> },
];

const MOBILE_BOTTOM: NavItem[] = [
  { href: "/owner/dashboard", labelKey: "owner_nav_dashboard", icon: <LayoutDashboard className="w-5 h-5" /> },
  { href: "/owner/calendar", labelKey: "owner_nav_calendar", icon: <CalendarDays className="w-5 h-5" /> },
  { href: "/owner/bookings", labelKey: "owner_nav_bookings", icon: <Calendar className="w-5 h-5" />, match: (p) => p.startsWith("/owner/bookings") },
  { href: "/owner/properties", labelKey: "owner_nav_properties", icon: <Building2 className="w-5 h-5" />, match: (p) => p.startsWith("/owner/properties") },
];

const MORE_NAV = PRIMARY_NAV.filter((n) => !MOBILE_BOTTOM.some((m) => m.href === n.href));

function isActive(path: string, item: NavItem) {
  if (item.match) return item.match(path);
  return path === item.href;
}

type OwnerNotification = {
  id: number;
  titleKey: string;
  bodyKey: string | null;
  href: string | null;
  read: boolean;
  createdAt: string;
};

export default function OwnerLayout({ children }: { children: React.ReactNode }) {
  const [path, navigate] = useLocation();
  const { lang } = useLang();
  const { logout } = useAuth();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<OwnerNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = useCallback(() => {
    apiFetch<{ notifications: OwnerNotification[]; unread: number }>("/owner/notifications")
      .then((d) => {
        setNotifications(d.notifications);
        setUnreadCount(d.unread);
      })
      .catch(() => {});
  }, []);

  useEffect(() => { loadNotifications(); }, [loadNotifications, path]);

  const markRead = async (id: number, href?: string | null) => {
    await apiFetch(`/owner/notifications/${id}/read`, { method: "PATCH" });
    loadNotifications();
    setNotifOpen(false);
    if (href) navigate(href);
  };

  const markAllRead = async () => {
    await apiFetch("/owner/notifications/read-all", { method: "PATCH" });
    loadNotifications();
  };

  const NotifBell = () => (
    <div className="relative">
      <button
        type="button"
        onClick={() => setNotifOpen((o) => !o)}
        className="relative p-2 rounded-xl"
        style={{ color: "var(--ink)", background: "rgba(var(--ink-rgb),0.05)" }}
        aria-label={t("owner_notif_title")}
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -end-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center" style={{ background: "#C9774E", color: "#1A140F" }}>
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>
      {notifOpen && (
        <>
          <button type="button" className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} aria-label="Close" />
          <div className="absolute end-0 top-full mt-2 w-80 max-h-[360px] overflow-y-auto rounded-2xl z-50 shadow-lg" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.1)" }}>
            <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }}>
              <p className="text-sm font-bold" style={{ color: "var(--ink)" }}>{t("owner_notif_title")}</p>
              {unreadCount > 0 && (
                <button type="button" onClick={() => void markAllRead()} className="text-xs font-semibold" style={{ color: "#C9774E" }}>
                  {t("owner_notif_mark_all")}
                </button>
              )}
            </div>
            {notifications.length === 0 ? (
              <p className="px-4 py-8 text-sm text-center opacity-60">{t("owner_notif_none")}</p>
            ) : (
              <div className="divide-y" style={{ borderColor: "rgba(var(--ink-rgb),0.06)" }}>
                {notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => void markRead(n.id, n.href)}
                    className="w-full text-start px-4 py-3 hover:bg-black/5 transition-colors"
                    style={{ opacity: n.read ? 0.65 : 1 }}
                  >
                    <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>
                      {t(n.titleKey as Parameters<typeof tr>[0])}
                    </p>
                    {n.bodyKey && (
                      <p className="text-xs mt-0.5 opacity-70">{t(n.bodyKey as Parameters<typeof tr>[0])}</p>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );

  const NavButton = ({ item, compact }: { item: NavItem; compact?: boolean }) => {
    const active = isActive(path, item);
    return (
      <button
        type="button"
        onClick={() => { navigate(item.href); setSidebarOpen(false); setMoreOpen(false); }}
        className={`w-full flex items-center gap-3 rounded-xl font-semibold transition-colors ${compact ? "px-3 py-2 text-sm" : "px-3 py-2.5 text-sm"}`}
        style={{
          background: active ? "rgba(201,119,78,0.14)" : "transparent",
          color: active ? "var(--ink)" : "var(--ink-soft)",
        }}
      >
        <span style={{ color: active ? "#C9774E" : "var(--ink-soft)" }}>{item.icon}</span>
        <span className="flex-1 text-start">{t(item.labelKey)}</span>
        {active && !compact && <ChevronRight className="w-3.5 h-3.5 opacity-50" />}
      </button>
    );
  };

  const sidebar = (
    <div className="flex flex-col h-full">
      <div className="px-4 py-5 border-b flex items-start justify-between gap-2" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }}>
        <div>
          <p className="text-[10px] font-bold tracking-[0.28em] uppercase mb-1" style={{ color: "#C9774E" }}>
            {t("owner_portal_pro")}
          </p>
          <p className="text-sm font-bold" style={{ color: "var(--ink)" }}>{t("owner_partner_center")}</p>
        </div>
        <NotifBell />
      </div>
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {PRIMARY_NAV.map((item) => (
          <NavButton key={item.href} item={item} />
        ))}
      </nav>
      <div className="p-3 border-t" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }}>
        <button
          type="button"
          onClick={() => void logout()}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold"
          style={{ color: "#991b1b" }}
        >
          <LogOut className="w-4 h-4" />
          {t("nav_logout")}
        </button>
      </div>
    </div>
  );

  const moreActive = MORE_NAV.some((item) => isActive(path, item));

  return (
    <div className="owner-portal min-h-screen flex" style={{ background: "var(--page-gradient)" }}>
      <aside
        className="hidden lg:flex w-64 shrink-0 border-e flex-col sticky top-0 h-screen"
        style={{ background: "var(--surface)", borderColor: "rgba(var(--ink-rgb),0.08)" }}
      >
        {sidebar}
      </aside>

      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <button type="button" className="flex-1 bg-black/40" onClick={() => setSidebarOpen(false)} aria-label="Close menu" />
          <aside className="w-72 h-full shadow-xl" style={{ background: "var(--surface)" }}>
            {sidebar}
          </aside>
        </div>
      )}

      {moreOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <button type="button" className="flex-1 bg-black/40" onClick={() => setMoreOpen(false)} aria-label="Close more menu" />
          <div className="rounded-t-3xl p-4 max-h-[70vh] overflow-y-auto" style={{ background: "var(--surface)" }}>
            <div className="flex items-center justify-between mb-4">
              <p className="font-bold" style={{ color: "var(--ink)" }}>{t("owner_nav_more")}</p>
              <button type="button" onClick={() => setMoreOpen(false)}><X className="w-5 h-5" style={{ color: "var(--ink-soft)" }} /></button>
            </div>
            <div className="space-y-1">
              {MORE_NAV.map((item) => (
                <NavButton key={item.href} item={item} compact />
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header
          className="lg:hidden sticky top-0 z-40 flex items-center gap-3 px-4 py-3 border-b"
          style={{ background: "var(--surface)", borderColor: "rgba(var(--ink-rgb),0.08)" }}
        >
          <button type="button" onClick={() => setSidebarOpen(true)} className="p-2 rounded-lg" style={{ color: "var(--ink)" }}>
            <Menu className="w-5 h-5" />
          </button>
          <span className="text-sm font-bold flex-1" style={{ color: "var(--ink)" }}>{t("owner_portal_pro")}</span>
          <NotifBell />
        </header>

        <main className="flex-1 pb-20 lg:pb-8">{children}</main>

        <nav
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t flex items-stretch"
          style={{ background: "var(--surface)", borderColor: "rgba(var(--ink-rgb),0.08)" }}
        >
          {MOBILE_BOTTOM.map((item) => {
            const active = isActive(path, item);
            return (
              <button
                key={item.href}
                type="button"
                onClick={() => navigate(item.href)}
                className="flex-1 flex flex-col items-center justify-center gap-0.5 py-2 min-w-0"
                style={{ color: active ? "#C9774E" : "var(--ink-soft)" }}
              >
                {item.icon}
                <span className="text-[10px] font-bold truncate max-w-full px-1">{t(item.labelKey)}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className="flex-1 flex flex-col items-center justify-center gap-0.5 py-2"
            style={{ color: moreActive ? "#C9774E" : "var(--ink-soft)" }}
          >
            <MoreHorizontal className="w-5 h-5" />
            <span className="text-[10px] font-bold">{t("owner_nav_more")}</span>
          </button>
        </nav>
      </div>
    </div>
  );
}

export function OwnerPageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="px-4 sm:px-6 lg:px-8 py-8" style={{ background: "linear-gradient(135deg, #2A1D14 0%, #14110D 100%)" }}>
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            {eyebrow && (
              <p className="text-xs font-bold tracking-[0.3em] uppercase mb-1" style={{ color: "#C9774E" }}>{eyebrow}</p>
            )}
            <h1 className="text-2xl sm:text-3xl font-bold text-white">{title}</h1>
            {subtitle && (
              <p className="mt-1 text-sm" style={{ color: "rgba(245,237,228,0.65)" }}>{subtitle}</p>
            )}
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      </div>
    </div>
  );
}
