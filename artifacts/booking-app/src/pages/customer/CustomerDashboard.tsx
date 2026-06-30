import { useLocation } from "wouter";
import { Calendar, Home, Star, Clock, Search, ArrowRight, Award } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useListBookings } from "@workspace/api-client-react";
import Price from "@/components/Price";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";

const STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  confirmed: { bg: "#dcfce7", color: "#166534" },
  pending:   { bg: "#fef9c3", color: "#854d0e" },
  cancelled: { bg: "#fee2e2", color: "#991b1b" },
  completed: { bg: "#dbeafe", color: "#1e40af" },
};

export default function CustomerDashboard() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);

  const { data: bookings = [], isLoading } = useListBookings(
    { userId: user?.id } as any,
    { query: { enabled: !!user?.id } as any }
  );

  const stats = {
    total: bookings.length,
    confirmed: bookings.filter((b: any) => b.status === "confirmed").length,
    pending: bookings.filter((b: any) => b.status === "pending").length,
    completed: bookings.filter((b: any) => b.status === "completed").length,
  };

  const statusLabel = (status: string) => {
    const map: Record<string, Parameters<typeof tr>[0]> = {
      confirmed: "status_confirmed",
      pending: "status_pending",
      cancelled: "status_cancelled",
      completed: "status_completed",
      pending_payment: "status_pending_payment",
      payment_failed: "status_payment_failed",
    };
    return map[status] ? t(map[status]) : status;
  };

  return (
    <div className="min-h-screen pb-16" style={{ background: "var(--page-gradient)" }}>
      {/* Header */}
      <div className="py-8 px-4 sm:px-6 lg:px-8" style={{ background: "linear-gradient(135deg, #2A1D14 0%, #14110D 100%)" }}>
        <div className="max-w-5xl mx-auto">
          <p className="text-xs font-bold tracking-[0.3em] uppercase mb-1" style={{ color: "#C9774E" }}>{t("cust_portal_label")}</p>
          <h1 className="text-3xl font-bold text-white" >
            {t("nav_bookings").includes("حجوز") ? `${user?.name?.split(" ")[0]}، مرحبًا بعودتك` : `Welcome back, ${user?.name?.split(" ")[0]}`}
          </h1>
          <p className="mt-1 text-sm" style={{ color: "rgba(245,237,228,0.65)" }}>{t("cust_dashboard_sub")}</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6">
        {/* Stats cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { labelKey: "total_bookings" as const, value: stats.total, icon: <Calendar className="w-5 h-5" />, color: "#C9774E" },
            { labelKey: "confirmed" as const,      value: stats.confirmed, icon: <Star className="w-5 h-5" />, color: "#166534" },
            { labelKey: "pending" as const,        value: stats.pending, icon: <Clock className="w-5 h-5" />, color: "#854d0e" },
            { labelKey: "completed" as const,      value: stats.completed, icon: <Home className="w-5 h-5" />, color: "#1e40af" },
          ].map((stat, i) => (
            <div key={i} className="rounded-2xl p-5 text-white" style={{ background: stat.color, boxShadow: "0 4px 16px rgba(0,0,0,0.15)" }}>
              <div className="flex items-center justify-between mb-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "rgba(255,255,255,0.15)" }}>{stat.icon}</div>
              </div>
              <p className="text-3xl font-bold">{stat.value}</p>
              <p className="text-xs mt-0.5 opacity-80">{t(stat.labelKey)}</p>
            </div>
          ))}
        </div>

        {/* Quick actions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <button onClick={() => navigate("/properties")}
            className="flex items-center gap-4 p-5 rounded-2xl text-start transition-all hover:shadow-lg active:scale-[0.98]"
            style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0" style={{ background: "rgba(201,119,78,0.10)", color: "#C9774E" }}>
              <Search className="w-6 h-6" />
            </div>
            <div>
              <p className="font-bold" style={{ color: "var(--ink)" }}>{t("cust_find_stay")}</p>
              <p className="text-sm" style={{ color: "var(--ink-soft)" }}>{t("cust_find_stay_sub")}</p>
            </div>
            <ArrowRight className="w-5 h-5 ms-auto" style={{ color: "#C9774E" }} />
          </button>
          <button onClick={() => navigate("/bookings")}
            className="flex items-center gap-4 p-5 rounded-2xl text-start transition-all hover:shadow-lg active:scale-[0.98]"
            style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0" style={{ background: "rgba(232,193,112,0.10)", color: "var(--gold)" }}>
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <p className="font-bold" style={{ color: "var(--ink)" }}>{t("my_bookings")}</p>
              <p className="text-sm" style={{ color: "var(--ink-soft)" }}>{t("cust_bookings_sub")}</p>
            </div>
            <ArrowRight className="w-5 h-5 ms-auto" style={{ color: "#C9774E" }} />
          </button>
          <button onClick={() => navigate("/rewards")}
            className="flex items-center gap-4 p-5 rounded-2xl text-start transition-all hover:shadow-lg active:scale-[0.98]"
            style={{ background: "linear-gradient(135deg, rgba(201,119,78,0.22), rgba(232,193,112,0.10))", border: "1px solid rgba(201,119,78,0.28)" }}>
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0" style={{ background: "rgba(232,193,112,0.14)", color: "var(--gold)" }}>
              <Award className="w-6 h-6" />
            </div>
            <div>
              <p className="font-bold" style={{ color: "var(--ink)" }}>{lang === "ar" ? "محفظة المكافآت" : "Rewards Wallet"}</p>
              <p className="text-sm" style={{ color: "var(--ink-soft)" }}>{lang === "ar" ? "تابع رصيدك ومستواك" : "Track credit, tier, and benefits"}</p>
            </div>
            <ArrowRight className="w-5 h-5 ms-auto" style={{ color: "#C9774E" }} />
          </button>
        </div>

        {/* Recent bookings */}
        <div className="rounded-2xl overflow-hidden" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
          <div className="px-6 py-4" style={{ borderBottom: "1px solid rgba(var(--ink-rgb),0.08)" }}>
            <h2 className="font-bold text-lg" style={{ color: "var(--ink)" }}>{t("recent_bookings")}</h2>
          </div>
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground">{t("admin_loading")}</div>
          ) : bookings.length === 0 ? (
            <div className="p-8 text-center">
              <Calendar className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="font-medium" style={{ color: "var(--ink-soft)" }}>{t("no_bookings_yet")}</p>
              <button onClick={() => navigate("/properties")} className="mt-3 text-sm font-bold" style={{ color: "var(--gold)" }}>
                {t("cust_no_bookings_sub")}
              </button>
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }}>
              {bookings.slice(0, 5).map((b: any) => (
                <div key={b.id} className="px-6 py-4 flex items-center justify-between cursor-pointer hover:bg-white/5 active:bg-white/10 transition-colors"
                  onClick={() => navigate(`/bookings/${b.id}`)}>
                  <div className="flex items-center gap-3">
                    {b.property?.images?.[0] && (
                      <img src={b.property.images[0]} alt="" className="w-12 h-12 rounded-xl object-cover" onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
                    )}
                    <div>
                      <p className="font-semibold text-sm" style={{ color: "var(--ink)" }}>{b.property?.name ?? "Property"}</p>
                      <p className="text-xs" style={{ color: "var(--ink-soft)" }}>{b.checkIn} → {b.checkOut}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <p className="font-bold text-sm" style={{ color: "var(--gold)" }}><Price amount={b.totalPrice} /></p>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full" style={{ background: STATUS_STYLE[b.status]?.bg ?? "#f3f4f6", color: STATUS_STYLE[b.status]?.color ?? "#374151" }}>
                      {statusLabel(b.status)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
          {bookings.length > 5 && (
            <div className="px-6 py-4" style={{ borderTop: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <button onClick={() => navigate("/bookings")} className="text-sm font-bold" style={{ color: "var(--gold)" }}>
                {t("cust_view_all_bkgs").replace("{n}", String(bookings.length))}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
