import { shadowingSessionApi } from "@/api/shadowing-session.api";
import { ShadowingSessionDto, ShadowingSessionMemberDto } from "@/types/shadowing-session";
import { isSameId } from "@/components/shadowing/room/room-utils";
import { getApiErrorMessage } from "@/lib/api-error";

export interface UserRelatedSession {
  session: ShadowingSessionDto;
  isHost: boolean;
  isJoined: boolean;
  memberRecord: ShadowingSessionMemberDto | null;
}

export interface FetchUserSessionsResult {
  sessions: UserRelatedSession[];
  permissionDenied: boolean;
  errorMessage: string | null;
}

export function formatAdminDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function getSessionStatusDisplay(status?: string | null): {
  label: string;
  className: string;
} {
  const s = String(status || "").toLowerCase();
  if (s === "completed") {
    return {
      label: "Hoàn thành",
      className:
        "bg-[#5B8267]/12 text-[#3d654a] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] border-[#5B8267]/25 dark:border-[#7da78c]/50",
    };
  }
  if (s === "inprogress") {
    return {
      label: "Đang diễn ra",
      className:
        "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25",
    };
  }
  if (s === "scheduled") {
    return {
      label: "Đã lên lịch",
      className:
        "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25",
    };
  }
  if (s === "cancelled" || s === "canceled") {
    return {
      label: "Đã hủy",
      className:
        "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25",
    };
  }
  return {
    label: status || "Không rõ",
    className:
      "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700",
  };
}

export function getJoinTypeLabel(joinType?: string | null): string {
  const j = String(joinType || "").toLowerCase();
  if (j === "host") return "Chủ phòng (Host)";
  if (j === "invitation") return "Được mời";
  if (j === "publicjoin") return "Tham gia công khai";
  return joinType || "Thành viên";
}

export function getHttpStatusCode(err: unknown): number | undefined {
  return (err as { response?: { status?: number } })?.response?.status;
}

/**
 * Tải các phiên shadowing mà user là người tạo (host) hoặc thành viên tham gia.
 */
export async function fetchUserShadowingSessions(
  userId: string
): Promise<FetchUserSessionsResult> {
  if (!userId) {
    return { sessions: [], permissionDenied: false, errorMessage: null };
  }

  const sessionMap = new Map<string, ShadowingSessionDto>();

  try {
    // 1. Lấy các phiên user làm Host
    let hostPage = 1;
    while (hostPage <= 5) {
      const res = await shadowingSessionApi.getAllShadowingSessions({
        hostId: userId,
        pageNumber: hostPage,
        pageSize: 50,
      });
      const items = Array.isArray(res?.items) ? res.items : [];
      items.forEach((s) => {
        if (s?.id) sessionMap.set(s.id, s);
      });
      if (!res?.hasNextPage || items.length === 0) break;
      hostPage += 1;
    }

    // 2. Quét thêm danh sách phiên để tìm các phiên user tham gia với tư cách member
    let scanPage = 1;
    while (scanPage <= 6) {
      const res = await shadowingSessionApi.getAllShadowingSessions({
        pageNumber: scanPage,
        pageSize: 50,
      });
      const items = Array.isArray(res?.items) ? res.items : [];
      items.forEach((s) => {
        if (s?.id && !sessionMap.has(s.id)) {
          sessionMap.set(s.id, s);
        }
      });
      if (!res?.hasNextPage || items.length === 0) break;
      scanPage += 1;
    }

    const related: UserRelatedSession[] = [];
    sessionMap.forEach((session) => {
      const isHost = isSameId(session.host?.id, userId);
      const memberRecord =
        session.members?.find((m) => isSameId(m.user?.id, userId)) || null;
      const isJoined = Boolean(memberRecord);

      if (isHost || isJoined) {
        related.push({
          session,
          isHost,
          isJoined,
          memberRecord,
        });
      }
    });

    related.sort((a, b) => {
      const timeA = new Date(
        a.session.startedAt || a.session.scheduledStartAt || 0
      ).getTime();
      const timeB = new Date(
        b.session.startedAt || b.session.scheduledStartAt || 0
      ).getTime();
      return timeB - timeA;
    });

    return { sessions: related, permissionDenied: false, errorMessage: null };
  } catch (err) {
    const status = getHttpStatusCode(err);
    if (status === 401 || status === 403) {
      return {
        sessions: [],
        permissionDenied: true,
        errorMessage:
          "API /api/shadowing-sessions hiện không cấp quyền đọc dữ liệu phiên luyện nói cho tài khoản Admin.",
      };
    }
    return {
      sessions: [],
      permissionDenied: false,
      errorMessage: getApiErrorMessage(
        err,
        "Không thể tải danh sách phiên luyện nói của người dùng."
      ),
    };
  }
}
