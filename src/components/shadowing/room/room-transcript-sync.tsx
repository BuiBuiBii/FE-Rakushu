"use client";

import React, { useEffect, useRef } from "react";
import { FileText, Volume2 } from "lucide-react";
import { TranscriptSegmentLearningDto } from "@/types/video";
import { ShadowingRoleLineDto } from "@/types/shadowing";
import { ShadowingSessionMemberDto, SessionRoleDto } from "@/types/shadowing-session";
import { parseSeconds, formatDuration, getRoleColor, isSameId } from "./room-utils";

interface RoomTranscriptSyncProps {
  segments: TranscriptSegmentLearningDto[];
  roleLines: ShadowingRoleLineDto[];
  members: ShadowingSessionMemberDto[];
  roles: SessionRoleDto[];
  currentLineId?: string | null;
  videoTime: number;
  onSegmentClick: (startTimeSeconds: number) => void;
  embedded?: boolean;
}

export function RoomTranscriptSync({
  segments,
  roleLines,
  members,
  roles,
  currentLineId,
  videoTime,
  onSegmentClick,
  embedded = false,
}: RoomTranscriptSyncProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeItemRef = useRef<HTMLDivElement | null>(null);

  // Determine which segment is active based on video currentTime
  const activeSegmentIndex = segments.findIndex((seg) => {
    const s = parseSeconds(seg.startTime);
    const e = parseSeconds(seg.endTime);
    return videoTime >= s && videoTime < e;
  });

  // Auto-scroll into view when active segment changes
  useEffect(() => {
    if (activeItemRef.current) {
      activeItemRef.current.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [activeSegmentIndex]);

  const content = (
    <div
      ref={containerRef}
      className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-2 divide-y divide-slate-100 dark:divide-slate-800 scrollbar-thin"
    >
      {segments.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
          Chưa có dữ liệu lời thoại cho đoạn trích này.
        </div>
      ) : (
        segments.map((seg, idx) => {
          const startSec = parseSeconds(seg.startTime);
          const isActive = idx === activeSegmentIndex;

          // Find matching role line
          const matchedLine = roleLines.find((l) => {
            const ls = parseSeconds(l.startTime);
            return Math.abs(ls - startSec) < 0.4;
          });

          const role = matchedLine
            ? roles.find((r) => isSameId(r.id, matchedLine.shadowingRoleId))
            : null;
          const roleColor = role ? getRoleColor(role.id, roles) : "#94A3B8";

          const memberWithRole = role
            ? members.find((m) => isSameId(m.shadowingRoleId || m.role?.id, role.id))
            : null;

          const isTurnLine = matchedLine && isSameId(matchedLine.id, currentLineId);

          return (
            <div
              key={seg.id || idx}
              ref={isActive ? activeItemRef : null}
              onClick={() => onSegmentClick(startSec)}
              className={`pt-2 first:pt-0 cursor-pointer rounded-xl p-2.5 transition-all flex items-start gap-3 border-l-4 ${
                isActive
                  ? "bg-[#5B8267]/10 border-[#5B8267]"
                  : isTurnLine
                  ? "bg-amber-500/5 border-amber-500"
                  : "border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60"
              }`}
            >
              {/* Timestamp */}
              <button
                type="button"
                className="flex-none text-[11px] font-mono text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 mt-0.5"
                title="Nhảy tới mốc này"
              >
                {formatDuration(startSec)}
              </button>

              {/* Speaker & Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span
                    className="text-xs font-semibold"
                    style={{ color: seg.speaker?.themeColor || roleColor }}
                  >
                    {seg.speaker?.name || role?.speakerName || "Người nói"}
                  </span>

                  {/* Role Chip */}
                  {matchedLine && (
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium text-white shadow-sm"
                      style={{ backgroundColor: roleColor }}
                    >
                      {memberWithRole?.user?.fullName || role?.speakerName || "Vai diễn"}
                    </span>
                  )}

                  {isTurnLine && (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/20 text-amber-600 dark:text-amber-400">
                      Đến lượt
                    </span>
                  )}
                </div>

                <p className="text-xs sm:text-sm text-slate-900 dark:text-slate-100 leading-relaxed">
                  {seg.text}
                </p>

                {seg.subtitle?.text && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {seg.subtitle.text}
                  </p>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm flex flex-col h-[320px]">
      <div className="p-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between flex-none">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-[#5B8267]" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Lời thoại đồng bộ
          </h2>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {segments.length} đoạn hội thoại
        </span>
      </div>

      {content}
    </div>
  );
}
