import { ShadowingRoleLineDto } from "@/types/shadowing";
import { AttemptSummaryDto } from "@/types/shadowing-attempt";
import {
  ShadowingSessionDto,
  ShadowingSessionMemberDto,
  SessionRoleDto,
  SessionProgressLineDto,
} from "@/types/shadowing-session";
import { TranscriptSegmentLearningDto } from "@/types/video";

export const PALETTE = [
  "#5B8267", // Matcha green primary
  "#476952", // Dark matcha
  "#3B82F6", // Blue
  "#8B5CF6", // Purple
  "#EC4899", // Pink
  "#F59E0B", // Amber
  "#06B6D4", // Cyan
  "#10B981", // Emerald
];

export function parseSeconds(val: string | number | null | undefined): number {
  if (val == null) return 0;
  if (typeof val === "number") return val;
  const m = String(val).match(/^(?:(\d+)\.)?(\d+):(\d+):(\d+(?:\.\d+)?)$/);
  if (m) {
    return (
      (+m[1] || 0) * 86400 +
      +m[2] * 3600 +
      +m[3] * 60 +
      +m[4]
    );
  }
  return parseFloat(val) || 0;
}

export function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function formatDateTime(isoString?: string | null): string {
  if (!isoString) return "—";
  try {
    const d = new Date(isoString);
    return d.toLocaleString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return isoString;
  }
}

export function parseJwt(token: string): Record<string, any> | null {
  try {
    const base64Url = token.split(".")[1];
    if (!base64Url) return null;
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

export function isSameId(a?: string | null, b?: string | null): boolean {
  if (!a || !b) return false;
  return String(a).toLowerCase() === String(b).toLowerCase();
}

export const STATE_MAP: Record<string, string> = {
  completed: "Completed",
  skipped: "Skipped",
  attemptcancelled: "AttemptCancelled",
  pending: "Pending",
  inprogress: "InProgress",
  cancelled: "Cancelled",
  canceled: "Cancelled",
  assessed: "Assessed",
};

export function normalizeState(state?: string | null): string {
  if (!state) return "Pending";
  const key = String(state).toLowerCase().replace(/[\s_-]/g, "");
  return STATE_MAP[key] || state;
}

export const STATE_DISPLAY: Record<string, { label: string; badgeClass: string }> = {
  Completed: {
    label: "Đã hoàn thành",
    badgeClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  },
  Skipped: {
    label: "Đã bỏ qua",
    badgeClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  },
  AttemptCancelled: {
    label: "Thành viên đã huỷ",
    badgeClass: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
  },
  Pending: {
    label: "Đang chờ",
    badgeClass: "bg-muted text-muted-foreground border-border",
  },
  Current: {
    label: "Đang tới lượt",
    badgeClass: "bg-[#5B8267]/15 text-[#5B8267] dark:text-[#78A885] border-[#5B8267]/30 font-semibold",
  },
};

export function getRoleColor(
  roleId?: string | null,
  roles?: SessionRoleDto[]
): string {
  if (!roleId || !roles || !roles.length) return "#5B8267";
  const index = roles.findIndex((r) => isSameId(r.id, roleId));
  if (index >= 0) {
    const matchedColor = roles[index]?.themeColor;
    if (matchedColor && typeof matchedColor === "string" && matchedColor.trim()) {
      return matchedColor.trim();
    }
    return PALETTE[index % PALETTE.length];
  }
  return "#5B8267";
}

export interface TimelineItem {
  id: string;
  kind: "role" | "extra";
  start: number;
  end: number;
  line?: ShadowingRoleLineDto;
  segment?: TranscriptSegmentLearningDto;
}

export function buildTimelineItems(
  roleLines: ShadowingRoleLineDto[],
  segments: TranscriptSegmentLearningDto[]
): TimelineItem[] {
  const roleItems: TimelineItem[] = roleLines.map((line) => {
    const s = parseSeconds(line.startTime);
    const rawE = parseSeconds(line.endTime);
    const e = rawE > s ? rawE : s + 3;
    return {
      id: line.id,
      kind: "role",
      start: s,
      end: e,
      line,
    };
  });

  const isCovered = (mid: number) =>
    roleItems.some((r) => mid >= r.start - 0.25 && mid <= r.end + 0.25);

  const extraItems: TimelineItem[] = (segments || [])
    .filter((seg) => {
      const s = parseSeconds(seg.startTime);
      const e = parseSeconds(seg.endTime);
      return !isCovered((s + e) / 2);
    })
    .map((seg) => {
      const s = parseSeconds(seg.startTime);
      const rawE = parseSeconds(seg.endTime);
      const e = rawE > s ? rawE : s + 3;
      return {
        id: `extra:${seg.id}`,
        kind: "extra",
        start: s,
        end: e,
        segment: seg,
      };
    });

  return [...roleItems, ...extraItems].sort(
    (a, b) => a.start - b.start || (a.kind === "role" ? -1 : 1)
  );
}

export interface PlayStepInfo {
  url?: string | null;
  start?: number;
  end?: number;
  label: string;
  who: string;
  text?: string | null;
  fallbackToVideoOnError?: boolean;
  keepVideoPaused?: boolean;
}

export function resolveAudioUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^(https?:|blob:|data:|\/)/i.test(trimmed)) return trimmed;
  const mediaBase = (process.env.NEXT_PUBLIC_MEDIA_BASE_URL || "").replace(/\/+$/, "");
  return mediaBase ? `${mediaBase}/${trimmed.replace(/^\/+/, "")}` : trimmed;
}

export function getLineStepInfo(
  line: ShadowingRoleLineDto,
  members: ShadowingSessionMemberDto[],
  progressMap: Map<string, SessionProgressLineDto>,
  source: "default" | "orig" = "default"
): PlayStepInfo {
  const prog = progressMap.get(line.id);
  const roleId = prog?.roleId || line.shadowingRoleId;
  const owner =
    members.find((m) => roleId && isSameId(m.shadowingRoleId || m.role?.id, roleId)) ||
    members.find(
      (m) =>
        prog?.memberId &&
        (isSameId(m.id, prog.memberId) || isSameId(m.user?.id, prog.memberId))
    );

  const s = parseSeconds(line.startTime);
  const rawE = parseSeconds(line.endTime);
  const e = rawE > s ? rawE : s + 3;

  const who = owner?.user?.fullName || owner?.role?.speakerName || "Thành viên";
  const isCompletedOrAssessed =
    prog?.state === "Completed" || prog?.state === "Assessed";
  const memberAudioUrl =
    isCompletedOrAssessed &&
    prog?.detail &&
    !prog.detail.isSkipped &&
    (prog.detail.audioUrl || prog.detail.audioKey)
      ? resolveAudioUrl(prog.detail.audioUrl || prog.detail.audioKey)
      : null;

  if (source === "default" && memberAudioUrl) {
    return {
      url: memberAudioUrl,
      start: s,
      end: e,
      label: `Bản thu của ${who}`,
      who,
      text: line.text,
    };
  }

  const origAudio = resolveAudioUrl(line.audioUrl);
  const why =
    prog?.state === "Skipped"
      ? " (đã bỏ qua)"
      : prog?.state === "AttemptCancelled"
      ? " (đã huỷ)"
      : "";

  if (origAudio) {
    return {
      url: origAudio,
      start: s,
      end: e,
      label: `Âm thanh mẫu gốc${why}`,
      who,
      text: line.text,
      fallbackToVideoOnError: true,
    };
  }

  return {
    start: s,
    end: e,
    label: `Đoạn video gốc${why}`,
    who,
    text: line.text,
  };
}

export function getItemStepInfo(
  item: TimelineItem,
  members: ShadowingSessionMemberDto[],
  progressMap: Map<string, SessionProgressLineDto>
): PlayStepInfo {
  if (item.kind === "extra" && item.segment) {
    const spk =
      item.segment.speaker?.name || item.segment.speaker?.speakerLabel || "Nhân vật khác";
    return {
      start: item.start,
      end: item.end,
      label: "Đoạn gốc (nhân vật ngoài vai luyện tập)",
      who: spk,
      text: item.segment.text,
    };
  }

  if (item.line) {
    return getLineStepInfo(item.line, members, progressMap, "default");
  }

  return {
    label: "Không xác định",
    who: "Hệ thống",
  };
}

export function getLeadInItems(
  currentLine: ShadowingRoleLineDto,
  timelineItems: TimelineItem[],
  _members?: ShadowingSessionMemberDto[],
  _myUserId?: string | null
): TimelineItem[] {
  const currentIndex = timelineItems.findIndex((it) => it.id === currentLine.id);
  if (currentIndex <= 0) return [];

  const out: TimelineItem[] = [];
  for (let i = currentIndex - 1; i >= 0; i--) {
    out.unshift(timelineItems[i]);
    if (timelineItems[i].kind === "role") break;
  }

  // Always preserve the immediately preceding role line (whether same speaker or another member)
  // so the next turn hears the previous speaker's recorded voice as lead-in.
  return out;
}

export interface TurnTimeoutInfo {
  prevLine: ShadowingRoleLineDto | null;
  prevDurationMs: number;
  currentOrigMs: number;
  currentAllowanceMs: number;
  totalAllowedMs: number;
}

/** Chuyển chuỗi thời gian server (ISO) sang epoch ms hợp lệ, trả null nếu không hợp lệ */
export function parseServerTimestampMs(rawIso?: string | null): number | null {
  if (!rawIso || typeof rawIso !== "string") return null;
  const trimmed = rawIso.trim();
  if (!trimmed) return null;
  const ms = Date.parse(trimmed);
  if (Number.isNaN(ms)) return null;
  const year = new Date(ms).getFullYear();
  if (year < 2000) return null;
  return ms;
}

/**
 * Tính tổng thời hạn hoàn thành một câu thoại:
 * Tổng hạn = (Thời gian thực hiện câu thoại liền trước) + (Thời lượng câu hiện tại * 150%)
 */
export function computeTurnTimeoutInfo(params: {
  currentLine: ShadowingRoleLineDto | null;
  roleLines: ShadowingRoleLineDto[];
  progressMap: Map<string, SessionProgressLineDto>;
}): TurnTimeoutInfo {
  const { currentLine, roleLines, progressMap } = params;
  if (!currentLine) {
    return {
      prevLine: null,
      prevDurationMs: 0,
      currentOrigMs: 0,
      currentAllowanceMs: 0,
      totalAllowedMs: 0,
    };
  }

  const currentIdx = roleLines.findIndex((l) => isSameId(l.id, currentLine.id));
  const prevLine = currentIdx > 0 ? roleLines[currentIdx - 1] : null;

  let prevDurationMs = 0;
  if (prevLine) {
    const prevProg = progressMap.get(prevLine.id);
    const prevOrigMs = Math.max(
      0,
      (parseSeconds(prevLine.endTime) - parseSeconds(prevLine.startTime)) * 1000
    );
    const spokenMs = prevProg?.detail?.durationMs;
    if (
      (prevProg?.state === "Completed" || prevProg?.state === "Assessed") &&
      !prevProg?.detail?.isSkipped &&
      typeof spokenMs === "number" &&
      spokenMs > 0
    ) {
      prevDurationMs = Math.round(spokenMs);
    } else {
      prevDurationMs = Math.round(prevOrigMs);
    }
  }

  const rawCurOrigMs = Math.max(
    0,
    (parseSeconds(currentLine.endTime) - parseSeconds(currentLine.startTime)) * 1000
  );
  const currentOrigMs = Math.round(rawCurOrigMs > 0 ? rawCurOrigMs : 3000);
  // Thời lượng thành viên cần hoàn thành = thời lượng câu gốc + 50% (x1.5)
  const currentAllowanceMs = Math.round(currentOrigMs * 1.5);

  return {
    prevLine,
    prevDurationMs,
    currentOrigMs,
    currentAllowanceMs,
    totalAllowedMs: prevDurationMs + currentAllowanceMs,
  };
}

export interface MemberSkipTrackingInfo {
  totalLines: number;
  skippedLines: number;
  completedLines: number;
  doneLines: number;
  skipPercent: number;
  thresholdCount: number;
  isOverSkipLimit: boolean;
  attemptId: string | null;
  attemptStatus: string | null;
  isAttemptCancelled: boolean;
  isAllSkipped: boolean;
  canHostCancelAttempt: boolean;
}

/** Lấy danh sách câu thoại thuộc về một thành viên (theo vai diễn hoặc memberId) */
export function getMemberRoleLines(
  member: ShadowingSessionMemberDto,
  roleLines: ShadowingRoleLineDto[],
  progressMap: Map<string, SessionProgressLineDto>
): ShadowingRoleLineDto[] {
  const roleId = member.shadowingRoleId || member.role?.id || null;
  return roleLines.filter((line) => {
    if (roleId && isSameId(line.shadowingRoleId, roleId)) return true;
    const prog = progressMap.get(line.id);
    if (roleId && prog?.roleId && isSameId(prog.roleId, roleId)) return true;
    if (
      prog?.memberId &&
      (isSameId(prog.memberId, member.id) || isSameId(prog.memberId, member.user?.id))
    ) {
      return true;
    }
    return false;
  });
}

/** Tìm attemptId của một thành viên từ progressMap và danh sách attempts */
export function resolveMemberAttemptId(params: {
  member?: ShadowingSessionMemberDto | null;
  roleId?: string | null;
  lineId?: string | null;
  progressMap: Map<string, SessionProgressLineDto>;
  attempts?: AttemptSummaryDto[];
}): { attemptId: string | null; attemptStatus: string | null } {
  const { member, roleId, lineId, progressMap, attempts = [] } = params;

  if (lineId) {
    const lineProg = progressMap.get(lineId);
    if (lineProg?.attemptId) {
      return {
        attemptId: lineProg.attemptId,
        attemptStatus: lineProg.attemptStatus ? normalizeState(lineProg.attemptStatus) : null,
      };
    }
  }

  const targetRoleId =
    roleId || member?.shadowingRoleId || member?.role?.id || (lineId ? progressMap.get(lineId)?.roleId : null) || null;
  const targetMemberId = member?.id || (lineId ? progressMap.get(lineId)?.memberId : null) || null;
  const targetUserId = member?.user?.id || null;

  let matchedProg: SessionProgressLineDto | null = null;
  progressMap.forEach((p) => {
    if (matchedProg || !p.attemptId) return;
    if (
      (targetMemberId && isSameId(p.memberId, targetMemberId)) ||
      (targetUserId && isSameId(p.memberId, targetUserId)) ||
      (targetRoleId && isSameId(p.roleId, targetRoleId))
    ) {
      matchedProg = p;
    }
  });
  if (matchedProg) {
    const foundProg = matchedProg as SessionProgressLineDto;
    return {
      attemptId: foundProg.attemptId || null,
      attemptStatus: foundProg.attemptStatus ? normalizeState(foundProg.attemptStatus) : null,
    };
  }

  const matchedAttempt = attempts.find(
    (a) =>
      (targetMemberId && isSameId(a.memberId, targetMemberId)) ||
      (targetUserId && isSameId(a.memberId, targetUserId)) ||
      (targetRoleId && isSameId(a.roleId, targetRoleId))
  );
  if (matchedAttempt) {
    return {
      attemptId: matchedAttempt.id,
      attemptStatus: matchedAttempt.status ? normalizeState(matchedAttempt.status) : null,
    };
  }

  return { attemptId: null, attemptStatus: null };
}

/**
 * Thống kê số câu đã bỏ qua (isSkipped) và kiểm tra quyền Host huỷ attempt
 * khi số câu skipped >= 50% tổng số câu của thành viên đó.
 */
export function computeMemberSkipTracking(params: {
  member: ShadowingSessionMemberDto;
  roleLines: ShadowingRoleLineDto[];
  progressMap: Map<string, SessionProgressLineDto>;
  attempts?: AttemptSummaryDto[];
  isHost?: boolean;
  isCurrentUser?: boolean;
  sessionStatus?: string;
}): MemberSkipTrackingInfo {
  const {
    member,
    roleLines,
    progressMap,
    attempts = [],
    isHost = false,
    isCurrentUser = false,
    sessionStatus,
  } = params;

  const myLines = getMemberRoleLines(member, roleLines, progressMap);
  const totalLines = myLines.length;

  let skippedLines = 0;
  let completedLines = 0;
  let hasCancelledLine = false;

  for (const line of myLines) {
    const prog = progressMap.get(line.id);
    const st = normalizeState(prog?.state);
    if (st === "AttemptCancelled") {
      hasCancelledLine = true;
    } else if (st === "Skipped" || prog?.detail?.isSkipped === true) {
      skippedLines += 1;
    } else if (st === "Completed") {
      completedLines += 1;
    }
  }

  const { attemptId, attemptStatus } = resolveMemberAttemptId({
    member,
    progressMap,
    attempts,
  });

  const isAttemptCancelled =
    hasCancelledLine || attemptStatus === "Cancelled";
  const isAllSkipped =
    totalLines > 0 && skippedLines === totalLines && completedLines === 0;

  // Quy tắc: skipped >= 50% tổng line của thành viên (so sánh số nguyên skipped * 2 >= total)
  const isOverSkipLimit = totalLines > 0 && skippedLines * 2 >= totalLines;
  const skipPercent =
    totalLines > 0 ? Math.round((skippedLines / totalLines) * 100) : 0;
  const thresholdCount = totalLines > 0 ? Math.ceil(totalLines / 2) : 0;

  const canHostCancelAttempt =
    isHost &&
    sessionStatus === "InProgress" &&
    !isCurrentUser &&
    !isAttemptCancelled &&
    isOverSkipLimit;

  return {
    totalLines,
    skippedLines,
    completedLines,
    doneLines: skippedLines + completedLines + (hasCancelledLine ? totalLines - skippedLines - completedLines : 0),
    skipPercent,
    thresholdCount,
    isOverSkipLimit,
    attemptId,
    attemptStatus,
    isAttemptCancelled,
    isAllSkipped,
    canHostCancelAttempt,
  };
}
