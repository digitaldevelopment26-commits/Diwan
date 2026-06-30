export function ticketPriorityStyle(priority: string): { bg: string; color: string } {
  switch (priority) {
    case "critical": return { bg: "#fee2e2", color: "#991b1b" };
    case "high": return { bg: "#ffedd5", color: "#9a3412" };
    case "medium": return { bg: "#fef9c3", color: "#854d0e" };
    default: return { bg: "#dbeafe", color: "#1e40af" };
  }
}

export function ticketStatusStyle(status: string): { bg: string; color: string } {
  switch (status) {
    case "open": return { bg: "#dbeafe", color: "#1e40af" };
    case "in_progress": return { bg: "#fef9c3", color: "#854d0e" };
    case "escalated": return { bg: "#fee2e2", color: "#991b1b" };
    case "resolved":
    case "closed": return { bg: "#dcfce7", color: "#166534" };
    case "waiting_customer":
    case "waiting_owner": return { bg: "#f3e8ff", color: "#7e22ce" };
    default: return { bg: "#f3f4f6", color: "#374151" };
  }
}
