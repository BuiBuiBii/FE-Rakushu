"use client";

import React from "react";
import {
  BookOpen,
  Clock,
  Film,
  History,
  Info,
  User,
  Video,
} from "lucide-react";
import { CuratorReportDetailDto } from "@/types/curation";
import { EmbeddedVideoClip } from "@/components/srs/quiz/embedded-video-clip";
import {
  CurationSpeakerInfoLike,
  formatSpeakerDisplay,
  hasAnySpeakerMetadata,
  haveSpeakersChanged,
} from "@/lib/curation-helpers";
import {
  DetailViewMode,
  formatSecondsMmSs,
  formatSecondsPrecise,
  formatVideoSourceBadge,
  renderHighlightedSentence,
} from "./report-detail-helpers";

function SpeakerBadgeInline({
  speaker,
  tone = "default",
}: {
  speaker?: CurationSpeakerInfoLike | null;
  tone?: "default" | "before" | "after";
}) {
  const ui = formatSpeakerDisplay(speaker);
  const toneClass =
    tone === "before"
      ? "bg-white/90 dark:bg-[#151f28] border-rose-200 dark:border-rose-800/70 text-rose-900 dark:text-rose-100"
      : tone === "after"
      ? "bg-white/90 dark:bg-[#151f28] border-[#5B8267]/30 dark:border-[#7da78c]/50 text-[#3d654a] dark:text-[#b5dec0]"
      : ui.isUnassigned
      ? "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"
      : "";

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border ${toneClass}`}
      style={
        tone === "default" && !ui.isUnassigned
          ? {
              backgroundColor: `${ui.themeColor}15`,
              color: ui.themeColor,
              borderColor: `${ui.themeColor}40`,
            }
          : undefined
      }
    >
      {ui.avatarUrl && !ui.isUnassigned ? (
        <img
          src={ui.avatarUrl}
          alt={ui.label}
          className="w-4 h-4 rounded-full object-cover shrink-0 border border-white/40"
        />
      ) : (
        <span
          className="w-4 h-4 rounded-full flex items-center justify-center shrink-0 text-white"
          style={{ backgroundColor: ui.isUnassigned ? "#94a3b8" : ui.themeColor }}
        >
          <User className="w-2.5 h-2.5" />
        </span>
      )}
      <span>{ui.label}</span>
      {ui.japaneseName && (
        <span className="font-japanese font-medium opacity-80">
          ({ui.japaneseName})
        </span>
      )}
      {!ui.isUnassigned && ui.rawLabel && (
        <span className="font-mono text-[10px] opacity-65">[{ui.rawLabel}]</span>
      )}
    </span>
  );
}

interface ReportVideoContextProps {
  report: CuratorReportDetailDto;
  videoViewMode: DetailViewMode;
  onViewModeChange: (mode: DetailViewMode) => void;
  hasVideoDiff: boolean;
}

export function ReportVideoContext({
  report,
  videoViewMode,
  onViewModeChange,
  hasVideoDiff,
}: ReportVideoContextProps) {
  const liveV = report.videoContext;
  const snapV = report.reportedSnapshot;
  const isFrozenAfter =
    (report.status === "Resolved" || report.status === "Dismissed") &&
    Boolean(report.resolvedSnapshot);
  const afterColumnLabel = isFrozenAfter ? "Sau (Lúc chốt vé)" : "Sau (Hiện tại)";
  const afterToggleLabel = isFrozenAfter ? "Lúc chốt vé" : "Hiện tại (Sau sửa)";
  const hasLiveV = Boolean(liveV);
  const hasSnapV = Boolean(
    snapV &&
      (snapV.originalSentenceJp ||
        snapV.subtitleVn ||
        snapV.startTimeSeconds != null ||
        snapV.expression ||
        snapV.targetToken ||
        hasAnySpeakerMetadata(snapV))
  );

  const liveStart = liveV?.startTimeSeconds ?? liveV?.videoTimestamp ?? 0;
  const liveEnd = liveV?.endTimeSeconds ?? liveStart + 5;
  const snapStart = snapV?.startTimeSeconds ?? liveStart;
  const snapEnd = snapV?.endTimeSeconds ?? liveEnd;

  const liveJp = liveV?.originalSubtitleJp || "";
  const snapJp = snapV?.originalSentenceJp || "";
  const liveVn = liveV?.originalSubtitleVn || "";
  const snapVn = snapV?.subtitleVn || "";

  const liveExpr = liveV?.expression || liveV?.targetToken || "";
  const snapExpr = snapV?.expression || snapV?.targetToken || "";
  const liveReading = liveV?.reading || "";
  const snapReading = snapV?.reading || "";
  const liveMeaning = liveV?.meaning || "";
  const snapMeaning = snapV?.meaning || "";
  const liveStartIdx = liveV?.startTokenIndex;
  const liveEndIdx = liveV?.endTokenIndex;
  const snapStartIdx = snapV?.startTokenIndex;
  const snapEndIdx = snapV?.endTokenIndex;

  const hasFullSnapV = snapV?.startTimeSeconds != null;

  const timingChanged =
    hasLiveV &&
    hasSnapV &&
    snapV?.startTimeSeconds != null &&
    snapV?.endTimeSeconds != null &&
    (Math.abs(liveStart - snapStart) > 0.05 ||
      Math.abs(liveEnd - snapEnd) > 0.05);

  const jpChanged =
    hasLiveV &&
    hasSnapV &&
    (hasFullSnapV || snapV?.originalSentenceJp != null) &&
    liveJp.trim() !== snapJp.trim();
  const vnChanged =
    hasLiveV &&
    hasSnapV &&
    (hasFullSnapV || snapV?.subtitleVn != null) &&
    liveVn.trim() !== snapVn.trim();

  const tokenRangeChanged =
    hasLiveV &&
    hasSnapV &&
    report.targetType === "LearningUnit" &&
    snapStartIdx != null &&
    snapEndIdx != null &&
    (liveStartIdx !== snapStartIdx || liveEndIdx !== snapEndIdx);

  const unitMeaningChanged =
    hasLiveV &&
    hasSnapV &&
    report.targetType === "LearningUnit" &&
    (((hasFullSnapV || snapV?.expression != null || snapV?.targetToken != null) &&
      liveExpr.trim() !== snapExpr.trim()) ||
      ((hasFullSnapV || snapV?.reading != null) &&
        liveReading.trim() !== snapReading.trim()) ||
      ((hasFullSnapV || snapV?.meaning != null) &&
        liveMeaning.trim() !== snapMeaning.trim()));

  const unitChanged = tokenRangeChanged || unitMeaningChanged;

  const liveOovExpr = (liveV?.expression || "").trim();
  const liveOovReading = (liveV?.reading || "").trim();
  const liveOovMeaning = (liveV?.meaning || "").trim();
  const snapOovExpr = (snapV?.expression || "").trim();
  const snapOovReading = (snapV?.reading || "").trim();
  const snapOovMeaning = (snapV?.meaning || "").trim();
  const oovVocabChanged =
    hasLiveV &&
    hasSnapV &&
    report.category === "Oov" &&
    (liveOovExpr !== snapOovExpr ||
      liveOovReading !== snapOovReading ||
      liveOovMeaning !== snapOovMeaning);

  const isWrongSpeaker = report.category === "WrongSpeaker";
  const speakerChanged =
    hasLiveV &&
    hasSnapV &&
    report.targetType === "TranscriptSegment" &&
    haveSpeakersChanged(snapV, liveV, isWrongSpeaker);
  const showSpeakerBlock =
    isWrongSpeaker ||
    speakerChanged ||
    hasAnySpeakerMetadata(liveV) ||
    hasAnySpeakerMetadata(snapV);

  const effectiveVideoMode: DetailViewMode =
    !hasLiveV && hasSnapV
      ? "snapshot"
      : hasVideoDiff
      ? videoViewMode
      : "current";

  const activeStart = effectiveVideoMode === "snapshot" ? snapStart : liveStart;
  const activeEnd = effectiveVideoMode === "snapshot" ? snapEnd : liveEnd;
  const activeTsFormatted =
    effectiveVideoMode === "snapshot"
      ? formatSecondsMmSs(snapStart)
      : liveV?.videoTimestampFormatted || formatSecondsMmSs(liveStart);
  const activeJp = effectiveVideoMode === "snapshot" ? snapJp : liveJp || snapJp;
  const activeVn = effectiveVideoMode === "snapshot" ? snapVn : liveVn || snapVn;
  const activeExpr =
    effectiveVideoMode === "snapshot" ? snapExpr : liveExpr || snapExpr;
  const activeReading =
    effectiveVideoMode === "snapshot" ? snapReading : liveReading || snapReading;
  const activeMeaning =
    effectiveVideoMode === "snapshot" ? snapMeaning : liveMeaning || snapMeaning;
  const activeStartIdx =
    effectiveVideoMode === "snapshot"
      ? snapStartIdx
      : hasLiveV
      ? liveStartIdx
      : snapStartIdx;
  const activeEndIdx =
    effectiveVideoMode === "snapshot"
      ? snapEndIdx
      : hasLiveV
      ? liveEndIdx
      : snapEndIdx;

  const activeVideoTitle =
    liveV?.videoTitle || snapV?.videoTitle || "Video bài học";

  const isOov = report.category === "Oov";
  const oovStartIdx =
    effectiveVideoMode === "snapshot"
      ? snapV?.startCharIndex ?? report.startCharIndex ?? snapStartIdx
      : report.startCharIndex ?? snapV?.startCharIndex ?? liveStartIdx;
  const oovEndIdx =
    effectiveVideoMode === "snapshot"
      ? snapV?.endCharIndex ?? report.endCharIndex ?? snapEndIdx
      : report.endCharIndex ?? snapV?.endCharIndex ?? liveEndIdx;
  const oovText =
    report.selectedOovText ||
    snapV?.selectedOovText ||
    (activeJp &&
    typeof oovStartIdx === "number" &&
    typeof oovEndIdx === "number" &&
    oovStartIdx >= 0 &&
    oovEndIdx > oovStartIdx &&
    oovEndIdx <= activeJp.length
      ? activeJp.slice(oovStartIdx, oovEndIdx)
      : "");

  const effectiveStartIdx = isOov ? oovStartIdx : activeStartIdx;
  const effectiveEndIdx = isOov ? oovEndIdx : activeEndIdx;
  const effectiveWord = isOov
    ? oovText
    : effectiveVideoMode === "snapshot"
    ? snapV?.targetToken || activeExpr
    : liveV?.targetToken || activeExpr;

  const hasHighlightBounds =
    typeof effectiveStartIdx === "number" &&
    typeof effectiveEndIdx === "number" &&
    effectiveEndIdx > effectiveStartIdx;

  const showTargetUnitHighlight =
    (Boolean(effectiveWord) || hasHighlightBounds) &&
    (report.targetType === "LearningUnit" ||
      report.category === "IncorrectMatching" ||
      isOov);

  const sourceBadge = formatVideoSourceBadge(
    report.videoSourceType || liveV?.videoSourceType || snapV?.videoSourceType
  );

  const totalVideoSeconds = liveV?.videoDurationSeconds ?? 0;
  const segmentLeftPct =
    totalVideoSeconds > 0
      ? Math.min(100, Math.max(0, (activeStart / totalVideoSeconds) * 100))
      : 0;
  const segmentWidthPct =
    totalVideoSeconds > 0
      ? Math.min(
          100 - segmentLeftPct,
          Math.max(4, ((activeEnd - activeStart) / totalVideoSeconds) * 100)
        )
      : 100;

  const mediaNode = liveV?.videoUrl ? (
    <EmbeddedVideoClip
      key={`${effectiveVideoMode}-${activeStart.toFixed(2)}-${activeEnd.toFixed(2)}`}
      clip={{
        id: liveV.learningUnitId || "curation-clip",
        videoId: liveV.videoId,
        videoTitle: activeVideoTitle,
        videoThumbnail: liveV.videoThumbnail || "",
        videoUrl: liveV.videoUrl,
        startTimeSeconds: activeStart,
        endTimeSeconds: activeEnd,
        clipInterval: activeTsFormatted,
        timestamp: activeTsFormatted,
        loopStart: `${activeStart}`,
        loopEnd: `${activeEnd}`,
        subtitleJp: activeJp,
        sentenceTokens: [],
        sentenceRomaji: "",
        sentenceVi: activeVn,
        originalSentence: activeJp,
        translatedSentence: activeVn || undefined,
        startTokenIndex:
          showTargetUnitHighlight && hasHighlightBounds ? effectiveStartIdx : undefined,
        endTokenIndex:
          showTargetUnitHighlight && hasHighlightBounds ? effectiveEndIdx : undefined,
      }}
      targetWord={effectiveWord || undefined}
      autoPlay={false}
      minimalControls={false}
      hideCaption
    />
  ) : (
    <div className="h-full p-4 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80 space-y-3 text-xs flex flex-col justify-between">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          {liveV?.videoThumbnail ? (
            <img
              src={liveV.videoThumbnail}
              alt={activeVideoTitle}
              className="w-20 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-xl bg-slate-200/80 dark:bg-slate-700/80 flex items-center justify-center text-slate-500 dark:text-slate-300 shrink-0">
              <Video className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0">
            <span className="font-bold text-[#2D3436] dark:text-slate-100 block truncate">
              {activeVideoTitle}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Phân đoạn bị báo cáo: {activeStart.toFixed(1)}s → {activeEnd.toFixed(1)}s (
              {Math.max(0, activeEnd - activeStart).toFixed(1)}s)
              {liveV?.videoDurationFormatted
                ? ` • Tổng thời lượng ${liveV.videoDurationFormatted}`
                : ""}
            </span>
          </div>
        </div>
        <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/20 dark:border-[#7da78c]/45">
          {activeTsFormatted}
        </span>
      </div>

      {totalVideoSeconds > 0 && (
        <div className="space-y-1">
          <div className="relative h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div
              className="absolute top-0 bottom-0 rounded-full bg-[#5B8267]"
              style={{
                left: `${segmentLeftPct}%`,
                width: `${segmentWidthPct}%`,
              }}
            />
          </div>
          <div className="flex items-center justify-between text-[10.5px] font-mono text-slate-400">
            <span>00:00</span>
            <span>Vị trí phân đoạn trên toàn bộ video</span>
            <span>{liveV?.videoDurationFormatted}</span>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs space-y-4 p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3 flex-wrap pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="space-y-1">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <Video className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0]" />
            <span>Ngữ cảnh Video bài học &amp; Phụ đề</span>
          </h2>
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-bold text-[#2D3436] dark:text-slate-100">
              {activeVideoTitle}
            </p>
            {sourceBadge && (
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${sourceBadge.className}`}
              >
                {sourceBadge.label}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/20 dark:border-[#7da78c]/45">
            <Clock className="w-3.5 h-3.5" />
            <span>
              {formatSecondsPrecise(activeStart)} → {formatSecondsPrecise(activeEnd)}
            </span>
            <span className="opacity-70 font-normal">
              ({Math.max(0, activeEnd - activeStart).toFixed(1)}s)
            </span>
          </div>
          {liveV?.videoDurationFormatted && (
            <div className="inline-flex items-center gap-1 font-mono text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#18232e] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80">
              <Film className="w-3.5 h-3.5 text-slate-400" />
              <span>Tổng: {liveV.videoDurationFormatted}</span>
            </div>
          )}
        </div>
      </div>

      {/* Bộ chuyển đổi Trước ↔ Sau khi phân đoạn / từ vựng Video đã được chỉnh sửa */}
      {hasVideoDiff && (
        <div className="flex items-center justify-between gap-2 flex-wrap px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            <History className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />
            <span>Chế độ đối chiếu lịch sử chỉnh sửa:</span>
          </span>
          <div className="inline-flex items-center rounded-lg bg-white dark:bg-[#151f28] p-0.5 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => onViewModeChange("diff")}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                effectiveVideoMode === "diff"
                  ? "bg-[#5B8267] text-white shadow-2xs"
                  : "text-slate-600 dark:text-slate-300 hover:text-[#2D3436] dark:hover:text-white"
              }`}
            >
              So sánh Trước ↔ Sau
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("snapshot")}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                effectiveVideoMode === "snapshot"
                  ? "bg-[#5B8267] text-white shadow-2xs"
                  : "text-slate-600 dark:text-slate-300 hover:text-[#2D3436] dark:hover:text-white"
              }`}
            >
              Lúc báo cáo
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("current")}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                effectiveVideoMode === "current"
                  ? "bg-[#5B8267] text-white shadow-2xs"
                  : "text-slate-600 dark:text-slate-300 hover:text-[#2D3436] dark:hover:text-white"
              }`}
            >
              {afterToggleLabel}
            </button>
          </div>
        </div>
      )}

      {/* CHẾ ĐỘ SO SÁNH TRƯỚC ↔ SAU HOẶC XEM SONG SONG MEDIA + PHỤ ĐỀ */}
      {effectiveVideoMode === "diff" && hasVideoDiff ? (
        <div className="space-y-4">
          {mediaNode}
          <div className="space-y-3.5">
          {showSpeakerBlock && (
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                Nhân vật được gán {speakerChanged ? "(Đã chỉnh sửa)" : "(Không đổi)"}:
              </span>
              {speakerChanged ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900/60 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 block">
                      Trước (Lúc báo cáo)
                    </span>
                    <div>
                      <SpeakerBadgeInline speaker={snapV} tone="before" />
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/25 dark:border-[#7da78c]/45 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#3d654a] dark:text-[#b5dec0] block">
                      {afterColumnLabel}
                    </span>
                    <div>
                      <SpeakerBadgeInline speaker={liveV} tone="after" />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80">
                  <SpeakerBadgeInline speaker={liveV ?? snapV} />
                </div>
              )}
              {isWrongSpeaker && (
                <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/70 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  <Info className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0] shrink-0 mt-0.5" />
                  <span>
                    Lưu ý: Việc đổi nhân vật sẽ áp dụng cho các trích đoạn Shadowing tạo mới; các trích đoạn Shadowing đã tạo trước đó không tự động thay đổi.
                  </span>
                </div>
              )}
            </div>
          )}

          {timingChanged && (
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                Mốc thời gian &amp; Thời lượng (Đã chỉnh sửa):
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900/60 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 block">
                    Trước (Lúc báo cáo)
                  </span>
                  <div className="font-mono font-bold text-rose-950 dark:text-rose-100">
                    {snapStart.toFixed(2)}s → {snapEnd.toFixed(2)}s (
                    {Math.max(0, snapEnd - snapStart).toFixed(1)}s)
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/25 dark:border-[#7da78c]/45 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#3d654a] dark:text-[#b5dec0] block">
                    {afterColumnLabel}
                  </span>
                  <div className="font-mono font-bold text-[#233b2b] dark:text-[#d9ebe0]">
                    {liveStart.toFixed(2)}s → {liveEnd.toFixed(2)}s (
                    {Math.max(0, liveEnd - liveStart).toFixed(1)}s)
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Lời thoại tiếng Nhật {jpChanged ? "(Đã chỉnh sửa)" : "(Không đổi)"}:
            </span>
            {jpChanged ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <div className="p-3.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900/60 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 block">
                    Trước (Lúc báo cáo)
                  </span>
                  <p className="font-japanese text-sm font-bold text-rose-950 dark:text-rose-100 leading-relaxed">
                    {snapJp
                      ? showTargetUnitHighlight
                        ? renderHighlightedSentence(
                            snapJp,
                            isOov ? oovText : snapV?.targetToken || snapExpr,
                            isOov
                              ? snapV?.startCharIndex ?? report.startCharIndex ?? snapStartIdx
                              : snapStartIdx,
                            isOov
                              ? snapV?.endCharIndex ?? report.endCharIndex ?? snapEndIdx
                              : snapEndIdx
                          )
                        : snapJp
                      : "—"}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/25 dark:border-[#7da78c]/45 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#3d654a] dark:text-[#b5dec0] block">
                    {afterColumnLabel}
                  </span>
                  <p className="font-japanese text-sm font-bold text-[#233b2b] dark:text-[#d9ebe0] leading-relaxed">
                    {liveJp
                      ? showTargetUnitHighlight
                        ? renderHighlightedSentence(
                            liveJp,
                            isOov ? oovText : liveV?.targetToken || liveExpr,
                            isOov ? undefined : liveStartIdx,
                            isOov ? undefined : liveEndIdx
                          )
                        : liveJp
                      : "—"}
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80">
                <p className="font-japanese text-sm font-bold text-[#2D3436] dark:text-slate-100 leading-relaxed">
                  {showTargetUnitHighlight
                    ? renderHighlightedSentence(
                        liveJp,
                        effectiveWord,
                        effectiveStartIdx,
                        effectiveEndIdx
                      )
                    : liveJp}
                </p>
              </div>
            )}
          </div>

          {(snapVn || liveVn) && (
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                Bản dịch tiếng Việt {vnChanged ? "(Đã chỉnh sửa)" : "(Không đổi)"}:
              </span>
              {vnChanged ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900/60 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 block">
                      Trước (Lúc báo cáo)
                    </span>
                    <p className="text-rose-950 dark:text-rose-100 leading-relaxed font-medium">
                      {snapVn || "(Trống)"}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/25 dark:border-[#7da78c]/45 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#3d654a] dark:text-[#b5dec0] block">
                      {afterColumnLabel}
                    </span>
                    <p className="text-[#233b2b] dark:text-[#d9ebe0] leading-relaxed font-medium">
                      {liveVn || "(Trống)"}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80 text-xs text-slate-800 dark:text-slate-200 font-medium">
                  {liveVn}
                </div>
              )}
            </div>
          )}

          {report.targetType === "LearningUnit" && (
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                Từ vựng mục tiêu {unitChanged ? "(Đã chỉnh sửa)" : "(Không đổi)"}:
              </span>
              {unitChanged ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900/60 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 block">
                      Trước (Lúc báo cáo)
                    </span>
                    <div className="font-japanese font-bold text-rose-950 dark:text-rose-100">
                      {snapV?.targetToken || snapExpr || "—"}
                      {snapReading && (
                        <span className="ml-1.5 font-normal text-rose-800 dark:text-rose-200">
                          ({snapReading})
                        </span>
                      )}
                    </div>
                    {snapMeaning && (
                      <p className="text-rose-900/90 dark:text-rose-200 italic">
                        Nghĩa: {snapMeaning}
                      </p>
                    )}
                  </div>
                  <div className="p-3 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/25 dark:border-[#7da78c]/45 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#3d654a] dark:text-[#b5dec0] block">
                      {afterColumnLabel}
                    </span>
                    <div className="font-japanese font-bold text-[#233b2b] dark:text-[#d9ebe0]">
                      {liveExpr || "—"}
                      {liveReading && (
                        <span className="ml-1.5 font-normal text-[#3d654a] dark:text-[#b5dec0]">
                          ({liveReading})
                        </span>
                      )}
                    </div>
                    {liveMeaning && (
                      <p className="text-[#3d654a] dark:text-[#c7dccd] italic">
                        Nghĩa: {liveMeaning}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                activeExpr && (
                  <div className="p-3.5 rounded-xl bg-[#5B8267]/8 dark:bg-[#5B8267]/18 border border-[#5B8267]/25 dark:border-[#7da78c]/40 flex items-center justify-between gap-2 flex-wrap text-xs">
                    <div className="flex items-center gap-2 flex-wrap">
                      <BookOpen className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
                      <span className="font-bold text-[#5B8267] dark:text-[#b5dec0]">
                        Từ vựng mục tiêu:
                      </span>
                      <span className="font-japanese font-bold text-[#2D3436] dark:text-white px-2 py-0.5 rounded-lg bg-white dark:bg-[#151f28] border border-[#5B8267]/25">
                        {liveExpr}
                      </span>
                      {activeReading && (
                        <span className="font-japanese text-slate-600 dark:text-slate-300">
                          ({activeReading})
                        </span>
                      )}
                    </div>
                    {liveMeaning && (
                      <span className="text-slate-700 dark:text-slate-200 font-medium">
                        {liveMeaning}
                      </span>
                    )}
                  </div>
                )
              )}
            </div>
          )}

          {isOov && (oovText || (oovStartIdx != null && oovEndIdx != null)) && (
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                Từ mới (OOV) &amp; Bổ sung từ vựng{" "}
                {oovVocabChanged ? "(Đã bổ sung)" : "(Chưa gắn từ vựng)"}:
              </span>
              {oovVocabChanged ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900/60 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                        Trước (Lúc báo cáo)
                      </span>
                      {oovStartIdx != null && oovEndIdx != null && (
                        <span className="font-mono text-[10.5px] font-bold text-rose-700 dark:text-rose-300">
                          Index {oovStartIdx}–{oovEndIdx}
                        </span>
                      )}
                    </div>
                    <div className="font-japanese text-sm font-bold text-rose-950 dark:text-rose-100">
                      「{oovText || snapOovExpr || "—"}」
                      {snapOovReading && (
                        <span className="ml-1.5 text-xs font-normal text-rose-800 dark:text-rose-200">
                          ({snapOovReading})
                        </span>
                      )}
                    </div>
                    <p className="text-rose-900/90 dark:text-rose-200 italic">
                      {snapOovMeaning
                        ? `Nghĩa: ${snapOovMeaning}`
                        : "Chưa có trong từ điển / chưa gắn từ vựng vào câu thoại (OOV)."}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/25 dark:border-[#7da78c]/45 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#3d654a] dark:text-[#b5dec0]">
                        {afterColumnLabel}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#5B8267]/18 dark:bg-[#5B8267]/30 text-[#3d654a] dark:text-[#c7dccd]">
                        Đã bổ sung vào câu thoại
                      </span>
                    </div>
                    <div className="font-japanese text-sm font-bold text-[#233b2b] dark:text-[#d9ebe0]">
                      {liveOovExpr || oovText || "—"}
                      {liveOovReading && (
                        <span className="ml-1.5 text-xs font-normal text-[#3d654a] dark:text-[#b5dec0]">
                          ({liveOovReading})
                        </span>
                      )}
                    </div>
                    {liveOovMeaning ? (
                      <p className="text-[#3d654a] dark:text-[#c7dccd] font-medium">
                        Nghĩa: <strong className="text-[#233b2b] dark:text-white">{liveOovMeaning}</strong>
                      </p>
                    ) : (
                      <p className="text-[#3d654a]/80 dark:text-[#b5dec0] italic">
                        Chưa gắn từ vựng.
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-[#5B8267]/8 dark:bg-[#5B8267]/18 border border-[#5B8267]/25 dark:border-[#7da78c]/40 flex items-center justify-between gap-2 flex-wrap text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <BookOpen className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
                    <span className="font-bold text-[#5B8267] dark:text-[#b5dec0]">
                      Từ mới (OOV) khoanh vùng:
                    </span>
                    {oovText && (
                      <span className="font-japanese text-sm font-bold text-[#2D3436] dark:text-white px-2.5 py-0.5 rounded-lg bg-white dark:bg-[#151f28] border border-[#5B8267]/25">
                        「{oovText}」
                      </span>
                    )}
                  </div>
                  {oovStartIdx != null && oovEndIdx != null && (
                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-white dark:bg-[#151f28] text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45">
                      Index {oovStartIdx}–{oovEndIdx} ({Math.max(0, oovEndIdx - oovStartIdx)} ký tự)
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
          <div className="xl:col-span-7 min-w-0">{mediaNode}</div>

          <div className="xl:col-span-5 min-w-0 flex flex-col gap-3 justify-between">
            <div className="flex-1 p-4 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80 space-y-3 flex flex-col justify-center">
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                  {`Lời thoại tiếng Nhật${
                    effectiveVideoMode === "snapshot" ? " (Lúc báo cáo)" : ""
                  }:`}
                </span>
                <p className="font-japanese text-base font-bold text-[#2D3436] dark:text-slate-100 leading-relaxed">
                  {showTargetUnitHighlight
                    ? renderHighlightedSentence(
                        activeJp,
                        effectiveWord,
                        effectiveStartIdx,
                        effectiveEndIdx
                      )
                    : activeJp}
                </p>
              </div>

              {activeVn && (
                <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-700/70 space-y-1 text-xs">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                    {effectiveVideoMode === "snapshot"
                      ? "Bản dịch tiếng Việt lúc báo cáo:"
                      : "Bản dịch tiếng Việt hiện tại:"}
                  </span>
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
                    {activeVn}
                  </p>
                </div>
              )}

              {showSpeakerBlock && (
                <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-700/70 space-y-1.5 text-xs">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                    {effectiveVideoMode === "snapshot"
                      ? "Nhân vật lúc báo cáo:"
                      : "Nhân vật được gán:"}
                  </span>
                  <div>
                    <SpeakerBadgeInline
                      speaker={
                        effectiveVideoMode === "snapshot"
                          ? snapV
                          : liveV ?? snapV
                      }
                    />
                  </div>
                  {isWrongSpeaker && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      Đổi nhân vật sẽ áp dụng cho các trích đoạn Shadowing tạo mới (không ghi đè trích đoạn cũ).
                    </p>
                  )}
                </div>
              )}
            </div>

            {isOov && (oovText || (oovStartIdx != null && oovEndIdx != null)) && (() => {
              const modeExpr = effectiveVideoMode === "snapshot" ? snapOovExpr : liveOovExpr;
              const modeReading = effectiveVideoMode === "snapshot" ? snapOovReading : liveOovReading;
              const modeMeaning = effectiveVideoMode === "snapshot" ? snapOovMeaning : liveOovMeaning;
              const hasMappedVocab = Boolean(modeExpr || modeMeaning);

              return (
                <div className="p-3.5 rounded-xl bg-[#5B8267]/8 dark:bg-[#5B8267]/15 border border-[#5B8267]/25 dark:border-[#5B8267]/35 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <BookOpen className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
                      <span className="font-bold text-[#5B8267] dark:text-[#b5dec0]">
                        {hasMappedVocab
                          ? "Từ mới (OOV) đã bổ sung"
                          : "Từ mới (OOV) khoanh vùng"}
                        {effectiveVideoMode === "snapshot" ? " (Lúc báo cáo)" : ""}:
                      </span>
                      {(modeExpr || oovText) && (
                        <span className="font-japanese text-sm font-bold text-[#2D3436] dark:text-white px-2.5 py-0.5 rounded-lg bg-white dark:bg-[#151f28] border border-[#5B8267]/25">
                          「{modeExpr || oovText}」
                        </span>
                      )}
                      {modeReading && (
                        <span className="font-japanese text-slate-600 dark:text-slate-300">
                          ({modeReading})
                        </span>
                      )}
                    </div>
                    {oovStartIdx != null && oovEndIdx != null && (
                      <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-white dark:bg-[#151f28] text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45">
                        Index {oovStartIdx}–{oovEndIdx} ({Math.max(0, oovEndIdx - oovStartIdx)} ký tự)
                      </span>
                    )}
                  </div>
                  {modeMeaning ? (
                    <p className="text-slate-700 dark:text-slate-200 font-medium pl-6">
                      Nghĩa:{" "}
                      <strong className="text-[#2D3436] dark:text-white">
                        {modeMeaning}
                      </strong>
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 italic pl-6">
                      Chưa có từ vựng trong từ điển / chưa gắn vào câu thoại.
                    </p>
                  )}
                </div>
              );
            })()}

            {!isOov && showTargetUnitHighlight && activeExpr && (
              <div className="p-3.5 rounded-xl bg-[#5B8267]/8 dark:bg-[#5B8267]/15 border border-[#5B8267]/25 dark:border-[#5B8267]/35 space-y-1.5 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <BookOpen className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
                  <span className="font-bold text-[#5B8267] dark:text-[#b5dec0]">
                    Từ vựng mục tiêu
                    {effectiveVideoMode === "snapshot" ? " (Lúc báo cáo)" : ""}:
                  </span>
                  <span className="font-japanese text-sm font-bold text-[#2D3436] dark:text-white px-2.5 py-0.5 rounded-lg bg-white dark:bg-[#151f28] border border-[#5B8267]/25">
                    {effectiveVideoMode === "snapshot"
                      ? snapV?.targetToken || activeExpr
                      : activeExpr}
                  </span>
                  {activeReading && (
                    <span className="font-japanese text-slate-600 dark:text-slate-300">
                      ({activeReading})
                    </span>
                  )}
                </div>
                {activeMeaning && (
                  <p className="text-slate-700 dark:text-slate-200 font-medium pl-6">
                    Nghĩa:{" "}
                    <strong className="text-[#2D3436] dark:text-white">
                      {activeMeaning}
                    </strong>
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
