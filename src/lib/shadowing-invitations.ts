import {
  ShadowingSessionInvitationDto,
} from "@/types/shadowing-invitation";
import { ShadowingSessionMemberDto } from "@/types/shadowing-session";

export interface PendingSessionInvitation {
  id: string;
  sessionId: string;
  email?: string | null;
  learnerId?: string | null;
  learnerName?: string | null;
  status: string;
  sentAt?: string | null;
  expiredAt?: string | null;
}

const STORAGE_PREFIX = "shadowing_pending_invitations:";
const RESPONDED_STORAGE_PREFIX = "shadowing_responded_invitations:";

function getStorageKey(sessionId: string): string {
  return `${STORAGE_PREFIX}${sessionId}`;
}

function getRespondedStorageKey(sessionId: string): string {
  return `${RESPONDED_STORAGE_PREFIX}${sessionId}`;
}

function getRespondedInvitationIds(sessionId: string): Set<string> {
  if (typeof window === "undefined" || !sessionId) return new Set();
  try {
    const raw = window.localStorage.getItem(getRespondedStorageKey(sessionId));
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(
      parsed
        .filter((id): id is string => typeof id === "string" && Boolean(id.trim()))
        .map((id) => normalizeId(id))
    );
  } catch {
    return new Set();
  }
}

export function markInvitationResponded(
  sessionId: string,
  invitationId: string
): PendingSessionInvitation[] {
  const targetId = normalizeId(invitationId);
  if (typeof window !== "undefined" && sessionId && targetId) {
    try {
      const nextSet = getRespondedInvitationIds(sessionId);
      nextSet.add(targetId);
      window.localStorage.setItem(
        getRespondedStorageKey(sessionId),
        JSON.stringify(Array.from(nextSet))
      );
    } catch {
      // Ignore storage quota or private mode errors
    }
  }
  return removeStoredInvitation(sessionId, invitationId);
}

export function isPendingInvitationStatus(status?: string | null): boolean {
  const normalized = String(status ?? "Pending").toLowerCase().trim();
  return normalized === "pending";
}

function normalizeId(value?: string | null): string {
  return String(value || "").toLowerCase().trim();
}

function normalizeEmail(value?: string | null): string {
  return String(value || "").toLowerCase().trim();
}

function writeStoredPendingInvitations(
  sessionId: string,
  items: PendingSessionInvitation[]
): void {
  if (typeof window === "undefined" || !sessionId) return;
  try {
    if (items.length === 0) {
      window.localStorage.removeItem(getStorageKey(sessionId));
    } else {
      window.localStorage.setItem(
        getStorageKey(sessionId),
        JSON.stringify(items)
      );
    }
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function getStoredPendingInvitations(
  sessionId: string
): PendingSessionInvitation[] {
  if (typeof window === "undefined" || !sessionId) return [];
  try {
    const raw = window.localStorage.getItem(getStorageKey(sessionId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PendingSessionInvitation =>
        Boolean(item && typeof item.id === "string" && item.id.trim())
    );
  } catch {
    return [];
  }
}

function extractRawInvitationEntries(responseData: unknown): unknown[] {
  if (!responseData) return [];
  if (Array.isArray(responseData)) return responseData;
  if (typeof responseData === "object") {
    const record = responseData as Record<string, unknown>;
    const candidateArrays = [
      record.items,
      record.invitations,
      record.createdInvitations,
      record.data,
      record.results,
    ];
    for (const candidate of candidateArrays) {
      if (Array.isArray(candidate)) return candidate;
    }
    if (typeof record.id === "string" || typeof record.invitationId === "string") {
      return [record];
    }
  }
  return [];
}

function mapRawInvitation(
  raw: unknown,
  sessionId: string,
  fallbackEmail?: string
): PendingSessionInvitation | null {
  if (typeof raw === "string") {
    const id = raw.trim();
    if (!id) return null;
    return {
      id,
      sessionId,
      email: fallbackEmail || null,
      status: "Pending",
      sentAt: new Date().toISOString(),
    };
  }

  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const idRaw = item.id ?? item.invitationId;
  if (typeof idRaw !== "string" || !idRaw.trim()) return null;

  const learnerObj =
    item.learner && typeof item.learner === "object"
      ? (item.learner as Record<string, unknown>)
      : item.user && typeof item.user === "object"
      ? (item.user as Record<string, unknown>)
      : null;

  const emailCandidate =
    item.email ??
    item.learnerEmail ??
    item.inviteeEmail ??
    learnerObj?.email ??
    fallbackEmail ??
    null;

  const nameCandidate =
    item.learnerName ??
    item.learnerFullName ??
    item.inviteeName ??
    learnerObj?.fullName ??
    learnerObj?.name ??
    null;

  const learnerIdCandidate = item.learnerId ?? learnerObj?.id ?? null;

  return {
    id: idRaw.trim(),
    sessionId:
      typeof item.sessionId === "string" && item.sessionId.trim()
        ? item.sessionId
        : sessionId,
    email: typeof emailCandidate === "string" ? emailCandidate : null,
    learnerId:
      typeof learnerIdCandidate === "string" ? learnerIdCandidate : null,
    learnerName: typeof nameCandidate === "string" ? nameCandidate : null,
    status: typeof item.status === "string" ? item.status : "Pending",
    sentAt:
      typeof item.sentAt === "string" ? item.sentAt : new Date().toISOString(),
    expiredAt: typeof item.expiredAt === "string" ? item.expiredAt : null,
  };
}

/**
 * Persists invitations returned by `createShadowingSessionInvitations` so the host
 * can inspect and delete still-pending invitations across page loads.
 */
export function saveCreatedInvitations(
  sessionId: string,
  responseData: unknown,
  requestedEmails: string[] = []
): PendingSessionInvitation[] {
  const existing = getStoredPendingInvitations(sessionId);
  const rawEntries = extractRawInvitationEntries(responseData);

  const created = rawEntries
    .map((entry, idx) =>
      mapRawInvitation(
        entry,
        sessionId,
        rawEntries.length === requestedEmails.length
          ? requestedEmails[idx]
          : undefined
      )
    )
    .filter((item): item is PendingSessionInvitation => Boolean(item));

  if (created.length === 0) {
    return existing;
  }

  const byId = new Map<string, PendingSessionInvitation>();
  for (const prev of existing) {
    byId.set(normalizeId(prev.id), prev);
  }
  for (const next of created) {
    const key = normalizeId(next.id);
    const prev = byId.get(key);
    byId.set(key, {
      ...prev,
      ...next,
      email: next.email || prev?.email || null,
      learnerName: next.learnerName || prev?.learnerName || null,
    });
  }

  const merged = Array.from(byId.values()).filter((item) =>
    isPendingInvitationStatus(item.status)
  );
  writeStoredPendingInvitations(sessionId, merged);
  return merged;
}

export function removeStoredInvitation(
  sessionId: string,
  invitationId: string
): PendingSessionInvitation[] {
  const targetId = normalizeId(invitationId);
  const filtered = getStoredPendingInvitations(sessionId).filter(
    (item) => normalizeId(item.id) !== targetId
  );
  writeStoredPendingInvitations(sessionId, filtered);
  return filtered;
}

export function updateStoredInvitation(
  sessionId: string,
  invitationId: string,
  email: string,
  learnerName?: string | null
): PendingSessionInvitation[] {
  const targetId = normalizeId(invitationId);
  const trimmedEmail = email.trim();
  const updated = getStoredPendingInvitations(sessionId).map((item) =>
    normalizeId(item.id) === targetId
      ? {
          ...item,
          email: trimmedEmail,
          learnerName:
            learnerName !== undefined ? learnerName : null,
          learnerId: null,
        }
      : item
  );
  writeStoredPendingInvitations(sessionId, updated);
  return updated;
}

function isAlreadyJoinedMember(
  invitation: PendingSessionInvitation,
  members: ShadowingSessionMemberDto[]
): boolean {
  const invLearnerId = normalizeId(invitation.learnerId);
  const invEmail = normalizeEmail(invitation.email);
  if (!invLearnerId && !invEmail) return false;

  return members.some((member) => {
    const memberUserId = normalizeId(member.user?.id);
    const memberEmail = normalizeEmail(member.user?.email);
    if (invLearnerId && memberUserId && invLearnerId === memberUserId) {
      return true;
    }
    if (invEmail && memberEmail && invEmail === memberEmail) {
      return true;
    }
    return false;
  });
}

/**
 * Reconciles backend-provided session invitations (if present) with locally tracked
 * invitations, keeping only active Pending entries for users who haven't joined yet.
 */
export function reconcilePendingInvitations({
  sessionId,
  sessionInvitations,
  members,
}: {
  sessionId: string;
  sessionInvitations?: ShadowingSessionInvitationDto[] | null;
  members: ShadowingSessionMemberDto[];
}): PendingSessionInvitation[] {
  const stored = getStoredPendingInvitations(sessionId);
  const storedById = new Map(stored.map((item) => [normalizeId(item.id), item]));
  const storedByLearnerId = new Map(
    stored
      .filter((item) => item.learnerId)
      .map((item) => [normalizeId(item.learnerId), item])
  );

  let reconciled: PendingSessionInvitation[];

  if (Array.isArray(sessionInvitations)) {
    reconciled = sessionInvitations
      .filter((inv) => isPendingInvitationStatus(inv.status))
      .map((inv): PendingSessionInvitation | null => {
        const mapped = mapRawInvitation(inv, sessionId);
        if (!mapped) return null;
        const fallback =
          storedById.get(normalizeId(mapped.id)) ||
          (mapped.learnerId
            ? storedByLearnerId.get(normalizeId(mapped.learnerId))
            : undefined);
        return {
          ...mapped,
          email: mapped.email || fallback?.email || null,
          learnerName: mapped.learnerName || fallback?.learnerName || null,
        };
      })
      .filter((item): item is PendingSessionInvitation => item !== null);
  } else {
    reconciled = stored.filter((item) => isPendingInvitationStatus(item.status));
  }

  const respondedIds = getRespondedInvitationIds(sessionId);
  const nowMs = Date.now();

  reconciled = reconciled.filter((inv) => {
    if (respondedIds.has(normalizeId(inv.id))) return false;
    if (isAlreadyJoinedMember(inv, members)) return false;
    if (inv.expiredAt) {
      const expMs = new Date(inv.expiredAt).getTime();
      if (!Number.isNaN(expMs) && expMs <= nowMs) return false;
    }
    return true;
  });

  writeStoredPendingInvitations(sessionId, reconciled);
  return reconciled;
}
