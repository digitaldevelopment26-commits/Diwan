import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import {
  ArrowRight, Star, TrendingUp, HeadphonesIcon,
  Shield, Home, Camera, BadgeCheck, CalendarCheck, Wallet,
  ChevronRight, FileText, Bell, KeyRound,
} from "lucide-react";

const OrnamentDivider = ({ center = false }: { center?: boolean }) => (
  <div className={`flex items-center gap-2 mt-2 mb-1 ${center ? "justify-center" : ""}`}>
    <div style={{ height: 1, width: 32, background: "#C9774E", opacity: 0.55 }} />
    <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
      <polygon points="4.5,0 9,4.5 4.5,9 0,4.5" fill="#C9774E" opacity="0.75" />
    </svg>
    <div style={{ height: 1, width: center ? 32 : 60, background: "#C9774E", opacity: 0.55 }} />
  </div>
);

const BENEFITS = [
  {
    icon: <TrendingUp className="w-7 h-7" />,
    titleEn: "Maximise Your Income",
    titleAr: "زيادة دخلك",
    descEn: "Turn your property into a steady revenue stream. Hosts on Diwan Stays earn up to 3× more than traditional rental channels.",
    descAr: "حوّل عقارك إلى مصدر دخل ثابت. يكسب المضيفون على ديوان ستيز ما يصل إلى 3 أضعاف قنوات التأجير التقليدية.",
    color: "#22c55e", bg: "rgba(34,197,94,0.10)",
  },
  {
    icon: <Star className="w-7 h-7" />,
    titleEn: "Reach Premium Guests",
    titleAr: "استقطب ضيوفاً متميزين",
    descEn: "Connect with discerning travellers from Oman and the Gulf who seek authentic, quality stays — not just a room.",
    descAr: "تواصل مع مسافرين من عُمان والخليج يبحثون عن تجارب إقامة أصيلة ومتميزة.",
    color: "#E8C170", bg: "rgba(232,193,112,0.10)",
  },
  {
    icon: <Shield className="w-7 h-7" />,
    titleEn: "Full Host Protection",
    titleAr: "حماية كاملة للمضيف",
    descEn: "Every booking is covered. Our platform standards, secure payments, and host policies ensure your property is always protected.",
    descAr: "كل حجز محمي. معايير المنصة والمدفوعات الآمنة وسياسات المضيف تضمن حماية عقارك دائماً.",
    color: "#60a5fa", bg: "rgba(96,165,250,0.10)",
  },
  {
    icon: <HeadphonesIcon className="w-7 h-7" />,
    titleEn: "Dedicated Host Support",
    titleAr: "دعم مخصص للمضيفين",
    descEn: "Your dedicated account team speaks Arabic and English, available to help you optimise listings and resolve any issue fast.",
    descAr: "فريق حسابك المتخصص يتحدث العربية والإنجليزية، متاح لمساعدتك في تحسين قوائمك وحل أي مشكلة بسرعة.",
    color: "#a78bfa", bg: "rgba(167,139,250,0.10)",
  },
  {
    icon: <CalendarCheck className="w-7 h-7" />,
    titleEn: "Full Calendar Control",
    titleAr: "تحكم كامل بالتقويم",
    descEn: "You decide when your property is available. Block personal dates, set custom pricing for peak seasons, manage everything in one dashboard.",
    descAr: "أنت تقرر متى يكون عقارك متاحاً. احجب التواريخ الشخصية وحدد أسعاراً مخصصة للمواسم الذروة.",
    color: "#2dd4bf", bg: "rgba(45,212,191,0.10)",
  },
  {
    icon: <Wallet className="w-7 h-7" />,
    titleEn: "Fast, Secure Payouts",
    titleAr: "مدفوعات سريعة وآمنة",
    descEn: "Receive your earnings directly after each confirmed stay. Transparent fee structure — no hidden charges, ever.",
    descAr: "استلم أرباحك مباشرة بعد كل إقامة مؤكدة. هيكل رسوم شفاف — بدون رسوم خفية على الإطلاق.",
    color: "#f472b6", bg: "rgba(244,114,182,0.10)",
  },
];

const FLOW_TOP_Y = 95;
const FLOW_BOT_Y = 215;
const FLOW_R = 42;

const FLOW_STEPS = [
  {
    x: 118, top: true, num: 1,
    icon: <Home className="w-9 h-9" />,
    en: ["Add Property", "Details"],
    ar: ["أضف بيانات", "وحدتك"],
  },
  {
    x: 258, top: false, num: 2,
    icon: <FileText className="w-9 h-9" />,
    en: ["Customize Details", "& Pricing"],
    ar: ["خصّص تفاصيل", "العقار والأسعار"],
  },
  {
    x: 398, top: true, num: 3,
    icon: <Camera className="w-9 h-9" />,
    en: ["Upload Professional", "Photos"],
    ar: ["أضف صوراً", "احترافية لوحدتك"],
  },
  {
    x: 538, top: false, num: 4,
    icon: <KeyRound className="w-9 h-9" />,
    en: ["Prepare Your Unit", "for Guests"],
    ar: ["جهّز وحدتك", "لاستقبال الضيوف"],
  },
  {
    x: 678, top: true, num: 5,
    icon: <BadgeCheck className="w-9 h-9" />,
    en: ["Review &", "Approval"],
    ar: ["تتم مراجعة", "واعتماد وحدتك"],
  },
  {
    x: 818, top: false, num: 6,
    icon: <Bell className="w-9 h-9" />,
    en: ["Receive Booking", "Notifications"],
    ar: ["استقبل إشعارات", "الحجوزات فوراً"],
  },
  {
    x: 930, top: true, num: 7,
    icon: <TrendingUp className="w-9 h-9" />,
    en: ["Start Earning", "from Your Property"],
    ar: ["ابدأ بتحقيق دخل", "من وحدتك"],
  },
];

const STATS = [
  { value: "500+", labelEn: "Active Listings", labelAr: "قائمة نشطة" },
  { value: "98%", labelEn: "Host Satisfaction", labelAr: "رضا المضيفين" },
  { value: "24h", labelEn: "Avg. Approval Time", labelAr: "متوسط وقت الموافقة" },
  { value: "OMR", labelEn: "Secure Payouts", labelAr: "مدفوعات آمنة" },
];

export default function BecomeAHost() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { lang } = useLang();
  const isAr = lang === "ar";

  const handleCTA = () => {
    if (!user) { navigate("/register"); return; }
    if (user.role === "owner") { navigate("/owner/dashboard"); return; }
    navigate("/register");
  };

  return (
    <div className="min-h-screen" dir={isAr ? "rtl" : "ltr"}>

      {/* ── Hero ── */}
      <section className="relative min-h-[580px] flex items-center justify-center overflow-hidden">
        {/* Background image */}
        <div className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('https://images.pexels.com/photos/1134176/pexels-photo-1134176.jpeg?auto=compress&cs=tinysrgb&w=1600')" }} />
        <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(10,8,6,0.65) 0%, rgba(10,8,6,0.45) 50%, rgba(10,8,6,0.85) 100%)" }} />

        {/* Islamic star overlay */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ opacity: 0.05 }} preserveAspectRatio="xMidYMid slice">
          <defs>
            <pattern id="host-geo" width="80" height="80" patternUnits="userSpaceOnUse">
              <path d="M40,4 L47,16 L60,10 L54,23 L67,30 L54,37 L60,50 L47,44 L40,56 L33,44 L20,50 L26,37 L13,30 L26,23 L20,10 L33,16 Z" fill="none" stroke="white" strokeWidth="1"/>
              <circle cx="40" cy="30" r="3.5" fill="none" stroke="white" strokeWidth="0.7"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#host-geo)"/>
        </svg>

        <div className="relative z-10 max-w-4xl mx-auto px-4 text-center">
          <p className="text-xs font-bold tracking-[0.38em] uppercase mb-4" style={{ color: "#C9774E" }}>
            {isAr ? "بوابة المضيفين · ديوان ستيز" : "Host Portal · Diwan Stays"}
          </p>

          <div className="flex items-center justify-center gap-4 mb-5">
            <div style={{ height: 1, width: 64, background: "linear-gradient(to right, transparent, rgba(201,119,78,0.7))" }} />
            <svg width="10" height="10" viewBox="0 0 10 10"><polygon points="5,0 10,5 5,10 0,5" fill="#C9774E" opacity="0.85"/></svg>
            <div style={{ height: 1, width: 64, background: "linear-gradient(to left, transparent, rgba(201,119,78,0.7))" }} />
          </div>

          <h1 className="text-4xl md:text-6xl mb-4 leading-tight text-white"
            style={{ fontWeight: 300 }}
            >
            {isAr ? (
              <>أدرج عقارك مع<br /><span style={{ color: "#E8C170", fontStyle: "italic", fontWeight: 500 }}>ديوان ستيز</span></>
            ) : (
              <>List Your Property with<br /><span style={{ color: "#E8C170", fontStyle: "italic", fontWeight: 500 }}>Diwan Stays</span></>
            )}
          </h1>
          <p className="text-lg mb-10 max-w-2xl mx-auto" style={{ color: "rgba(245,237,228,0.78)" }}>
            {isAr
              ? "انضم إلى مضيفين يثقون بنا لتوصيل عقاراتهم بضيوف الخليج الباحثين عن إقامات فاخرة وأصيلة."
              : "Join hosts who trust us to connect their properties with Gulf travellers seeking premium, authentic stays across Oman."}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button onClick={handleCTA}
              className="flex items-center gap-2 px-8 py-4 rounded-full font-bold text-sm tracking-wider transition-all hover:opacity-90 active:scale-95"
              style={{ background: "linear-gradient(135deg, #C9774E 0%, #A85D38 100%)", color: "#1A140F" }}>
              {isAr ? "ابدأ الإدراج الآن" : "Start Listing Now"}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => { const el = document.getElementById("roadmap"); el?.scrollIntoView({ behavior: "smooth" }); }}
              className="flex items-center gap-2 px-8 py-4 rounded-full font-bold text-sm tracking-wider border transition-all hover:bg-white/10"
              style={{ borderColor: "rgba(245,237,228,0.4)", color: "#F5EDE4" }}>
              {isAr ? "كيف يعمل؟" : "How It Works"}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ── Stats strip ── */}
      <section className="bg-background">
        <div className="max-w-5xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4">
            {STATS.map((s, i) => (
              <div key={i} className="text-center py-7 px-4"
                style={{ borderRight: i < 3 ? "1px solid rgba(201,119,78,0.15)" : "none" }}>
                <p className="text-3xl font-bold mb-1" style={{ color: "var(--gold)" }}>
                  {s.value}
                </p>
                <p className="text-xs font-bold uppercase tracking-wider text-foreground opacity-70">
                  {isAr ? s.labelAr : s.labelEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Why List With Us ── */}
      <section className="py-20 bg-background">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <p className="text-xs font-bold tracking-[0.3em] uppercase mb-2" style={{ color: "#C9774E" }}>
              {isAr ? "لماذا ديوان ستيز" : "Why Diwan Stays"}
            </p>
            <h2 className="text-3xl md:text-4xl font-bold" >
              {isAr ? "مزايا الإدراج مع ديوان ستيز" : "The Diwan Stays Hosting Advantage"}
            </h2>
            <OrnamentDivider center />
            <p className="mt-3 text-sm max-w-xl mx-auto" style={{ color: "var(--ink-soft)" }}>
              {isAr
                ? "ليس مجرد منصة — نحن شريكك في النمو والنجاح في سوق الإقامات الفاخرة بعُمان."
                : "Not just a platform — we are your growth partner in Oman's premium stays market."}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {BENEFITS.map((b, i) => (
              <div key={i} className="rounded-3xl p-7 transition-all hover:-translate-y-1 hover:shadow-lg"
                style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)", borderTop: `3px solid ${b.color}` }}>
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5"
                  style={{ background: b.bg, color: b.color, border: `1px solid ${b.color}33` }}>
                  {b.icon}
                </div>
                <h3 className="font-bold text-lg mb-2" style={{ color: "var(--ink)" }}>
                  {isAr ? b.titleAr : b.titleEn}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: "var(--ink-soft)" }}>
                  {isAr ? b.descAr : b.descEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Roadmap ── */}
      <section id="roadmap" className="py-20 bg-card">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <p className="text-xs font-bold tracking-[0.3em] uppercase mb-2" style={{ color: "var(--ink-soft)" }}>
              {isAr ? "خطواتك نحو النجاح" : "Your Path to Success"}
            </p>
            <h2 className="text-3xl md:text-4xl font-bold" >
              {isAr ? "كيف تُدرج عقارك في ديوان ستيز" : "How to List Your Property"}
            </h2>
            <OrnamentDivider center />
            <p className="mt-3 text-sm max-w-xl mx-auto" style={{ color: "var(--ink-soft)" }}>
              {isAr ? "من التسجيل إلى أول حجز — سبع خطوات واضحة." : "From sign-up to your first booking — seven clear steps."}
            </p>
          </div>

          {/* ── Snake / zigzag flowchart ── */}
          <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0 pb-4">
            <div style={{ width: 980, height: 316, position: "relative" }}>

              {/* SVG layer — dashed paths + arrowheads */}
              <svg width="980" height="316" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
                <defs>
                  <marker id="fla" markerWidth="9" markerHeight="8" refX="8" refY="4" orient="auto">
                    <path d="M0,0.5 L8.5,4 L0,7.5 L1.5,4 Z" fill="#C9774E" />
                  </marker>
                </defs>
                {/* start → 1 */}
                <path d="M 49,95 L 74,95"
                  stroke="#C9774E" strokeWidth="2.5" strokeDasharray="6,4" fill="none" markerEnd="url(#fla)" />
                {/* 1 → 2  (down) */}
                <path d="M 118,137 C 160,178 258,142 258,167"
                  stroke="#C9774E" strokeWidth="2.5" strokeDasharray="6,4" fill="none" markerEnd="url(#fla)" />
                {/* 2 → 3  (up) */}
                <path d="M 258,173 C 300,130 398,140 398,145"
                  stroke="#C9774E" strokeWidth="2.5" strokeDasharray="6,4" fill="none" markerEnd="url(#fla)" />
                {/* 3 → 4  (down) */}
                <path d="M 398,137 C 440,178 538,142 538,167"
                  stroke="#C9774E" strokeWidth="2.5" strokeDasharray="6,4" fill="none" markerEnd="url(#fla)" />
                {/* 4 → 5  (up) */}
                <path d="M 538,173 C 580,130 678,140 678,145"
                  stroke="#C9774E" strokeWidth="2.5" strokeDasharray="6,4" fill="none" markerEnd="url(#fla)" />
                {/* 5 → 6  (down) */}
                <path d="M 678,137 C 720,178 818,142 818,167"
                  stroke="#C9774E" strokeWidth="2.5" strokeDasharray="6,4" fill="none" markerEnd="url(#fla)" />
                {/* 6 → 7  (up) */}
                <path d="M 818,173 C 855,130 930,140 930,145"
                  stroke="#C9774E" strokeWidth="2.5" strokeDasharray="6,4" fill="none" markerEnd="url(#fla)" />
                {/* 7 → flag */}
                <path d="M 973,95 L 981,95"
                  stroke="#C9774E" strokeWidth="2.5" strokeDasharray="6,4" fill="none" />
              </svg>

              {/* Start icon — circular arrow outline */}
              <div style={{
                position: "absolute", left: 6, top: 73,
                width: 44, height: 44, borderRadius: "50%",
                border: "2.5px dashed #C9774E",
                background: "var(--surface)",
                display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
                  stroke="#C9774E" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
              </div>

              {/* End flag */}
              <div style={{ position: "absolute", right: 0, top: 78, width: 34, height: 34,
                display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                  <path d="M5 3 L23 3 L18 11 L23 19 L5 19 Z" fill="#E8C170" />
                  <line x1="5" y1="3" x2="5" y2="27" stroke="#E8C170" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
              </div>

              {/* Step circles + labels + number badges */}
              {FLOW_STEPS.map((step) => {
                const cy = step.top ? FLOW_TOP_Y : FLOW_BOT_Y;
                const isGreen = step.top;
                return (
                  <div key={step.num}>
                    {/* Label — above top circles, below bottom circles */}
                    <div style={{
                      position: "absolute",
                      left: step.x - 68,
                      width: 136,
                      top: step.top ? 4 : 264,
                      textAlign: "center" }}>
                      {(isAr ? step.ar : step.en).map((line, li) => (
                        <div key={li} style={{
                          fontSize: 12,
                          fontWeight: 700,
                          color: "var(--ink)",
                          lineHeight: 1.4 }}>{line}</div>
                      ))}
                    </div>

                    {/* Main circle */}
                    <div style={{
                      position: "absolute",
                      left: step.x - FLOW_R,
                      top: cy - FLOW_R,
                      width: FLOW_R * 2,
                      height: FLOW_R * 2,
                      borderRadius: "50%",
                      background: isGreen
                        ? "linear-gradient(145deg, #2A1D14 0%, #14110D 100%)"
                        : "linear-gradient(145deg, #E8C170 0%, #C9774E 100%)",
                      color: isGreen ? "#C9774E" : "#1A140F",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      boxShadow: "0 6px 24px rgba(0,0,0,0.4), 0 0 0 3px var(--surface), 0 0 0 5px rgba(201,119,78,0.25)",
                      zIndex: 10 }}>
                      {step.icon}
                    </div>

                    {/* Number badge — at bottom edge of top circles, top edge of bottom circles */}
                    <div style={{
                      position: "absolute",
                      left: step.x - 14,
                      top: step.top ? cy + FLOW_R - 14 : cy - FLOW_R - 14,
                      width: 28, height: 28,
                      borderRadius: "50%",
                      background: isGreen ? "#C9774E" : "#2A1D14",
                      color: isGreen ? "#1A140F" : "#E8C170",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontWeight: 900, fontSize: 11,
                      boxShadow: "0 2px 8px rgba(0,0,0,0.4), 0 0 0 2px var(--surface)",
                      zIndex: 20}}>
                      {step.num}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* CTA below roadmap */}
          <div className="text-center mt-14">
            <button onClick={handleCTA}
              className="inline-flex items-center gap-2 px-10 py-4 rounded-full font-bold text-sm tracking-wider transition-all hover:opacity-90 active:scale-95"
              style={{ background: "linear-gradient(135deg, #C9774E 0%, #A85D38 100%)", color: "#1A140F" }}>
              {isAr ? "أنشئ حسابك الآن" : "Create Your Host Account"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ── Testimonial / Trust strip ── */}
      <section className="py-16 bg-background">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-xs font-bold tracking-[0.3em] uppercase mb-3" style={{ color: "#C9774E" }}>
            {isAr ? "يثق بنا المضيفون" : "Trusted by Hosts"}
          </p>
          <h2 className="text-2xl md:text-3xl font-bold mb-6" style={{ color: "var(--ink)" }}
            >
            {isAr ? "ماذا يقول مضيفونا" : "What Our Hosts Say"}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-8">
            {[
              {
                nameEn: "Mohammed Al Balushi", nameAr: "محمد البلوشي", roleEn: "Chalet Owner, Jebel Akhdar", roleAr: "مالك شاليه، جبل أخضر",
                quoteEn: "Diwan Stays tripled my bookings in the first month. The dashboard makes managing everything incredibly simple.",
                quoteAr: "ضاعفت ديوان ستيز حجوزاتي ثلاثة أضعاف في الشهر الأول. لوحة القيادة تجعل إدارة كل شيء بسيطة بشكل لا يصدق.",
              },
              {
                nameEn: "Fatima Al Rashdi", nameAr: "فاطمة الراشدية", roleEn: "Villa Owner, Muscat", roleAr: "مالكة فيلا، مسقط",
                quoteEn: "The support team is always available. They helped me set up my listing perfectly and the payouts are always on time.",
                quoteAr: "فريق الدعم متاح دائماً. ساعدوني في إعداد قائمتي بشكل مثالي والمدفوعات دائماً في موعدها.",
              },
              {
                nameEn: "Khalid Al Tamimi", nameAr: "خالد التميمي", roleEn: "Hotel Owner, Nizwa", roleAr: "مالك فندق، نزوى",
                quoteEn: "Finally a platform that understands the Gulf market. My guests are genuine quality travellers who appreciate authenticity.",
                quoteAr: "أخيراً منصة تفهم السوق الخليجي. ضيوفي مسافرون ذوو جودة حقيقية يقدّرون الأصالة.",
              },
            ].map((t, i) => (
              <div key={i} className="rounded-2xl p-6 text-start"
                style={{ background: "rgba(var(--ink-rgb),0.04)", border: "1px solid rgba(201,119,78,0.18)" }}>
                <div className="flex gap-0.5 mb-3">
                  {[...Array(5)].map((_, s) => (
                    <Star key={s} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-sm leading-relaxed mb-4" style={{ color: "rgba(var(--ink-rgb),0.78)" }}>
                  "{isAr ? t.quoteAr : t.quoteEn}"
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm"
                    style={{ background: "#C9774E", color: "#1A140F" }}>
                    {(isAr ? t.nameAr : t.nameEn)[0]}
                  </div>
                  <div>
                    <p className="font-bold text-sm" style={{ color: "var(--ink)" }}>{isAr ? t.nameAr : t.nameEn}</p>
                    <p className="text-xs" style={{ color: "rgba(var(--gold-rgb),0.7)" }}>{isAr ? t.roleAr : t.roleEn}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="relative py-20 overflow-hidden"
        style={{ background: "var(--page-gradient)" }}>
        <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ opacity: 0.06 }} preserveAspectRatio="xMidYMid slice">
          <defs>
            <pattern id="host-cta" width="50" height="50" patternUnits="userSpaceOnUse">
              <polygon points="25,2 48,25 25,48 2,25" fill="none" stroke="#C9774E" strokeWidth="1.3"/>
              <polygon points="25,12 38,25 25,38 12,25" fill="none" stroke="#C9774E" strokeWidth="0.7"/>
              <circle cx="25" cy="25" r="2.5" fill="#C9774E"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#host-cta)"/>
        </svg>
        <div className="relative z-10 max-w-3xl mx-auto px-4 text-center">
          <p className="text-xs tracking-[0.38em] uppercase font-bold mb-4" style={{ color: "#C9774E" }}>
            {isAr ? "ابدأ رحلتك" : "Begin Your Journey"}
          </p>
          <h2 className="text-4xl font-bold mb-4" style={{ color: "var(--ink)" }}
            >
            {isAr ? "عقارك يستحق ضيوفاً مميزين" : "Your Property Deserves Premium Guests"}
          </h2>
          <div className="flex items-center justify-center gap-3 mb-6">
            <div style={{ height: 1, width: 80, background: "rgba(201,119,78,0.45)" }} />
            <svg width="9" height="9" viewBox="0 0 9 9"><polygon points="4.5,0 9,4.5 4.5,9 0,4.5" fill="#C9774E" opacity="0.8"/></svg>
            <div style={{ height: 1, width: 80, background: "rgba(201,119,78,0.45)" }} />
          </div>
          <p className="text-base mb-10" style={{ color: "rgba(var(--ink-rgb),0.68)" }}>
            {isAr
              ? "انضم إلى مئات المضيفين الذين يثقون بديوان ستيز لإدارة عقاراتهم وتحقيق دخل مستدام."
              : "Join hundreds of hosts who trust Diwan Stays to manage their properties and generate consistent income."}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button onClick={handleCTA}
              className="flex items-center gap-2 px-10 py-4 rounded-full font-bold text-sm tracking-wider transition-all hover:opacity-90 active:scale-95"
              style={{ background: "linear-gradient(135deg, #E8C170 0%, #C9774E 100%)", color: "#1A140F" }}>
              {isAr ? "أدرج عقارك مجاناً" : "List Your Property — Free"}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button onClick={() => navigate("/")}
              className="flex items-center gap-2 px-8 py-4 rounded-full font-bold text-sm tracking-wider border transition-all hover:bg-foreground/10"
              style={{ borderColor: "rgba(var(--ink-rgb),0.35)", color: "var(--ink)" }}>
              {isAr ? "العودة للرئيسية" : "Back to Home"}
            </button>
          </div>
        </div>
      </section>

    </div>
  );
}
