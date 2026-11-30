"use client";

import React from "react";
import {
  AlertTriangle,
  BookOpen,
  HelpCircle,
  History,
} from "lucide-react";
import { CuratorReportDetailDto } from "@/types/curation";
import { stripHtmlToPlainText } from "@/lib/html-utils";
import {
  DetailViewMode,
  parseCuratorAnswerOptions,
} from "./report-detail-helpers";

interface ReportQuestionContextProps {
  report: CuratorReportDetailDto;
  isReportClosed: boolean;
  questionViewMode: DetailViewMode;
  onViewModeChange: (mode: DetailViewMode) => void;
  hasSnapshotDiff: boolean;
}

export function ReportQuestionContext({
  report,
  isReportClosed,
  questionViewMode,
  onViewModeChange,
  hasSnapshotDiff,
}: ReportQuestionContextProps) {
  const liveQ = report.questionContext;
  const snapQ = report.reportedSnapshot;
  const isFrozenAfter = isReportClosed && Boolean(report.resolvedSnapshot);
  const afterColumnLabel = isFrozenAfter ? "Sau (Lúc chốt vé)" : "Sau (Hiện tại)";
  const afterToggleLabel = isFrozenAfter ? "Lúc chốt vé" : "Hiện tại (Sau sửa)";

  const liveAnswers = parseCuratorAnswerOptions(liveQ?.answers);
  const snapAnswers = parseCuratorAnswerOptions(snapQ?.answers);
  const liveExplanation = stripHtmlToPlainText(liveQ?.explanation);
  const snapExplanation = stripHtmlToPlainText(snapQ?.explanation);

  const hasSnapshot = Boolean(
    snapQ &&
      (snapQ.questionTitle || snapAnswers.length > 0 || snapExplanation)
  );
  const hasLive = Boolean(liveQ);

  const questionChanged =
    hasLive &&
    hasSnapshot &&
    (liveQ?.question || "").trim() !== (snapQ?.questionTitle || "").trim();
  const answersChanged =
    hasLive &&
    hasSnapshot &&
    JSON.stringify(liveAnswers) !== JSON.stringify(snapAnswers);
  const correctChanged =
    hasLive &&
    hasSnapshot &&
    (liveQ?.correctAnswer || "").trim().toLowerCase() !==
      (snapQ?.correctAnswer || "").trim().toLowerCase();
  const explanationChanged =
    hasLive && hasSnapshot && liveExplanation.trim() !== snapExplanation.trim();

  const effectiveMode: DetailViewMode =
    !hasLive && hasSnapshot
      ? "snapshot"
      : hasSnapshotDiff
      ? questionViewMode
      : "current";

  const activeQuestionText =
    effectiveMode === "snapshot"
      ? snapQ?.questionTitle || ""
      : liveQ?.question || snapQ?.questionTitle || "";
  const activeTypeCode =
    effectiveMode === "snapshot"
      ? snapQ?.questionTypeCode || "SINGLE_CHOICE"
      : liveQ?.questionTypeCode || snapQ?.questionTypeCode || "SINGLE_CHOICE";
  const parsedAnswers = effectiveMode === "snapshot" ? snapAnswers : liveAnswers;
  const activeCorrectAnswer =
    effectiveMode === "snapshot"
      ? snapQ?.correctAnswer || ""
      : liveQ?.correctAnswer || snapQ?.correctAnswer || "";
  const activeExplanation =
    effectiveMode === "snapshot" ? snapExplanation : liveExplanation;

  const vocabExpression =
    effectiveMode === "snapshot"
      ? snapQ?.expression || liveQ?.expression || ""
      : liveQ?.expression || snapQ?.expression || "";
  const vocabReading =
    effectiveMode === "snapshot"
      ? snapQ?.reading || liveQ?.reading || ""
      : liveQ?.reading || snapQ?.reading || "";
  const vocabMeaning =
    effectiveMode === "snapshot"
      ? snapQ?.meaning || liveQ?.meaning || ""
      : liveQ?.meaning || snapQ?.meaning || "";

  const textFrequency = new Map<string, number>();
  parsedAnswers.forEach((a) => {
    const norm = a.ansText.trim().toLowerCase();
    textFrequency.set(norm, (textFrequency.get(norm) || 0) + 1);
  });

  return (
    <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs space-y-4 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2 flex-wrap pb-3 border-b border-slate-100 dark:border-slate-800">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
          <HelpCircle className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0]" />
          <span>Câu hỏi kiểm tra</span>
        </h2>
        <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45">
          {activeTypeCode}
        </span>
      </div>

      {/* Bộ chuyển đổi Trước ↔ Sau khi đã có snapshot và nội dung thay đổi */}
      {hasSnapshotDiff && (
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
                effectiveMode === "diff"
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
                effectiveMode === "snapshot"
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
                effectiveMode === "current"
                  ? "bg-[#5B8267] text-white shadow-2xs"
                  : "text-slate-600 dark:text-slate-300 hover:text-[#2D3436] dark:hover:text-white"
              }`}
            >
              {afterToggleLabel}
            </button>
          </div>
        </div>
      )}

      {/* Khối Từ Vựng Gốc Gắn Với Câu Hỏi (Knowledge Meaning Reference) */}
      {(vocabExpression || vocabMeaning) && (
        <div className="p-3.5 rounded-xl bg-[#5B8267]/8 dark:bg-[#5B8267]/15 border border-[#5B8267]/25 dark:border-[#5B8267]/35 flex items-center justify-between gap-3 flex-wrap text-xs">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#5B8267] dark:text-[#b5dec0]">
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Từ vựng mục tiêu:</span>
            </span>
            {vocabExpression && (
              <span className="font-japanese text-sm font-bold text-[#2D3436] dark:text-white px-2.5 py-0.5 rounded-lg bg-white dark:bg-[#151f28] border border-[#5B8267]/25">
                {vocabExpression}
              </span>
            )}
            {vocabReading && (
              <span className="font-japanese text-slate-600 dark:text-slate-300 font-medium">
                ({vocabReading})
              </span>
            )}
          </div>
          {vocabMeaning && (
            <span className="text-slate-700 dark:text-slate-200 font-medium">
              Nghĩa gốc: <strong className="font-semibold text-[#2D3436] dark:text-white">{vocabMeaning}</strong>
            </span>
          )}
        </div>
      )}

      {/* CHẾ ĐỘ SO SÁNH TRƯỚC ↔ SAU (DIFF VIEW) */}
      {effectiveMode === "diff" && hasSnapshotDiff ? (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Câu hỏi {questionChanged ? "(Đã chỉnh sửa)" : "(Không đổi)"}:
            </span>
            {questionChanged ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <div className="p-3.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900/60 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 block">
                    Trước (Lúc báo cáo)
                  </span>
                  <div className="text-sm font-semibold text-rose-950 dark:text-rose-100 font-japanese leading-relaxed">
                    {snapQ?.questionTitle || "—"}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/25 dark:border-[#7da78c]/45 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#3d654a] dark:text-[#b5dec0] block">
                    {afterColumnLabel}
                  </span>
                  <div className="text-sm font-semibold text-[#233b2b] dark:text-[#d9ebe0] font-japanese leading-relaxed">
                    {liveQ?.question || "—"}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-sm font-bold text-[#2D3436] dark:text-slate-100 p-3.5 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80 font-japanese">
                {liveQ?.question}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Các phương án &amp; Đáp án đúng{" "}
              {answersChanged || correctChanged ? "(Đã chỉnh sửa)" : "(Không đổi)"}:
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <div className="p-3.5 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/60 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 block">
                  Trước (Lúc báo cáo) — Đáp án: {snapQ?.correctAnswer || "—"}
                </span>
                <div className="space-y-1.5">
                  {snapAnswers.map((a, i) => {
                    const isSnapCorrect =
                      (snapQ?.correctAnswer || "").trim().toLowerCase() ===
                        a.ansId.trim().toLowerCase() ||
                      (snapQ?.correctAnswer || "").trim().toLowerCase() ===
                        a.ansText.trim().toLowerCase();
                    return (
                      <div
                        key={i}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-2 ${
                          isSnapCorrect
                            ? "bg-rose-100/80 dark:bg-rose-900/40 border-rose-300 dark:border-rose-700 font-bold text-rose-950 dark:text-rose-100"
                            : "bg-white dark:bg-[#18232e] border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        <span className="font-mono font-bold">{a.ansId}.</span>
                        <span className="font-japanese">{a.ansText}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#5B8267]/8 dark:bg-[#5B8267]/18 border border-[#5B8267]/25 dark:border-[#7da78c]/45 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#3d654a] dark:text-[#b5dec0] block">
                  {afterColumnLabel} — Đáp án: {liveQ?.correctAnswer || "—"}
                </span>
                <div className="space-y-1.5">
                  {liveAnswers.map((a, i) => {
                    const isLiveCorrect =
                      (liveQ?.correctAnswer || "").trim().toLowerCase() ===
                        a.ansId.trim().toLowerCase() ||
                      (liveQ?.correctAnswer || "").trim().toLowerCase() ===
                        a.ansText.trim().toLowerCase();
                    return (
                      <div
                        key={i}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-2 ${
                          isLiveCorrect
                            ? "bg-[#5B8267]/18 dark:bg-[#5B8267]/30 border-[#5B8267]/45 dark:border-[#7da78c]/65 font-bold text-[#233b2b] dark:text-[#d9ebe0]"
                            : "bg-white dark:bg-[#18232e] border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        <span className="font-mono font-bold">{a.ansId}.</span>
                        <span className="font-japanese">{a.ansText}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {(snapExplanation || liveExplanation) && (
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                Giải thích câu hỏi{" "}
                {explanationChanged ? "(Đã chỉnh sửa)" : "(Không đổi)"}:
              </span>
              {explanationChanged ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900/60 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 block">
                      Trước (Lúc báo cáo)
                    </span>
                    <p className="text-rose-950 dark:text-rose-100 whitespace-pre-line leading-relaxed">
                      {snapExplanation || "(Trống)"}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/25 dark:border-[#7da78c]/45 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#3d654a] dark:text-[#b5dec0] block">
                      {afterColumnLabel}
                    </span>
                    <p className="text-[#233b2b] dark:text-[#d9ebe0] whitespace-pre-line leading-relaxed">
                      {liveExplanation || "(Trống)"}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                  {liveExplanation}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Câu hỏi{effectiveMode === "snapshot" ? " (Bản gốc lúc báo cáo)" : ""}:
            </span>
            <div className="text-base font-bold text-[#2D3436] dark:text-slate-100 p-4 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80 leading-relaxed font-japanese">
              {activeQuestionText}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Các phương án lựa chọn:
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {parsedAnswers.map(({ ansId, ansText }, idx) => {
                const isCorrect =
                  activeCorrectAnswer !== "" &&
                  (ansId.trim().toLowerCase() ===
                    activeCorrectAnswer.trim().toLowerCase() ||
                    ansText.trim().toLowerCase() ===
                      activeCorrectAnswer.trim().toLowerCase());
                const isDuplicate =
                  (textFrequency.get(ansText.trim().toLowerCase()) || 0) > 1;
                const isWrongKeyReported =
                  report.category === "WrongAnswerKey" &&
                  isCorrect &&
                  (!isReportClosed || effectiveMode === "snapshot");

                return (
                  <div
                    key={idx}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 text-xs font-medium transition-all ${
                      isDuplicate
                        ? "bg-rose-50/70 dark:bg-rose-950/30 border-rose-400 dark:border-rose-700 text-rose-950 dark:text-rose-200"
                        : isCorrect
                        ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/15 border-[#5B8267] ring-1 ring-[#5B8267]/25 text-[#2D3436] dark:text-slate-100 font-semibold"
                        : "bg-slate-50 dark:bg-[#18232e] border-slate-200/80 dark:border-slate-700/80 text-slate-800 dark:text-slate-200"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-6 h-6 shrink-0 rounded-lg flex items-center justify-center font-bold text-xs ${
                          isDuplicate
                            ? "bg-rose-600 text-white"
                            : isCorrect
                            ? "bg-[#5B8267] text-white"
                            : "bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {ansId}
                      </span>
                      <span className="font-japanese text-sm break-words">
                        {ansText}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                      {isDuplicate && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-100/80 dark:bg-rose-900/60 px-2 py-0.5 rounded-md border border-rose-300 dark:border-rose-800">
                          <AlertTriangle className="w-3 h-3" />
                          <span>Trùng lặp</span>
                        </span>
                      )}
                      {isCorrect && (
                        <span className="text-[11px] font-semibold text-[#3d654a] dark:text-[#b5dec0] bg-[#5B8267]/15 dark:bg-[#5B8267]/25 border border-[#5B8267]/25 dark:border-[#7da78c]/45 px-2 py-0.5 rounded-md">
                          Đáp án hệ thống
                        </span>
                      )}
                      {isWrongKeyReported && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-100 dark:bg-rose-900/70 px-2 py-0.5 rounded-md border border-rose-300 dark:border-rose-800">
                          <AlertTriangle className="w-3 h-3" />
                          <span>Bị phản ánh</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {activeExplanation && (
            <div
              className={`p-3.5 rounded-xl border space-y-1 text-xs ${
                report.category === "WrongExplanation"
                  ? "bg-amber-50/80 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800"
                  : "bg-slate-50 dark:bg-[#18232e] border-slate-200/80 dark:border-slate-700/80"
              }`}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span
                  className={`font-bold block ${
                    report.category === "WrongExplanation"
                      ? "text-amber-800 dark:text-amber-300"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {effectiveMode === "snapshot"
                    ? "Giải thích lúc báo cáo:"
                    : "Giải thích hiện tại:"}
                </span>
                {report.category === "WrongExplanation" &&
                  (!isReportClosed || effectiveMode === "snapshot") && (
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/60 px-2 py-0.5 rounded-md border border-amber-300 dark:border-amber-700">
                      <AlertTriangle className="w-3 h-3" />
                      <span>Nội dung giải thích bị khiếu nại</span>
                    </span>
                  )}
              </div>
              <p className="text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                {activeExplanation}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
