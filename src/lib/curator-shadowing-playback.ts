export interface RoleLineLike {
  id: string;
  shadowingRoleId?: string;
  sortOrder: number;
  text?: string | null;
  startTime: string | number;
  endTime: string | number;
  audioKey?: string | null;
  audioUrl?: string | null;
}

export interface AttemptDetailLike {
  id: string;
  attemptId?: string;
  roleLineId: string;
  audioKey?: string | null;
  audioUrl?: string | null;
  durationMs?: number | null;
  isSkipped: boolean;
  submittedAt?: string | null;
}

export interface CuratorPlaybackStep {
  detailId: string;
  roleLineId: string;
  sortOrder: number;
  text: string;
  start: number;
  end: number;
  audioUrl: string | null;
  isSkipped: boolean;
}

export function parseShadowingSeconds(val: string | number | null | undefined): number {
  if (val == null) return 0;
  if (typeof val === "number") return Number.isFinite(val) ? val : 0;
  const trimmed = String(val).trim();
  if (!trimmed) return 0;
  const timeSpanMatch = trimmed.match(/^(?:(\d+)\.)?(\d+):(\d+):(\d+(?:\.\d+)?)$/);
  if (timeSpanMatch) {
    return (
      (+timeSpanMatch[1] || 0) * 86400 +
      +timeSpanMatch[2] * 3600 +
      +timeSpanMatch[3] * 60 +
      +timeSpanMatch[4]
    );
  }
  const mmSsMatch = trimmed.match(/^(\d+):(\d+(?:\.\d+)?)$/);
  if (mmSsMatch) {
    return +mmSsMatch[1] * 60 + +mmSsMatch[2];
  }
  const num = parseFloat(trimmed);
  return Number.isFinite(num) ? num : 0;
}

export function resolvePlaybackMediaUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^(https?:|blob:|data:|\/)/i.test(trimmed)) return trimmed;
  const mediaBase =
    typeof process !== "undefined"
      ? (process.env?.NEXT_PUBLIC_MEDIA_BASE_URL || "").replace(/\/+$/, "")
      : "";
  return mediaBase ? `${mediaBase}/${trimmed.replace(/^\/+/, "")}` : trimmed;
}

export function buildRoleLineMap<T extends RoleLineLike>(lines: T[]): Map<string, T> {
  const map = new Map<string, T>();
  for (const line of lines || []) {
    if (!line?.id) continue;
    map.set(String(line.id).toLowerCase(), line);
  }
  return map;
}

export function computeMaterialRange(
  lines: RoleLineLike[]
): { start: number; end: number } | null {
  if (!lines || lines.length === 0) return null;
  let minStart = Infinity;
  let maxEnd = -Infinity;

  for (const line of lines) {
    const start = parseShadowingSeconds(line.startTime);
    const rawEnd = parseShadowingSeconds(line.endTime);
    const end = rawEnd > start ? rawEnd : start + 3;
    if (start < minStart) minStart = start;
    if (end > maxEnd) maxEnd = end;
  }

  if (!Number.isFinite(minStart) || !Number.isFinite(maxEnd) || maxEnd <= minStart) {
    return null;
  }

  return { start: minStart, end: maxEnd };
}

export function buildAttemptPlaybackSteps(
  details: AttemptDetailLike[],
  roleLineMap: Map<string, RoleLineLike>
): CuratorPlaybackStep[] {
  const steps: CuratorPlaybackStep[] = [];

  for (const detail of details || []) {
    if (!detail?.id || !detail.roleLineId || detail.isSkipped) continue;
    const roleLine = roleLineMap.get(String(detail.roleLineId).toLowerCase());
    if (!roleLine) continue;

    const start = parseShadowingSeconds(roleLine.startTime);
    const rawEnd = parseShadowingSeconds(roleLine.endTime);
    const end = rawEnd > start ? rawEnd : start + 3;

    steps.push({
      detailId: detail.id,
      roleLineId: roleLine.id,
      sortOrder: roleLine.sortOrder ?? 0,
      text: (roleLine.text || "").trim(),
      start,
      end,
      audioUrl: resolvePlaybackMediaUrl(detail.audioUrl || detail.audioKey),
      isSkipped: Boolean(detail.isSkipped),
    });
  }

  steps.sort((a, b) => a.sortOrder - b.sortOrder || a.start - b.start);
  return steps;
}

export function formatPlaybackSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "00:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
