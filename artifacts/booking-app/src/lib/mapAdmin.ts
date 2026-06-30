export function performanceColor(performance: string): string {
  if (performance === "high") return "#166534";
  if (performance === "mid") return "#C9774E";
  return "#991b1b";
}

import type { TKey } from "@/i18n/translations";

export function insightLabelKey(insight: string): TKey {
  switch (insight) {
    case "low_supply_high_demand": return "admin_map_insight_low_supply";
    case "high_cancellation": return "admin_map_insight_high_cancel";
    case "high_demand": return "admin_map_insight_high_demand";
    default: return "admin_map_insight_balanced";
  }
}
