export const COMMISSION_RATE = 0.12;

export type PayoutStatus = "pending" | "approved" | "on_hold" | "paid" | "failed";

export function bookingCommission(gross: number, serviceFee?: number | null): number {
  if (serviceFee && serviceFee > 0) return Math.round(serviceFee * 1000) / 1000;
  return Math.round(gross * COMMISSION_RATE * 1000) / 1000;
}

export function ownerNetPayout(gross: number, serviceFee?: number | null): number {
  const commission = bookingCommission(gross, serviceFee);
  return Math.max(0, Math.round((gross - commission) * 1000) / 1000);
}

export function payoutStatusStyle(status: string): { bg: string; color: string } {
  switch (status) {
    case "paid": return { bg: "#dcfce7", color: "#166534" };
    case "approved": return { bg: "#dbeafe", color: "#1e40af" };
    case "on_hold": return { bg: "#fef9c3", color: "#854d0e" };
    case "failed": return { bg: "#fee2e2", color: "#991b1b" };
    default: return { bg: "#f3f4f6", color: "#374151" };
  }
}

export function exportCsv(filename: string, headers: string[], rows: string[][]): void {
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const lines = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
