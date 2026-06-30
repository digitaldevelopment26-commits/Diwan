import { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";

type Step    = "phone" | "otp";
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

export default function LoginPage() {
  const { sendOtp, verifyOtp } = useAuth();
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const [, navigate] = useLocation();

  const [step, setStep]           = useState<Step>("phone");
  const [countryCode, setCC]      = useState("+968");
  const [localNumber, setLocal]   = useState("");
  const [otp, setOtp]             = useState("");
  const [devOtp, setDevOtp]       = useState<string | null>(null);
  const [channel, setChannel]     = useState<Channel>("whatsapp");
  const [error, setError]         = useState("");
  const [loading, setLoading]     = useState(false);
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

  const doSendOtp = async (ch: Channel) => {
    if (!localNumber.trim()) { setError(t("auth_enter_phone")); return; }
    setError("");
    setLoading(true);
    try {
      const res = await sendOtp(phone, undefined, undefined, ch);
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
      if (user.role === "super_admin") navigate("/admin/dashboard");
      else if (user.role === "owner")  navigate("/owner/dashboard");
      else navigate("/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t("auth_failed_verify"));
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = { borderColor: "rgba(var(--ink-rgb),0.15)", background: "rgba(var(--ink-rgb),0.05)", color: "var(--ink)" };
  const labelStyle = { color: "var(--ink-soft)" };
  const selectedCC = COUNTRY_CODES.find(c => c.code === countryCode);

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
              { key: "auth_step_phone" as const, forStep: "phone" },
              { key: "auth_step_verify" as const, forStep: "otp" },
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

          {/* ── STEP 1: Phone ─────────────────────────────────────────────── */}
          {step === "phone" && (
            <>
              <h2 className="text-2xl font-bold mb-1" >
                {t("auth_welcome_back")}
              </h2>
              <p className="text-sm mb-6" style={labelStyle}>{t("auth_login_subtitle")}</p>

              {error && (
                <div className="mb-4 px-4 py-3 rounded-xl text-sm" style={{ background: "rgba(248,113,113,0.10)", border: "1px solid rgba(248,113,113,0.3)", color: "#fca5a5" }}>{error}</div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={labelStyle}>{t("auth_phone_label")}</label>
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
                      onKeyDown={e => e.key === "Enter" && doSendOtp("whatsapp")}
                      placeholder="9XXX XXXX"
                      className="flex-1 px-4 py-3 rounded-xl border text-sm outline-none"
                      style={inputStyle}
                      autoFocus
                    />
                  </div>
                  <p className="mt-1.5 text-xs" style={labelStyle}>
                    {selectedCC?.flag} {lang === "ar" ? selectedCC?.ar : selectedCC?.en} — {t("auth_wa_hint")}
                  </p>
                </div>

                <button
                  onClick={() => doSendOtp("whatsapp")}
                  disabled={loading}
                  className="w-full py-3 rounded-xl text-sm font-bold tracking-wide flex items-center justify-center gap-2"
                  style={{ background: loading ? "rgba(var(--ink-rgb),0.10)" : "linear-gradient(135deg, #C9774E 0%, #A85D38 100%)", color: loading ? "var(--ink-soft)" : "#1A140F", opacity: loading ? 0.7 : 1 }}
                >
                  {loading ? t("auth_sending") : <><span>💬</span> {t("auth_send_wa")}</>}
                </button>
              </div>

              {/* Demo notice */}
              <div className="mt-4 p-3 rounded-xl text-xs" style={{ background: "rgba(201,119,78,0.08)", color: "var(--ink-soft)" }}>
                <p className="font-semibold mb-1.5">{t("auth_demo_title")} <span className="font-mono" style={{ color: "var(--gold)" }}>123456</span></p>
                <div className="space-y-0.5">
                  <p><span className="font-mono font-semibold">+96890000001</span> — {t("auth_demo_super_admin")}</p>
                  <p><span className="font-mono font-semibold">+96891111111</span> — {t("auth_demo_owner_m")}</p>
                  <p><span className="font-mono font-semibold">+96892222222</span> — {t("auth_demo_owner_f")}</p>
                  <p><span className="font-mono font-semibold">+96893333333</span> — {t("auth_demo_customer")}</p>
                  <p><span className="font-mono font-semibold">+96890000000</span> — {t("auth_demo_quick")}</p>
                </div>
              </div>
            </>
          )}

          {/* ── STEP 2: OTP ───────────────────────────────────────────────── */}
          {step === "otp" && (
            <>
              <h2 className="text-2xl font-bold mb-1" >
                {t("auth_enter_code")}
              </h2>
              <p className="text-sm mb-1" style={labelStyle}>
                {t("auth_code_sent_to")}{" "}
                <span className="font-semibold" style={{ color: "var(--gold)" }}>{phone}</span>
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
                  {loading ? t("auth_verifying") : t("auth_sign_in_arrow")}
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
                    <button onClick={() => doSendOtp("whatsapp")} disabled={loading}
                      className="px-4 py-2 rounded-xl text-xs font-semibold border"
                      style={{ borderColor: "#C9774E", color: "#C9774E", background: "transparent" }}>
                      💬 {t("auth_resend_wa")}
                    </button>
                    <button onClick={() => doSendOtp("sms")} disabled={loading}
                      className="px-4 py-2 rounded-xl text-xs font-semibold border"
                      style={{ borderColor: "rgba(var(--ink-rgb),0.2)", color: "var(--ink-soft)", background: "transparent" }}>
                      📱 {t("auth_send_sms")}
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => { setStep("phone"); setOtp(""); setError(""); setDevOtp(null); }}
                className="w-full py-2 text-xs mt-2"
                style={labelStyle}
              >
                {t("auth_change_phone")}
              </button>
            </>
          )}

          <p className="text-center text-sm mt-5" style={labelStyle}>
            {t("auth_no_account")}{" "}
            <Link href="/register" className="font-bold" style={{ color: "var(--gold)" }}>{t("auth_register_link")}</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
