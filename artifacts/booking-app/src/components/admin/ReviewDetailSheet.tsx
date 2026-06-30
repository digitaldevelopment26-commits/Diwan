import { useEffect, useState } from "react";
import { Star, CheckCircle, EyeOff, XCircle, Flag } from "lucide-react";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import { reviewStatusStyle } from "@/lib/reviewAdmin";

export type ReviewRow = {
  id: number;
  rating: number;
  comment: string | null;
  guestName: string;
  status: string;
  reportCount: number;
  adminReply: string | null;
  adminNotes: string | null;
  createdAt: string;
  bookingId: number | null;
  propertyName: string | null;
  city: string | null;
  ownerName: string | null;
  customerName: string | null;
  customerEmail: string | null;
};

export default function ReviewDetailSheet({
  review,
  open,
  onOpenChange,
  onUpdated,
}: {
  review: ReviewRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: () => void;
}) {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [replyDraft, setReplyDraft] = useState("");
  const [noteDraft, setNoteDraft] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (review) {
      setReplyDraft(review.adminReply ?? "");
      setNoteDraft(review.adminNotes ?? "");
    }
  }, [review]);

  const moderate = async (body: Record<string, unknown>) => {
    if (!review) return;
    setSaving(true);
    try {
      await apiFetch(`/admin/reviews/${review.id}/moderate`, {
        method: "PATCH",
        body: JSON.stringify({ ...body, adminReply: replyDraft, adminNotes: noteDraft }),
      });
      onUpdated();
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  const r = review;
  const sl = r ? reviewStatusStyle(r.status) : null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side={lang === "ar" ? "left" : "right"} className="w-full sm:max-w-lg overflow-y-auto" style={{ background: "hsl(var(--background))" }}>
        {!r ? null : (
          <>
            <SheetHeader className="text-start mb-4">
              <SheetTitle className="flex items-center gap-2" style={{ color: "var(--ink)" }}>
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />{r.rating}/5
              </SheetTitle>
              <SheetDescription>{r.propertyName} · {r.city}</SheetDescription>
              {sl && (
                <span className="inline-block text-xs font-bold px-2 py-0.5 rounded-full mt-1" style={{ background: sl.bg, color: sl.color }}>
                  {t(`admin_rev_status_${r.status}` as Parameters<typeof tr>[0])}
                </span>
              )}
            </SheetHeader>

            <p className="text-sm mb-4" style={{ color: "var(--ink)" }}>{r.comment || t("admin_rev_no_comment")}</p>
            <div className="text-xs space-y-1 mb-4" style={{ color: "var(--ink-soft)" }}>
              <p>{t("admin_rev_customer")}: {r.customerName ?? r.guestName} {r.customerEmail ? `· ${r.customerEmail}` : ""}</p>
              <p>{t("admin_host_label")}: {r.ownerName ?? "—"}</p>
              {r.bookingId && <p>{t("admin_fin_payout_ref")}: #{r.bookingId}</p>}
              {r.reportCount > 0 && <p>{t("admin_rev_reports")}: {r.reportCount}</p>}
            </div>

            <div className="space-y-3 mb-4">
              <Textarea value={replyDraft} onChange={(e) => setReplyDraft(e.target.value)} placeholder={t("admin_rev_admin_reply")} className="min-h-20 rounded-xl" style={{ borderColor: "rgba(var(--ink-rgb),0.14)" }} />
              <Textarea value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} placeholder={t("admin_rev_mod_note")} className="min-h-20 rounded-xl" style={{ borderColor: "rgba(var(--ink-rgb),0.14)" }} />
            </div>

            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={saving} onClick={() => moderate({ status: "approved" })}><CheckCircle className="w-3.5 h-3.5 me-1" />{t("admin_rev_approve")}</Button>
              <Button size="sm" variant="outline" disabled={saving} onClick={() => moderate({ status: "hidden" })}><EyeOff className="w-3.5 h-3.5 me-1" />{t("admin_rev_hide")}</Button>
              <Button size="sm" variant="outline" disabled={saving} onClick={() => moderate({ status: "rejected" })}><XCircle className="w-3.5 h-3.5 me-1" />{t("admin_rev_reject")}</Button>
              <Button size="sm" variant="outline" disabled={saving} onClick={() => moderate({ report: true })}><Flag className="w-3.5 h-3.5 me-1" />{t("admin_rev_report")}</Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
