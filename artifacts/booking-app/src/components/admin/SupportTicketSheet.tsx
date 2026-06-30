import { useEffect, useState } from "react";
import { UserCheck, CheckCircle } from "lucide-react";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import { ticketPriorityStyle, ticketStatusStyle } from "@/lib/supportAdmin";

export type TicketRow = {
  id: number;
  ticketNumber: string;
  type: string;
  priority: string;
  status: string;
  subject: string;
  description: string;
  internalNotes: string | null;
  resolutionNotes: string | null;
  bookingId: number | null;
  createdAt: string;
  customerName: string | null;
  ownerName: string | null;
  propertyName: string | null;
  assignedAdminName: string | null;
};

export default function SupportTicketSheet({
  ticket,
  open,
  onOpenChange,
  onUpdated,
}: {
  ticket: TicketRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: () => void;
}) {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [internalDraft, setInternalDraft] = useState("");
  const [resolutionDraft, setResolutionDraft] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (ticket) {
      setInternalDraft(ticket.internalNotes ?? "");
      setResolutionDraft(ticket.resolutionNotes ?? "");
    }
  }, [ticket]);

  const update = async (body: Record<string, unknown>) => {
    if (!ticket) return;
    setSaving(true);
    try {
      await apiFetch(`/admin/support/tickets/${ticket.id}`, {
        method: "PATCH",
        body: JSON.stringify({ ...body, internalNotes: internalDraft, resolutionNotes: resolutionDraft }),
      });
      onUpdated();
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  const tk = ticket;
  const ps = tk ? ticketPriorityStyle(tk.priority) : null;
  const ss = tk ? ticketStatusStyle(tk.status) : null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side={lang === "ar" ? "left" : "right"} className="w-full sm:max-w-lg overflow-y-auto" style={{ background: "hsl(var(--background))" }}>
        {!tk ? null : (
          <>
            <SheetHeader className="text-start mb-4">
              <SheetTitle style={{ color: "var(--ink)" }}>{tk.ticketNumber}</SheetTitle>
              <SheetDescription>{tk.subject}</SheetDescription>
              <div className="flex flex-wrap gap-2 mt-2">
                {ps && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: ps.bg, color: ps.color }}>{t(`admin_sup_priority_${tk.priority}` as Parameters<typeof tr>[0])}</span>}
                {ss && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: ss.bg, color: ss.color }}>{t(`admin_sup_status_${tk.status}` as Parameters<typeof tr>[0])}</span>}
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: "rgba(201,119,78,0.12)", color: "#C9774E" }}>{t(`admin_sup_type_${tk.type}` as Parameters<typeof tr>[0])}</span>
              </div>
            </SheetHeader>

            <p className="text-sm mb-4" style={{ color: "var(--ink-soft)" }}>{tk.description}</p>
            <div className="text-xs space-y-1 mb-4" style={{ color: "var(--ink-soft)" }}>
              {tk.customerName && <p>{t("admin_customers")}: {tk.customerName}</p>}
              {tk.ownerName && <p>{t("admin_owners_label")}: {tk.ownerName}</p>}
              {tk.propertyName && <p>{t("property_col")}: {tk.propertyName}</p>}
              {tk.bookingId && <p>{t("admin_bk_detail")}: #{tk.bookingId}</p>}
              {tk.assignedAdminName && <p>{t("admin_sup_assigned")}: {tk.assignedAdminName}</p>}
            </div>

            <div className="space-y-3 mb-4">
              <Textarea value={internalDraft} onChange={(e) => setInternalDraft(e.target.value)} placeholder={t("admin_bk_internal_note")} className="min-h-20 rounded-xl" style={{ borderColor: "rgba(var(--ink-rgb),0.14)" }} />
              <Textarea value={resolutionDraft} onChange={(e) => setResolutionDraft(e.target.value)} placeholder={t("admin_sup_resolution")} className="min-h-20 rounded-xl" style={{ borderColor: "rgba(var(--ink-rgb),0.14)" }} />
            </div>

            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" disabled={saving} onClick={() => update({ assignToMe: true, status: "in_progress" })}><UserCheck className="w-3.5 h-3.5 me-1" />{t("admin_sup_assign_me")}</Button>
              <Button size="sm" variant="outline" disabled={saving} onClick={() => update({ status: "escalated" })}>{t("admin_sup_escalate")}</Button>
              <Button size="sm" disabled={saving} onClick={() => update({ status: "resolved" })}><CheckCircle className="w-3.5 h-3.5 me-1" />{t("admin_sup_resolve")}</Button>
              <Button size="sm" variant="outline" disabled={saving} onClick={() => update({ status: "closed" })}>{t("admin_sup_close")}</Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
