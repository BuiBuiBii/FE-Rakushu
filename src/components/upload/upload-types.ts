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

export { getApiErrorMessage, parseApiError } from "@/lib/api-error";

