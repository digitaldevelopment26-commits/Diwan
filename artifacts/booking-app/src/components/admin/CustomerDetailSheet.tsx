import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import {
  Mail, Phone, CheckCircle, UserX, FileText, Star,
  Gift, Shield, MapPin, Calendar,
} from "lucide-react";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import Price from "@/components/Price";
import { computeCustomerMetrics } from "@/lib/userAdmin";

type DetailPayload = {
  customer: {
    id: number; name: string; email: string | null; phone: string | null;
    status: string; adminNotes?: string | null; createdAt: string;
  };
  stats: {
    totalBookings: number; completedStays: number; cancelledBookings: number;
    totalSpend: number; averageBookingValue: number; reviewCount: number; refundCount: number;
  };
  loyalty: {
    availableCredit: number; pendingCredit: number; lifetimeSpend: number;
    completedBookingsCount: number; tierName: string | null; tierSlug: string | null;
  } | null;
  preferredLocations: string[];
  recentBookings: Array<{ id: number; guestName: string; checkIn: string; checkOut: string; totalPrice: number; status: string; propertyName: string | null; city: string | null }>;
  reviews: Array<{ id: number; rating: number; comment: string | null; createdAt: string; propertyName: string | null }>;
  refunds: Array<{ id: number; amount: number; status: string; createdAt: string; bookingId: number }>;
  auditLog: Array<{ id: number; action: string; reason: string | null; createdAt: string }>;
};

const RISK_COLOR: Record<string, string> = {
  low: "#166534",
  medium: "#854d0e",
  high: "#991b1b",
};

export default function CustomerDetailSheet({
  customerId,
  open,
  onOpenChange,
  onUpdated,
}: {
  customerId: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: () => void;
}) {
  const [, navigate] = useLocation();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [detail, setDetail] = useState<DetailPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const [loyaltyDelta, setLoyaltyDelta] = useState("");
  const [error, setError] = useState("");

  const load = async (id: number) => {
    setLoading(true);
    setError("");
    try {
      const d = await apiFetch<DetailPayload>(`/admin/customers/${id}/detail`);
      setDetail(d);
      setNoteDraft(d.customer.adminNotes ?? "");
    } catch {
      setError(t("admin_customer_load_error"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && customerId) load(customerId);
  }, [open, customerId]);

  const metrics = useMemo(() => {
    if (!detail) return null;
    return computeCustomerMetrics(
      {
        totalBookings: detail.stats.totalBookings,
        completedStays: detail.stats.completedStays,
        cancelledBookings: detail.stats.cancelledBookings,
        totalSpend: detail.stats.totalSpend,
        reviewCount: detail.stats.reviewCount,
        refundCount: detail.stats.refundCount,
        status: detail.customer.status,
        loyaltyTier: detail.loyalty?.tierName,
        availableCredit: detail.loyalty?.availableCredit ?? 0,
      },
      detail.preferredLocations,
    );
  }, [detail]);

  const save = async (body: Record<string, unknown>) => {
    if (!customerId) return;
    setSaving(true);
    setError("");
    try {
      await apiFetch(`/admin/customers/${customerId}/review`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      await load(customerId);
      onUpdated();
      setLoyaltyDelta("");
    } catch {
      setError(t("admin_customer_save_error"));
    } finally {
      setSaving(false);
    }
  };

  const c = detail?.customer;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={lang === "ar" ? "left" : "right"}
        className="w-full sm:max-w-2xl overflow-y-auto p-0"
        style={{ background: "hsl(var(--background))" }}
      >
        {loading || !c ? (
          <div className="p-8 text-center text-sm" style={{ color: "var(--ink-soft)" }}>
            {loading ? t("admin_loading") : error || t("admin_no_customers")}
          </div>
        ) : (
          <>
            <div className="p-6 border-b" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }}>
              <SheetHeader className="text-start">
                <SheetTitle style={{ color: "var(--ink)" }}>{c.name}</SheetTitle>
                <SheetDescription className="flex flex-wrap gap-2 items-center">
                  <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{c.email}</span>
                  {c.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{c.phone}</span>}
                </SheetDescription>
              </SheetHeader>
              {metrics && (
                <div className="mt-4 rounded-xl p-4" style={{ background: "rgba(201,119,78,0.08)", border: "1px solid rgba(201,119,78,0.2)" }}>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase" style={{ color: "#C9774E" }}>{t("admin_customer_risk")}</p>
                      <p className="text-2xl font-bold" style={{ color: RISK_COLOR[metrics.riskLevel] }}>{metrics.riskScore}/100</p>
                      <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>
                        {t(`admin_customer_risk_${metrics.riskLevel}` as Parameters<typeof tr>[0])}
                      </p>
                    </div>
                    <div className="text-end text-xs" style={{ color: "var(--ink-soft)" }}>
                      <p>{t("admin_customer_tier")}: {detail.loyalty?.tierName ?? t("admin_customer_no_tier")}</p>
                      <p><Gift className="w-3 h-3 inline me-0.5" />{detail.loyalty?.availableCredit?.toFixed(2) ?? "0"} OMR</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Tabs defaultValue="overview" className="p-6">
              <TabsList className="w-full flex flex-wrap h-auto gap-1 mb-4" style={{ background: "rgba(var(--ink-rgb),0.04)" }}>
                {(["overview", "bookings", "loyalty", "notes"] as const).map((tab) => (
                  <TabsTrigger key={tab} value={tab} className="text-xs flex-1 min-w-[4rem]">
                    {t(`admin_customer_tab_${tab}` as Parameters<typeof tr>[0])}
                  </TabsTrigger>
                ))}
              </TabsList>

              <TabsContent value="overview" className="space-y-4 mt-0">
                {detail && metrics && (
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: t("admin_stat_bookings"), value: String(detail.stats.totalBookings) },
                      { label: t("admin_customer_completed"), value: String(detail.stats.completedStays) },
                      { label: t("admin_customer_cancelled"), value: String(detail.stats.cancelledBookings) },
                      { label: t("admin_customer_total_spend"), price: detail.stats.totalSpend },
                      { label: t("admin_customer_avg_value"), price: detail.stats.averageBookingValue },
                      { label: t("reviews_title"), value: String(detail.stats.reviewCount) },
                      { label: t("admin_customer_refunds"), value: String(detail.stats.refundCount) },
                    ].map((item) => (
                      <div key={item.label} className="rounded-xl p-3" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                        <p className="text-[10px] font-bold uppercase mb-1" style={{ color: "var(--ink-soft)" }}>{item.label}</p>
                        <p className="text-sm font-bold" style={{ color: "var(--ink)" }}>
                          {"price" in item && item.price != null ? <Price amount={item.price} /> : item.value}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
                {metrics && metrics.preferredLocations.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    <MapPin className="w-4 h-4" style={{ color: "#C9774E" }} />
                    {metrics.preferredLocations.map((city) => (
                      <span key={city} className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: "rgba(201,119,78,0.12)", color: "#C9774E" }}>{city}</span>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" disabled={saving} onClick={() => save({ status: c.status === "active" ? "inactive" : "active", adminNotes: noteDraft })}>
                    {c.status === "active"
                      ? <><UserX className="w-3.5 h-3.5 me-1" />{t("admin_deactivate")}</>
                      : <><CheckCircle className="w-3.5 h-3.5 me-1" />{t("admin_activate")}</>}
                  </Button>
                </div>
              </TabsContent>

              <TabsContent value="bookings" className="space-y-3 mt-0">
                {detail.recentBookings.map((b) => (
                  <button key={b.id} type="button" onClick={() => navigate(`/admin/bookings`)}
                    className="w-full flex justify-between text-sm p-3 rounded-xl text-start hover:bg-black/[0.02]"
                    style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                    <div>
                      <p className="font-semibold" style={{ color: "var(--ink)" }}>{b.propertyName ?? "—"}</p>
                      <p className="text-xs flex items-center gap-1" style={{ color: "var(--ink-soft)" }}>
                        <Calendar className="w-3 h-3" />{b.checkIn} → {b.checkOut} · {b.status}
                      </p>
                    </div>
                    <Price amount={b.totalPrice} />
                  </button>
                ))}
                {detail.recentBookings.length === 0 && (
                  <p className="text-sm text-center py-8" style={{ color: "var(--ink-soft)" }}>{t("admin_no_bookings")}</p>
                )}
                {detail.reviews.length > 0 && (
                  <div>
                    <p className="text-xs font-bold uppercase mb-2" style={{ color: "var(--ink-soft)" }}>{t("reviews_title")}</p>
                    {detail.reviews.map((r) => (
                      <div key={r.id} className="text-sm p-2 mb-2 rounded-lg" style={{ background: "rgba(var(--ink-rgb),0.03)" }}>
                        <p className="font-semibold flex items-center gap-1" style={{ color: "var(--ink)" }}>
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />{r.rating}/5 · {r.propertyName}
                        </p>
                        {r.comment && <p className="text-xs line-clamp-2" style={{ color: "var(--ink-soft)" }}>{r.comment}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="loyalty" className="space-y-4 mt-0">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl p-3" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                    <p className="text-[10px] font-bold uppercase mb-1" style={{ color: "var(--ink-soft)" }}>{t("admin_customer_available_credit")}</p>
                    <p className="font-bold" style={{ color: "var(--ink)" }}>{detail.loyalty?.availableCredit?.toFixed(2) ?? "0"} OMR</p>
                  </div>
                  <div className="rounded-xl p-3" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                    <p className="text-[10px] font-bold uppercase mb-1" style={{ color: "var(--ink-soft)" }}>{t("admin_customer_lifetime_spend")}</p>
                    <Price amount={detail.loyalty?.lifetimeSpend ?? detail.stats.totalSpend} />
                  </div>
                </div>
                <div className="flex gap-2 items-end">
                  <div className="flex-1">
                    <label className="text-[10px] font-bold uppercase block mb-1" style={{ color: "var(--ink-soft)" }}>{t("admin_customer_adjust_loyalty")}</label>
                    <Input type="number" step="0.1" value={loyaltyDelta} onChange={(e) => setLoyaltyDelta(e.target.value)} placeholder="± OMR" className="rounded-xl" />
                  </div>
                  <Button size="sm" disabled={saving || !loyaltyDelta} onClick={() => save({
                    loyaltyAdjustment: Number(loyaltyDelta),
                    loyaltyReason: t("admin_customer_loyalty_reason"),
                    adminNotes: noteDraft,
                  })}>
                    <Gift className="w-3.5 h-3.5 me-1" />{t("admin_customer_apply_credit")}
                  </Button>
                </div>
                {detail.refunds.length > 0 && (
                  <div>
                    <p className="text-xs font-bold uppercase mb-2" style={{ color: "var(--ink-soft)" }}>{t("admin_customer_refund_history")}</p>
                    {detail.refunds.map((r) => (
                      <div key={r.id} className="flex justify-between text-sm p-2 rounded-lg" style={{ background: "rgba(var(--ink-rgb),0.03)" }}>
                        <span style={{ color: "var(--ink)" }}>#{r.bookingId}</span>
                        <Price amount={r.amount} />
                      </div>
                    ))}
                  </div>
                )}
                {detail.auditLog.length > 0 && (
                  <div>
                    <p className="text-xs font-bold uppercase mb-2 flex items-center gap-1" style={{ color: "var(--ink-soft)" }}>
                      <Shield className="w-3 h-3" />{t("admin_customer_audit")}
                    </p>
                    {detail.auditLog.map((a) => (
                      <p key={a.id} className="text-xs p-2 rounded-lg mb-1" style={{ background: "rgba(var(--ink-rgb),0.03)", color: "var(--ink-soft)" }}>
                        {a.action} · {a.reason ?? "—"}
                      </p>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="notes" className="space-y-3 mt-0">
                <p className="text-xs font-bold uppercase flex items-center gap-2" style={{ color: "#C9774E" }}>
                  <FileText className="w-3.5 h-3.5" />{t("admin_bk_internal_note")}
                </p>
                <Textarea
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  className="min-h-28 rounded-xl bg-background"
                  style={{ borderColor: "rgba(var(--ink-rgb),0.14)" }}
                  placeholder={t("admin_customer_note_placeholder")}
                />
                <p className="text-xs" style={{ color: "var(--ink-soft)" }}>
                  {t("admin_col_joined")}: {new Date(c.createdAt).toLocaleDateString(lang === "ar" ? "ar-OM" : "en-GB")}
                </p>
                <Button size="sm" variant="outline" disabled={saving} onClick={() => save({ adminNotes: noteDraft })}>
                  {t("admin_bk_save_note")}
                </Button>
              </TabsContent>
            </Tabs>

            {error && <p className="px-6 pb-4 text-sm" style={{ color: "#991b1b" }}>{error}</p>}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
