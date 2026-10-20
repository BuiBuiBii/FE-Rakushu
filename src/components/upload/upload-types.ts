import { ContentCategoryItem } from "@/types/profile";
import { SeriesResponse } from "@/types/series";

export interface SourceTypeOption {
  value: string;
  label: string;
}

export const SOURCE_TYPES: SourceTypeOption[] = [
  { value: "UploadedByLearner", label: "Tải lên trực tiếp bởi học viên (UploadedByLearner)" },
  { value: "ImportedFromExternal", label: "Nhập từ nguồn bên ngoài (ImportedFromExternal - YouTube, URL...)" },
  { value: "Curated", label: "Nội dung tuyển chọn (Curated)" },
];

export const FALLBACK_CATEGORIES: ContentCategoryItem[] = [
  { id: "e1e2d832-8495-46aa-a39c-535dbe1c9001", code: "ENTERTAINMENT", name: "Anime & Giải trí", japaneseName: "アニメ・娯楽", themeColor: "#E8A33D" },
  { id: "e1e2d832-8495-46aa-a39c-535dbe1c9002", code: "LEARNING", name: "Học tập & Tin tức NHK", japaneseName: "学習・NHKニュース", themeColor: "#2E90D9" },
  { id: "e1e2d832-8495-46aa-a39c-535dbe1c9003", code: "TRAVEL", name: "Du lịch & Đời sống Nhật", japaneseName: "旅行・生活", themeColor: "#10B981" },
  { id: "e1e2d832-8495-46aa-a39c-535dbe1c9004", code: "BUSINESS", name: "Kinh doanh & Công việc", japaneseName: "ビジネス・仕事", themeColor: "#5B8267" },
  { id: "e1e2d832-8495-46aa-a39c-535dbe1c9005", code: "CULTURE", name: "Văn hóa & Lịch sử Nhật Bản", japaneseName: "伝統文化・歴史", themeColor: "#E86A92" },
  { id: "e1e2d832-8495-46aa-a39c-535dbe1c9006", code: "DAILY", name: "Giao tiếp đời sống hàng ngày", japaneseName: "日常会話", themeColor: "#7C3AED" },
];

export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

export function formatToTimeSpan(dur: string): string {
  const clean = (dur || "").trim();
  if (!clean) return "00:00:00";
  const parts = clean.split(":").map((p) => parseInt(p, 10) || 0);
  if (parts.length === 1) {
    const s = parts[0];
    const hours = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    return `${hours.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }
  if (parts.length === 2) {
    const [m, s] = parts;
    const hours = Math.floor(m / 60);
    const mins = m % 60;
    return `${hours.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  if (parts.length >= 3) {
    const [h, m, s] = parts;
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  return "00:00:00";
}

export const getCategoryColor = (category?: ContentCategoryItem | null): string => {
  if (!category) return "#5B8267";
  if (category.themeColor && category.themeColor.trim()) return category.themeColor.trim();
  if (category.badgeColor && category.badgeColor.trim()) return category.badgeColor.trim();

  const palette = [
    "#5B8267", // Matcha (Xanh lá trà)
    "#2E90D9", // Aoi (Xanh da trời)
    "#E8A33D", // Yamabuki (Vàng mật ong)
    "#E86A92", // Sakura (Hồng hoa anh đào)
    "#7C3AED", // Kikyou (Tím hoa chuông)
    "#E11D48", // Akane (Đỏ thắm)
    "#10B981", // Moegi (Xanh lục bảo)
    "#0D9488", // Asagi (Xanh ngọc)
    "#475569", // Sumiiro (Xám than)
  ];
  const str = category.code || category.name || category.id || "";
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return palette[Math.abs(hash) % palette.length];
};

export function parseApiError(err: any): string {
  if (!err) return "Đã xảy ra lỗi không xác định.";

  const response = err.response;
  if (!response) {
    return err.message || "Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng!";
  }

  const status = response.status;
  const statusText = response.statusText || "";
  const data = response.data;

  const header = `[HTTP ${status}${statusText ? ` - ${statusText}` : ""}]`;

  if (!data) {
    return `${header}: Máy chủ không trả về thông điệp chi tiết.`;
  }

  if (typeof data === "string" && data.trim()) {
    return `${header}: ${data.trim()}`;
  }

  if (Array.isArray(data)) {
    const list = data.map((item) => {
      if (typeof item === "string") return `• ${item}`;
      if (item && typeof item === "object") {
        return `• ${item.description || item.message || item.error || JSON.stringify(item)}`;
      }
      return `• ${String(item)}`;
    });
    return `${header} Chi tiết các lỗi:\n\n${list.join("\n")}`;
  }

  if (typeof data === "object") {
    if (data.errors) {
      if (typeof data.errors === "object" && !Array.isArray(data.errors)) {
        const errorLines: string[] = [];
        for (const [field, msgs] of Object.entries(data.errors)) {
          if (Array.isArray(msgs)) {
            errorLines.push(`• Trường '${field}': ${msgs.join("; ")}`);
          } else if (typeof msgs === "string") {
            errorLines.push(`• Trường '${field}': ${msgs}`);
          } else {
            errorLines.push(`• Trường '${field}': ${JSON.stringify(msgs)}`);
          }
        }
        if (errorLines.length > 0) {
          const titleMsg = data.title || "Dữ liệu gửi lên máy chủ không hợp lệ:";
          return `${header}: ${titleMsg}\n\n${errorLines.join("\n")}`;
        }
      } else if (Array.isArray(data.errors)) {
        const errorLines = data.errors.map((msg: any) => `• ${typeof msg === "string" ? msg : JSON.stringify(msg)}`);
        return `${header}: ${data.title || "Dữ liệu không hợp lệ:"}\n\n${errorLines.join("\n")}`;
      }
    }

    const mainMsg = data.detail || data.message || data.title;
    if (mainMsg && typeof mainMsg === "string") {
      const otherKeys = Object.keys(data).filter(
        (k) => !["type", "status", "traceId", "detail", "message", "title"].includes(k)
      );
      if (otherKeys.length > 0) {
        const extra = otherKeys.map((k) => `• ${k}: ${JSON.stringify(data[k])}`).join("\n");
        return `${header}: ${mainMsg}\n\nChi tiết:\n${extra}`;
      }
      return `${header}: ${mainMsg}`;
    }

    try {
      return `${header}:\n${JSON.stringify(data, null, 2)}`;
    } catch {
      // ignore
    }
  }

  return `${header}: Yêu cầu không hợp lệ (Bad Request).`;
}
