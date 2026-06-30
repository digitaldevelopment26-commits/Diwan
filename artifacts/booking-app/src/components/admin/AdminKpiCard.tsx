import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import Price from "@/components/Price";
import AdminSparkline from "./AdminSparkline";

export type KpiStatus = "good" | "warning" | "critical";

const STATUS_DOT: Record<KpiStatus, string> = {
  good: "#22c55e",
  warning: "#eab308",
  critical: "#ef4444",
};

export default function AdminKpiCard({
  label,
  value,
  priceAmount,
  subtitle,
  changePct,
  trend,
  status = "good",
  icon,
  onClick,
}: {
  label: string;
  value?: number | string;
  priceAmount?: number;
  subtitle?: string;
  changePct?: number;
  trend?: number[];
  status?: KpiStatus;
  icon: React.ReactNode;
  onClick?: () => void;
}) {
  const positive = (changePct ?? 0) >= 0;

  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-2xl p-4 text-start transition-all hover:-translate-y-0.5 hover:shadow-md w-full"
      style={{ background: "var(--surface)", border: "1px solid rgba(var(--ink-rgb),0.08)" }}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: "rgba(201,119,78,0.12)", color: "#C9774E" }}
        >
          {icon}
        </div>
        <div className="flex items-center gap-2">
          {trend && trend.length > 0 && (
            <AdminSparkline data={trend.map((v) => ({ value: v }))} />
          )}
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ background: STATUS_DOT[status] }}
            title={status}
          />
        </div>
      </div>

      <p className="text-xl font-bold" style={{ color: "var(--ink)" }}>
        {priceAmount != null ? <Price amount={priceAmount} iconHeight={16} /> : value ?? "—"}
      </p>
      <p className="text-xs font-semibold mt-0.5" style={{ color: "var(--ink-soft)" }}>{label}</p>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-2">
        {changePct != null && (
          <span
            className="inline-flex items-center gap-0.5 text-[11px] font-bold"
            style={{ color: positive ? "#166534" : "#991b1b" }}
          >
            {positive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
            {positive ? "+" : ""}{changePct}%
          </span>
        )}
        {subtitle && (
          <span className="text-[11px]" style={{ color: "var(--ink-soft)" }}>{subtitle}</span>
        )}
      </div>
    </button>
  );
}
