import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import {
  Building2, Star, Mail, Phone, CheckCircle, UserCheck, UserX,
  FileText, DollarSign, BarChart3, ExternalLink, Clock,
} from "lucide-react";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import Price from "@/components/Price";
import { computeOwnerMetrics } from "@/lib/userAdmin";

type DetailPayload = {
  owner: {
    id: number; name: string; email: string | null; phone: string | null;
    status: string; adminNotes?: string | null; createdAt: string;
  };
  properties: Array<{ id: number; name: string; city: string; status: string; rating: number; pricePerNight: number; featured: boolean }>;
  performance: {
    propertyTotal: number; propertyApproved: number; propertyPending: number;
    bookingCount: number; revenue: number; cancelledCount: number;
    avgRating: number; pendingPayout: number; commissionOwed: number; netPayout: number;
  };
  recentBookings: Array<{ id: number; guestName: string; checkIn: string; checkOut: string; totalPrice: number; status: string; propertyName: string }>;
  payoutHistory: Array<{ id: number; amount: number; status: string; method: string; paidAt: string | null; createdAt: string }>;
};

const VERIFY_COLOR: Record<string, string> = {
  verified: "#166534",
  pending: "#854d0e",
  unverified: "#991b1b",
};

export default function OwnerDetailSheet({
  ownerId,
  open,
  onOpenChange,
  onUpdated,
}: {
  ownerId: number | null;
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
  const [error, setError] = useState("");

  const load = async (id: number) => {
    setLoading(true);
    setError("");
    try {
      const d = await apiFetch<DetailPayload>(`/admin/owners/${id}/detail`);
      setDetail(d);
      setNoteDraft(d.owner.adminNotes ?? "");
    } catch {
      setError(t("admin_owner_load_error"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && ownerId) load(ownerId);
  }, [open, ownerId]);

  const metrics = useMemo(() => {
    if (!detail) return null;
    const p = detail.performance;
    return computeOwnerMetrics({
      propertyTotal: p.propertyTotal,
      propertyApproved: p.propertyApproved,
      propertyPending: p.propertyPending,
      bookingCount: p.bookingCount,
      revenue: p.revenue,
      cancelledCount: p.cancelledCount,
      avgRating: p.avgRating,
      pendingPayout: p.pendingPayout,
      status: detail.owner.status,
      hasPhone: !!detail.owner.phone,
    });
  }, [detail]);

  const save = async (body: Record<string, unknown>) => {
    if (!ownerId) return;
    setSaving(true);
    setError("");
    try {
      await apiFetch(`/admin/owners/${ownerId}/review`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      await load(ownerId);
      onUpdated();
    } catch {
      setError(t("admin_owner_save_error"));
    } finally {
      setSaving(false);
    }
  };

  const o = detail?.owner;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={lang === "ar" ? "left" : "right"}
        className="w-full sm:max-w-2xl overflow-y-auto p-0"
        style={{ background: "hsl(var(--background))" }}
      >
        {loading || !o ? (
          <div className="p-8 text-center text-sm" style={{ color: "var(--ink-soft)" }}>
            {loading ? t("admin_loading") : error || t("admin_no_owners")}
          </div>
        ) : (
          <>
            <div className="p-6 border-b" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }}>
              <SheetHeader className="text-start">
                <SheetTitle style={{ color: "var(--ink)" }}>{o.name}</SheetTitle>
                <SheetDescription className="flex flex-wrap gap-2 items-center">
                  <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{o.email}</span>
                  {o.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{o.phone}</span>}
                </SheetDescription>
              </SheetHeader>
              {metrics && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full" style={{ background: o.status === "active" ? "#dcfce7" : "#fee2e2", color: o.status === "active" ? "#166534" : "#991b1b" }}>
                    {o.status === "active" ? t("admin_status_active") : t("admin_status_inactive")}
                  </span>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full" style={{ background: "rgba(201,119,78,0.12)", color: VERIFY_COLOR[metrics.verificationStatus] }}>
                    {t(`admin_owner_verify_${metrics.verificationStatus}` as Parameters<typeof tr>[0])}
                  </span>
                </div>
              )}
            </div>

            <Tabs defaultValue="overview" className="p-6">
              <TabsList className="w-full flex flex-wrap h-auto gap-1 mb-4" style={{ background: "rgba(var(--ink-rgb),0.04)" }}>
                {(["overview", "properties", "payouts", "notes"] as const).map((tab) => (
                  <TabsTrigger key={tab} value={tab} className="text-xs flex-1 min-w-[4rem]">
                    {t(`admin_owner_tab_${tab}` as Parameters<typeof tr>[0])}
                  </TabsTrigger>
                ))}
              </TabsList>

              <TabsContent value="overview" className="space-y-4 mt-0">
                {detail && metrics && (
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: t("admin_owner_props"), value: `${detail.performance.propertyApproved}/${detail.performance.propertyTotal}` },
                      { label: t("admin_stat_bookings"), value: String(detail.performance.bookingCount) },
                      { label: t("admin_total_revenue"), price: detail.performance.revenue },
                      { label: t("admin_owner_commission"), price: detail.performance.commissionOwed },
                      { label: t("admin_owner_net_payout"), price: detail.performance.netPayout },
                      { label: t("admin_owner_pending_payout"), price: detail.performance.pendingPayout },
                      { label: t("admin_owner_avg_rating"), value: detail.performance.avgRating.toFixed(1), icon: <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> },
                      { label: t("admin_owner_response_rate"), value: `${metrics.responseRate}%` },
                      { label: t("admin_owner_response_time"), value: `${metrics.responseTimeHours}h` },
                      { label: t("admin_owner_cancel_rate"), value: `${metrics.cancellationRate}%` },
                    ].map((item) => (
                      <div key={item.label} className="rounded-xl p-3" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                        <p className="text-[10px] font-bold uppercase mb-1" style={{ color: "var(--ink-soft)" }}>{item.label}</p>
                        <p className="text-sm font-bold flex items-center gap-1" style={{ color: "var(--ink)" }}>
                          {"price" in item && item.price != null ? <Price amount={item.price} /> : <>{item.icon}{item.value}</>}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" disabled={saving} onClick={() => save({ verify: true, adminNotes: noteDraft })}>
                    <UserCheck className="w-3.5 h-3.5 me-1" />{t("admin_owner_verify_btn")}
                  </Button>
                  <Button size="sm" variant="outline" disabled={saving} onClick={() => save({ status: o.status === "active" ? "inactive" : "active", adminNotes: noteDraft })}>
                    {o.status === "active"
                      ? <><UserX className="w-3.5 h-3.5 me-1" />{t("admin_deactivate")}</>
                      : <><CheckCircle className="w-3.5 h-3.5 me-1" />{t("admin_activate")}</>}
                  </Button>
                </div>
              </TabsContent>

              <TabsContent value="properties" className="space-y-2 mt-0">
                {detail.properties.map((p) => (
                  <button key={p.id} type="button" onClick={() => navigate(`/admin/properties`)}
                    className="w-full flex items-center justify-between p-3 rounded-xl text-start hover:bg-black/[0.02]"
                    style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                    <div>
                      <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{p.name}</p>
                      <p className="text-xs" style={{ color: "var(--ink-soft)" }}>{p.city} · {p.status}</p>
                    </div>
                    <div className="flex items-center gap-2 text-xs" style={{ color: "var(--ink-soft)" }}>
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />{p.rating.toFixed(1)}
                      <ExternalLink className="w-3.5 h-3.5" style={{ color: "#C9774E" }} />
                    </div>
                  </button>
                ))}
                {detail.properties.length === 0 && (
                  <p className="text-sm text-center py-8" style={{ color: "var(--ink-soft)" }}>{t("admin_no_props")}</p>
                )}
              </TabsContent>

              <TabsContent value="payouts" className="space-y-3 mt-0">
                {detail.recentBookings.length > 0 && (
                  <div>
                    <p className="text-xs font-bold uppercase mb-2" style={{ color: "var(--ink-soft)" }}>{t("admin_recent_bookings")}</p>
                    {detail.recentBookings.map((b) => (
                      <button key={b.id} type="button" onClick={() => navigate(`/admin/bookings`)}
                        className="w-full flex justify-between text-sm p-2 rounded-lg text-start hover:bg-black/[0.02]">
                        <span style={{ color: "var(--ink)" }}>{b.guestName} · {b.propertyName}</span>
                        <Price amount={b.totalPrice} />
                      </button>
                    ))}
                  </div>
                )}
                {detail.payoutHistory.length > 0 && (
                  <div>
                    <p className="text-xs font-bold uppercase mb-2" style={{ color: "var(--ink-soft)" }}>{t("admin_owner_payout_history")}</p>
                    {detail.payoutHistory.map((p) => (
                      <div key={p.id} className="flex justify-between text-sm p-2 rounded-lg" style={{ background: "rgba(var(--ink-rgb),0.03)" }}>
                        <span style={{ color: "var(--ink)" }}>{p.method} · {p.status}</span>
                        <Price amount={p.amount} />
                      </div>
                    ))}
                  </div>
                )}
                {detail.payoutHistory.length === 0 && detail.recentBookings.length === 0 && (
                  <p className="text-sm text-center py-8" style={{ color: "var(--ink-soft)" }}>{t("admin_owner_no_payouts")}</p>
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
                  placeholder={t("admin_owner_note_placeholder")}
                />
                <div className="grid grid-cols-2 gap-2 text-xs" style={{ color: "var(--ink-soft)" }}>
                  <p><BarChart3 className="w-3 h-3 inline me-1" />{t("admin_owner_contract")}: {metrics ? t(`admin_owner_doc_${metrics.contractStatus}` as Parameters<typeof tr>[0]) : "—"}</p>
                  <p><DollarSign className="w-3 h-3 inline me-1" />{t("admin_owner_bank")}: {metrics ? t(`admin_owner_bank_${metrics.bankDetailsStatus}` as Parameters<typeof tr>[0]) : "—"}</p>
                  <p><Building2 className="w-3 h-3 inline me-1" />{t("admin_owner_documents")}: {metrics ? t(`admin_owner_docs_${metrics.documentsStatus}` as Parameters<typeof tr>[0]) : "—"}</p>
                  <p><Clock className="w-3 h-3 inline me-1" />{t("admin_col_joined")}: {new Date(o.createdAt).toLocaleDateString(lang === "ar" ? "ar-OM" : "en-GB")}</p>
                </div>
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
