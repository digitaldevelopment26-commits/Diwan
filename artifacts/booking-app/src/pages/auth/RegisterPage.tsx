import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";

type Step    = "details" | "otp";
type Channel = "whatsapp" | "sms";

const COUNTRY_CODES = [
  { code: "+968", flag: "🇴🇲", en: "Oman",         ar: "عُمان" },
  { code: "+966", flag: "🇸🇦", en: "Saudi Arabia", ar: "السعودية" },
  { code: "+971", flag: "🇦🇪", en: "UAE",           ar: "الإمارات" },
  { code: "+965", flag: "🇰🇼", en: "Kuwait",        ar: "الكويت" },
  { code: "+973", flag: "🇧🇭", en: "Bahrain",       ar: "البحرين" },
  { code: "+974", flag: "🇶🇦", en: "Qatar",         ar: "قطر" },
  { code: "+44",  flag: "🇬🇧", en: "UK",            ar: "بريطانيا" },
  { code: "+1",   flag: "🇺🇸", en: "USA",           ar: "أمريكا" },
  { code: "+91",  flag: "🇮🇳", en: "India",         ar: "الهند" },
];

const RESEND_SECONDS = 60;

export default function RegisterPage() {
  const { sendOtp, verifyOtp } = useAuth();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [, navigate] = useLocation();

  const [step, setStep]         = useState<Step>("details");
  const [name, setName]         = useState("");
  const [countryCode, setCC]    = useState("+968");
  const [localNumber, setLocal] = useState("");
  const [role, setRole]         = useState("customer");
  const [otp, setOtp]           = useState("");
  const [devOtp, setDevOtp]     = useState<string | null>(null);
  const [channel, setChannel]   = useState<Channel>("whatsapp");
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const phone = countryCode + localNumber.replace(/\s/g, "");
  const isRtl = lang === "ar";

  const startTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setResendTimer(RESEND_SECONDS);
    timerRef.current = setInterval(() => {
      setResendTimer(prev => {
        if (prev <= 1) { clearInterval(timerRef.current!); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  useEffect(() => {
    if (step === "otp") startTimer();
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [step]);

  const doSendOtp = async (ch: Channel, isResend = false) => {
    if (!isResend) {
      if (name.trim().length < 2) { setError(t("auth_enter_name")); return; }
      if (!localNumber.trim())    { setError(t("auth_enter_phone")); return; }
    }
    setError("");
    setLoading(true);
    try {
      const res = await sendOtp(phone, name.trim(), role, ch);
      if (res.devOtp) setDevOtp(res.devOtp);
      setChannel(ch);
      if (step !== "otp") setStep("otp");
      else startTimer();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t("auth_failed_send"));
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await verifyOtp(phone, otp);
      if (user.role === "owner") navigate("/owner/dashboard");
      else navigate("/customer/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t("auth_failed_verify"));
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = { borderColor: "rgba(var(--ink-rgb),0.15)", background: "rgba(var(--ink-rgb),0.05)", color: "var(--ink)" };
  const labelStyle = { color: "var(--ink-soft)" };

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      className="min-h-screen flex items-center justify-center px-4 py-8"
      style={{ background: "var(--page-gradient)" }}
    >
      <div className="w-full max-w-md">

        {/* Logo */}
        <div className="text-center mb-8">
          <Link href="/">
            <span style={{ fontSize: 28, color: "var(--ink)", letterSpacing: "0.1em", fontFamily: "'Fraunces', Georgia, serif", fontWeight: 700 }}>DIWAN</span>
            <span className="mx-2" style={{ color: "#C9774E" }}>·</span>
            <span style={{ fontSize: 22, color: "#C9774E", fontFamily: "'IBM Plex Sans Arabic', sans-serif" }}>ديوان</span>
          </Link>
          <p className="text-sm mt-1 tracking-widest uppercase" style={{ color: "rgba(232,193,112,0.7)" }}>STAYS</p>
        </div>

        <div className="rounded-3xl p-8" style={{ background: "var(--surface)", boxShadow: "0 24px 60px rgba(0,0,0,0.5)", borderTop: "3px solid #C9774E" }}>

          {/* Step indicator */}
          <div className="flex items-center gap-2 mb-6">
            {([
              { key: "auth_step_details" as const, forStep: "details" },
              { key: "auth_step_verify" as const,  forStep: "otp" },
            ]).map(({ key, forStep }, i) => {
              const active = step === forStep;
              const done   = i === 0 && step === "otp";
              return (
                <div key={key} className="flex items-center gap-2 flex-1 last:flex-none">
                  <div className="flex items-center gap-1.5">
                    <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                      style={{ background: (active || done) ? "#C9774E" : "rgba(var(--ink-rgb),0.10)", color: (active || done) ? "#1A140F" : "var(--ink-soft)" }}>
                      {done ? "✓" : i + 1}
                    </div>
                    <span className="text-xs font-semibold" style={{ color: active ? "var(--gold)" : "var(--ink-soft)" }}>{t(key)}</span>
                  </div>
                  {i === 0 && <div className="flex-1 h-px mx-2" style={{ background: step === "otp" ? "#C9774E" : "rgba(var(--ink-rgb),0.10)" }} />}
                </div>
              );
            })}
          </div>

          {/* ── STEP 1: Details ───────────────────────────────────────────── */}
          {step === "details" && (
            <>
              <h2 className="text-2xl font-bold mb-1" >
                {t("auth_create_account")}
              </h2>
              <p className="text-sm mb-6" style={labelStyle}>{t("auth_register_subtitle")}</p>

              {error && (
                <div className="mb-4 px-4 py-3 rounded-xl text-sm" style={{ background: "rgba(248,113,113,0.10)", border: "1px solid rgba(248,113,113,0.3)", color: "#fca5a5" }}>{error}</div>
              )}

              <div className="space-y-4">
                {/* Role toggle */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider mb-2" style={labelStyle}>{t("auth_i_am")}</label>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { value: "customer", labelKey: "auth_role_guest" as const },
                      { value: "owner",    labelKey: "auth_role_owner" as const },
                    ].map(opt => (
                      <button key={opt.value} type="button" onClick={() => setRole(opt.value)}
                        className="py-2.5 px-3 rounded-xl border text-sm font-semibold transition-all"
                        style={{ borderColor: role === opt.value ? "#C9774E" : "rgba(var(--ink-rgb),0.15)", background: role === opt.value ? "#C9774E" : "rgba(var(--ink-rgb),0.05)", color: role === opt.value ? "#1A140F" : "var(--ink)" }}>
                        {t(opt.labelKey)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Name */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={labelStyle}>{t("auth_full_name")}</label>
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    required
                    placeholder={t("auth_name_ph")}
                    className="w-full px-4 py-3 rounded-xl border text-sm outline-none"
                    style={inputStyle}
                  />
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={labelStyle}>{t("auth_wa_number")}</label>
                  <div className="flex gap-2">
                    <select
                      value={countryCode}
                      onChange={e => setCC(e.target.value)}
                      className="px-3 py-3 rounded-xl border text-sm outline-none"
                      style={{ ...inputStyle, minWidth: 120, flexShrink: 0 }}
                    >
                      {COUNTRY_CODES.map(c => (
                        <option key={c.code} value={c.code}>{c.flag} {c.code}</option>
                      ))}
                    </select>
                    <input
                      type="tel"
                      value={localNumber}
                      onChange={e => setLocal(e.target.value)}
                      placeholder="9XXX XXXX"
                      className="flex-1 px-4 py-3 rounded-xl border text-sm outline-none"
                      style={inputStyle}
                    />
                  </div>
                  <p className="mt-1.5 text-xs" style={labelStyle}>{t("auth_wa_must_linked")}</p>
                </div>

                <button
                  onClick={() => doSendOtp("whatsapp")}
                  disabled={loading}
                  className="w-full py-3 rounded-xl text-sm font-bold tracking-wide flex items-center justify-center gap-2"
                  style={{ background: loading ? "rgba(var(--ink-rgb),0.10)" : "linear-gradient(135deg, #C9774E 0%, #A85D38 100%)", color: loading ? "var(--ink-soft)" : "#1A140F", opacity: loading ? 0.7 : 1 }}
                >
                  {loading ? t("auth_sending") : <><span>💬</span> {t("auth_send_code")}</>}
                </button>
              </div>
            </>
          )}

          {/* ── STEP 2: OTP ───────────────────────────────────────────────── */}
          {step === "otp" && (
            <>
              <h2 className="text-2xl font-bold mb-1" >
                {t("auth_verify_number")}
              </h2>
              <p className="text-sm mb-1" style={labelStyle}>
                {t("auth_code_sent_prefix")}{" "}
                <span className="font-semibold" style={{ color: "var(--gold)", direction: "ltr", display: "inline-block" }}>{phone}</span>
              </p>
              <p className="text-xs mb-5" style={labelStyle}>
                {channel === "sms" ? t("auth_via_sms") : t("auth_via_wa")}
              </p>

              {devOtp && (
                <div className="mb-4 px-4 py-3 rounded-xl text-sm" style={{ background: "rgba(201,119,78,0.10)", border: "1px solid rgba(201,119,78,0.4)", color: "var(--ink-soft)" }}>
                  {t("auth_dev_code")} <span className="font-mono font-bold text-lg" style={{ color: "var(--gold)" }}>{devOtp}</span>
                </div>
              )}

              {error && (
                <div className="mb-4 px-4 py-3 rounded-xl text-sm" style={{ background: "rgba(248,113,113,0.10)", border: "1px solid rgba(248,113,113,0.3)", color: "#fca5a5" }}>{error}</div>
              )}

              <form onSubmit={handleVerify} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={labelStyle}>{t("auth_code_label")}</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={otp}
                    onChange={e => setOtp(e.target.value.replace(/\D/g, ""))}
                    required
                    placeholder="• • • • • •"
                    className="w-full px-4 py-4 rounded-xl border text-center font-mono outline-none"
                    style={{ ...inputStyle, fontSize: 28, letterSpacing: "0.6em", direction: "ltr" }}
                    autoFocus
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || otp.length < 6}
                  className="w-full py-3 rounded-xl text-sm font-bold tracking-wide"
                  style={{ background: (loading || otp.length < 6) ? "rgba(var(--ink-rgb),0.10)" : "linear-gradient(135deg, #C9774E 0%, #A85D38 100%)", color: (loading || otp.length < 6) ? "var(--ink-soft)" : "#1A140F", opacity: (loading || otp.length < 6) ? 0.6 : 1 }}
                >
                  {loading ? t("auth_creating") : t("auth_create_arrow")}
                </button>
              </form>

              {/* Resend */}
              <div className="mt-4 text-center">
                {resendTimer > 0 ? (
                  <p className="text-xs" style={labelStyle}>
                    {t("auth_resend_in")} <span className="font-semibold" style={{ color: "var(--gold)" }}>{resendTimer}s</span>
                  </p>
                ) : (
                  <div className="flex gap-2 justify-center">
                    <button onClick={() => doSendOtp("whatsapp", true)} disabled={loading}
                      className="px-4 py-2 rounded-xl text-xs font-semibold border"
                      style={{ borderColor: "#C9774E", color: "#C9774E", background: "transparent" }}>
                      💬 {t("auth_resend_wa")}
                    </button>
                    <button onClick={() => doSendOtp("sms", true)} disabled={loading}
                      className="px-4 py-2 rounded-xl text-xs font-semibold border"
                      style={{ borderColor: "rgba(var(--ink-rgb),0.2)", color: "var(--ink-soft)", background: "transparent" }}>
                      📱 {t("auth_send_sms")}
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => { setStep("details"); setOtp(""); setError(""); setDevOtp(null); }}
                className="w-full py-2 text-xs mt-2"
                style={labelStyle}
              >
                {t("auth_change_details")}
              </button>
            </>
          )}

          <p className="text-center text-sm mt-5" style={labelStyle}>
            {t("auth_have_account")}{" "}
            <Link href="/login" className="font-bold" style={{ color: "var(--gold)" }}>{t("auth_sign_in_link")}</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
