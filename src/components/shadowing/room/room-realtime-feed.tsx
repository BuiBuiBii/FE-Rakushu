"use client";

import React from "react";
import { Activity, CheckCircle, SkipForward, Play, Trash2 } from "lucide-react";
import { ShadowingRoleLineDto } from "@/types/shadowing";
import { ShadowingSessionMemberDto } from "@/types/shadowing-session";
import { isSameId } from "./room-utils";

export interface RealtimeFeedEvent {
  id: string;
  sessionId: string;
  roleLineId: string;
  memberId?: string;
  isSkipped: boolean;
  completedAt: string;
  isLocal?: boolean;
}

interface RoomRealtimeFeedProps {
  events: RealtimeFeedEvent[];
  members: ShadowingSessionMemberDto[];
  roleLines: ShadowingRoleLineDto[];
  currentLine: ShadowingRoleLineDto | null;
  onSimulateEvent: () => void;
  onClearEvents: () => void;
}

export function RoomRealtimeFeed({
  events,
  members,
  roleLines,
  currentLine,
  onSimulateEvent,
  onClearEvents,
}: RoomRealtimeFeedProps) {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#5B8267]" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Nhật ký trực tiếp ({events.length})
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {events.length > 0 && (
            <button
              type="button"
              onClick={onClearEvents}
              className="p-1 rounded text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Xoá nhật ký"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={onSimulateEvent}
            disabled={!currentLine}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-40 transition-colors"
            title="Mô phỏng sự kiện hoàn thành cho câu thoại hiện tại"
          >
            <Play className="w-3 h-3 text-[#5B8267]" />
            <span>Thử nghiệm lượt</span>
          </button>
        </div>
      </div>

      <div className="max-h-[150px] overflow-y-auto space-y-2 text-xs divide-y divide-slate-100 dark:divide-slate-800 scrollbar-thin">
        {events.length === 0 ? (
          <div className="py-5 text-center text-xs text-slate-500 dark:text-slate-400">
            Chưa có sự kiện hoàn thành nào trong phòng.
          </div>
        ) : (
          events.map((ev) => {
            const member = members.find(
              (m) =>
                isSameId(m.id, ev.memberId) || isSameId(m.user?.id, ev.memberId)
            );
            const line = roleLines.find((l) => isSameId(l.id, ev.roleLineId));
            const who = member?.user?.fullName || "Thành viên";
            const time = new Date(ev.completedAt).toLocaleTimeString("vi-VN", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            });

            return (
              <div
                key={ev.id}
                className="pt-2 first:pt-0 flex items-start justify-between gap-2"
              >
                <div className="flex items-start gap-2 min-w-0">
                  {ev.isSkipped ? (
                    <SkipForward className="w-3.5 h-3.5 text-amber-500 mt-0.5 flex-none" />
                  ) : (
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-500 mt-0.5 flex-none" />
                  )}

                  <div className="min-w-0">
                    <p className="text-slate-900 dark:text-slate-100 font-medium truncate">
                      <span className="font-semibold">{who}</span>{" "}
                      {ev.isSkipped ? "đã bỏ qua câu thoại" : "đã hoàn thành câu thoại"}
                    </p>
                    {line && (
                      <p className="text-slate-500 dark:text-slate-400 text-[11px] truncate italic">
                        "{line.text}"
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 flex-none">
                  {ev.isLocal && (
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px]">
                      Thử nghiệm
                    </span>
                  )}
                  <span>{time}</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

