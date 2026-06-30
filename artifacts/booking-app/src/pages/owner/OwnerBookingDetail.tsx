import { useEffect, useState } from "react";
import { useLocation, useRoute } from "wouter";
import { ArrowLeft, MessageSquare } from "lucide-react";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import { apiFetch } from "@/lib/api";
import Price from "@/components/Price";
import OwnerLayout, { OwnerPageHeader } from "@/components/owner/OwnerLayout";
import { Button } from "@/components/ui/button";

type BookingDetail = {
  id: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string | null;
  checkIn: string;
  checkOut: string;
  guests: number;
  numberOfNights: number;
  nightPrice: number;
  totalPrice: number;
  commission: number;
  ownerPayout: number;
  discountAmount: number;
  status: string;
  paymentStatus: string;
  notes: string | null;
  createdAt: string;
  propertyName: string | null;
  propertyCity: string | null;
  timeline: Array<{ type: string; at: string; label: string }>;
  payout: { status: string; netAmount: number } | null;
};

export default function OwnerBookingDetail() {
  const [, params] = useRoute("/owner/bookings/:id");
  const bookingId = params?.id;
  const [, navigate] = useLocation();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [data, setData] = useState<BookingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!bookingId) return;
    apiFetch<BookingDetail>(`/owner/bookings/${bookingId}`)
      .then((d) => { setData(d); setNotes(d.notes ?? ""); })
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [bookingId]);

  const saveNotes = async () => {
    if (!bookingId) return;
    setSaving(true);
    try {
      await apiFetch(`/owner/bookings/${bookingId}/notes`, {
        method: "PATCH",
        body: JSON.stringify({ notes }),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <OwnerLayout>
      <OwnerPageHeader
        eyebrow={t("owner_portal_pro")}
        title={data ? `${t("owner_booking_detail")} #${data.id}` : t("owner_booking_detail")}
        subtitle={data?.propertyName ?? ""}
        actions={
          <button type="button" onClick={() => navigate("/owner/bookings")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold"
            style={{ background: "rgba(245,237,228,0.1)", color: "#F5EDE4", border: "1px solid rgba(245,237,228,0.15)" }}>
            <ArrowLeft className="w-4 h-4" />{t("owner_back_bookings")}
          </button>
        }
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {loading ? (
          <p className="text-center py-16" style={{ color: "var(--ink-soft)" }}>{t("admin_loading")}</p>
        ) : !data ? (
          <p className="text-center py-16" style={{ color: "var(--ink-soft)" }}>{t("owner_booking_not_found")}</p>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <section className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <h2 className="font-bold mb-4" style={{ color: "var(--ink)" }}>{t("owner_guest_details")}</h2>
                <dl className="space-y-2 text-sm">
                  <div><dt className="text-xs font-bold uppercase" style={{ color: "var(--ink-soft)" }}>{t("owner_guest_name")}</dt><dd style={{ color: "var(--ink)" }}>{data.guestName}</dd></div>
                  <div><dt className="text-xs font-bold uppercase" style={{ color: "var(--ink-soft)" }}>{t("owner_guest_email")}</dt><dd style={{ color: "var(--ink)" }}>{data.guestEmail}</dd></div>
                  {data.guestPhone && <div><dt className="text-xs font-bold uppercase" style={{ color: "var(--ink-soft)" }}>{t("owner_guest_phone")}</dt><dd style={{ color: "var(--ink)" }}>{data.guestPhone}</dd></div>}
                  <div><dt className="text-xs font-bold uppercase" style={{ color: "var(--ink-soft)" }}>{t("owner_stay_dates")}</dt><dd style={{ color: "var(--ink)" }}>{data.checkIn} → {data.checkOut} ({data.numberOfNights} {t("nights_pl")})</dd></div>
                  <div><dt className="text-xs font-bold uppercase" style={{ color: "var(--ink-soft)" }}>{t("owner_guests_count")}</dt><dd style={{ color: "var(--ink)" }}>{data.guests}</dd></div>
                </dl>
              </section>

              <section className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <h2 className="font-bold mb-4" style={{ color: "var(--ink)" }}>{t("owner_payment_summary")}</h2>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between"><dt style={{ color: "var(--ink-soft)" }}>{t("total_revenue")}</dt><dd className="font-bold"><Price amount={data.totalPrice} /></dd></div>
                  <div className="flex justify-between"><dt style={{ color: "var(--ink-soft)" }}>{t("owner_platform_commission")}</dt><dd><Price amount={data.commission} /></dd></div>
                  {data.discountAmount > 0 && <div className="flex justify-between"><dt style={{ color: "var(--ink-soft)" }}>{t("owner_discounts")}</dt><dd><Price amount={data.discountAmount} /></dd></div>}
                  <div className="flex justify-between pt-2 border-t" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }}>
                    <dt className="font-bold" style={{ color: "var(--ink)" }}>{t("owner_net_payout")}</dt>
                    <dd className="font-bold" style={{ color: "#C9774E" }}><Price amount={data.ownerPayout} /></dd>
                  </div>
                  {data.payout && (
                    <p className="text-xs" style={{ color: "var(--ink-soft)" }}>{t("owner_payout_status")}: {data.payout.status}</p>
                  )}
                </dl>
              </section>
            </div>

            <section className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <h2 className="font-bold mb-4" style={{ color: "var(--ink)" }}>{t("owner_timeline")}</h2>
              <div className="space-y-3">
                {data.timeline.map((ev, i) => (
                  <div key={i} className="flex gap-3 items-start">
                    <div className="w-2 h-2 rounded-full mt-2 shrink-0" style={{ background: "#C9774E" }} />
                    <div>
                      <p className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{t(ev.label as Parameters<typeof tr>[0])}</p>
                      <p className="text-xs" style={{ color: "var(--ink-soft)" }}>
                        {new Date(ev.at).toLocaleString(lang === "ar" ? "ar-OM" : "en-GB")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl p-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <h2 className="font-bold mb-3" style={{ color: "var(--ink)" }}>{t("owner_internal_notes")}</h2>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
                className="w-full rounded-xl px-3 py-2 text-sm outline-none resize-y"
                style={{ border: "1px solid rgba(var(--ink-rgb),0.16)", background: "var(--surface)", color: "var(--ink)" }}
                placeholder={t("owner_notes_placeholder")}
              />
              <div className="flex gap-2 mt-3">
                <Button size="sm" onClick={saveNotes} disabled={saving} className="rounded-xl">{t("owner_save_notes")}</Button>
                <Button size="sm" variant="outline" onClick={() => navigate("/owner/messages")} className="rounded-xl">
                  <MessageSquare className="w-3.5 h-3.5 me-1" />{t("owner_message_guest")}
                </Button>
              </div>
            </section>
          </>
        )}
      </div>
    </OwnerLayout>
  );
}
