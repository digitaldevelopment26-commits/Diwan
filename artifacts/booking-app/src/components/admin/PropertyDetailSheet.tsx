import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import {
  Building2, Star, MapPin, Image as ImageIcon, DollarSign, Calendar,
  User, CheckCircle, XCircle, Sparkles, FileText, BarChart3, ExternalLink,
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
import {
  APPROVAL_STEPS,
  checklistProgress,
  computePropertyHealth,
  mergeChecklist,
  type ApprovalStep,
  type PropertyAdminInput,
  type PropertyPerformance,
} from "@/lib/propertyAdmin";

type DetailPayload = {
  property: PropertyAdminInput & {
    id: number;
    hostName: string;
    featured: boolean;
    reviewCount: number;
    adminNotes?: string | null;
    approvalChecklist?: Record<string, boolean>;
    createdAt: string;
  };
  owner: { id: number; name: string; email: string | null; phone: string | null; status: string } | null;
  performance: PropertyPerformance;
  recentBookings: Array<{ id: number; guestName: string; checkIn: string; checkOut: string; totalPrice: number; status: string }>;
  reviews: Array<{ id: number; guestName: string; rating: number; comment: string; createdAt: string }>;
};

const STEP_LABELS: Record<ApprovalStep, Parameters<typeof tr>[0]> = {
  submitted: "admin_prop_step_submitted",
  basic_details: "admin_prop_step_basic",
  location_verified: "admin_prop_step_location",
  photos_reviewed: "admin_prop_step_photos",
  price_checked: "admin_prop_step_price",
  policies_reviewed: "admin_prop_step_policies",
  owner_verified: "admin_prop_step_owner",
  final_decision: "admin_prop_step_final",
};

const HEALTH_COLOR: Record<string, string> = {
  excellent: "#166534",
  good: "#C9774E",
  fair: "#854d0e",
  needs_work: "#991b1b",
};

export default function PropertyDetailSheet({
  propertyId,
  open,
  onOpenChange,
  onUpdated,
}: {
  propertyId: number | null;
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
  const [checklist, setChecklist] = useState<Record<ApprovalStep, boolean>>(
    () => mergeChecklist({}, "pending"),
  );
  const [error, setError] = useState("");

  const load = async (id: number) => {
    setLoading(true);
    setError("");
    try {
      const d = await apiFetch<DetailPayload>(`/admin/properties/${id}/detail`);
      setDetail(d);
      setNoteDraft(d.property.adminNotes ?? "");
      setChecklist(mergeChecklist(d.property.approvalChecklist, d.property.status));
    } catch {
      setError(t("admin_prop_load_error"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && propertyId) load(propertyId);
  }, [open, propertyId]);

  const health = useMemo(
    () => (detail ? computePropertyHealth(detail.property, detail.performance) : null),
    [detail],
  );

  const progress = checklistProgress(checklist);

  const saveReview = async (body: Record<string, unknown>) => {
    if (!propertyId) return;
    setSaving(true);
    setError("");
    try {
      await apiFetch(`/admin/properties/${propertyId}/review`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      await load(propertyId);
      onUpdated();
    } catch {
      setError(t("admin_prop_save_error"));
    } finally {
      setSaving(false);
    }
  };

  const toggleStep = (step: ApprovalStep) => {
    setChecklist((prev) => ({ ...prev, [step]: !prev[step] }));
  };

  const p = detail?.property;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={lang === "ar" ? "left" : "right"}
        className="w-full sm:max-w-2xl overflow-y-auto p-0"
        style={{ background: "hsl(var(--background))" }}
      >
        {loading || !p ? (
          <div className="p-8 text-center text-sm" style={{ color: "var(--ink-soft)" }}>
            {loading ? t("admin_loading") : error || t("admin_no_props")}
          </div>
        ) : (
          <>
            <div className="p-6 border-b" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }}>
              <SheetHeader className="text-start">
                <SheetTitle style={{ color: "var(--ink)" }}>{p.name}</SheetTitle>
                <SheetDescription>{p.city} · {p.type} · {p.status}</SheetDescription>
              </SheetHeader>
              {health && (
                <div className="mt-4 rounded-xl p-4" style={{ background: "rgba(201,119,78,0.08)", border: "1px solid rgba(201,119,78,0.2)" }}>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "#C9774E" }}>{t("admin_prop_health")}</p>
                      <p className="text-3xl font-bold" style={{ color: HEALTH_COLOR[health.status] }}>{health.score}/100</p>
                      <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{t(`admin_prop_health_${health.status}` as Parameters<typeof tr>[0])}</p>
                    </div>
                    <div className="text-end text-xs" style={{ color: "var(--ink-soft)" }}>
                      <p>{t("admin_prop_completeness")}: {health.completeness}%</p>
                      <p>{t("admin_prop_image_quality")}: {t(`admin_prop_img_${health.imageQuality}` as Parameters<typeof tr>[0])}</p>
                    </div>
                  </div>
                  {health.improvements.length > 0 && (
                    <p className="text-xs mt-2" style={{ color: "var(--ink-soft)" }}>
                      {t("admin_prop_needs_improvement")}: {health.improvements.map((k) => t(k as Parameters<typeof tr>[0])).join(" · ")}
                    </p>
                  )}
                </div>
              )}
            </div>

            <Tabs defaultValue="overview" className="p-6">
              <TabsList className="w-full flex flex-wrap h-auto gap-1 mb-4" style={{ background: "rgba(var(--ink-rgb),0.04)" }}>
                {(["overview", "photos", "approval", "performance", "notes"] as const).map((tab) => (
                  <TabsTrigger key={tab} value={tab} className="text-xs flex-1 min-w-[4.5rem]">
                    {t(`admin_prop_tab_${tab}` as Parameters<typeof tr>[0])}
                  </TabsTrigger>
                ))}
              </TabsList>

              <TabsContent value="overview" className="space-y-4 mt-0">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl p-3" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                    <p className="text-[10px] font-bold uppercase mb-1" style={{ color: "var(--ink-soft)" }}>{t("admin_night")}</p>
                    <Price amount={p.pricePerNight} />
                  </div>
                  <div className="rounded-xl p-3" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                    <p className="text-[10px] font-bold uppercase mb-1" style={{ color: "var(--ink-soft)" }}>{t("reviews_label")}</p>
                    <p className="font-bold flex items-center gap-1" style={{ color: "var(--ink)" }}><Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />{p.rating.toFixed(1)} ({p.reviewCount})</p>
                  </div>
                </div>
                <p className="text-sm line-clamp-4" style={{ color: "var(--ink-soft)" }}>{p.description}</p>
                <div className="flex items-start gap-2 text-sm">
                  <MapPin className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "#C9774E" }} />
                  <span style={{ color: "var(--ink)" }}>{p.address}, {p.city}</span>
                </div>
                {detail.owner && (
                  <div className="rounded-xl p-3" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                    <p className="text-xs font-bold uppercase mb-2" style={{ color: "#C9774E" }}>{t("admin_host_label")}</p>
                    <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{detail.owner.name}</p>
                    <p className="text-xs" style={{ color: "var(--ink-soft)" }}>{detail.owner.email} · {detail.owner.status}</p>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" disabled={saving} onClick={() => saveReview({ status: "approved", approvalChecklist: Object.fromEntries(APPROVAL_STEPS.map((s) => [s, true])) })}>
                    <CheckCircle className="w-3.5 h-3.5 me-1" />{t("admin_approve")}
                  </Button>
                  <Button size="sm" variant="outline" disabled={saving} onClick={() => saveReview({ status: "inactive" })}>
                    <XCircle className="w-3.5 h-3.5 me-1" />{t("admin_prop_reject")}
                  </Button>
                  <Button size="sm" variant="outline" disabled={saving} onClick={() => saveReview({ requestChanges: true, adminNotes: noteDraft })}>
                    {t("admin_prop_request_changes")}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => navigate(`/properties/${p.id}`)}>
                    <ExternalLink className="w-3.5 h-3.5 me-1" />{t("map_view_details")}
                  </Button>
                </div>
              </TabsContent>

              <TabsContent value="photos" className="mt-0">
                <div className="grid grid-cols-2 gap-2">
                  {p.images.map((src, i) => (
                    <div key={i} className="aspect-video rounded-xl overflow-hidden" style={{ border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                      <img src={src} alt="" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                    </div>
                  ))}
                  {p.images.length === 0 && (
                    <p className="col-span-2 text-sm text-center py-8" style={{ color: "var(--ink-soft)" }}>{t("admin_no_image")}</p>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="approval" className="space-y-4 mt-0">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{t("admin_prop_approval_progress")}</p>
                  <span className="text-sm font-bold" style={{ color: "#C9774E" }}>{progress}%</span>
                </div>
                <div className="space-y-2">
                  {APPROVAL_STEPS.map((step, i) => (
                    <label key={step} className="flex items-center gap-3 p-3 rounded-xl cursor-pointer" style={{ background: checklist[step] ? "rgba(201,119,78,0.08)" : "rgba(var(--ink-rgb),0.03)", border: "1px solid rgba(var(--ink-rgb),0.06)" }}>
                      <input type="checkbox" checked={checklist[step]} onChange={() => toggleStep(step)} className="rounded" />
                      <span className="text-xs font-bold w-5" style={{ color: "#C9774E" }}>{i + 1}</span>
                      <span className="text-sm flex-1" style={{ color: "var(--ink)" }}>{t(STEP_LABELS[step])}</span>
                    </label>
                  ))}
                </div>
                <Button size="sm" disabled={saving} onClick={() => saveReview({ approvalChecklist: checklist, adminNotes: noteDraft })}>
                  {t("admin_prop_save_checklist")}
                </Button>
              </TabsContent>

              <TabsContent value="performance" className="space-y-4 mt-0">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { icon: <Calendar className="w-4 h-4" />, label: t("admin_prop_bookings"), value: String(detail.performance.bookingCount) },
                    { icon: <DollarSign className="w-4 h-4" />, label: t("admin_total_revenue"), value: null, price: detail.performance.revenue },
                    { icon: <BarChart3 className="w-4 h-4" />, label: t("admin_kpi_occupancy"), value: `${detail.performance.occupancyRate}%` },
                    { icon: <User className="w-4 h-4" />, label: t("admin_prop_policies"), value: String(detail.performance.policyCount) },
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl p-3" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                      <div className="flex items-center gap-1.5 mb-1" style={{ color: "#C9774E" }}>{item.icon}<span className="text-[10px] font-bold uppercase">{item.label}</span></div>
                      <p className="text-lg font-bold" style={{ color: "var(--ink)" }}>
                        {"price" in item && item.price != null ? <Price amount={item.price} /> : item.value}
                      </p>
                    </div>
                  ))}
                </div>
                {detail.recentBookings.length > 0 && (
                  <div>
                    <p className="text-xs font-bold uppercase mb-2" style={{ color: "var(--ink-soft)" }}>{t("admin_recent_bookings")}</p>
                    <div className="space-y-2">
                      {detail.recentBookings.map((b) => (
                        <button key={b.id} type="button" onClick={() => navigate(`/bookings/${b.id}`)} className="w-full flex justify-between text-sm p-2 rounded-lg text-start hover:bg-black/[0.02]">
                          <span style={{ color: "var(--ink)" }}>{b.guestName} · {b.status}</span>
                          <Price amount={b.totalPrice} />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {detail.reviews.length > 0 && (
                  <div>
                    <p className="text-xs font-bold uppercase mb-2" style={{ color: "var(--ink-soft)" }}>{t("reviews_title")}</p>
                    {detail.reviews.slice(0, 3).map((r) => (
                      <div key={r.id} className="text-sm p-2 mb-2 rounded-lg" style={{ background: "rgba(var(--ink-rgb),0.03)" }}>
                        <p className="font-semibold" style={{ color: "var(--ink)" }}>{r.guestName} · {r.rating}/5</p>
                        <p className="text-xs line-clamp-2" style={{ color: "var(--ink-soft)" }}>{r.comment}</p>
                      </div>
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
                  placeholder={t("admin_prop_note_placeholder")}
                />
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" disabled={saving} onClick={() => saveReview({ adminNotes: noteDraft })}>
                    {t("admin_bk_save_note")}
                  </Button>
                  <Button size="sm" variant="outline" disabled={saving || p.featured} onClick={() => saveReview({ featured: true })}>
                    <Sparkles className="w-3.5 h-3.5 me-1" />{t("admin_prop_feature")}
                  </Button>
                  {p.featured && (
                    <span className="text-xs font-bold px-2 py-1 rounded-full" style={{ background: "rgba(201,119,78,0.15)", color: "#C9774E" }}>
                      {t("admin_prop_featured")}
                    </span>
                  )}
                </div>
              </TabsContent>
            </Tabs>

            {error && <p className="px-6 pb-4 text-sm" style={{ color: "#991b1b" }}>{error}</p>}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
