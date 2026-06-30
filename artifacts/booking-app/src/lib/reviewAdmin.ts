export function reviewStatusStyle(status: string): { bg: string; color: string } {
  switch (status) {
    case "approved": return { bg: "#dcfce7", color: "#166534" };
    case "pending": return { bg: "#fef9c3", color: "#854d0e" };
    case "hidden": return { bg: "#f3f4f6", color: "#374151" };
    case "rejected": return { bg: "#fee2e2", color: "#991b1b" };
    case "reported": return { bg: "#ffedd5", color: "#9a3412" };
    default: return { bg: "#f3f4f6", color: "#374151" };
  }
}

export function ratingAlertLevel(rating: number): "low" | "ok" {
  return rating <= 2 ? "low" : "ok";
}
