import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  Calendar, User, Building2, CreditCard, Clock, Mail, Phone,
  CheckCircle, XCircle, RefreshCw, FileText, ExternalLink,
} from "lucide-react";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import Price from "@/components/Price";
import {
  buildBookingTimeline,
  getAllowedStatusTargets,
  getNights,
  type PaymentRow,
} from "@/lib/bookingAdmin";

const TIMELINE_KEYS: Record<string, Parameters<typeof tr>[0]> = {
  booking_created: "admin_tl_booking_created",
  payment_initiated: "admin_tl_payment_initiated",
  payment_confirmed: "admin_tl_payment_confirmed",
  payment_failed: "admin_tl_payment_failed",
  owner_notified: "admin_tl_owner_notified",
  checked_in: "admin_tl_checked_in",
  checked_out: "admin_tl_checked_out",
  booking_completed: "admin_tl_booking_completed",
  booking_cancelled: "admin_tl_booking_cancelled",
  refund_requested: "admin_tl_refund_requested",
  refund_processed: "admin_tl_refund_processed",
};

type DetailPayload = {
  booking: {
    id: number;
    guestName: string;
    guestEmail: string;
    guestPhone?: string | null;
    checkIn: string;
    checkOut: string;
    guests: number;
    numberOfNights?: number;
    serviceFee?: number;
    totalPrice: number;
    status: string;
    paymentStatus: string;
    notes?: string | null;
    createdAt: string;
    property?: { name: string; city: string; hostName?: string; address?: string } | null;
  };
  owner: { id: number; name: string; email: string; phone: string | null } | null;
  payments: PaymentRow[];
  financials: { gross: number; commission: number; ownerPayout: number };
};

const STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  confirmed: { bg: "#dcfce7", color: "#166534" },
  held: { bg: "#fef9c3", color: "#854d0e" },
  pending_payment: { bg: "#fef9c3", color: "#854d0e" },
  checked_in: { bg: "#dbeafe", color: "#1e40af" },
  completed: { bg: "#dbeafe", color: "#1e40af" },
  cancelled: { bg: "#fee2e2", color: "#991b1b" },
  expired: { bg: "#fee2e2", color: "#991b1b" },
  payment_failed: { bg: "#fee2e2", color: "#991b1b" },
  refunded: { bg: "#f3e8ff", color: "#7e22ce" },
};

const QUICK_ACTIONS: Array<{
  status?: string;
  paymentStatus?: string;
  labelKey: Parameters<typeof tr>[0];
  variant?: "default" | "outline" | "destructive";
}> = [
  { status: "confirmed", paymentStatus: "paid", labelKey: "admin_bk_action_confirm" },
  { status: "checked_in", labelKey: "admin_bk_action_checkin" },
  { status: "completed", labelKey: "admin_bk_action_complete" },
  { paymentStatus: "paid", labelKey: "admin_bk_action_mark_paid" },
  { status: "cancelled", labelKey: "admin_bk_action_cancel", variant: "destructive" },
  { status: "refunded", paymentStatus: "refunded", labelKey: "admin_bk_action_refund", variant: "outline" },
];

export default function BookingDetailSheet({
  bookingId,
  open,
  onOpenChange,
  onUpdated,
}: {
  bookingId: number | null;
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

  useEffect(() => {
    if (!open || !bookingId) return;
    setLoading(true);
    setError("");
    apiFetch<DetailPayload>(`/admin/bookings/${bookingId}/detail`)
      .then((d) => {
        setDetail(d);
        setNoteDraft(d.booking.notes ?? "");
      })
      .catch(() => setError(t("admin_bk_load_error")))
      .finally(() => setLoading(false));
  }, [open, bookingId, t]);

  const applyUpdate = async (body: { status?: string; paymentStatus?: string; notes?: string }) => {
    if (!bookingId) return;
    setSaving(true);
    setError("");
    try {
      await apiFetch(`/bookings/${bookingId}/status`, { method: "PATCH", body: JSON.stringify(body) });
      const refreshed = await apiFetch<DetailPayload>(`/admin/bookings/${bookingId}/detail`);
      setDetail(refreshed);
      setNoteDraft(refreshed.booking.notes ?? "");
      onUpdated();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t("admin_bk_update_error"));
    } finally {
      setSaving(false);
    }
  };

  const b = detail?.booking;
  const nights = b ? (b.numberOfNights || getNights(b.checkIn, b.checkOut)) : 0;
  const timeline = b ? buildBookingTimeline(b as any, detail?.payments ?? []) : [];
  const allowed = b ? new Set(getAllowedStatusTargets(b.status)) : new Set<string>();

  const formatDt = (v: string) =>
    new Date(v).toLocaleString(lang === "ar" ? "ar-OM-u-nu-latn" : "en-OM", {
      dateStyle: "medium", timeStyle: "short",
    });

  const statusStyle = STATUS_STYLE[b?.status ?? ""] ?? { bg: "rgba(var(--ink-rgb),0.08)", color: "var(--ink)" };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={lang === "ar" ? "left" : "right"}
        className="w-full sm:max-w-xl overflow-y-auto"
        style={{ background: "hsl(var(--background))" }}
      >
        <SheetHeader className="text-start pb-4 border-b" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }}>
          <SheetTitle style={{ color: "var(--ink)" }}>
            {b ? `${t("admin_bk_detail")} #${b.id}` : t("admin_bk_detail")}
          </SheetTitle>
          <SheetDescription>
            {b ? `DIWAN-${String(b.id).padStart(6, "0")}` : ""}
          </SheetDescription>
        </SheetHeader>

        {loading ? (
          <div className="py-16 text-center text-sm" style={{ color: "var(--ink-soft)" }}>{t("admin_loading")}</div>
        ) : !b ? (
          <div className="py-16 text-center text-sm" style={{ color: "var(--ink-soft)" }}>{error || t("booking_not_found")}</div>
        ) : (
          <div className="space-y-5 py-4">
            <div className="flex flex-wrap gap-2">
              <span className="text-xs font-bold px-2.5 py-1 rounded-full" style={{ background: statusStyle.bg, color: statusStyle.color }}>
                {b.status}
              </span>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full" style={{ background: "rgba(var(--ink-rgb),0.06)", color: "var(--ink-soft)" }}>
                {t("admin_bk_payment")}: {b.paymentStatus}
              </span>
            </div>

            {/* Customer */}
            <section className="rounded-xl p-4" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <p className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: "#C9774E" }}>{t("guest_info")}</p>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2"><User className="w-4 h-4" style={{ color: "var(--ink-soft)" }} /><span style={{ color: "var(--ink)" }}>{b.guestName}</span></div>
                <div className="flex items-center gap-2"><Mail className="w-4 h-4" style={{ color: "var(--ink-soft)" }} /><span style={{ color: "var(--ink-soft)" }}>{b.guestEmail}</span></div>
                {b.guestPhone && <div className="flex items-center gap-2"><Phone className="w-4 h-4" style={{ color: "var(--ink-soft)" }} /><span>{b.guestPhone}</span></div>}
              </div>
            </section>

            {/* Property & owner */}
            <section className="rounded-xl p-4" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <p className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: "#C9774E" }}>{t("admin_bk_property_owner")}</p>
              <div className="flex items-start gap-2 mb-2">
                <Building2 className="w-4 h-4 mt-0.5" style={{ color: "#C9774E" }} />
                <div>
                  <p className="font-semibold text-sm" style={{ color: "var(--ink)" }}>{b.property?.name ?? "—"}</p>
                  <p className="text-xs" style={{ color: "var(--ink-soft)" }}>{b.property?.city}</p>
                </div>
              </div>
              {detail?.owner && (
                <p className="text-xs" style={{ color: "var(--ink-soft)" }}>
                  {t("admin_host_label")}: {detail.owner.name} · {detail.owner.email}
                </p>
              )}
            </section>

            {/* Stay */}
            <section className="rounded-xl p-4 grid grid-cols-2 gap-3" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <div>
                <p className="text-[10px] font-bold uppercase mb-1" style={{ color: "var(--ink-soft)" }}>{t("check_in_label")}</p>
                <p className="text-sm font-semibold flex items-center gap-1" style={{ color: "var(--ink)" }}><Calendar className="w-3.5 h-3.5" />{b.checkIn}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase mb-1" style={{ color: "var(--ink-soft)" }}>{t("check_out_label")}</p>
                <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{b.checkOut}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase mb-1" style={{ color: "var(--ink-soft)" }}>{t("duration")}</p>
                <p className="text-sm font-semibold">{nights} {t("nights_pl")}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase mb-1" style={{ color: "var(--ink-soft)" }}>{t("guests_label")}</p>
                <p className="text-sm font-semibold">{b.guests}</p>
              </div>
            </section>

            {/* Financials */}
            <section className="rounded-xl p-4" style={{ background: "rgba(201,119,78,0.06)", border: "1px solid rgba(201,119,78,0.2)" }}>
              <p className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: "#C9774E" }}>{t("admin_bk_financials")}</p>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span style={{ color: "var(--ink-soft)" }}>{t("admin_bk_gross")}</span><Price amount={detail!.financials.gross} /></div>
                <div className="flex justify-between"><span style={{ color: "var(--ink-soft)" }}>{t("admin_bk_commission")}</span><Price amount={detail!.financials.commission} /></div>
                <div className="flex justify-between font-bold pt-2 border-t" style={{ borderColor: "rgba(var(--ink-rgb),0.08)", color: "var(--ink)" }}>
                  <span>{t("admin_bk_owner_payout")}</span><Price amount={detail!.financials.ownerPayout} />
                </div>
              </div>
            </section>

            {/* Timeline */}
            <section className="rounded-xl p-4" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <p className="text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-2" style={{ color: "#C9774E" }}>
                <Clock className="w-3.5 h-3.5" />{t("admin_bk_timeline")}
              </p>
              <div className="space-y-3">
                {timeline.map((ev, i) => (
                  <div key={ev.id} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className="w-2 h-2 rounded-full mt-1.5" style={{ background: "#C9774E" }} />
                      {i < timeline.length - 1 && <div className="w-px flex-1 min-h-4" style={{ background: "rgba(var(--ink-rgb),0.12)" }} />}
                    </div>
                    <div className="pb-2">
                      <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{TIMELINE_KEYS[ev.key] ? t(TIMELINE_KEYS[ev.key]) : ev.key}</p>
                      <p className="text-[11px]" style={{ color: "var(--ink-soft)" }}>{formatDt(ev.at)}{ev.detail ? ` · ${ev.detail}` : ""}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Payments log */}
            {(detail?.payments.length ?? 0) > 0 && (
              <section className="rounded-xl p-4" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <p className="text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-2" style={{ color: "#C9774E" }}>
                  <CreditCard className="w-3.5 h-3.5" />{t("admin_bk_payment_log")}
                </p>
                <div className="space-y-2">
                  {detail!.payments.map((p) => (
                    <div key={p.id} className="flex justify-between text-sm py-2 border-b last:border-0" style={{ borderColor: "rgba(var(--ink-rgb),0.06)" }}>
                      <span style={{ color: "var(--ink-soft)" }}>{p.method} · {p.status}</span>
                      <Price amount={p.amount} />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Internal note */}
            <section className="rounded-xl p-4" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <p className="text-xs font-bold uppercase tracking-wider mb-2 flex items-center gap-2" style={{ color: "#C9774E" }}>
                <FileText className="w-3.5 h-3.5" />{t("admin_bk_internal_note")}
              </p>
              <Textarea
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                className="min-h-20 rounded-xl bg-background mb-2"
                style={{ borderColor: "rgba(var(--ink-rgb),0.14)" }}
                placeholder={t("admin_bk_note_placeholder")}
              />
              <Button size="sm" variant="outline" disabled={saving} onClick={() => applyUpdate({ notes: noteDraft })}>
                {t("admin_bk_save_note")}
              </Button>
            </section>

            {/* Quick actions */}
            <section>
              <p className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: "var(--ink-soft)" }}>{t("admin_bk_actions")}</p>
              <div className="flex flex-wrap gap-2">
                {QUICK_ACTIONS.filter((a) => !a.status || allowed.has(a.status)).map((action) => (
                  <Button
                    key={action.labelKey}
                    size="sm"
                    variant={action.variant ?? "outline"}
                    disabled={saving}
                    onClick={() => applyUpdate({
                      ...(action.status ? { status: action.status } : {}),
                      ...(action.paymentStatus ? { paymentStatus: action.paymentStatus } : {}),
                    })}
                  >
                    {t(action.labelKey)}
                  </Button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                <Button size="sm" variant="outline" className="gap-1.5" onClick={() => navigate(`/bookings/${b.id}`)}>
                  <ExternalLink className="w-3.5 h-3.5" />{t("view_booking_btn")}
                </Button>
                <Button size="sm" variant="outline" disabled={saving} onClick={() => {
                  apiFetch(`/admin/bookings/${b.id}/detail`).then(setDetail).catch(() => {});
                }}>
                  <RefreshCw className="w-3.5 h-3.5" />
                </Button>
              </div>
            </section>

            {error && (
              <p className="text-sm flex items-center gap-2" style={{ color: "#991b1b" }}>
                <XCircle className="w-4 h-4" />{error}
              </p>
            )}
            {saving && (
              <p className="text-sm flex items-center gap-2" style={{ color: "var(--ink-soft)" }}>
                <CheckCircle className="w-4 h-4" />{t("admin_saving")}
              </p>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
