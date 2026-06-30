import { useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Menu, X, Search, LogOut, ChevronDown, Building2, LayoutDashboard, Calendar, BarChart3, Award, MessageSquare, Percent, Gift, Star, ClipboardCheck, Settings, Heart } from "lucide-react";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import { useAuth } from "@/contexts/AuthContext";
import { useGetSiteSettings } from "@workspace/api-client-react";
import ThemeToggle from "@/components/ThemeToggle";

export default function Navbar({ overlay = false }: { overlay?: boolean }) {
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [location] = useLocation();
  const { lang, toggleLang } = useLang();
  const { user, logout } = useAuth();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const { data: siteSettings } = useGetSiteSettings();
  const logoUrl = (siteSettings as Record<string, string> | undefined)?.["logo_image_url"] || null;

  const publicLinks = [
    { href: "/", label: t("nav_home") },
    { href: "/properties", label: t("nav_browse") },
  ];
  const customerLinks = [
    { href: "/", label: t("nav_home") },
    { href: "/properties", label: t("nav_browse") },
    { href: "/favorites", label: lang === "ar" ? "المفضلة" : "Favorites" },
    { href: "/bookings", label: t("nav_bookings") },
    { href: "/rewards", label: lang === "ar" ? "المكافآت" : "Rewards" },
    { href: "/customer/dashboard", label: t("nav_dashboard") },
  ];
  const ownerLinks = [
    { href: "/owner/dashboard", label: lang === "ar" ? "لوحة التحكم" : "Dashboard" },
    { href: "/owner/calendar", label: lang === "ar" ? "التقويم" : "Calendar" },
    { href: "/owner/bookings", label: lang === "ar" ? "الحجوزات" : "Bookings" },
    { href: "/owner/properties", label: lang === "ar" ? "العقارات" : "Properties" },
    { href: "/owner/earnings", label: lang === "ar" ? "الأرباح" : "Earnings" },
    { href: "/owner/reports", label: lang === "ar" ? "التقارير" : "Reports" },
  ];
  const adminLinks = [
    { href: "/admin/dashboard", label: t("nav_admin_dash") },
    { href: "/admin/bookings", label: t("nav_admin_bookings") },
    { href: "/admin/properties", label: t("nav_admin_props") },
    { href: "/admin/customers", label: t("admin_nav_customers") },
    { href: "/admin/owners", label: t("admin_nav_owners") },
    { href: "/admin/reports", label: t("nav_admin_reports") },
  ];

  const links = !user ? publicLinks
    : user.role === "owner" ? ownerLinks
    : user.role === "super_admin" ? adminLinks
    : customerLinks;

  const handleLogout = async () => {
    await logout();
    setProfileOpen(false);
  };

  const ROLE_BADGE: Record<string, string> = {
    customer: t("nav_role_guest"),
    owner: t("nav_role_owner"),
    super_admin: t("nav_role_admin"),
  };

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 border-b border-white/8"
      style={
        overlay
          ? { background: "rgba(10,8,6,0.45)", backdropFilter: "blur(20px) saturate(1.3)", WebkitBackdropFilter: "blur(20px) saturate(1.3)" }
          : { background: "rgba(20,17,13,0.92)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)", boxShadow: "0 1px 0 rgba(0,0,0,0.3), 0 4px 20px rgba(0,0,0,0.25)" }
      }
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 group shrink-0">
            {logoUrl ? (
              <img src={logoUrl} alt="Diwan Stays" className="h-9 w-auto object-contain" style={{ maxWidth: 150 }} />
            ) : (
              <>
                <DiwnArchIcon size={42} dark={overlay} />
                <div className="flex flex-col leading-none gap-0.5">
                  <div className="flex items-baseline gap-2">
                    <span style={{
                      fontFamily: "'Fraunces', Georgia, serif",
                      fontWeight: 700,
                      fontSize: 20,
                      color: "#F5EDE4",
                      letterSpacing: "0.12em" }}>DIWAN</span>
                    <span style={{
                      fontFamily: "'IBM Plex Sans Arabic', sans-serif",
                      fontWeight: 600,
                      fontSize: 17,
                      color: "#C9774E",
                      direction: "rtl",
                      letterSpacing: "0.04em" }}>ديوان</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div style={{ height: 1, flex: 1, background: "linear-gradient(to right, transparent, #C9774E)" }} />
                    <span style={{ fontSize: 7, letterSpacing: "0.32em", color: "#C9774E", fontWeight: 700 }}>STAYS</span>
                    <div style={{ height: 1, flex: 1, background: "linear-gradient(to left, transparent, #C9774E)" }} />
                  </div>
                </div>
              </>
            )}
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-0.5">
            {links.map((link) => {
              const active = location === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative px-4 py-2 text-sm font-medium transition-colors duration-200 ${
                    active ? "text-[#F5EDE4]" : "text-[#F5EDE4]/55 hover:text-[#F5EDE4]/90"
                  }`}
                >
                  {link.label}
                  {active && (
                    <span
                      className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[2px] rounded-full transition-all duration-300"
                      style={{ width: "60%", background: "#C9774E" }}
                    />
                  )}
                </Link>
              );
            })}
          </div>

          {/* Right actions */}
          <div className="hidden md:flex items-center gap-2">
            {/* Find a Stay */}
            {(!user || user.role === "customer") && (
              <Link href="/properties">
                <button
                  className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-full transition-all duration-200"
                  style={{ border: "1px solid rgba(201,119,78,0.45)", color: "#F5EDE4", background: "transparent" }}
                  onMouseEnter={e => {
                    const el = e.currentTarget;
                    el.style.background = "#C9774E";
                    el.style.color = "#1A140F";
                  }}
                  onMouseLeave={e => {
                    const el = e.currentTarget;
                    el.style.background = "transparent";
                    el.style.color = "#F5EDE4";
                  }}
                >
                  <Search className="w-3.5 h-3.5" />
                  {t("nav_find_stay")}
                </button>
              </Link>
            )}

            {/* Language toggle */}
            <button
              onClick={toggleLang}
              className="flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-semibold transition-all duration-200"
              style={{
                border: "1px solid rgba(201,119,78,0.45)",
                color: "#F5EDE4",
                background: "transparent" }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(201,119,78,0.14)"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = "transparent"; }}
            >
              {t("lang_toggle")}
            </button>

            {/* Theme toggle */}
            <ThemeToggle />

            {/* Not logged in */}
            {!user && (
              <div className="flex items-center gap-1">
                <Link href="/login">
                  <button
                    className="px-4 py-2 text-sm font-medium transition-all duration-200 rounded-full"
                    style={{ color: "rgba(245,237,228,0.65)" }}
                    onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = "#F5EDE4"; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = "rgba(245,237,228,0.65)"; }}
                  >
                    {t("nav_login")}
                  </button>
                </Link>
                <Link href="/register">
                  <button
                    className="px-5 py-2 rounded-full text-sm font-semibold transition-all duration-200"
                    style={{ background: "linear-gradient(135deg, #C9774E 0%, #A85D38 100%)", color: "#1A140F" }}
                    onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.opacity = "0.88"; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.opacity = "1"; }}
                  >
                    {t("nav_register")}
                  </button>
                </Link>
              </div>
            )}

            {/* Logged in — profile dropdown */}
            {user && (
              <div className="relative">
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-2.5 px-3 py-1.5 rounded-full transition-all duration-200"
                  style={{
                    border: "1px solid rgba(201,119,78,0.35)",
                    background: profileOpen ? "rgba(201,119,78,0.10)" : "transparent",
                    color: "#F5EDE4" }}
                >
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                    style={{ background: "linear-gradient(135deg, #C9774E, #A85D38)", color: "#1A140F" }}
                  >
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="text-start">
                    <p className="text-xs font-semibold leading-none">{user.name.split(" ")[0]}</p>
                    <p className="text-[10px] leading-none mt-0.5" style={{ color: "#E8C170" }}>{ROLE_BADGE[user.role]}</p>
                  </div>
                  <ChevronDown className={`w-3.5 h-3.5 opacity-50 transition-transform duration-200 ${profileOpen ? "rotate-180" : ""}`} />
                </button>

                {profileOpen && (
                  <div
                    className="absolute end-0 top-full mt-2 w-56 rounded-2xl overflow-hidden z-50"
                    style={{
                      background: "#1F1B17",
                      boxShadow: "0 12px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(245,237,228,0.06)" }}
                  >
                    <div className="px-4 py-3.5" style={{ borderBottom: "1px solid rgba(245,237,228,0.08)", background: "#241F1A" }}>
                      <p className="font-semibold text-sm" style={{ color: "#F5EDE4"}}>{user.name}</p>
                      <p className="text-xs mt-0.5" style={{ color: "#A99987" }}>{user.email}</p>
                    </div>
                    <div className="py-1.5">
                      {user.role === "customer" && (
                        <>
                          <DropdownItem href="/customer/dashboard" icon={<LayoutDashboard className="w-4 h-4" />} onClick={() => setProfileOpen(false)}>{t("nav_dashboard")}</DropdownItem>
                          <DropdownItem href="/favorites" icon={<Heart className="w-4 h-4" />} onClick={() => setProfileOpen(false)}>{lang === "ar" ? "المفضلة" : "Favorites"}</DropdownItem>
                          <DropdownItem href="/rewards" icon={<Award className="w-4 h-4" />} onClick={() => setProfileOpen(false)}>{lang === "ar" ? "محفظة المكافآت" : "Rewards Wallet"}</DropdownItem>
                        </>
                      )}
                      {user.role === "owner" && (<>
                        <DropdownItem href="/owner/dashboard" icon={<LayoutDashboard className="w-4 h-4" />} onClick={() => setProfileOpen(false)}>{t("nav_dashboard")}</DropdownItem>
                        <DropdownItem href="/owner/calendar" icon={<Calendar className="w-4 h-4" />} onClick={() => setProfileOpen(false)}>{lang === "ar" ? "التقويم" : "Calendar"}</DropdownItem>
                        <DropdownItem href="/owner/properties" icon={<Building2 className="w-4 h-4" />} onClick={() => setProfileOpen(false)}>{t("nav_my_props_dd")}</DropdownItem>
                        <DropdownItem href="/owner/bookings" icon={<Calendar className="w-4 h-4" />} onClick={() => setProfileOpen(false)}>{t("nav_bookings_dd")}</DropdownItem>
                        <DropdownItem href="/owner/messages" icon={<MessageSquare className="w-4 h-4" />} onClick={() => setProfileOpen(false)}>{lang === "ar" ? "الرسائل" : "Messages"}</DropdownItem>
                        <DropdownItem href="/owner/pricing" icon={<Percent className="w-4 h-4" />} onClick={() => setProfileOpen(false)}>{lang === "ar" ? "التسعير" : "Pricing"}</DropdownItem>
                        <DropdownItem href="/owner/promotions" icon={<Gift className="w-4 h-4" />} onClick={() => setProfileOpen(false)}>{lang === "ar" ? "العروض" : "Promotions"}</DropdownItem>
                        <DropdownItem href="/owner/reviews" icon={<Star className="w-4 h-4" />} onClick={() => setProfileOpen(false)}>{lang === "ar" ? "التقييمات" : "Reviews"}</DropdownItem>
                        <DropdownItem href="/owner/earnings" icon={<BarChart3 className="w-4 h-4" />} onClick={() => setProfileOpen(false)}>{lang === "ar" ? "الأرباح" : "Earnings"}</DropdownItem>
                        <DropdownItem href="/owner/tasks" icon={<ClipboardCheck className="w-4 h-4" />} onClick={() => setProfileOpen(false)}>{lang === "ar" ? "المهام" : "Tasks"}</DropdownItem>
                        <DropdownItem href="/owner/reports" icon={<BarChart3 className="w-4 h-4" />} onClick={() => setProfileOpen(false)}>{lang === "ar" ? "التقارير" : "Reports"}</DropdownItem>
                        <DropdownItem href="/owner/settings" icon={<Settings className="w-4 h-4" />} onClick={() => setProfileOpen(false)}>{lang === "ar" ? "الإعدادات" : "Settings"}</DropdownItem>
                      </>)}
                      {user.role === "super_admin" && (<>
                        <DropdownItem href="/admin/dashboard" icon={<LayoutDashboard className="w-4 h-4" />} onClick={() => setProfileOpen(false)}>{t("nav_admin_dash_dd")}</DropdownItem>
                        <DropdownItem href="/admin/reports" icon={<BarChart3 className="w-4 h-4" />} onClick={() => setProfileOpen(false)}>{t("nav_revenue_rep")}</DropdownItem>
                      </>)}
                      <div style={{ height: 1, background: "rgba(245,237,228,0.08)", margin: "6px 12px" }} />
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors text-start"
                        style={{ color: "#f87171" }}
                        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(248,113,113,0.08)"; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = "transparent"; }}
                      >
                        <LogOut className="w-4 h-4" /> {t("nav_logout")}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Mobile toggle */}
          <div className="md:hidden flex items-center gap-2">
            <button
              onClick={toggleLang}
              className="px-2.5 py-1 rounded-full border text-xs font-semibold transition-all"
              style={{ borderColor: "rgba(201,119,78,0.5)", color: "#F5EDE4" }}
            >
              {t("lang_toggle")}
            </button>
            <ThemeToggle className="w-7 h-7" />
            <button
              className="p-2 rounded-full transition-colors text-[#F5EDE4]/80 hover:bg-white/10"
              onClick={() => setOpen(!open)}
            >
              {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div
          className="md:hidden border-t px-4 py-3 space-y-1"
          style={{ borderColor: "rgba(201,119,78,0.15)", background: "rgba(20,17,13,0.97)", backdropFilter: "blur(12px)" }}
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="block px-4 py-2.5 rounded-xl text-sm font-medium transition-colors"
              style={
                location === link.href
                  ? { background: "#C9774E", color: "#1A140F" }
                  : { color: "rgba(245,237,228,0.7)" }
              }
            >
              {link.label}
            </Link>
          ))}
          <div style={{ height: 1, background: "rgba(201,119,78,0.15)", margin: "8px 0" }} />
          {!user ? (
            <div className="flex gap-2 pt-1">
              <Link href="/login" onClick={() => setOpen(false)} className="flex-1">
                <button className="w-full py-2.5 rounded-xl text-sm font-semibold border transition-all" style={{ borderColor: "#F5EDE4", color: "#F5EDE4" }}>
                  {t("nav_sign_in_mob")}
                </button>
              </Link>
              <Link href="/register" onClick={() => setOpen(false)} className="flex-1">
                <button className="w-full py-2.5 rounded-xl text-sm font-bold" style={{ background: "linear-gradient(135deg, #C9774E, #A85D38)", color: "#1A140F" }}>
                  {t("nav_register")}
                </button>
              </Link>
            </div>
          ) : (
            <div className="flex items-center justify-between px-2 pt-1">
              <div>
                <p className="font-semibold text-sm" style={{ color: "#F5EDE4" }}>{user.name}</p>
                <p className="text-xs mt-0.5" style={{ color: "#E8C170" }}>{ROLE_BADGE[user.role]}</p>
              </div>
              <button
                onClick={() => { handleLogout(); setOpen(false); }}
                className="flex items-center gap-1.5 text-sm font-semibold"
                style={{ color: "#f87171" }}
              >
                <LogOut className="w-4 h-4" /> {t("nav_sign_out_mob")}
              </button>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}

function DropdownItem({ href, icon, children, onClick }: { href: string; icon: ReactNode; children: ReactNode; onClick: () => void }) {
  return (
    <Link href={href} onClick={onClick}>
      <button
        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors text-start"
        style={{ color: "#F5EDE4" }}
        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(245,237,228,0.05)"; }}
        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = "transparent"; }}
      >
        <span style={{ color: "#C9774E", opacity: 0.9 }}>{icon}</span>
        {children}
      </button>
    </Link>
  );
}

function DiwnArchIcon({ size = 42, dark = false }: { size?: number; dark?: boolean }) {
  const w = size;
  const h = size * (100 / 80);
  const uid = `dw-${size}-${dark ? "dk" : "lt"}`;
  return (
    <svg width={w} height={h} viewBox="0 0 80 100" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0 }}>
      <defs>
        <linearGradient id={`${uid}-sky`} x1="40" y1="8" x2="40" y2="72" gradientUnits="userSpaceOnUse">
          <stop stopColor={dark ? "#1a1410" : "#3a2a1f"} />
          <stop offset="0.55" stopColor={dark ? "#3a2818" : "#caa06a"} />
          <stop offset="1" stopColor={dark ? "#C9774E" : "#E8C170"} />
        </linearGradient>
        <clipPath id={`${uid}-clip`}>
          <path d="M17,70 L17,40 Q17,11 40,11 Q63,11 63,40 L63,70 A23,23 0 0 1 17,70 Z" />
        </clipPath>
      </defs>
      <path d="M17,70 L17,40 Q17,11 40,11 Q63,11 63,40 L63,70 A23,23 0 0 1 17,70 Z" fill={`url(#${uid}-sky)`} />
      <circle cx="57" cy="24" r="8" fill="#E8C170" clipPath={`url(#${uid}-clip)`} opacity="0.95" />
      <circle cx="57" cy="24" r="12" fill="#E8C170" clipPath={`url(#${uid}-clip)`} opacity="0.15" />
      <path d="M17,58 L22,46 L28,52 L35,38 L42,50 L48,40 L54,50 L60,42 L63,46 L63,58Z" fill="#C9774E" opacity="0.45" clipPath={`url(#${uid}-clip)`} />
      <path d="M17,64 L21,54 L27,61 L33,50 L40,60 L46,52 L53,62 L59,54 L63,57 L63,64Z" fill="#2A1D14" opacity="0.9" clipPath={`url(#${uid}-clip)`} />
      <rect x="17" y="64" width="46" height="7" fill="#5a8aa8" clipPath={`url(#${uid}-clip)`} opacity="0.85" />
      <path d="M17,66 Q22,64 27,66 Q32,68 37,66 Q42,64 47,66 Q52,68 57,66 Q61,64 63,66" stroke="white" strokeWidth="0.7" fill="none" clipPath={`url(#${uid}-clip)`} opacity="0.6" />
      <path d="M17,71 L63,71 L63,94 Q52,100 40,100 Q28,100 17,94 Z" fill="#caa06a" clipPath={`url(#${uid}-clip)`} />
      <path d="M31,71 Q32,60 33,52" stroke="#2A1D14" strokeWidth="2.2" strokeLinecap="round" fill="none" clipPath={`url(#${uid}-clip)`} />
      <path d="M33,52 Q24,46 19,43" stroke="#2A1D14" strokeWidth="1.4" strokeLinecap="round" fill="none" clipPath={`url(#${uid}-clip)`} />
      <path d="M33,52 Q30,44 31,38" stroke="#2A1D14" strokeWidth="1.4" strokeLinecap="round" fill="none" clipPath={`url(#${uid}-clip)`} />
      <path d="M33,52 Q38,45 42,42" stroke="#2A1D14" strokeWidth="1.4" strokeLinecap="round" fill="none" clipPath={`url(#${uid}-clip)`} />
      <path d="M33,52 Q38,50 44,50" stroke="#2A1D14" strokeWidth="1.2" strokeLinecap="round" fill="none" clipPath={`url(#${uid}-clip)`} />
      <path d="M42,71 L42,63 L50,63 L50,71" stroke="#2A1D14" strokeWidth="0.8" fill="none" clipPath={`url(#${uid}-clip)`} opacity="0.7" />
      <path d="M40,63 Q46,58 52,63" stroke="#2A1D14" strokeWidth="0.8" fill="none" clipPath={`url(#${uid}-clip)`} opacity="0.7" />
      <path d="M12,73 L12,38 Q12,5 40,5 Q68,5 68,38 L68,73 A28,28 0 0 1 12,73 Z" fill="none" stroke="#C9774E" strokeWidth="3.5" />
      <path d="M17,70 L17,40 Q17,11 40,11 Q63,11 63,40 L63,70 A23,23 0 0 1 17,70 Z" fill="none" stroke="#E8C170" strokeWidth="1" opacity="0.8" />
      <path d="M40,7 L43,11 L40,15 L37,11 Z" fill="#E8C170" opacity="0.9" />
      <circle cx="40" cy="11" r="1.2" fill="#2A1D14" />
    </svg>
  );
}
