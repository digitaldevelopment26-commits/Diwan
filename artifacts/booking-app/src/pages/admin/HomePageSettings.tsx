import { useRef, useState, useEffect } from "react";
import {
  Save, RotateCcw, Upload, Eye, CheckCircle, AlertCircle,
  Image as ImageIcon, X,
} from "lucide-react";
import { useGetSiteSettings } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";

const DEFAULT_HERO_BG =
  "https://images.pexels.com/photos/10599258/pexels-photo-10599258.jpeg?auto=compress&cs=tinysrgb&w=1600";

const DEFAULT_BANNER_IMG =
  "https://images.pexels.com/photos/1134176/pexels-photo-1134176.jpeg?auto=compress&cs=tinysrgb&w=900";

const DEFAULTS = {
  hero_title1_en: "Find Your Place",
  hero_title1_ar: "اكتشف مكانك",
  hero_title2_en: "in Oman",
  hero_title2_ar: "في عُمان",
  hero_subtitle_en: "Authentic stays. Timeless memories.",
  hero_subtitle_ar: "إقامات أصيلة. ذكريات لا تُنسى.",
  search_dest_ph_en: "Search destination",
  search_dest_ph_ar: "ابحث عن وجهة",
  featured_title_en: "Featured Stays",
  featured_title_ar: "إقامات مميزة",
  featured_sub_en: "Handpicked top-rated properties",
  featured_sub_ar: "عقارات مختارة بأعلى التقييمات",
  hero_image_url: DEFAULT_HERO_BG,
  logo_image_url: "",
  host_banner_image_url: DEFAULT_BANNER_IMG,
  host_banner_heading_en: "Own a Property in Oman?",
  host_banner_heading_ar: "هل تمتلك عقاراً في عُمان؟",
  host_banner_desc_en: "List your chalet, villa, or hotel on Diwan Stays and start welcoming premium guests from across the Gulf.",
  host_banner_desc_ar: "أدرج شاليهك أو فيلتك أو فندقك على ديوان ستيز وابدأ استقبال ضيوف متميزين من جميع أنحاء الخليج.",
  host_banner_stat1_value: "500+",
  host_banner_stat1_en: "Properties Listed",
  host_banner_stat1_ar: "عقار مدرج",
  host_banner_stat2_value: "98%",
  host_banner_stat2_en: "Host Satisfaction",
  host_banner_stat2_ar: "رضا المضيفين",
  host_banner_stat3_value: "24h",
  host_banner_stat3_en: "Avg. Approval",
  host_banner_stat3_ar: "متوسط الموافقة",
};

type FormData = typeof DEFAULTS;

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_SIZE = 5 * 1024 * 1024;

const inputCls = "w-full rounded-xl border px-3 py-2 text-sm outline-none transition-all focus:ring-2 focus:ring-[#C9774E]/20";
const inputStyle = { borderColor: "rgba(var(--ink-rgb),0.15)", background: "rgba(var(--ink-rgb),0.05)", color: "var(--ink)" };

/* ─────────────────── helper components at module level ─────────────────── */

interface BilingualFieldProps {
  label: string;
  enValue: string;
  arValue: string;
  onEnChange: React.ChangeEventHandler<HTMLInputElement>;
  onArChange: React.ChangeEventHandler<HTMLInputElement>;
  required?: boolean;
}

function BilingualField({ label, enValue, arValue, onEnChange, onArChange, required }: BilingualFieldProps) {
  return (
    <div className="mb-5 last:mb-0">
      <p className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: "var(--ink-soft)" }}>
        {label}{required && <span className="ms-1" style={{ color: "#fca5a5" }}>*</span>}
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="text-[11px] font-semibold text-muted-foreground block mb-1">English</label>
          <input value={enValue} onChange={onEnChange} className={inputCls} style={inputStyle} />
        </div>
        <div dir="rtl">
          <label className="text-[11px] font-semibold text-muted-foreground block mb-1">العربية</label>
          <input value={arValue} onChange={onArChange} className={inputCls}
            style={{ ...inputStyle }} />
        </div>
      </div>
    </div>
  );
}

interface ImageUploadFieldProps {
  label: string;
  description: string;
  value: string;
  onUrlChange: React.ChangeEventHandler<HTMLInputElement>;
  onFileChange: React.ChangeEventHandler<HTMLInputElement>;
  onClear: () => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  error: string;
  isLogo?: boolean;
}

function ImageUploadField({
  label, description, value, onUrlChange, onFileChange, onClear, inputRef, error, isLogo,
}: ImageUploadFieldProps) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: "var(--ink-soft)" }}>{label}</p>
      <p className="text-xs text-muted-foreground mb-3">{description}</p>
      {value && (
        <div className="mb-3 relative inline-block">
          <img src={value} alt={label}
            style={{ width: isLogo ? 160 : 220, height: isLogo ? 70 : 110, objectFit: "cover", borderRadius: 12, border: "1px solid rgba(var(--ink-rgb),0.08)" }}
            onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
          />
          <button type="button" onClick={onClear}
            className="absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center text-white shadow"
            style={{ background: "#991b1b" }}>
            <X className="w-3 h-3" />
          </button>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <button type="button" onClick={() => inputRef.current?.click()}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm font-semibold border transition-all hover:opacity-80"
          style={{ borderColor: "#C9774E", color: "#C9774E" }}>
          <Upload className="w-3.5 h-3.5" />Upload Image
        </button>
        <span className="text-xs text-muted-foreground">or paste a URL below:</span>
      </div>
      <input value={value} onChange={onUrlChange} placeholder="https://example.com/image.jpg"
        className={inputCls} style={inputStyle} />
      {error && (
        <p className="text-xs mt-1 flex items-center gap-1" style={{ color: "#fca5a5" }}>
          <AlertCircle className="w-3 h-3" />{error}
        </p>
      )}
      <p className="text-[11px] text-muted-foreground mt-1.5">Accepted: JPG, PNG, WebP · Max size: 5MB</p>
      <input ref={inputRef} type="file" accept="image/jpeg,image/jpg,image/png,image/webp"
        className="hidden" onChange={onFileChange} />
    </div>
  );
}

/* ─────────────────── main page component ─────────────────── */

export default function HomePageSettings() {
  const queryClient = useQueryClient();
  const { data: rawSettings, isLoading } = useGetSiteSettings();
  const [form, setForm] = useState<FormData>({ ...DEFAULTS });
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [imgErr, setImgErr] = useState({ hero_image_url: "", logo_image_url: "", host_banner_image_url: "" });
  const [previewLang, setPreviewLang] = useState<"en" | "ar">("en");
  const heroRef = useRef<HTMLInputElement>(null);
  const logoRef = useRef<HTMLInputElement>(null);
  const bannerRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!rawSettings) return;
    const s = rawSettings as Record<string, string>;
    setForm(prev => {
      const next = { ...prev };
      for (const key of Object.keys(DEFAULTS) as (keyof FormData)[]) {
        if (s[key] !== undefined && s[key] !== "") next[key] = s[key];
      }
      return next;
    });
  }, [rawSettings]);

  const setField = (key: keyof FormData) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm(prev => ({ ...prev, [key]: e.target.value }));

  const handleImageFile = (field: "hero_image_url" | "logo_image_url" | "host_banner_image_url") =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setImgErr(prev => ({ ...prev, [field]: "" }));
      if (!ALLOWED_TYPES.includes(file.type)) {
        setImgErr(prev => ({ ...prev, [field]: "Image must be JPG, PNG, or WebP." }));
        e.target.value = ""; return;
      }
      if (file.size > MAX_SIZE) {
        setImgErr(prev => ({ ...prev, [field]: "Image size must be under 5MB." }));
        e.target.value = ""; return;
      }
      const reader = new FileReader();
      reader.onload = () => setForm(prev => ({ ...prev, [field]: reader.result as string }));
      reader.readAsDataURL(file);
      e.target.value = "";
    };

  const clearImage = (field: "hero_image_url" | "logo_image_url" | "host_banner_image_url") => () =>
    setForm(prev => ({
      ...prev,
      [field]: field === "hero_image_url" ? DEFAULT_HERO_BG
             : field === "host_banner_image_url" ? DEFAULT_BANNER_IMG
             : "",
    }));

  const handleSave = async () => {
    if (!form.hero_title1_en.trim()) {
      setStatus({ type: "error", message: "Hero title (English) cannot be empty." }); return;
    }
    if (!form.hero_subtitle_en.trim()) {
      setStatus({ type: "error", message: "Hero subtitle (English) cannot be empty." }); return;
    }
    setSaving(true); setStatus(null);
    try {
      await apiFetch("/site-settings", { method: "PATCH", body: JSON.stringify(form) });
      await queryClient.invalidateQueries();
      setStatus({ type: "success", message: "Home page settings updated successfully." });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setStatus({ type: "error", message: (err as Error).message || "Failed to save settings. Please try again." });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (!confirm("Reset all home page settings to defaults? This cannot be undone.")) return;
    setForm({ ...DEFAULTS }); setStatus(null);
  };

  const pl = previewLang;
  const prev = {
    title1: pl === "en" ? form.hero_title1_en : form.hero_title1_ar,
    title2: pl === "en" ? form.hero_title2_en : form.hero_title2_ar,
    subtitle: pl === "en" ? form.hero_subtitle_en : form.hero_subtitle_ar,
    searchPh: pl === "en" ? form.search_dest_ph_en : form.search_dest_ph_ar,
    featTitle: pl === "en" ? form.featured_title_en : form.featured_title_ar,
    featSub: pl === "en" ? form.featured_sub_en : form.featured_sub_ar,
  };

  return (
    <div className="min-h-screen pb-16" style={{ background: "var(--page-gradient)" }}>

      {/* ── Header ── */}
      <div className="py-8 px-4 sm:px-6 lg:px-8"
        style={{ background: "linear-gradient(135deg, #2A1D14 0%, #14110D 100%)" }}>
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
          <div>
            <p className="text-xs font-bold tracking-[0.3em] uppercase mb-1" style={{ color: "#C9774E" }}>
              Super Admin Portal
            </p>
            <h1 className="text-3xl font-bold text-white"
              >
              Home Page Settings
            </h1>
            <p className="mt-1 text-sm" style={{ color: "rgba(245,237,228,0.65)" }}>
              Edit hero content, search bar, featured section, and images
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button type="button" onClick={handleReset}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border border-white/30 text-white/80 hover:bg-white/10 transition-all">
              <RotateCcw className="w-4 h-4" />Reset to Default
            </button>
            <button type="button" onClick={handleSave} disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all hover:opacity-90 disabled:opacity-50"
              style={{ background: "linear-gradient(135deg, var(--gold) 0%, #C9774E 100%)", color: "#1A140F" }}>
              <Save className="w-4 h-4" />
              {saving ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">

        {/* Status message */}
        {status && (
          <div className="mb-6 rounded-2xl p-4 flex items-start gap-3"
            style={{
              background: status.type === "success" ? "rgba(34,197,94,0.10)" : "rgba(248,113,113,0.10)",
              border: `1px solid ${status.type === "success" ? "rgba(34,197,94,0.3)" : "rgba(248,113,113,0.3)"}` }}>
            {status.type === "success"
              ? <CheckCircle className="w-5 h-5 shrink-0 mt-0.5" style={{ color: "#22c55e" }} />
              : <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" style={{ color: "#fca5a5" }} />}
            <p className="flex-1 text-sm font-semibold"
              style={{ color: status.type === "success" ? "#22c55e" : "#fca5a5" }}>
              {status.message}
            </p>
            <button onClick={() => setStatus(null)} className="shrink-0">
              <X className="w-4 h-4 text-muted-foreground hover:text-foreground" />
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
              style={{ borderColor: "#C9774E", borderTopColor: "transparent" }} />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">

            {/* ── Form (left 3 cols) ── */}
            <div className="lg:col-span-3 space-y-6">

              {/* Hero Content */}
              <div className="rounded-2xl p-6" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: "rgba(201,119,78,0.10)", color: "#C9774E" }}>
                    <Eye className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="font-bold" style={{ color: "var(--ink)" }}>
                      Hero Section
                    </h2>
                    <p className="text-xs text-muted-foreground">The large banner shown at the top of the home page</p>
                  </div>
                </div>
                <BilingualField label="Title Line 1"
                  enValue={form.hero_title1_en} arValue={form.hero_title1_ar}
                  onEnChange={setField("hero_title1_en")} onArChange={setField("hero_title1_ar")} required />
                <div className="my-4 border-t" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }} />
                <BilingualField label="Title Line 2 — Gold Text"
                  enValue={form.hero_title2_en} arValue={form.hero_title2_ar}
                  onEnChange={setField("hero_title2_en")} onArChange={setField("hero_title2_ar")} />
                <div className="my-4 border-t" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }} />
                <BilingualField label="Subtitle"
                  enValue={form.hero_subtitle_en} arValue={form.hero_subtitle_ar}
                  onEnChange={setField("hero_subtitle_en")} onArChange={setField("hero_subtitle_ar")} required />
              </div>

              {/* Search Bar */}
              <div className="rounded-2xl p-6" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <h2 className="font-bold mb-1" style={{ color: "var(--ink)" }}
                  >
                  Search Bar
                </h2>
                <p className="text-xs text-muted-foreground mb-5">Placeholder text shown in the destination input</p>
                <BilingualField label="Destination Placeholder"
                  enValue={form.search_dest_ph_en} arValue={form.search_dest_ph_ar}
                  onEnChange={setField("search_dest_ph_en")} onArChange={setField("search_dest_ph_ar")} />
              </div>

              {/* Featured Section */}
              <div className="rounded-2xl p-6" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <h2 className="font-bold mb-1" style={{ color: "var(--ink)" }}
                  >
                  Featured Properties Section
                </h2>
                <p className="text-xs text-muted-foreground mb-5">Heading and subtitle above the featured property cards</p>
                <BilingualField label="Section Title"
                  enValue={form.featured_title_en} arValue={form.featured_title_ar}
                  onEnChange={setField("featured_title_en")} onArChange={setField("featured_title_ar")} />
                <div className="my-4 border-t" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }} />
                <BilingualField label="Section Subtitle"
                  enValue={form.featured_sub_en} arValue={form.featured_sub_ar}
                  onEnChange={setField("featured_sub_en")} onArChange={setField("featured_sub_ar")} />
              </div>

              {/* Images */}
              <div className="rounded-2xl p-6" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: "rgba(201,119,78,0.10)", color: "#C9774E" }}>
                    <ImageIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="font-bold" style={{ color: "var(--ink)" }}>
                      Images
                    </h2>
                    <p className="text-xs text-muted-foreground">Upload or link images used on the home page</p>
                  </div>
                </div>
                <ImageUploadField
                  label="Hero Background Image"
                  description="Main background photo displayed in the hero section. Recommended size: 1920×1080px or wider."
                  value={form.hero_image_url}
                  onUrlChange={setField("hero_image_url")}
                  onFileChange={handleImageFile("hero_image_url")}
                  onClear={clearImage("hero_image_url")}
                  inputRef={heroRef}
                  error={imgErr.hero_image_url}
                />
                <div className="my-6 border-t" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }} />
                <ImageUploadField
                  label="Logo Image"
                  description="Custom logo shown in the navigation bar. Leave blank to keep the default Diwan Stays text logo."
                  value={form.logo_image_url}
                  onUrlChange={setField("logo_image_url")}
                  onFileChange={handleImageFile("logo_image_url")}
                  onClear={clearImage("logo_image_url")}
                  inputRef={logoRef}
                  error={imgErr.logo_image_url}
                  isLogo
                />
              </div>

              {/* Host Portal Banner */}
              <div className="rounded-2xl p-6" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: "rgba(232,193,112,0.10)", color: "var(--gold)" }}>
                    <ImageIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="font-bold" style={{ color: "var(--ink)" }}>
                      Host Portal Banner
                    </h2>
                    <p className="text-xs text-muted-foreground">The "Own a Property?" banner shown at the bottom of the home page</p>
                  </div>
                </div>

                <ImageUploadField
                  label="Banner Photo"
                  description="Right-side photo in the host banner. Recommended: landscape, 900×600px or wider."
                  value={form.host_banner_image_url}
                  onUrlChange={setField("host_banner_image_url")}
                  onFileChange={handleImageFile("host_banner_image_url")}
                  onClear={clearImage("host_banner_image_url")}
                  inputRef={bannerRef}
                  error={imgErr.host_banner_image_url}
                />

                <div className="my-5 border-t" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }} />

                <BilingualField
                  label="Heading"
                  enValue={form.host_banner_heading_en}
                  arValue={form.host_banner_heading_ar}
                  onEnChange={setField("host_banner_heading_en")}
                  onArChange={setField("host_banner_heading_ar")}
                />

                <div className="my-4 border-t" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }} />

                <BilingualField
                  label="Description"
                  enValue={form.host_banner_desc_en}
                  arValue={form.host_banner_desc_ar}
                  onEnChange={setField("host_banner_desc_en")}
                  onArChange={setField("host_banner_desc_ar")}
                />

                <div className="my-5 border-t" style={{ borderColor: "rgba(var(--ink-rgb),0.08)" }} />

                <p className="text-xs font-bold uppercase tracking-wider mb-4" style={{ color: "var(--ink-soft)" }}>
                  Stat Cards (3 floating numbers on the photo)
                </p>

                {([
                  { num: 1, valueKey: "host_banner_stat1_value" as const, enKey: "host_banner_stat1_en" as const, arKey: "host_banner_stat1_ar" as const },
                  { num: 2, valueKey: "host_banner_stat2_value" as const, enKey: "host_banner_stat2_en" as const, arKey: "host_banner_stat2_ar" as const },
                  { num: 3, valueKey: "host_banner_stat3_value" as const, enKey: "host_banner_stat3_en" as const, arKey: "host_banner_stat3_ar" as const },
                ] as const).map(stat => (
                  <div key={stat.num} className="mb-5 last:mb-0 rounded-xl p-4"
                    style={{ background: "rgba(var(--ink-rgb),0.04)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                    <p className="text-[11px] font-bold uppercase tracking-wider mb-3" style={{ color: "var(--ink-soft)" }}>
                      Stat {stat.num}
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="text-[11px] font-semibold text-muted-foreground block mb-1">Value (e.g. 500+)</label>
                        <input value={form[stat.valueKey]} onChange={setField(stat.valueKey)}
                          className={inputCls} style={inputStyle} />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-muted-foreground block mb-1">Label — English</label>
                        <input value={form[stat.enKey]} onChange={setField(stat.enKey)}
                          className={inputCls} style={inputStyle} />
                      </div>
                      <div dir="rtl">
                        <label className="text-[11px] font-semibold text-muted-foreground block mb-1">التسمية — العربية</label>
                        <input value={form[stat.arKey]} onChange={setField(stat.arKey)}
                          className={inputCls} style={{ ...inputStyle }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Mobile save button */}
              <div className="flex gap-3 lg:hidden pb-4">
                <button type="button" onClick={handleReset}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold border transition-all"
                  style={{ borderColor: "rgba(var(--ink-rgb),0.15)", color: "var(--ink-soft)" }}>
                  <RotateCcw className="w-4 h-4" />Reset
                </button>
                <button type="button" onClick={handleSave} disabled={saving}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold transition-all disabled:opacity-50"
                  style={{ background: "linear-gradient(135deg, #C9774E 0%, #A85D38 100%)", color: "#1A140F" }}>
                  <Save className="w-4 h-4" />{saving ? "Saving…" : "Save Changes"}
                </button>
              </div>
            </div>

            {/* ── Live Preview (right 2 cols, sticky) ── */}
            <div className="lg:col-span-2">
              <div className="sticky top-24">
                <div className="rounded-2xl overflow-hidden shadow-sm" style={{ border: "1px solid rgba(var(--ink-rgb),0.08)" }}>

                  {/* Preview header */}
                  <div className="flex items-center justify-between px-4 py-3"
                    style={{ background: "var(--surface)", borderBottom: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                    <p className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
                      style={{ color: "var(--ink-soft)" }}>
                      <Eye className="w-3.5 h-3.5" />Live Preview
                    </p>
                    <div className="flex rounded-lg overflow-hidden border" style={{ borderColor: "rgba(var(--ink-rgb),0.15)" }}>
                      {(["en", "ar"] as const).map(l => (
                        <button key={l} type="button" onClick={() => setPreviewLang(l)}
                          className="px-3 py-1 text-xs font-bold transition-all"
                          style={{
                            background: previewLang === l ? "#C9774E" : "transparent",
                            color: previewLang === l ? "#1A140F" : "var(--ink-soft)" }}>
                          {l === "en" ? "EN" : "AR"}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Mini hero */}
                  <div className="relative overflow-hidden" style={{ height: 260 }}
                    dir={pl === "ar" ? "rtl" : "ltr"}>
                    <div className="absolute inset-0 bg-cover bg-center transition-all duration-500"
                      style={{ backgroundImage: `url('${form.hero_image_url || DEFAULT_HERO_BG}')` }} />
                    <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/35 to-black/80" />
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                      <div className="flex items-center gap-2 mb-2">
                        <div style={{ height: 1, width: 28, background: "rgba(201,119,78,0.7)" }} />
                        <div style={{ width: 5, height: 5, background: "#C9774E", transform: "rotate(45deg)" }} />
                        <div style={{ height: 1, width: 28, background: "rgba(201,119,78,0.7)" }} />
                      </div>
                      <h1 className="text-base font-bold text-white leading-tight"
                        >
                        {prev.title1}<br />
                        <span style={{ color: "var(--gold)" }}>{prev.title2}</span>
                      </h1>
                      <p className="text-[11px] mt-2" style={{ color: "rgba(245,237,228,0.75)" }}>
                        {prev.subtitle}
                      </p>
                      <div className="mt-3 rounded-2xl px-3 py-1.5 flex items-center gap-2 w-full max-w-[220px]"
                        style={{ background: "var(--surface)", border: "1.5px solid rgba(201,119,78,0.4)" }}>
                        <span className="text-[10px] truncate" style={{ color: "var(--ink-soft)" }}>
                          {prev.searchPh}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Mini featured */}
                  <div className="px-4 py-3" style={{ background: "var(--surface)", borderTop: "1px solid rgba(var(--ink-rgb),0.08)" }}
                    dir={pl === "ar" ? "rtl" : "ltr"}>
                    <p className="text-[9px] font-bold uppercase tracking-wider mb-0.5" style={{ color: "#C9774E" }}>
                      Featured
                    </p>
                    <p className="text-sm font-bold" style={{ color: "var(--ink)" }}
                      >
                      {prev.featTitle}
                    </p>
                    <p className="text-[11px] mt-0.5" style={{ color: "var(--ink-soft)" }}>
                      {prev.featSub}
                    </p>
                  </div>

                  {/* Logo preview */}
                  {form.logo_image_url && (
                    <div className="px-4 py-2.5 flex items-center gap-2"
                      style={{ background: "var(--surface)", borderTop: "1px solid rgba(var(--ink-rgb),0.08)" }}>
                      <p className="text-[9px] font-bold uppercase tracking-wider shrink-0" style={{ color: "var(--ink-soft)" }}>
                        Navbar Logo:
                      </p>
                      <img src={form.logo_image_url} alt="Logo preview"
                        className="h-7 w-auto object-contain"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
                    </div>
                  )}
                </div>
                <p className="text-[11px] text-center mt-3" style={{ color: "var(--ink-soft)" }}>
                  Preview updates live as you type
                </p>
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
