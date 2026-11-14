export function formatSessionDateTime(dateStr?: string | null): string {
  if (!dateStr) return "Chưa ấn định";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "Chưa ấn định";

    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();

    const now = new Date();
    const isToday =
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear();

    if (isToday) {
      return `${hours}:${minutes} - Hôm nay`;
    }

    return `${hours}:${minutes} - ${day}/${month}/${year}`;
  } catch {
    return "Chưa ấn định";
  }
}

export function getSessionStatusBadge(status?: string | null): {
  label: string;
  variant: "default" | "success" | "warning" | "danger" | "muted";
} {
  const norm = String(status || "").toLowerCase().trim();
  switch (norm) {
    case "scheduled":
      return { label: "Sắp bắt đầu", variant: "warning" };
    case "inprogress":
      return { label: "Đang diễn ra", variant: "success" };
    case "completed":
      return { label: "Đã hoàn thành", variant: "muted" };
    case "cancelled":
    case "canceled":
      return { label: "Đã hủy", variant: "danger" };
    default:
      return { label: status || "Chờ", variant: "default" };
  }
}

export function getUserInitials(name?: string | null): string {
  if (!name) return "HV";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

