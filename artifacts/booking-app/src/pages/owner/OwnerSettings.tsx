import { useCallback, useEffect, useState } from "react";
import { Settings, Bell, CreditCard, Users, Shield } from "lucide-react";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";
import { apiFetch } from "@/lib/api";
import OwnerLayout, { OwnerPageHeader } from "@/components/owner/OwnerLayout";
import { Button } from "@/components/ui/button";
import { ownerFieldClass, ownerFieldTextareaClass } from "@/lib/ownerFormStyles";

type SettingsPayload = {
  profile: { id: number; name: string; email: string | null; phone: string | null; avatarUrl: string | null; role: string; createdAt: string };
  settings: {
    businessName: string | null;
    businessPhone: string | null;
    businessEmail: string | null;
    payoutMethod: string | null;
    payoutDetails: string | null;
    preferredLanguage: string | null;
    notifyNewBooking: boolean;
    notifyBookingCancelled: boolean;
    notifyPayment: boolean;
    notifyCheckIn: boolean;
    notifyCheckOut: boolean;
    notifyMessages: boolean;
    notifyReviews: boolean;
    notifyPayouts: boolean;
    notifyAdmin: boolean;
    defaultCheckInInstructions: string | null;
    defaultCancellationPolicy: string | null;
    teamMembersNote: string | null;
  };
  meta: { propertyCount: number; teamPlaceholder: boolean };
};

const NOTIFY_KEYS = [
  { key: "notifyNewBooking", label: "owner_set_notify_booking" },
  { key: "notifyBookingCancelled", label: "owner_set_notify_cancel" },
  { key: "notifyPayment", label: "owner_set_notify_payment" },
  { key: "notifyCheckIn", label: "owner_set_notify_checkin" },
  { key: "notifyCheckOut", label: "owner_set_notify_checkout" },
  { key: "notifyMessages", label: "owner_set_notify_messages" },
  { key: "notifyReviews", label: "owner_set_notify_reviews" },
  { key: "notifyPayouts", label: "owner_set_notify_payouts" },
  { key: "notifyAdmin", label: "owner_set_notify_admin" },
] as const;

export default function OwnerSettings() {
  const { lang, toggleLang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [data, setData] = useState<SettingsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    businessName: "",
    businessPhone: "",
    businessEmail: "",
    payoutMethod: "bank_transfer",
    payoutDetails: "",
    preferredLanguage: "en",
    defaultCheckInInstructions: "",
    defaultCancellationPolicy: "",
    teamMembersNote: "",
    notifyNewBooking: true,
    notifyBookingCancelled: true,
    notifyPayment: true,
    notifyCheckIn: true,
    notifyCheckOut: true,
    notifyMessages: true,
    notifyReviews: true,
    notifyPayouts: true,
    notifyAdmin: true,
  });

  const load = useCallback(() => {
    setLoading(true);
    apiFetch<SettingsPayload>("/owner/settings")
      .then((d) => {
        setData(d);
        setForm({
          name: d.profile.name,
          phone: d.profile.phone ?? "",
          businessName: d.settings.businessName ?? "",
          businessPhone: d.settings.businessPhone ?? "",
          businessEmail: d.settings.businessEmail ?? "",
          payoutMethod: d.settings.payoutMethod ?? "bank_transfer",
          payoutDetails: d.settings.payoutDetails ?? "",
          preferredLanguage: d.settings.preferredLanguage ?? "en",
          defaultCheckInInstructions: d.settings.defaultCheckInInstructions ?? "",
          defaultCancellationPolicy: d.settings.defaultCancellationPolicy ?? "",
          teamMembersNote: d.settings.teamMembersNote ?? "",
          notifyNewBooking: d.settings.notifyNewBooking,
          notifyBookingCancelled: d.settings.notifyBookingCancelled,
          notifyPayment: d.settings.notifyPayment,
          notifyCheckIn: d.settings.notifyCheckIn,
          notifyCheckOut: d.settings.notifyCheckOut,
          notifyMessages: d.settings.notifyMessages,
          notifyReviews: d.settings.notifyReviews,
          notifyPayouts: d.settings.notifyPayouts,
          notifyAdmin: d.settings.notifyAdmin,
        });
      })
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    setSaving(true);
    setSaved(false);
    try {
      await apiFetch("/owner/settings", { method: "PATCH", body: JSON.stringify(form) });
      if (form.preferredLanguage !== lang && (form.preferredLanguage === "en" || form.preferredLanguage === "ar")) {
        if ((form.preferredLanguage === "ar" && lang === "en") || (form.preferredLanguage === "en" && lang === "ar")) {
          toggleLang();
        }
      }
      setSaved(true);
      load();
    } finally {
      setSaving(false);
    }
  };

  return (
    <OwnerLayout>
      <OwnerPageHeader
        eyebrow={t("owner_portal_pro")}
        title={t("owner_mod_settings_title")}
        subtitle={t("owner_mod_settings_desc")}
        actions={
          <Button size="sm" className="rounded-xl" disabled={saving} onClick={save}>
            {saving ? t("admin_loading") : t("owner_set_save")}
          </Button>
        }
      />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {loading ? (
          <p className="text-center py-16 opacity-60">{t("admin_loading")}</p>
        ) : (
          <>
            {saved && (
              <p className="text-sm px-4 py-2 rounded-xl" style={{ background: "rgba(34,197,94,0.12)", color: "#166534" }}>
                {t("owner_set_saved")}
              </p>
            )}

            <Section icon={<Settings className="w-4 h-4" />} title={t("owner_set_profile")}>
              <Field label={t("owner_set_name")} value={form.name} onChange={(v) => setForm((f) => ({ ...f, name: v }))} />
              <Field label={t("owner_set_email")} value={data?.profile.email ?? ""} readOnly />
              <Field label={t("owner_set_phone")} value={form.phone} onChange={(v) => setForm((f) => ({ ...f, phone: v }))} />
            </Section>

            <Section icon={<Settings className="w-4 h-4" />} title={t("owner_set_business")}>
              <Field label={t("owner_set_business_name")} value={form.businessName} onChange={(v) => setForm((f) => ({ ...f, businessName: v }))} />
              <Field label={t("owner_set_business_phone")} value={form.businessPhone} onChange={(v) => setForm((f) => ({ ...f, businessPhone: v }))} />
              <Field label={t("owner_set_business_email")} value={form.businessEmail} onChange={(v) => setForm((f) => ({ ...f, businessEmail: v }))} />
            </Section>

            <Section icon={<CreditCard className="w-4 h-4" />} title={t("owner_set_payout")}>
              <select value={form.payoutMethod} onChange={(e) => setForm((f) => ({ ...f, payoutMethod: e.target.value }))}
                className={ownerFieldClass}>
                <option value="bank_transfer">{t("owner_set_payout_bank")}</option>
                <option value="mobile_wallet">{t("owner_set_payout_wallet")}</option>
              </select>
              <textarea
                value={form.payoutDetails}
                onChange={(e) => setForm((f) => ({ ...f, payoutDetails: e.target.value }))}
                rows={3}
                placeholder={t("owner_set_payout_ph")}
                className={`${ownerFieldTextareaClass} mt-2`}
              />
              <p className="text-xs opacity-50 mt-1">{t("owner_set_payout_note")}</p>
            </Section>

            <Section icon={<Bell className="w-4 h-4" />} title={t("owner_set_notifications")}>
              <div className="space-y-2">
                {NOTIFY_KEYS.map(({ key, label }) => (
                  <label key={key} className="flex items-center justify-between gap-3 text-sm cursor-pointer py-1">
                    <span>{t(label)}</span>
                    <input
                      type="checkbox"
                      checked={form[key]}
                      onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.checked }))}
                    />
                  </label>
                ))}
              </div>
            </Section>

            <Section icon={<Settings className="w-4 h-4" />} title={t("owner_set_defaults")}>
              <label className="text-xs font-bold opacity-60">{t("owner_set_lang")}</label>
              <select value={form.preferredLanguage} onChange={(e) => setForm((f) => ({ ...f, preferredLanguage: e.target.value }))}
                className={`${ownerFieldClass} mt-1 mb-3`}>
                <option value="en">English</option>
                <option value="ar">العربية</option>
              </select>
              <label className="text-xs font-bold opacity-60">{t("owner_set_checkin_default")}</label>
              <textarea value={form.defaultCheckInInstructions} onChange={(e) => setForm((f) => ({ ...f, defaultCheckInInstructions: e.target.value }))}
                rows={3} className={`${ownerFieldTextareaClass} mt-1 mb-3`} />
              <label className="text-xs font-bold opacity-60">{t("owner_set_cancel_default")}</label>
              <textarea value={form.defaultCancellationPolicy} onChange={(e) => setForm((f) => ({ ...f, defaultCancellationPolicy: e.target.value }))}
                rows={2} className={`${ownerFieldTextareaClass} mt-1`} />
            </Section>

            <Section icon={<Users className="w-4 h-4" />} title={t("owner_set_team")}>
              <textarea
                value={form.teamMembersNote}
                onChange={(e) => setForm((f) => ({ ...f, teamMembersNote: e.target.value }))}
                rows={2}
                placeholder={t("owner_set_team_ph")}
                className={ownerFieldTextareaClass}
              />
              <p className="text-xs opacity-50 mt-1">{t("owner_set_team_note")}</p>
            </Section>

            <Section icon={<Shield className="w-4 h-4" />} title={t("owner_set_security")}>
              <p className="text-sm opacity-70">{t("owner_set_security_note")}</p>
              <p className="text-xs opacity-50 mt-2">
                {t("owner_set_member_since")}: {data?.profile.createdAt ? new Date(data.profile.createdAt).toLocaleDateString(lang === "ar" ? "ar-OM" : "en-GB") : "—"}
              </p>
            </Section>
          </>
        )}
      </div>
    </OwnerLayout>
  );
}

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl p-5 space-y-3" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
      <h3 className="font-semibold text-sm flex items-center gap-2" style={{ color: "var(--ink)" }}>
        <span className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "rgba(201,119,78,0.12)", color: "#C9774E" }}>{icon}</span>
        {title}
      </h3>
      {children}
    </div>
  );
}

function Field({ label, value, onChange, readOnly }: { label: string; value: string; onChange?: (v: string) => void; readOnly?: boolean }) {
  return (
    <div>
      <label className="text-xs font-bold opacity-60">{label}</label>
      <input
        value={value}
        readOnly={readOnly}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        className="w-full text-sm px-3 py-2 rounded-xl border outline-none mt-1"
        style={{ borderColor: "rgba(var(--ink-rgb),0.16)", color: "var(--ink)", background: readOnly ? "rgba(var(--ink-rgb),0.04)" : "rgba(var(--ink-rgb),0.03)" }}
      />
    </div>
  );
}
