import { ShadowingRoleLineDto } from "@/types/shadowing";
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
  const memberAudioUrl =
    prog?.state === "Completed" && prog.detail && !prog.detail.isSkipped && prog.detail.audioUrl
      ? prog.detail.audioUrl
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

  const origAudio = line.audioUrl;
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
  members: ShadowingSessionMemberDto[],
  myUserId?: string | null
): TimelineItem[] {
  const currentIndex = timelineItems.findIndex((it) => it.id === currentLine.id);
  if (currentIndex <= 0) return [];

  const out: TimelineItem[] = [];
  for (let i = currentIndex - 1; i >= 0; i--) {
    out.unshift(timelineItems[i]);
    if (timelineItems[i].kind === "role") break;
  }

  // Filter out own role lines from the lead-in to avoid listening to oneself
  return out.filter((it) => {
    if (it.kind !== "role" || !it.line) return true;
    const roleId = it.line.shadowingRoleId;
    const owner = members.find(
      (m) =>
        roleId &&
        isSameId(m.shadowingRoleId || m.role?.id, roleId) &&
        isSameId(m.user?.id, myUserId)
    );
    return !owner;
  });
}
