import { getAccessToken, profileApi, clearAuthTokens } from "@/api";
import { LearnerProfileResponse } from "@/types/profile";

export type UserRole = "admin" | "curator" | "learner";

export const USER_ROLE_KEY = "rakushu_user_role";

/**
 * Giải mã JWT Payload phía Client
 */
export function decodeJwtPayload(token: string): Record<string, any> | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

/**
 * Chuẩn hóa chuỗi vai trò về UserRole ("admin" | "curator" | "learner")
 */
export function parseRoleString(rawRole: unknown): UserRole | null {
  if (!rawRole || typeof rawRole !== "string") return null;
  const normalized = rawRole.trim().toLowerCase();
  if (normalized.includes("admin")) return "admin";
  if (normalized.includes("curator")) return "curator";
  if (normalized.includes("learner") || normalized.includes("user")) return "learner";
  return null;
}

/**
 * Lấy vai trò từ Access Token JWT
 */
export function getUserRoleFromToken(token: string | null): UserRole | null {
  if (!token) return null;
  const payload = decodeJwtPayload(token);
  if (!payload) return null;

  // Kiểm tra hạn sử dụng token (exp claim)
  if (payload.exp && Date.now() >= payload.exp * 1000) {
    return null;
  }

  const rawRole =
    payload.role ||
    payload.Role ||
    payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] ||
    (Array.isArray(payload.roles) ? payload.roles[0] : "") ||
    "";

  return parseRoleString(rawRole);
}

/**
 * Đọc vai trò đã lưu trong LocalStorage hoặc Token
 */
export function getStoredUserRole(): UserRole | null {
  if (typeof window === "undefined") return null;

  const stored = localStorage.getItem(USER_ROLE_KEY);
  if (stored) {
    const parsed = parseRoleString(stored);
    if (parsed) return parsed;
  }

  const token = getAccessToken();
  const fromToken = getUserRoleFromToken(token);
  if (fromToken) {
    localStorage.setItem(USER_ROLE_KEY, fromToken);
    return fromToken;
  }

  return null;
}

/**
 * Ghi nhận vai trò người dùng vào LocalStorage
 */
export function setStoredUserRole(role: string): void {
  if (typeof window === "undefined") return;
  const parsed = parseRoleString(role);
  if (parsed) {
    localStorage.setItem(USER_ROLE_KEY, parsed);
  }
}

/**
 * Xóa vai trò người dùng khi đăng xuất
 */
export function clearStoredUserRole(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(USER_ROLE_KEY);
}

/**
 * Đường dẫn đích mặc định theo vai trò:
 * - Admin -> /admin
 * - Curator -> /curator/dashboard
 * - Learner -> /video_library
 */
export function getRoleDefaultRedirect(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "curator":
      return "/curator/dashboard";
    case "learner":
    default:
      return "/video_library";
  }
}

/**
 * Lấy vai trò chính xác nhất của người dùng hiện tại (kết hợp cache, token và profile API)
 */
export async function resolveCurrentUserRole(): Promise<UserRole | null> {
  const cachedRole = getStoredUserRole();
  if (cachedRole) return cachedRole;

  const token = getAccessToken();
  if (!token) return null;

  try {
    const profile = await profileApi.getProfile<LearnerProfileResponse>();
    const profileRole =
      profile?.role?.code ||
      profile?.role?.name ||
      (profile as any)?.role ||
      "";
    const resolved = parseRoleString(profileRole) || "learner";
    setStoredUserRole(resolved);
    return resolved;
  } catch {
    // Nếu gọi API profile thất bại nhưng token còn hạn, mặc định là learner
    return "learner";
  }
}
