"use client";

import React, { useEffect, useState } from "react";
import {
  Video as VideoIcon,
  Play,
  Square,
  Film,
  Volume2,
  VolumeX,
  ChevronDown,
  ChevronUp,
  Loader2,
} from "lucide-react";
import {
  RoomVideoSync,
  RoomVideoRef,
} from "@/components/shadowing/room/room-video-sync";
import { VideoDetailDto } from "@/types/video";
import {
  CuratorPlaybackStep,
  formatPlaybackSeconds,
} from "@/lib/curator-shadowing-playback";
import { cn } from "@/lib/utils";

export type CuratorVideoPlaybackMode =
  | "idle"
  | "original"
  | "learner_synced"
  | "sequence";

interface CuratorAttemptVideoPanelProps {
  video: VideoDetailDto | null;
  isLoadingMedia: boolean;
  materialRange: { start: number; end: number } | null;
  playbackSteps: CuratorPlaybackStep[];
  activeStepId: string | null;
  playbackMode: CuratorVideoPlaybackMode;
  activeCaption: string;
  videoRef: React.RefObject<RoomVideoRef>;
  onPlaySequence: () => void;
  onStopPlayback: () => void;
  onWatchOriginalIndependent: () => void;
  onPlaybackStopped?: () => void;
}

export function CuratorAttemptVideoPanel({
  video,
  isLoadingMedia,
  materialRange,
  playbackSteps,
  activeStepId,
  playbackMode,
  activeCaption,
  videoRef,
  onPlaySequence,
  onStopPlayback,
  onWatchOriginalIndependent,
  onPlaybackStopped,
}: CuratorAttemptVideoPanelProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    if (playbackMode !== "idle") {
      setIsCollapsed(false);
    }
  }, [playbackMode]);

  const playableLearnerStepsCount = playbackSteps.filter((s) =>
    Boolean(s.audioUrl)
  ).length;
  const activeStep = activeStepId
    ? playbackSteps.find(
        (s) => s.detailId.toLowerCase() === activeStepId.toLowerCase()
      ) || null
    : null;
  const isSyncedActive = playbackMode !== "idle";

  const modeBadge = (() => {
    if (playbackMode === "sequence") {
      return {
        label: "Đang phát trang hiện tại (Video + Audio học viên)",
        icon: VolumeX,
        className:
          "bg-[#5B8267]/15 text-[#3d654a] dark:bg-[#5B8267]/30 dark:text-[#b5dec0] border-[#5B8267]/30",
      };
    }
    if (playbackMode === "learner_synced") {
      return {
        label: "Đối chiếu Video + Audio học viên",
        icon: VolumeX,
        className:
          "bg-[#5B8267]/15 text-[#3d654a] dark:bg-[#5B8267]/30 dark:text-[#b5dec0] border-[#5B8267]/30",
      };
    }
    if (playbackMode === "original") {
      return {
        label: "Video gốc (Độc lập)",
        icon: Volume2,
        className:
          "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30",
      };
    }
    return {
      label: "Sẵn sàng đối chiếu video",
      icon: Film,
      className:
        "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700",
    };
  })();

  const ModeIcon = modeBadge.icon;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0e161e] overflow-hidden">
      {/* Header Toolbar */}
      <div className="px-4 py-3 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5 bg-white/80 dark:bg-[#151f28]/80">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#a3c4ad] flex items-center justify-center shrink-0">
            <VideoIcon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
              Video đối chiếu khi chấm lại
            </h4>
            {materialRange && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                Trích đoạn: {formatPlaybackSeconds(materialRange.start)} →{" "}
                {formatPlaybackSeconds(materialRange.end)}
              </p>
            )}
          </div>

          <span
            className={cn(
              "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap",
              modeBadge.className
            )}
          >
            <ModeIcon className="w-3 h-3 shrink-0" />
            <span>{modeBadge.label}</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={!video}
            onClick={onWatchOriginalIndependent}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-700 dark:text-slate-200 hover:border-[#5B8267] hover:text-[#5B8267] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            title="Phát video gốc độc lập (có âm thanh gốc) từ đầu trích đoạn"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>Xem video gốc</span>
          </button>

          <button
            type="button"
            disabled={!video || playableLearnerStepsCount === 0}
            onClick={
              playbackMode === "sequence" ? onStopPlayback : onPlaySequence
            }
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed",
              playbackMode === "sequence"
                ? "bg-rose-600 hover:bg-rose-700 text-white"
                : "bg-[#5B8267] hover:bg-[#476952] text-white shadow-2xs"
            )}
            title="Phát tuần tự các câu đã thu âm ở trang hiện tại đồng bộ cùng video (tắt tiếng gốc)"
          >
            {playbackMode === "sequence" ? (
              <>
                <Square className="w-3 h-3 fill-current" />
                <span>Dừng phát lượt</span>
              </>
            ) : (
              <>
                <Film className="w-3 h-3" />
                <span>
                  Phát trang (Video + Audio) ({playableLearnerStepsCount})
                </span>
              </>
            )}
          </button>

          {isSyncedActive && playbackMode !== "sequence" && (
            <button
              type="button"
              onClick={onStopPlayback}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 transition-colors cursor-pointer"
            >
              <Square className="w-3 h-3 fill-current" />
              <span>Dừng</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (!isCollapsed) {
                onStopPlayback();
              }
              setIsCollapsed((prev) => !prev);
            }}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title={isCollapsed ? "Mở khung video" : "Thu gọn khung video"}
          >
            {isCollapsed ? (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Mở video</span>
              </>
            ) : (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Thu gọn</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Video Player Container (keep mounted even when collapsed to preserve videoRef buffer) */}
      <div className={cn("p-3 sm:p-4 space-y-2.5", isCollapsed && "hidden")}>
        {isLoadingMedia && !video ? (
          <div className="w-full aspect-video max-h-[340px] rounded-2xl bg-slate-900/90 flex flex-col items-center justify-center gap-2 text-slate-300 text-xs">
            <Loader2 className="w-6 h-6 animate-spin text-[#5B8267]" />
            <span>Đang tải video &amp; kịch bản trích đoạn...</span>
          </div>
        ) : (
          <RoomVideoSync
            ref={videoRef}
            video={video}
            materialRange={materialRange}
            onPlaybackStopped={onPlaybackStopped}
          />
        )}

        {/* Active Subtitle / Playback Strip */}
        {(activeCaption || activeStep) && (
          <div className="rounded-xl bg-white dark:bg-[#151f28] border border-[#5B8267]/30 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              {activeStep && (
                <span className="px-2 py-0.5 rounded-md bg-[#5B8267]/15 text-[#3d654a] dark:text-[#b5dec0] font-mono font-bold text-[11px] shrink-0">
                  #{activeStep.sortOrder} ·{" "}
                  {formatPlaybackSeconds(activeStep.start)} →{" "}
                  {formatPlaybackSeconds(activeStep.end)}
                </span>
              )}
              <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                {activeCaption || activeStep?.text}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
