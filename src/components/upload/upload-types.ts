import { ContentCategoryItem } from "@/types/profile";
import { SeriesResponse } from "@/types/series";
import { systemConfigurationApi } from "@/api";

export const MAX_DURATION_CONFIG_KEY = "Operation_MaxDurationUploadInMinutes";
export const DEFAULT_MAX_UPLOAD_DURATION_MINUTES = 1;
export const DURATION_EXCEEDED_TOAST = "video vượt quá thời lượng cho phép";

export function secondsToClockString(rawSeconds: number): string {
  const totalSecs = Math.round(rawSeconds);
  if (isNaN(totalSecs) || totalSecs <= 0) {
    return "00:00:00";
  }
  const hours = Math.floor(totalSecs / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;
  return `${hours.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

export function parseTimeSpanToSeconds(timeSpan: string): number {
  const parts = timeSpan
    .trim()
    .split(":")
    .map((part) => Number(part));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n) || n < 0)) {
    return 0;
  }
  return parts[0] * 3600 + parts[1] * 60 + parts[2];
}

export function isDurationExceededApiError(err: any): boolean {
  const rawErrText = JSON.stringify(err?.response?.data || err?.message || "").toLowerCase();
  return (
    rawErrText.includes("maxduration") ||
    rawErrText.includes("duration_exceeded") ||
    rawErrText.includes("video.duration") ||
    ((rawErrText.includes("duration") || rawErrText.includes("thời lượng")) &&
      (rawErrText.includes("exceed") ||
        rawErrText.includes("limit") ||
        rawErrText.includes("max") ||
        rawErrText.includes("too long") ||
        rawErrText.includes("vượt quá") ||
        rawErrText.includes("tối đa") ||
        rawErrText.includes("minute") ||
        rawErrText.includes("phút")))
  );
}

export function extractVideoDurationInfo(
  file: File
): Promise<{ timeSpan: string; seconds: number }> {
  return new Promise((resolve) => {
    try {
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () => {
        window.URL.revokeObjectURL(video.src);
        const rawDuration = Number(video.duration);
        if (!Number.isFinite(rawDuration) || rawDuration <= 0) {
          resolve({ timeSpan: "00:00:00", seconds: 0 });
          return;
        }
        resolve({
          timeSpan: secondsToClockString(rawDuration),
          seconds: rawDuration,
        });
      };
      video.onerror = () => resolve({ timeSpan: "00:00:00", seconds: 0 });
      video.src = URL.createObjectURL(file);
    } catch {
      resolve({ timeSpan: "00:00:00", seconds: 0 });
    }
  });
}

export async function fetchMaxUploadDurationMinutes(): Promise<number> {
  try {
    const groups = await systemConfigurationApi.getSystemConfigurations();
    if (!Array.isArray(groups)) return DEFAULT_MAX_UPLOAD_DURATION_MINUTES;
    for (const group of groups) {
      const matchedConfig = group.configurations?.find(
        (cfg) => cfg.configKey?.toLowerCase() === MAX_DURATION_CONFIG_KEY.toLowerCase()
      );
      if (matchedConfig) {
        const parsedMinutes = Number(matchedConfig.configValue);
        if (Number.isFinite(parsedMinutes) && parsedMinutes > 0) {
          return parsedMinutes;
        }
        break;
      }
    }
  } catch {
    // Tài khoản không có quyền Admin giữ giá trị mặc định
  }
  return DEFAULT_MAX_UPLOAD_DURATION_MINUTES;
}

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

