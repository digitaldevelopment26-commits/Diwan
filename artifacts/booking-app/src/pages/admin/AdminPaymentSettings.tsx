import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, Save, Loader2, CheckCircle, CreditCard, TestTube } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";

interface Settings {
  gateway?: string;
  api_key?: string;
  secret_key?: string;
  publishable_key?: string;
  test_mode?: string;
  currency?: string;
  commission_pct?: string;
  service_fee?: string;
}

export default function AdminPaymentSettings() {
  const [, navigate] = useLocation();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);

  const [settings, setSettings] = useState<Settings>({
    gateway: "thawani",
    test_mode: "true",
    currency: "OMR",
    commission_pct: "0",
    service_fee: "2.500",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<Settings>("/payment-settings")
      .then((data) => setSettings((prev) => ({ ...prev, ...data })))
      .catch(() => setError("Failed to load settings"))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    setError("");
    try {
      const updated = await apiFetch<Settings>("/payment-settings", {
        method: "PATCH",
        body: JSON.stringify(settings),
      });
      setSettings((prev) => ({ ...prev, ...updated }));
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e: any) {
      setError(e?.message ?? "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const set = (key: keyof Settings, value: string) =>
    setSettings((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="min-h-screen pb-16" style={{ background: "var(--page-gradient)" }}>
      {/* Header */}
      <div className="py-8 px-4" style={{ background: "linear-gradient(135deg, #2A1D14 0%, #14110D 100%)" }}>
        <div className="max-w-3xl mx-auto">
          <button
            onClick={() => navigate("/admin/dashboard")}
            className="flex items-center gap-2 mb-4 text-sm transition-opacity hover:opacity-75"
            style={{ color: "rgba(245,237,228,0.75)" }}
          >
            <ArrowLeft className="w-4 h-4" />
            {t("admin_back_dash")}
          </button>
          <p className="text-xs font-bold tracking-[0.3em] uppercase mb-1" style={{ color: "#C9774E" }}>
            {t("admin_super_admin")}
          </p>
          <h1 className="text-2xl font-bold text-white" >
            {t("pay_settings_title")}
          </h1>
          <p className="text-sm mt-1" style={{ color: "rgba(245,237,228,0.65)" }}>{t("pay_settings_sub")}</p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 pt-8 space-y-6">
        {loading && (
          <div className="text-center py-12">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-3" style={{ color: "#C9774E" }} />
            <p style={{ color: "var(--ink-soft)" }}>{t("admin_loading_pay")}</p>
          </div>
        )}

        {!loading && (
          <>
            {/* Gateway selection */}
            <div className="rounded-2xl p-6 space-y-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "rgba(201,119,78,0.10)", color: "#C9774E" }}>
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold" style={{ color: "var(--ink)" }}>
                    {t("admin_gateway_config")}
                  </h2>
                  <p className="text-sm" style={{ color: "var(--ink-soft)" }}>{t("admin_gateway_config_sub")}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-semibold uppercase tracking-wide mb-1.5 block" style={{ color: "var(--ink-soft)" }}>
                    {t("gateway_label")}
                  </Label>
                  <Select value={settings.gateway ?? "thawani"} onValueChange={(v) => set("gateway", v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="thawani">{t("gateway_thawani")}</SelectItem>
                      <SelectItem value="tap">{t("gateway_tap")}</SelectItem>
                      <SelectItem value="paytabs">{t("gateway_paytabs")}</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs mt-1" style={{ color: "var(--ink-soft)" }}>
                    {settings.gateway === "thawani" && "Thawani — Oman's leading payment gateway (recommended)"}
                    {settings.gateway === "tap" && "Tap Payments — GCC-wide card & digital wallet support"}
                    {settings.gateway === "paytabs" && "PayTabs — Multi-currency regional payment gateway"}
                  </p>
                </div>

                <div>
                  <Label className="text-xs font-semibold uppercase tracking-wide mb-1.5 block" style={{ color: "var(--ink-soft)" }}>
                    {t("test_mode_label")}
                  </Label>
                  <Select value={settings.test_mode ?? "true"} onValueChange={(v) => set("test_mode", v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">{t("test_mode_on")}</SelectItem>
                      <SelectItem value="false">{t("test_mode_off")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {settings.test_mode === "true" && (
                <div className="rounded-xl p-3 flex items-start gap-2" style={{ background: "#fef9c3", border: "1px solid #fde047" }}>
                  <TestTube className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "#854d0e" }} />
                  <p className="text-xs" style={{ color: "#854d0e" }}>
                    {t("admin_test_mode_warn")}
                  </p>
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <Label className="text-xs font-semibold uppercase tracking-wide mb-1.5 block" style={{ color: "var(--ink-soft)" }}>
                    {t("api_key_label")}
                  </Label>
                  <Input
                    value={settings.api_key ?? ""}
                    onChange={(e) => set("api_key", e.target.value)}
                    placeholder={
                      settings.gateway === "thawani" ? "thawani_test_key_..." :
                      settings.gateway === "tap" ? "pk_test_..." : "PT_KEY_..."
                    }
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold uppercase tracking-wide mb-1.5 block" style={{ color: "var(--ink-soft)" }}>
                    {t("secret_key_label")}
                  </Label>
                  <Input
                    type="password"
                    value={settings.secret_key ?? ""}
                    onChange={(e) => set("secret_key", e.target.value)}
                    placeholder="Never exposed to frontend — stored securely"
                  />
                </div>

                {settings.gateway === "thawani" && (
                  <div>
                    <Label className="text-xs font-semibold uppercase tracking-wide mb-1.5 block" style={{ color: "var(--ink-soft)" }}>
                      {t("publishable_key_lbl")} <span className="text-muted-foreground">(Thawani only)</span>
                    </Label>
                    <Input
                      value={settings.publishable_key ?? ""}
                      onChange={(e) => set("publishable_key", e.target.value)}
                      placeholder="publishable_test_key_..."
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Fees section */}
            <div className="rounded-2xl p-6 space-y-5" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
              <h2 className="font-bold" style={{ color: "var(--ink)" }}>
                {t("admin_fees_title")}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <Label className="text-xs font-semibold uppercase tracking-wide mb-1.5 block" style={{ color: "var(--ink-soft)" }}>
                    {t("currency_label")}
                  </Label>
                  <Select value={settings.currency ?? "OMR"} onValueChange={(v) => set("currency", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="OMR">OMR — Omani Rial</SelectItem>
                      <SelectItem value="SAR">SAR — Saudi Riyal</SelectItem>
                      <SelectItem value="AED">AED — UAE Dirham</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-xs font-semibold uppercase tracking-wide mb-1.5 block" style={{ color: "var(--ink-soft)" }}>
                    {t("service_fee_lbl")}
                  </Label>
                  <Input
                    type="number"
                    step="0.001"
                    min="0"
                    value={settings.service_fee ?? "2.500"}
                    onChange={(e) => set("service_fee", e.target.value)}
                  />
                  <p className="text-xs mt-1" style={{ color: "var(--ink-soft)" }}>{t("admin_service_fee_hint")}</p>
                </div>

                <div>
                  <Label className="text-xs font-semibold uppercase tracking-wide mb-1.5 block" style={{ color: "var(--ink-soft)" }}>
                    {t("commission_label")}
                  </Label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={settings.commission_pct ?? "0"}
                    onChange={(e) => set("commission_pct", e.target.value)}
                  />
                  <p className="text-xs mt-1" style={{ color: "var(--ink-soft)" }}>{t("admin_commission_hint")}</p>
                </div>
              </div>
            </div>

            {/* Save */}
            {error && (
              <div className="rounded-xl p-4 text-sm" style={{ background: "rgba(248,113,113,0.10)", border: "1px solid rgba(248,113,113,0.3)", color: "#fca5a5" }}>
                {error}
              </div>
            )}

            <div className="flex items-center gap-4">
              <Button
                onClick={handleSave}
                disabled={saving}
                className="h-11 px-8 font-semibold"
                style={{ background: "linear-gradient(135deg, #C9774E 0%, #A85D38 100%)", color: "#1A140F" }}
              >
                {saving
                  ? <><Loader2 className="w-4 h-4 me-2 animate-spin" />{t("saving")}</>
                  : <><Save className="w-4 h-4 me-2" />{t("save_pay_settings")}</>
                }
              </Button>
              {saved && (
                <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: "#22c55e" }}>
                  <CheckCircle className="w-4 h-4" />
                  {t("pay_settings_saved")}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
