import { LearnerProfileDetail } from "@/types/profile";

export const DEFAULT_AVATAR_URL = "/default-avatar.svg";
export const DEFAULT_AVATAR_KEY = "default_avatar";

const INVALID_AVATAR_VALUES = new Set([
  "",
  "default_avatar",
  "null",
  "undefined",
]);

/**
 * Kiểm tra chuỗi URL ảnh đại diện có hợp lệ để hiển thị lâu dài hay không.
 * Loại bỏ các giá trị rỗng, sentinel "default_avatar", và URL tạm "blob:".
 */
export function isUsableAvatarUrl(
  raw?: string | null,
  allowTransientPreview = false
): boolean {
  if (!raw || typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (INVALID_AVATAR_VALUES.has(trimmed.toLowerCase())) return false;

  if (trimmed.startsWith("blob:") || trimmed.startsWith("data:")) {
    return allowTransientPreview;
  }

  return (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("/")
  );
}

/**
 * Chuẩn hóa URL avatar để đưa vào thẻ <img>.
 * Luôn trả về DEFAULT_AVATAR_URL nếu người dùng chưa có ảnh hoặc URL không hợp lệ.
 */
export function resolveAvatarSrc(
  raw?: string | null,
  allowTransientPreview = false
): string {
  if (!isUsableAvatarUrl(raw, allowTransientPreview)) {
    return DEFAULT_AVATAR_URL;
  }
  return raw!.trim();
}

/**
 * Trích xuất URL ảnh đại diện hợp lệ từ payload hồ sơ backend trả về.
 */
export function extractProfileAvatarUrl(
  profile?: LearnerProfileDetail | null
): string | null {
  if (!profile) return null;
  const candidates = [
    profile.avatar,
    (profile as { avatarUrl?: unknown }).avatarUrl,
  ];
  for (const cand of candidates) {
    if (typeof cand === "string" && isUsableAvatarUrl(cand, false)) {
      return cand.trim();
    }
  }
  return null;
}

/**
 * Trích xuất avatarKey thực tế từ payload hồ sơ nếu backend có trả về.
 */
export function extractProfileAvatarKey(
  profile?: LearnerProfileDetail | null
): string | null {
  if (!profile) return null;
  const rawKey = (profile as { avatarKey?: unknown }).avatarKey;
  if (typeof rawKey === "string") {
    const trimmed = rawKey.trim();
    if (
      trimmed &&
      !INVALID_AVATAR_VALUES.has(trimmed.toLowerCase()) &&
      !trimmed.startsWith("blob:") &&
      !trimmed.startsWith("data:")
    ) {
      return trimmed;
    }
  }
  return null;
}

function isSignedS3Url(urlStr: string): boolean {
  try {
    const u = new URL(urlStr);
    const hasAmzQuery =
      u.searchParams.has("X-Amz-Signature") ||
      u.searchParams.has("X-Amz-Algorithm") ||
      u.searchParams.has("Signature");
    return u.hostname.includes("amazonaws.com") || hasAmzQuery;
  } catch {
    return false;
  }
}

function extractS3KeyFromSignedUrl(urlStr: string): string | null {
  try {
    const u = new URL(urlStr);
    const cleanPath = decodeURIComponent(u.pathname).replace(/^\/+/, "");
    return cleanPath || null;
  } catch {
    return null;
  }
}

/**
 * Xác định giá trị avatarKey an toàn để gửi lên POST/PUT /api/profile.
 * Không bao giờ gửi URL presigned hết hạn, blob: hoặc data: thay cho S3 key thật.
 */
export function resolveAvatarKeyForSave(
  avatarUrlOrKey?: string | null,
  knownSavedKey?: string | null
): string {
  const cleanKnownKey =
    typeof knownSavedKey === "string" &&
    knownSavedKey.trim() !== "" &&
    !INVALID_AVATAR_VALUES.has(knownSavedKey.trim().toLowerCase()) &&
    !knownSavedKey.trim().startsWith("blob:") &&
    !knownSavedKey.trim().startsWith("data:") &&
    !isSignedS3Url(knownSavedKey.trim())
      ? knownSavedKey.trim()
      : null;

  if (!avatarUrlOrKey || typeof avatarUrlOrKey !== "string") {
    return cleanKnownKey || DEFAULT_AVATAR_KEY;
  }

  const trimmed = avatarUrlOrKey.trim();
  if (
    INVALID_AVATAR_VALUES.has(trimmed.toLowerCase()) ||
    trimmed === DEFAULT_AVATAR_URL
  ) {
    return DEFAULT_AVATAR_KEY;
  }

  if (trimmed.startsWith("blob:") || trimmed.startsWith("data:")) {
    return cleanKnownKey || DEFAULT_AVATAR_KEY;
  }

  if (isSignedS3Url(trimmed)) {
    return cleanKnownKey || extractS3KeyFromSignedUrl(trimmed) || DEFAULT_AVATAR_KEY;
  }

  return trimmed;
}
