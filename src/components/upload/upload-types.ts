import { ContentCategoryItem } from "@/types/profile";
import { SeriesResponse } from "@/types/series";
import { systemConfigurationApi } from "@/api";

export const MAX_DURATION_CONFIG_KEY = "Operation_MaxDurationUploadInMinutes";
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
      const objectUrl = URL.createObjectURL(file);
      video.preload = "metadata";
      video.onloadedmetadata = () => {
        window.URL.revokeObjectURL(objectUrl);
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
      video.onerror = () => {
        window.URL.revokeObjectURL(objectUrl);
        resolve({ timeSpan: "00:00:00", seconds: 0 });
      };
      video.src = objectUrl;
    } catch {
      resolve({ timeSpan: "00:00:00", seconds: 0 });
    }
  });
}

function readAscii(bytes: Uint8Array, start: number, end: number): string {
  let out = "";
  for (let i = start; i < end && i < bytes.length; i++) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

/**
 * Kiểm tra magic bytes phần đầu tệp để phát hiện các tệp không phải video bị đổi đuôi (vd: .doc/.docx/.pdf -> .mp4).
 */
export async function hasValidVideoFileSignature(file: File): Promise<boolean> {
  try {
    const headerBuffer = await file.slice(0, 64).arrayBuffer();
    const bytes = new Uint8Array(headerBuffer);
    if (bytes.length < 12) return false;

    // 1. ISO Base Media (MP4, MOV, M4V, 3GP): box "ftyp" hoặc atom QuickTime ở offset 4..7
    const boxType = readAscii(bytes, 4, 8);
    if (boxType === "ftyp") {
      const majorBrand = readAscii(bytes, 8, 12);
      // Loại trừ tệp chỉ có âm thanh (M4A)
      if (majorBrand === "M4A " || majorBrand === "M4B ") return false;
      return true;
    }
    if (boxType === "moov" || boxType === "mdat" || boxType === "wide" || boxType === "free") {
      return true;
    }

    // 2. EBML (WebM, MKV): 1A 45 DF A3
    if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
      return true;
    }

    // 3. AVI: "RIFF" + "AVI "
    if (readAscii(bytes, 0, 4) === "RIFF" && readAscii(bytes, 8, 12) === "AVI ") {
      return true;
    }

    // 4. FLV: "FLV"
    if (readAscii(bytes, 0, 3) === "FLV") {
      return true;
    }

    // 5. Ogg Video: "OggS"
    if (readAscii(bytes, 0, 4) === "OggS") {
      return true;
    }

    // 6. MPEG Program Stream (00 00 01 BA / 00 00 01 B3)
    if (
      bytes[0] === 0x00 &&
      bytes[1] === 0x00 &&
      bytes[2] === 0x01 &&
      (bytes[3] === 0xba || bytes[3] === 0xb3)
    ) {
      return true;
    }

    // 7. ASF / WMV: 30 26 B2 75 8E 66 CF 11
    if (
      bytes[0] === 0x30 &&
      bytes[1] === 0x26 &&
      bytes[2] === 0xb2 &&
      bytes[3] === 0x75 &&
      bytes[4] === 0x8e &&
      bytes[5] === 0x66 &&
      bytes[6] === 0xcf &&
      bytes[7] === 0x11
    ) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

/**
 * Xác thực tệp video thực sự: kiểm tra dung lượng, định dạng, magic bytes và khả năng giải mã luồng hình ảnh + thời lượng.
 */
export async function validateSelectedVideoFile(
  file: File
): Promise<{ valid: boolean; error?: string; timeSpan: string; seconds: number }> {
  const emptyResult = { valid: false, timeSpan: "00:00:00", seconds: 0 };

  if (!file || !file.size || file.size <= 0) {
    return {
      ...emptyResult,
      error: "Tệp video bị lỗi hoặc có dung lượng bằng 0 byte.",
    };
  }

  const hasVideoExtension = /\.(mp4|mkv|mov|webm|avi|m4v)$/i.test(file.name);
  if (!file.type.startsWith("video/") && !hasVideoExtension) {
    return {
      ...emptyResult,
      error: "Vui lòng chọn định dạng video hợp lệ (MP4, MKV, MOV, WEBM).",
    };
  }

  const hasValidSignature = await hasValidVideoFileSignature(file);
  if (!hasValidSignature) {
    return {
      ...emptyResult,
      error:
        "Tệp không phải là video hợp lệ (có thể là tài liệu hoặc định dạng khác bị đổi đuôi). Vui lòng chọn tệp video thực tế.",
    };
  }

  return new Promise((resolve) => {
    let settled = false;
    const video = document.createElement("video");
    const objectUrl = URL.createObjectURL(file);

    const cleanup = () => {
      window.URL.revokeObjectURL(objectUrl);
      video.removeAttribute("src");
      video.load();
    };

    const finish = (result: {
      valid: boolean;
      error?: string;
      timeSpan: string;
      seconds: number;
    }) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      cleanup();
      resolve(result);
    };

    const timeoutId = window.setTimeout(() => {
      finish({
        ...emptyResult,
        error: "Không thể đọc thông tin video từ tệp này. Vui lòng kiểm tra lại tệp.",
      });
    }, 10000);

    video.preload = "metadata";
    video.onloadedmetadata = () => {
      const rawDuration = Number(video.duration);
      const hasVideoTrack = (video.videoWidth || 0) > 0 && (video.videoHeight || 0) > 0;
      if (!Number.isFinite(rawDuration) || rawDuration <= 0 || !hasVideoTrack) {
        finish({
          ...emptyResult,
          error:
            "Tệp không chứa luồng hình ảnh video hợp lệ (chỉ có âm thanh hoặc tệp bị hỏng).",
        });
        return;
      }
      finish({
        valid: true,
        timeSpan: secondsToClockString(rawDuration),
        seconds: rawDuration,
      });
    };
    video.onerror = () => {
      finish({
        ...emptyResult,
        error:
          "Tệp không phải là video hợp lệ hoặc bị hỏng. Vui lòng chọn tệp video thực tế (MP4, MKV, MOV, WEBM).",
      });
    };
    video.src = objectUrl;
  });
}

export async function fetchMaxUploadDurationMinutes(): Promise<number | null> {
  try {
    const groups = await systemConfigurationApi.getSystemConfigurations();
    if (!Array.isArray(groups)) return null;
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
    // Tài khoản không có quyền Admin sẽ không áp giới hạn cứng 1 phút ở client
  }
  return null;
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

