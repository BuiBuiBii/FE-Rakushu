"use client";

import React, { useEffect, useRef } from "react";
import { ListOrdered, Play, Volume2, Mic } from "lucide-react";
import { ShadowingRoleLineDto } from "@/types/shadowing";
import {
  ShadowingSessionMemberDto,
  SessionRoleDto,
  SessionProgressLineDto,
} from "@/types/shadowing-session";
import {
  TimelineItem,
  formatDuration,
  getRoleColor,
  isSameId,
  STATE_DISPLAY,
} from "./room-utils";

interface RoomTimelineLinesProps {
  timelineItems: TimelineItem[];
  members: ShadowingSessionMemberDto[];
  roles: SessionRoleDto[];
  progressMap: Map<string, SessionProgressLineDto>;
  currentLineId?: string | null;
  onPlayLine: (line: ShadowingRoleLineDto, source: "default" | "orig") => void;
  onPlayExtra: (item: TimelineItem) => void;
  onSeekTo: (seconds: number) => void;
  embedded?: boolean;
}

export function RoomTimelineLines({
  timelineItems,
  members,
  roles,
  progressMap,
  currentLineId,
  onPlayLine,
  onPlayExtra,
  onSeekTo,
  embedded = false,
}: RoomTimelineLinesProps) {
  const currentLineRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (currentLineRef.current) {
      currentLineRef.current.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [currentLineId]);

  let roleCounter = 0;

  const content = (
    <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-2.5 scrollbar-thin">
      {timelineItems.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
          Chưa có danh sách câu thoại trong bài tập này.
        </div>
      ) : (
        timelineItems.map((item) => {
          if (item.kind === "extra" && item.segment) {
            const seg = item.segment;
            const spkName =
              seg.speaker?.name || seg.speaker?.speakerLabel || "Nhân vật ngoài vai";

            return (
              <div
                key={item.id}
                onClick={() => onSeekTo(item.start)}
                className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-3 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-slate-100/80 dark:hover:bg-slate-800 transition-colors cursor-pointer flex items-start gap-3"
              >
                <span className="text-xs text-slate-400 font-mono flex-none pt-0.5">
                  •
                </span>

                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 italic">
                    {seg.text}
                  </p>

                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1.5 flex-wrap">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {spkName}
                    </span>
                    <span>•</span>
                    <span>Đoạn dẫn nối tiếp</span>
                    <span>•</span>
                    <span>{formatDuration(item.start)}</span>
                  </div>

                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlayExtra(item);
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 transition-colors"
                    >
                      <Play className="w-3 h-3 text-[#5B8267]" />
                      <span>Phát đoạn gốc</span>
                    </button>
                  </div>
                </div>

                <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 flex-none">
                  Âm thanh gốc
                </span>
              </div>
            );
          }

          // Role line
          const line = item.line!;
          roleCounter++;
          const prog = progressMap.get(line.id);
          const rawState = prog?.state || "Pending";
          const isCurrent = isSameId(line.id, currentLineId);
          const role = roles.find((r) => isSameId(r.id, line.shadowingRoleId));
          const roleColor = getRoleColor(line.shadowingRoleId, roles);

          const ownerMember =
            members.find((m) =>
              isSameId(m.shadowingRoleId || m.role?.id, line.shadowingRoleId)
            ) ||
            members.find(
              (m) =>
                prog?.memberId &&
                (isSameId(m.id, prog.memberId) || isSameId(m.user?.id, prog.memberId))
            );

          const memberAudioUrl =
            rawState === "Completed" &&
            prog?.detail &&
            !prog.detail.isSkipped &&
            prog.detail.audioUrl;

          const stateInfo = isCurrent
            ? STATE_DISPLAY.Current
            : STATE_DISPLAY[rawState] || STATE_DISPLAY.Pending;

          return (
            <div
              key={line.id}
              ref={isCurrent ? currentLineRef : null}
              onClick={() => onSeekTo(item.start)}
              className={`rounded-xl border p-3 transition-all cursor-pointer flex items-start gap-3 border-l-4 ${
                isCurrent
                  ? "bg-[#5B8267]/10 border-[#5B8267] ring-1 ring-[#5B8267]/30"
                  : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50"
              }`}
              style={{ borderLeftColor: roleColor }}
            >
              {/* Index number */}
              <span className="text-xs font-semibold text-slate-400 w-5 text-right flex-none pt-0.5">
                #{roleCounter}
              </span>

              {/* Body */}
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                  {line.text}
                </p>

                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1.5 flex-wrap">
                  <span
                    className="font-semibold text-xs"
                    style={{ color: roleColor }}
                  >
                    {role?.speakerName || "Vai diễn"}
                  </span>
                  <span>•</span>
                  <span className="text-slate-700 dark:text-slate-300">
                    {ownerMember?.user?.fullName || "Chưa có người nhận vai"}
                  </span>
                  <span>•</span>
                  <span>{formatDuration(item.start)}</span>
                </div>

                {/* Play audio buttons */}
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  {memberAudioUrl && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlayLine(line, "default");
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg text-white bg-[#5B8267] hover:bg-[#476952] transition-colors"
                    >
                      <Mic className="w-3 h-3" />
                      <span>Bản thu của {ownerMember?.user?.fullName || "thành viên"}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPlayLine(line, "orig");
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
                  >
                    <Volume2 className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                    <span>{line.audioUrl ? "Âm thanh mẫu" : "Đoạn video gốc"}</span>
                  </button>
                </div>
              </div>

              {/* State Tag */}
              <span
                className={`text-[11px] px-2.5 py-0.5 rounded-full border flex-none ${stateInfo.badgeClass}`}
              >
                {stateInfo.label}
              </span>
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
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm flex flex-col h-[380px]">
      <div className="p-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between flex-none">
        <div className="flex items-center gap-2">
          <ListOrdered className="w-4 h-4 text-[#5B8267]" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Danh sách câu thoại &amp; Tiến độ
          </h2>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {timelineItems.filter((i) => i.kind === "role").length} câu luyện
        </span>
      </div>

      {content}
    </div>
  );
}
