"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Trophy,
  Sparkles,
  Volume2,
  VolumeX,
  Play,
  X,
  CheckCircle2,
  SkipForward,
  Ban,
} from "lucide-react";
import {
  ShadowingSessionMemberDto,
  SessionRoleDto,
  SessionProgressLineDto,
} from "@/types/shadowing-session";
import {
  TimelineItem,
  getRoleColor,
  isSameId,
  normalizeState,
} from "./room-utils";
import {
  MemberAssessmentEntry,
  isNum,
  round1,
  selectPrimaryAssessment,
} from "./room-assessments";
import { cn } from "@/lib/utils";

/**
 * Đường dẫn âm thanh chúc mừng khi hoàn thành phiên luyện tập.
 * Có thể thay thế bằng file audio riêng tại `public/audio/shadowing-complete.mp3`.
 */
export const COMPLETION_CELEBRATION_AUDIO_SRC = "/audio/shadowing-complete.mp3";

interface SessionCompletionModalProps {
  isOpen: boolean;
  isAllMembersCancelled?: boolean;
  sessionTitle?: string | null;
  members: ShadowingSessionMemberDto[];
  roles: SessionRoleDto[];
  timelineItems: TimelineItem[];
  progressMap: Map<string, SessionProgressLineDto>;
  myMember?: ShadowingSessionMemberDto;
  currentUserId?: string | null;
  assessmentsByMember: Map<string, MemberAssessmentEntry>;
  onPlayGroupDubbedVideo: () => void;
  onClose: () => void;
}

interface MemberCompletionStat {
  member: ShadowingSessionMemberDto;
  isMine: boolean;
  name: string;
  roleName: string;
  roleColor: string;
  totalLines: number;
  completedLines: number;
  skippedLines: number;
  cancelledLines: number;
  completionPct: number;
  overallScore: number | null;
}

function getInitials(name?: string | null): string {
  const s = (name || "").trim();
  if (!s) return "?";
  const parts = s.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return s.slice(0, 2).toUpperCase();
}

function playFallbackCelebrationChime(): void {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    ctx.resume?.().catch(() => {});
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 - E5 - G5 - C6
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);

      gain.gain.setValueAtTime(0.001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.11 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.5);
    });

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1500);
  } catch {
    // Ignore Web Audio errors if blocked by browser autoplay policy
  }
}

function playCancelledRoomChime(): void {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    ctx.resume?.().catch(() => {});
    const notes = [440, 349.23, 293.66]; // A4 - F4 - D4 (âm báo phòng đã hủy)
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);

      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.16, now + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.42);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.46);
    });

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1500);
  } catch {
    // Ignore Web Audio errors if blocked by browser autoplay policy
  }
}

function ConfettiCanvas({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const colors = [
      "#5B8267",
      "#10B981",
      "#F59E0B",
      "#3B82F6",
      "#EC4899",
      "#8B5CF6",
    ];

    const particles = Array.from({ length: 110 }, (_, i) => ({
      x: (canvas.width / 2) + (Math.random() - 0.5) * 260,
      y: canvas.height * 0.35 + (Math.random() - 0.5) * 80,
      vx: (Math.random() - 0.5) * 14,
      vy: -Math.random() * 11 - 3,
      size: 6 + Math.random() * 6,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.2,
      color: colors[i % colors.length],
      alpha: 1,
    }));

    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.28; // gravity
        p.vx *= 0.99;
        p.rotation += p.vRot;
        if (elapsed > 1800) {
          p.alpha = Math.max(0, p.alpha - 0.02);
        }
        if (p.alpha > 0.01 && p.y < canvas.height + 40) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.55);
          ctx.restore();
        }
      }

      if (alive && elapsed < 4500) {
        animId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    animId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-[115]"
    />
  );
}

export function SessionCompletionModal({
  isOpen,
  isAllMembersCancelled = false,
  sessionTitle,
  members,
  roles,
  timelineItems,
  progressMap,
  myMember,
  currentUserId = null,
  assessmentsByMember,
  onPlayGroupDubbedVideo,
  onClose,
}: SessionCompletionModalProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isMuted, setIsMuted] = useState(false);

  const playModalSound = (muted: boolean) => {
    if (muted || typeof window === "undefined") return;
    if (isAllMembersCancelled) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      playCancelledRoomChime();
      return;
    }
    try {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      const audio = new Audio(COMPLETION_CELEBRATION_AUDIO_SRC);
      audio.volume = 0.7;
      audioRef.current = audio;

      let fallbackPlayed = false;
      const triggerFallback = () => {
        if (fallbackPlayed) return;
        fallbackPlayed = true;
        playFallbackCelebrationChime();
      };

      audio.onerror = triggerFallback;
      audio.play().catch(triggerFallback);
    } catch {
      playFallbackCelebrationChime();
    }
  };

  useEffect(() => {
    if (!isOpen) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      return;
    }

    playModalSound(isMuted);

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => {
      window.removeEventListener("keydown", handleEsc);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [isOpen, isAllMembersCancelled]);

  const roleItems = useMemo(
    () => timelineItems.filter((item) => item.kind === "role" && Boolean(item.line)),
    [timelineItems]
  );

  const memberStats = useMemo<MemberCompletionStat[]>(() => {
    const list: MemberCompletionStat[] = members
      .map((member) => {
        const isMine = Boolean(
          (myMember?.id && isSameId(member.id, myMember.id)) ||
            isSameId(member.user?.id, currentUserId)
        );
        const roleId = member.shadowingRoleId || member.role?.id || null;
        const memberLines = roleItems.filter((item) => {
          const line = item.line!;
          const prog = progressMap.get(line.id);
          if (roleId && isSameId(line.shadowingRoleId, roleId)) return true;
          if (
            prog?.memberId &&
            (isSameId(prog.memberId, member.id) ||
              isSameId(prog.memberId, member.user?.id))
          ) {
            return true;
          }
          return false;
        });

        let completedLines = 0;
        let skippedLines = 0;
        let cancelledLines = 0;

        memberLines.forEach((item) => {
          const st = normalizeState(progressMap.get(item.line!.id)?.state);
          if (st === "Completed" || st === "Assessed") {
            completedLines += 1;
          } else if (st === "Skipped") {
            skippedLines += 1;
          } else if (st === "AttemptCancelled") {
            cancelledLines += 1;
          }
        });

        const totalLines = memberLines.length;
        const completionPct =
          totalLines > 0 ? Math.round((completedLines / totalLines) * 100) : 0;

        const entry = assessmentsByMember.get(member.id);
        const assessments = entry?.data?.assessments || [];
        const latestAsm = selectPrimaryAssessment(assessments);
        const overallScore =
          latestAsm && isNum(latestAsm.overallScore)
            ? round1(latestAsm.overallScore)
            : null;

        const roleColor = getRoleColor(roleId, roles);
        const roleName =
          member.role?.speakerName ||
          roles.find((r) => isSameId(r.id, roleId))?.speakerName ||
          "Vai diễn";

        return {
          member,
          isMine,
          name: member.user?.fullName || roleName || "Thành viên",
          roleName,
          roleColor,
          totalLines,
          completedLines,
          skippedLines,
          cancelledLines,
          completionPct,
          overallScore,
        };
      })
      .filter((s) => s.totalLines > 0);

    return list.sort((a, b) => {
      if (b.completionPct !== a.completionPct) {
        return b.completionPct - a.completionPct;
      }
      const sa = a.overallScore ?? -1;
      const sb = b.overallScore ?? -1;
      if (sb !== sa) return sb - sa;
      return a.name.localeCompare(b.name, "vi");
    });
  }, [
    members,
    roles,
    roleItems,
    progressMap,
    myMember?.id,
    currentUserId,
    assessmentsByMember,
  ]);

  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <>
      <ConfettiCanvas active={isOpen && !isAllMembersCancelled} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="session-completion-title"
        onClick={onClose}
        className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px] animate-in fade-in duration-200"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
        >
          {/* Header Banner */}
          <div
            className={cn(
              "relative px-6 pt-6 pb-5 border-b border-slate-200/80 dark:border-slate-800",
              isAllMembersCancelled
                ? "bg-gradient-to-br from-rose-500/15 via-rose-500/10 to-slate-500/5"
                : "bg-gradient-to-br from-[#5B8267]/15 via-[#7da78c]/12 to-amber-500/10"
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={cn(
                    "w-12 h-12 rounded-2xl text-white flex items-center justify-center shadow-lg shrink-0",
                    isAllMembersCancelled
                      ? "bg-rose-600 shadow-rose-600/30"
                      : "bg-[#5B8267] shadow-[#5B8267]/30"
                  )}
                >
                  {isAllMembersCancelled ? (
                    <Ban className="w-6 h-6" />
                  ) : (
                    <Trophy className="w-6 h-6" />
                  )}
                </div>
                <div className="min-w-0">
                  <div
                    className={cn(
                      "inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider",
                      isAllMembersCancelled
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-[#476952] dark:text-[#b5dec0]"
                    )}
                  >
                    {isAllMembersCancelled ? (
                      <>
                        <Ban className="w-3.5 h-3.5" />
                        <span>Phòng đã hủy</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Chúc mừng hoàn thành buổi luyện tập</span>
                      </>
                    )}
                  </div>
                  <h2
                    id="session-completion-title"
                    className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white truncate mt-0.5"
                  >
                    {sessionTitle || "Phiên luyện nói Shadowing"}
                  </h2>
                  {isAllMembersCancelled && (
                    <p className="text-xs text-rose-700/90 dark:text-rose-300/90 mt-1">
                      Tất cả thành viên trong phòng đã hủy lượt luyện tập cá nhân.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const nextMuted = !isMuted;
                    setIsMuted(nextMuted);
                    if (nextMuted && audioRef.current) {
                      audioRef.current.pause();
                    } else if (!nextMuted) {
                      playModalSound(false);
                    }
                  }}
                  title={
                    isMuted
                      ? isAllMembersCancelled
                        ? "Bật âm thanh thông báo"
                        : "Bật âm thanh chúc mừng"
                      : "Tắt âm thanh"
                  }
                  className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {isMuted ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2
                      className={cn(
                        "w-4 h-4",
                        isAllMembersCancelled ? "text-rose-600 dark:text-rose-400" : "text-[#5B8267]"
                      )}
                    />
                  )}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Đóng"
                  className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Member Completion Ranking / Statistics */}
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {isAllMembersCancelled
                  ? "Trạng thái lượt của thành viên"
                  : "Thống kê hoàn thành theo thành viên"}
              </h3>
              <span className="text-[11px] font-medium text-slate-400">
                {memberStats.length} thành viên
              </span>
            </div>

            <div className="space-y-2.5 max-h-[45vh] overflow-y-auto pr-1">
              {memberStats.map((item, idx) => {
                const rank = idx + 1;
                const rankClass =
                  rank === 1
                    ? "bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30"
                    : rank === 2
                      ? "bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700";

                const noteParts: string[] = [];
                if (item.skippedLines > 0) {
                  noteParts.push(`bỏ ${item.skippedLines} câu`);
                }
                if (item.cancelledLines > 0) {
                  noteParts.push(`huỷ ${item.cancelledLines} câu`);
                }

                return (
                  <div
                    key={item.member.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={cn(
                            "w-6 h-6 rounded-lg border text-[11px] font-extrabold flex items-center justify-center shrink-0",
                            rankClass
                          )}
                        >
                          #{rank}
                        </span>
                        <span
                          className="w-7 h-7 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0"
                          style={{ backgroundColor: item.roleColor }}
                        >
                          {getInitials(item.name)}
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {item.name}
                          {item.isMine && (
                            <span className="text-[#5B8267] dark:text-[#78A885] ml-1">
                              (Bạn)
                            </span>
                          )}
                        </span>
                        <span
                          className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold border shrink-0"
                          style={{
                            backgroundColor: `${item.roleColor}16`,
                            borderColor: `${item.roleColor}35`,
                            color: item.roleColor,
                          }}
                        >
                          Vai: {item.roleName}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {item.overallScore != null ? (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 tabular-nums">
                            {item.overallScore} / 100 điểm
                          </span>
                        ) : item.cancelledLines > 0 ? (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300">
                            Đã huỷ
                          </span>
                        ) : item.totalLines > 0 && item.skippedLines >= item.totalLines ? (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300">
                            Đã hoàn thành
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {/* Completion Progress Bar */}
                    <div className="h-2.5 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${item.completionPct}%`,
                          backgroundColor: item.roleColor,
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px] flex-wrap">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#a3c4ad] shrink-0" />
                        <span>
                          Hoàn thành <strong>{item.completionPct}%</strong>
                          {noteParts.length > 0 && (
                            <span className="text-amber-600 dark:text-amber-400 font-medium ml-1">
                              ({noteParts.join(", ")})
                            </span>
                          )}
                        </span>
                      </span>

                      <div className="flex items-center gap-2.5 text-slate-500 dark:text-slate-400">
                        <span>
                          {item.completedLines}/{item.totalLines} câu đã thu
                        </span>
                        {item.skippedLines > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
                            <SkipForward className="w-3 h-3" />
                            {item.skippedLines}
                          </span>
                        )}
                        {item.cancelledLines > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-rose-600 dark:text-rose-400">
                            <Ban className="w-3 h-3" />
                            {item.cancelledLines}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer Action Buttons */}
            <div className="pt-2 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className={cn(
                  "px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
                  isAllMembersCancelled
                    ? "bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-sm"
                    : "border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                )}
              >
                Đóng
              </button>

              {!isAllMembersCancelled && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onPlayGroupDubbedVideo();
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#476952] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Xem cả video bằng audio shadowing của cả nhóm</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
}
