import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import { Link } from "wouter";
import { useLang } from "@/contexts/LanguageContext";
import { tr } from "@/i18n/translations";

export default function NotFound() {
  const { lang } = useLang();
  const t = (k: Parameters<typeof tr>[0]) => tr(k, lang);

  return (
    <div className="min-h-screen w-full flex items-center justify-center" style={{ background: "var(--page-gradient)" }}>
      <Card className="w-full max-w-md mx-4" style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}>
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-2">
            <AlertCircle className="h-8 w-8 text-red-500" />
            <h1 className="text-2xl font-bold" style={{ color: "var(--ink)" }}>{t("not_found")}</h1>
          </div>

          <p className="mt-4 text-sm" style={{ color: "var(--ink-soft)" }}>
            {t("not_found_sub")}
          </p>
          <p className="mt-2 text-xs" style={{ color: "var(--ink-soft)", opacity: 0.7 }}>
            {t("not_found_dev_hint")}
          </p>
          <Link href="/" className="inline-block mt-6 text-sm font-bold" style={{ color: "var(--gold)" }}>
            {t("go_home")}
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
