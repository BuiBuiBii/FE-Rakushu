"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import {
  UserPlus,
  Search,
  X,
  Check,
  Loader2,
  AlertCircle,
  UserX,
} from "lucide-react";
import { profileApi } from "@/api";
import { LearnerProfileResponse } from "@/types/profile";
import { lookupUserByEmail, LookedUpLearner } from "@/lib/shadowing-learners";
import { getApiErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";

export const EMAIL_FORMAT_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface InviteCollaboratorItem {
  email: string;
  fullName?: string | null;
  avatarUrl?: string | null;
  jlptLevel?: string | null;
}

interface InviteCollaboratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomTitle?: string | null;
  confirmLabel?: string;
  submittingLabel?: string;
  existingEmails?: string[];
  onConfirm: (items: InviteCollaboratorItem[]) => Promise<void> | void;
  externalError?: string | null;
  footerContent?: React.ReactNode;
}

function getInitials(name?: string | null, email?: string): string {
  const source = (name || "").trim();
  if (source) {
    const parts = source.split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }
  return (email || "?").slice(0, 2).toUpperCase();
}

export function CollaboratorAvatar({
  avatarUrl,
  fullName,
  email,
  sizeClass = "w-8 h-8 text-[11px]",
  fallbackClass = "bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70",
}: {
  avatarUrl?: string | null;
  fullName?: string | null;
  email?: string;
  sizeClass?: string;
  fallbackClass?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={fullName || email || "Avatar"}
        onError={() => setImgFailed(true)}
        className={cn(
          "rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0",
          sizeClass
        )}
      />
    );
  }

  return (
    <div
      className={cn(
        "rounded-full border font-bold flex items-center justify-center shrink-0",
        fallbackClass,
        sizeClass
      )}
    >
      {getInitials(fullName, email)}
    </div>
  );
}

export function InviteCollaboratorModal({
  isOpen,
  onClose,
  roomTitle,
  confirmLabel,
  submittingLabel = "Đang xử lý...",
  existingEmails = [],
  onConfirm,
  externalError,
  footerContent,
}: InviteCollaboratorModalProps) {
  const [query, setQuery] = useState("");
  const [currentUserEmail, setCurrentUserEmail] = useState<string>("");
  const [lookupResult, setLookupResult] = useState<LookedUpLearner | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [selectedItems, setSelectedItems] = useState<InviteCollaboratorItem[]>([]);
  const [localError, setLocalError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const lookupSeqRef = useRef(0);

  useEffect(() => {
    if (!isOpen) return;

    setQuery("");
    setLookupResult(null);
    setLookupError(null);
    setIsLookingUp(false);
    setSelectedItems([]);
    setLocalError(null);
    lookupSeqRef.current++;

    let active = true;
    profileApi
      .getProfile<LearnerProfileResponse>()
      .then((res) => {
        if (active && res?.email) {
          setCurrentUserEmail(res.email.trim().toLowerCase());
        }
      })
      .catch(() => {
        // Ignore profile lookup error
      });

    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 50);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isOpen, isSubmitting, onClose]);

  const combinedExcludedEmails = useMemo(() => {
    return [...existingEmails, ...selectedItems.map((item) => item.email)];
  }, [existingEmails, selectedItems]);

  const trimmedQuery = query.trim();
  const normalizedQuery = trimmedQuery.toLowerCase();
  const isQueryValidEmail = EMAIL_FORMAT_REGEX.test(trimmedQuery);

  const isExactAlreadyAdded = useMemo(() => {
    if (!normalizedQuery) return false;
    const parts = normalizedQuery
      .split(/[\s,;]+/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length === 0) return false;
    return parts.every((part) =>
      combinedExcludedEmails.some((e) => e.toLowerCase().trim() === part)
    );
  }, [normalizedQuery, combinedExcludedEmails]);

  const isSelfEmail = Boolean(
    currentUserEmail && normalizedQuery && normalizedQuery === currentUserEmail
  );

  // Live lookup via GET /api/users/by-email when user enters a valid email
  useEffect(() => {
    if (!isOpen) return;

    const seq = ++lookupSeqRef.current;

    if (!isQueryValidEmail || isExactAlreadyAdded || isSelfEmail) {
      setLookupResult(null);
      setLookupError(null);
      setIsLookingUp(false);
      return;
    }

    setIsLookingUp(true);
    setLookupResult(null);
    setLookupError(null);

    const timer = setTimeout(async () => {
      try {
        const user = await lookupUserByEmail(trimmedQuery);
        if (lookupSeqRef.current !== seq) return;
        setLookupResult(user);
        setLookupError(null);
      } catch (err: unknown) {
        if (lookupSeqRef.current !== seq) return;
        setLookupResult(null);
        const status = (err as { response?: { status?: number } })?.response
          ?.status;
        if (status === 404) {
          setLookupError(
            "Không tìm thấy tài khoản học viên đang hoạt động với email này."
          );
        } else {
          setLookupError(
            getApiErrorMessage(err, "Không thể tra cứu tài khoản theo email.")
          );
        }
      } finally {
        if (lookupSeqRef.current === seq) {
          setIsLookingUp(false);
        }
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [isOpen, trimmedQuery, isQueryValidEmail, isExactAlreadyAdded, isSelfEmail]);

  const stageCollaborator = (item: InviteCollaboratorItem) => {
    const emailLower = item.email.trim().toLowerCase();

    if (currentUserEmail && emailLower === currentUserEmail) {
      setLocalError("Bạn không thể tự mời chính mình.");
      return;
    }

    if (existingEmails.some((e) => e.trim().toLowerCase() === emailLower)) {
      setLocalError("Người học với email này đã được thêm hoặc đã có trong phòng.");
      return;
    }

    if (selectedItems.some((s) => s.email.trim().toLowerCase() === emailLower)) {
      setLocalError("Người học này đã được chọn ở danh sách bên dưới.");
      return;
    }

    setSelectedItems((prev) => [...prev, item]);
    setQuery("");
    setLookupResult(null);
    setLookupError(null);
    setLocalError(null);
    inputRef.current?.focus();
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text");
    if (!pasted) return;

    const tokens = Array.from(
      new Set(
        pasted
          .split(/[\s,;]+/)
          .map((t) => t.trim())
          .filter(Boolean)
      )
    );
    const validTokens = tokens.filter((t) => EMAIL_FORMAT_REGEX.test(t));

    // Khi dán 1 email (kể cả có khoảng trắng/xuống dòng đi kèm), vẫn giữ hiển thị trong ô nhập
    if (tokens.length <= 1 || validTokens.length <= 1) {
      if (validTokens.length === 1 && /[\s,;]+/.test(pasted)) {
        e.preventDefault();
        setQuery(validTokens[0]);
        if (localError) setLocalError(null);
      }
      return;
    }

    e.preventDefault();
    const existingSet = new Set(
      combinedExcludedEmails.map((em) => em.trim().toLowerCase())
    );
    const emailsToLookup = validTokens.filter((email) => {
      const lower = email.toLowerCase();
      if (existingSet.has(lower)) return false;
      if (currentUserEmail && lower === currentUserEmail) return false;
      existingSet.add(lower);
      return true;
    });

    if (emailsToLookup.length === 0) {
      setQuery(validTokens.join(", "));
      setLocalError(null);
      return;
    }

    const seq = ++lookupSeqRef.current;
    setIsLookingUp(true);
    setLocalError(null);
    setLookupError(null);

    try {
      const results = await Promise.allSettled(
        emailsToLookup.map((em) => lookupUserByEmail(em))
      );
      if (lookupSeqRef.current !== seq) return;

      const found: InviteCollaboratorItem[] = [];
      const notFound: string[] = [];

      results.forEach((res, idx) => {
        if (res.status === "fulfilled") {
          found.push(res.value);
        } else {
          notFound.push(emailsToLookup[idx]);
        }
      });

      if (found.length > 0) {
        setSelectedItems((prev) => [...prev, ...found]);
        setQuery("");
      }
      if (notFound.length > 0) {
        setLocalError(
          `Không tìm thấy tài khoản hoạt động cho: ${notFound.join(", ")}`
        );
      }
    } finally {
      if (lookupSeqRef.current === seq) {
        setIsLookingUp(false);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      if (lookupResult) {
        stageCollaborator(lookupResult);
        return;
      }
      if (isQueryValidEmail && !isLookingUp && lookupError) {
        setLocalError(lookupError);
      }
    }
  };

  const handleConfirmClick = async () => {
    const finalItems = [...selectedItems];

    if (trimmedQuery) {
      if (isSelfEmail) {
        setLocalError("Bạn không thể tự mời chính mình.");
        return;
      }
      if (isExactAlreadyAdded) {
        setLocalError("Email này đã có trong danh sách.");
        return;
      }
      if (lookupResult) {
        finalItems.push(lookupResult);
      } else if (finalItems.length === 0) {
        setLocalError(
          lookupError ||
            "Vui lòng nhập đúng email của tài khoản Rakushu để xác nhận."
        );
        return;
      }
    }

    if (finalItems.length === 0) {
      setLocalError("Vui lòng tìm và chọn ít nhất 1 người học.");
      return;
    }

    try {
      setIsSubmitting(true);
      setLocalError(null);
      await onConfirm(finalItems);
    } catch {
      // Parent handles/exposes externalError if needed
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || typeof document === "undefined") return null;

  const displayError = localError || externalError;
  const activeCandidate =
    selectedItems.length === 0 && lookupResult ? lookupResult : null;

  const ctaText = (() => {
    if (selectedItems.length === 1) {
      const target = selectedItems[0];
      const label = target.fullName || target.email;
      return confirmLabel ? `${confirmLabel}: ${label}` : `Mời ${label} vào phòng`;
    }
    if (selectedItems.length > 1) {
      return confirmLabel
        ? `${confirmLabel} (${selectedItems.length})`
        : `Mời ${selectedItems.length} thành viên vào phòng`;
    }
    if (activeCandidate) {
      const label = activeCandidate.fullName || activeCandidate.email;
      return confirmLabel ? `${confirmLabel}: ${label}` : `Mời ${label} vào phòng`;
    }
    return confirmLabel || "Chọn thành viên để mời";
  })();

  const hasValidPayload = selectedItems.length > 0 || Boolean(activeCandidate);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-collaborator-title"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px] animate-in fade-in duration-150"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
      >
        {/* GitHub-style Modal Header */}
        <div className="px-5 pt-5 pb-4 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#5B8267]/12 dark:bg-[#5B8267]/20 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/25 flex items-center justify-center shrink-0">
              <UserPlus className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3
                id="invite-collaborator-title"
                className="text-base font-bold text-slate-900 dark:text-slate-100"
              >
                Mời thành viên vào phòng
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {roomTitle
                  ? `Phòng: ${roomTitle}`
                  : "Nhập địa chỉ email để tra cứu và mời người học"}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Đóng"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Email Input + Exact Lookup Result Card */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="email"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (localError) setLocalError(null);
                }}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                placeholder="Nhập địa chỉ email (vd: learner2@gmail.com)..."
                className="w-full h-10 pl-10 pr-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
              />
              {isLookingUp ? (
                <Loader2 className="w-4 h-4 text-[#5B8267] animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
              ) : query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setLookupResult(null);
                    setLookupError(null);
                  }}
                  aria-label="Xóa email"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : null}
            </div>

            {/* Guidance before full email is typed */}
            {!trimmedQuery && (
              <p className="text-[11px] text-slate-400 px-1">
                Nhập chính xác email tài khoản Rakushu, hệ thống sẽ tự động hiển thị tên và thông tin người dùng.
              </p>
            )}

            {trimmedQuery && !isQueryValidEmail && !isExactAlreadyAdded && (
              <p className="text-[11px] text-slate-400 px-1">
                Nhập đầy đủ định dạng email (vd: <span className="font-mono">ten@gmail.com</span>) để tra cứu tài khoản.
              </p>
            )}

            {/* Self or duplicate notice */}
            {isSelfEmail && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-800/50 bg-amber-50 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Bạn đang nhập email của chính mình.</span>
              </div>
            )}

            {!isSelfEmail && isExactAlreadyAdded && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
                <Check className="w-4 h-4 text-[#5B8267] shrink-0" />
                <span>Email này đã có trong danh sách thành viên hoặc lời mời.</span>
              </div>
            )}

            {/* Loading state */}
            {isLookingUp && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-950/60 px-3.5 py-3 flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin text-[#5B8267] shrink-0" />
                <span>Đang tìm kiếm tài khoản cho {trimmedQuery}...</span>
              </div>
            )}

            {/* Found Active User Card (GitHub User Lookup Result) */}
            {!isLookingUp && lookupResult && (
              <button
                type="button"
                onClick={() => stageCollaborator(lookupResult)}
                className="w-full rounded-xl border border-[#5B8267]/40 bg-[#5B8267]/8 dark:bg-[#5B8267]/15 hover:bg-[#5B8267]/14 dark:hover:bg-[#5B8267]/25 px-3.5 py-3 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer shadow-2xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CollaboratorAvatar
                    avatarUrl={lookupResult.avatarUrl}
                    fullName={lookupResult.fullName}
                    email={lookupResult.email}
                    sizeClass="w-9 h-9 text-xs"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {lookupResult.fullName || lookupResult.email}
                      </span>
                      {lookupResult.jlptLevel && (
                        <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#5B8267]/15 text-[#3d654a] dark:text-emerald-300 border border-[#5B8267]/25">
                          {lookupResult.jlptLevel}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {lookupResult.email}
                    </div>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-900 text-[#476952] dark:text-emerald-300 border border-[#5B8267]/30 shrink-0">
                  <Check className="w-3.5 h-3.5" />
                  <span>Chọn</span>
                </span>
              </button>
            )}

            {/* Not Found / Inactive Error Card */}
            {!isLookingUp && lookupError && (
              <div className="rounded-xl border border-rose-200 dark:border-rose-800/50 bg-rose-50/70 dark:bg-rose-950/25 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <UserX className="w-4 h-4 shrink-0" />
                <span>{lookupError}</span>
              </div>
            )}
          </div>

          {/* Staged / Selected Collaborators List */}
          {selectedItems.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Đã chọn ({selectedItems.length})
              </div>
              <div className="rounded-xl border border-[#5B8267]/30 bg-[#5B8267]/5 dark:bg-[#5B8267]/10 divide-y divide-[#5B8267]/15 max-h-40 overflow-y-auto">
                {selectedItems.map((item) => (
                  <div
                    key={item.email}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CollaboratorAvatar
                        avatarUrl={item.avatarUrl}
                        fullName={item.fullName}
                        email={item.email}
                        sizeClass="w-7 h-7 text-[11px]"
                        fallbackClass="bg-[#5B8267] text-white border-[#5B8267]"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                            {item.fullName || item.email}
                          </span>
                          {item.jlptLevel && (
                            <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-white dark:bg-slate-900 text-[#476952] dark:text-emerald-300 border border-[#5B8267]/25">
                              {item.jlptLevel}
                            </span>
                          )}
                        </div>
                        {item.fullName && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {item.email}
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        setSelectedItems((prev) =>
                          prev.filter((s) => s.email !== item.email)
                        )
                      }
                      aria-label={`Bỏ chọn ${item.email}`}
                      className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {displayError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{displayError}</span>
            </div>
          )}

          {/* GitHub-style full-width Primary Action Button */}
          <button
            type="button"
            disabled={!hasValidPayload || isSubmitting || isLookingUp}
            onClick={handleConfirmClick}
            className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#5B8267] hover:bg-[#476952] disabled:opacity-45 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{submittingLabel}</span>
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                <span className="truncate">{ctaText}</span>
              </>
            )}
          </button>

          {footerContent && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
              {footerContent}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
