"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  Crown,
  Loader2,
  MessageSquareText,
  Sparkles,
  User,
  X,
} from "lucide-react";
import {
  SessionRoleDto,
  ShadowingSessionMemberDto,
} from "@/types/shadowing-session";
import { ShadowingRoleLineDto } from "@/types/shadowing";
import { getRoleColor, isSameId } from "./room-utils";

interface RoleSelectionModalProps {
  isOpen: boolean;
  sessionTitle?: string | null;
  myMember: ShadowingSessionMemberDto | null | undefined;
  members: ShadowingSessionMemberDto[];
  roles: SessionRoleDto[];
  roleLines: ShadowingRoleLineDto[];
  onSelectRole: (memberId: string, roleId: string) => Promise<boolean | void>;
  onClose: () => void;
}

export function RoleSelectionModal({
  isOpen,
  sessionTitle,
  myMember,
  members,
  roles,
  roleLines,
  onSelectRole,
  onClose,
}: RoleSelectionModalProps) {
  const myCurrentRoleId = myMember?.shadowingRoleId || myMember?.role?.id || null;
  const [selectedRoleId, setSelectedRoleId] = useState<string>(
    myCurrentRoleId || ""
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [conflictNotice, setConflictNotice] = useState<string | null>(null);

  // Roles already chosen by OTHER learners (excluding current learner)
  const takenByOtherRoleIds = useMemo(() => {
    const ids = new Set<string>();
    members.forEach((m) => {
      if (myMember && isSameId(m.id, myMember.id)) return;
      const rid = m.shadowingRoleId || m.role?.id;
      if (rid) ids.add(String(rid).toLowerCase());
    });
    return ids;
  }, [members, myMember]);

  // Pre-compute dialogue count and first sample line per role
  const roleStatsMap = useMemo(() => {
    const map = new Map<string, { count: number; sampleText: string | null }>();
    roleLines.forEach((line) => {
      const key = String(line.shadowingRoleId || "").toLowerCase();
      if (!key) return;
      const prev = map.get(key);
      if (!prev) {
        map.set(key, {
          count: 1,
          sampleText: line.text?.trim() || null,
        });
      } else {
        map.set(key, {
          count: prev.count + 1,
          sampleText: prev.sampleText || line.text?.trim() || null,
        });
      }
    });
    return map;
  }, [roleLines]);

  // Sync selection when opening
  useEffect(() => {
    if (!isOpen) {
      setConflictNotice(null);
      return;
    }
    setSelectedRoleId(myCurrentRoleId || "");
    setConflictNotice(null);
  }, [isOpen, myCurrentRoleId]);

  // Clear pending selection if another learner picks it while popup is open
  useEffect(() => {
    if (!isOpen || !selectedRoleId) return;
    if (takenByOtherRoleIds.has(selectedRoleId.toLowerCase())) {
      setSelectedRoleId("");
      setConflictNotice(
        "Nhân vật bạn đang chọn vừa được người học khác chọn. Vui lòng chọn nhân vật còn lại."
      );
    }
  }, [isOpen, selectedRoleId, takenByOtherRoleIds]);

  // Escape key closes modal unless submitting
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !myMember || typeof document === "undefined") {
    return null;
  }

  const displayName =
    myMember.user?.fullName || myMember.user?.email || "Người học";
  const initial = displayName.charAt(0).toUpperCase();
  const hasAvailableRoles = roles.some(
    (r) => !takenByOtherRoleIds.has(String(r.id).toLowerCase())
  );
  const canConfirm =
    Boolean(selectedRoleId) &&
    !takenByOtherRoleIds.has(selectedRoleId.toLowerCase()) &&
    !isSubmitting;

  const handleConfirm = async () => {
    if (!canConfirm) return;
    setConflictNotice(null);
    setIsSubmitting(true);
    try {
      const result = await onSelectRole(myMember.id, selectedRoleId);
      if (result !== false) {
        onClose();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="role-selection-modal-title"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-[1px] p-4"
      onClick={() => {
        if (!isSubmitting) {
          onClose();
        }
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="px-6 pt-5 pb-4 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3
              id="role-selection-modal-title"
              className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-[#5B8267] shrink-0" />
              <span>Chọn nhân vật luyện nói</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {sessionTitle
                ? `Phòng: ${sessionTitle} — Hãy chọn nhân vật bạn sẽ đảm nhận trong buổi luyện tập.`
                : "Hãy chọn nhân vật bạn sẽ đảm nhận trong buổi luyện tập."}
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Đóng hộp thoại chọn nhân vật"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-4 space-y-4 overflow-y-auto">
          {/* Individual Learner Identity Card (ONLY current learner) */}
          <div className="rounded-xl border border-[#5B8267]/25 bg-[#5B8267]/5 dark:bg-[#5B8267]/10 p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#5B8267] text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-xs">
                {initial || <User className="w-4 h-4" />}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {displayName}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full font-semibold bg-[#5B8267]/15 text-[#476952] dark:text-[#84B092]">
                    Bạn
                  </span>
                  {myMember.joinType === "Host" && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 font-semibold">
                      <Crown className="w-2.5 h-2.5" />
                      Chủ phòng
                    </span>
                  )}
                </div>
                {myMember.user?.email && myMember.user.fullName && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {myMember.user.email}
                  </p>
                )}
              </div>
            </div>

            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
              Chọn 1 nhân vật
            </span>
          </div>

          {conflictNotice && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
              {conflictNotice}
            </div>
          )}

          {/* Character Roles List */}
          <div className="space-y-2.5">
            {roles.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Phòng này chưa có danh sách nhân vật.
              </div>
            ) : (
              roles.map((role, idx) => {
                const roleColor = getRoleColor(role.id, roles);
                const roleLabel = role.speakerName || `Nhân vật #${idx + 1}`;
                const isTaken = takenByOtherRoleIds.has(
                  String(role.id).toLowerCase()
                );
                const isSelected = isSameId(selectedRoleId, role.id);
                const stats = roleStatsMap.get(String(role.id).toLowerCase());

                return (
                  <button
                    key={role.id}
                    type="button"
                    disabled={isTaken || isSubmitting}
                    onClick={() => {
                      if (!isTaken) {
                        setConflictNotice(null);
                        setSelectedRoleId(role.id);
                      }
                    }}
                    className={`w-full text-left rounded-xl border p-3.5 transition-all flex items-start justify-between gap-3 ${
                      isTaken
                        ? "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 opacity-60 cursor-not-allowed"
                        : isSelected
                          ? "shadow-sm cursor-pointer"
                          : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer"
                    }`}
                    style={
                      !isTaken && isSelected
                        ? {
                            borderColor: roleColor,
                            backgroundColor: `${roleColor}12`,
                            boxShadow: `0 0 0 1px ${roleColor}`,
                          }
                        : undefined
                    }
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      {/* Character Avatar */}
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 overflow-hidden shadow-xs mt-0.5"
                        style={{
                          backgroundColor: isTaken ? "#94A3B8" : roleColor,
                          boxShadow: !isTaken
                            ? `0 0 0 2px ${roleColor}30`
                            : undefined,
                        }}
                      >
                        {role.avatarUrl ? (
                          <img
                            src={role.avatarUrl}
                            alt={roleLabel}
                            className={`w-full h-full object-cover ${
                              isTaken ? "grayscale" : ""
                            }`}
                          />
                        ) : (
                          roleLabel.charAt(0).toUpperCase()
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className="text-sm font-semibold truncate"
                            style={
                              !isTaken && isSelected
                                ? { color: roleColor }
                                : undefined
                            }
                          >
                            {roleLabel}
                          </span>
                          {role.japaneseName && (
                            <span className="font-japanese text-xs text-slate-500 dark:text-slate-400 truncate">
                              ({role.japaneseName})
                            </span>
                          )}
                          {!isTaken && (
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: roleColor }}
                            />
                          )}
                        </div>

                        {stats && (
                          <div className="mt-1 space-y-0.5">
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                              <MessageSquareText className="w-3 h-3" />
                              {stats.count} câu thoại
                            </span>
                            {stats.sampleText && (
                              <p className="font-japanese text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                                “{stats.sampleText}”
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Status indicator */}
                    <div className="shrink-0 flex items-center self-center">
                      {isTaken ? (
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-200/80 dark:bg-slate-700/80 text-slate-600 dark:text-slate-300">
                          Đã chọn
                        </span>
                      ) : isSelected ? (
                        <span
                          className="w-6 h-6 rounded-full flex items-center justify-center text-white shadow-xs"
                          style={{ backgroundColor: roleColor }}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      ) : (
                        <span
                          className="w-5 h-5 rounded-full border-2"
                          style={{
                            borderColor: `${roleColor}70`,
                            backgroundColor: `${roleColor}15`,
                          }}
                        />
                      )}
                    </div>
                  </button>
                );
              })
            )}

            {roles.length > 0 && !hasAvailableRoles && (
              <p className="text-xs text-amber-600 dark:text-amber-400 text-center pt-1">
                Tất cả nhân vật hiện đã được chọn.
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="px-4 py-2 text-xs sm:text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
          >
            Để sau
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl text-white bg-[#5B8267] hover:bg-[#476952] disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-xs"
          >
            {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{isSubmitting ? "Đang lưu..." : "Xác nhận chọn vai"}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
