import { useEffect, useState } from "react";
import { CheckCircle, PauseCircle, XCircle, FileText } from "lucide-react";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import Price from "@/components/Price";
import { payoutStatusStyle } from "@/lib/financeAdmin";

export type PayoutRow = {
  id: number;
  bookingId: number;
  grossAmount: number;
  commissionAmount: number;
  netAmount: number;
  status: string;
  bankStatus: string;
  paymentRef: string | null;
  adminNotes: string | null;
  payoutDate: string | null;
  createdAt: string;
  ownerName: string;
  ownerEmail: string | null;
  propertyName: string;
  guestName: string;
  checkIn: string;
};

export default function PayoutDetailSheet({
  payout,
  open,
  onOpenChange,
  onUpdated,
}: {
  payout: PayoutRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: () => void;
}) {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [noteDraft, setNoteDraft] = useState("");
  const [refDraft, setRefDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (payout) {
      setNoteDraft(payout.adminNotes ?? "");
      setRefDraft(payout.paymentRef ?? "");
    }
  }, [payout]);

  const save = async (body: Record<string, unknown>) => {
    if (!payout) return;
    setSaving(true);
    setError("");
    try {
      await apiFetch(`/admin/finance/payouts/${payout.id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      onUpdated();
      onOpenChange(false);
    } catch {
      setError(t("admin_fin_payout_save_error"));
    } finally {
      setSaving(false);
    }
  };

  const p = payout;
  const sl = p ? payoutStatusStyle(p.status) : null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={lang === "ar" ? "left" : "right"}
        className="w-full sm:max-w-lg overflow-y-auto"
        style={{ background: "hsl(var(--background))" }}
      >
        {!p ? null : (
          <>
            <SheetHeader className="text-start mb-4">
              <SheetTitle style={{ color: "var(--ink)" }}>
                {t("admin_fin_payout_ref")} #{p.bookingId}
              </SheetTitle>
              <SheetDescription>
                {p.ownerName} · {p.propertyName}
              </SheetDescription>
              {sl && (
                <span className="inline-block text-xs font-bold px-2.5 py-1 rounded-full mt-2" style={{ background: sl.bg, color: sl.color }}>
                  {t(`admin_fin_payout_${p.status}` as Parameters<typeof tr>[0])}
                </span>
              )}
            </SheetHeader>

            <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
              {[
                { label: t("admin_fin_gross"), price: p.grossAmount },
                { label: t("admin_kpi_commission"), price: p.commissionAmount },
                { label: t("admin_owner_net_payout"), price: p.netAmount },
                { label: t("admin_fin_bank_status"), text: t(`admin_owner_bank_${p.bankStatus}` as Parameters<typeof tr>[0]) },
              ].map((item) => (
                <div key={item.label} className="rounded-xl p-3" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                  <p className="text-[10px] font-bold uppercase mb-1" style={{ color: "var(--ink-soft)" }}>{item.label}</p>
                  <p className="font-bold" style={{ color: "var(--ink)" }}>
                    {"price" in item ? <Price amount={item.price!} /> : item.text}
                  </p>
                </div>
              ))}
            </div>

            <p className="text-xs mb-4" style={{ color: "var(--ink-soft)" }}>
              {p.guestName} · {p.checkIn}
            </p>

            <div className="space-y-3 mb-4">
              <div>
                <label className="text-[10px] font-bold uppercase block mb-1" style={{ color: "var(--ink-soft)" }}>{t("admin_fin_payment_ref")}</label>
                <Input value={refDraft} onChange={(e) => setRefDraft(e.target.value)} className="rounded-xl" placeholder="REF-..." />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase block mb-1 flex items-center gap-1" style={{ color: "var(--ink-soft)" }}>
                  <FileText className="w-3 h-3" />{t("admin_bk_internal_note")}
                </label>
                <Textarea value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} className="min-h-24 rounded-xl" style={{ borderColor: "rgba(var(--ink-rgb),0.14)" }} />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={saving || p.status === "approved"} onClick={() => save({ status: "approved", adminNotes: noteDraft, paymentRef: refDraft })}>
                <CheckCircle className="w-3.5 h-3.5 me-1" />{t("admin_fin_approve_payout")}
              </Button>
              <Button size="sm" variant="outline" disabled={saving || p.status === "paid"} onClick={() => save({ markPaid: true, adminNotes: noteDraft, paymentRef: refDraft })}>
                {t("admin_fin_mark_paid")}
              </Button>
              <Button size="sm" variant="outline" disabled={saving || p.status === "on_hold"} onClick={() => save({ status: "on_hold", adminNotes: noteDraft, paymentRef: refDraft })}>
                <PauseCircle className="w-3.5 h-3.5 me-1" />{t("admin_fin_hold_payout")}
              </Button>
              <Button size="sm" variant="outline" disabled={saving} onClick={() => save({ status: "failed", adminNotes: noteDraft, paymentRef: refDraft })}>
                <XCircle className="w-3.5 h-3.5 me-1" />{t("admin_fin_fail_payout")}
              </Button>
            </div>

            {error && <p className="mt-3 text-sm" style={{ color: "#991b1b" }}>{error}</p>}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
