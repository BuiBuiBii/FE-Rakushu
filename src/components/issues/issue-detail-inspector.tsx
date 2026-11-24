"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Archive,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  History,
  Inbox,
  MessageCircle,
  MessageSquare,
  Mic,
  Sparkles,
  Trash2,
  User,
  UserCheck,
  Video,
  XCircle,
} from "lucide-react";
import { LearnerIssueHistoryDto } from "@/types/curation";
import { stripHtmlToPlainText } from "@/lib/html-utils";
import {
  formatCategoryVietnamese,
  formatDateTimeVi,
  formatSecondsMmSs,
  formatSpeakerDisplay,
  formatTargetType,
  hasAnySpeakerMetadata,
  haveSpeakersChanged,
  parseCuratorAnswerOptions,
  renderHighlightedSentence,
} from "@/lib/curation-helpers";
import { ISSUE_STATUS_META, normalizeIssueStatus } from "./issue-status";

interface IssueDetailInspectorProps {
  issue: LearnerIssueHistoryDto | null;
  deletingId: string | null;
  onWithdrawIssue: (id: string) => Promise<void>;
}

export function IssueDetailInspector({
  issue,
  deletingId,
  onWithdrawIssue,
}: IssueDetailInspectorProps) {
  if (!issue) {
    return (
      <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-10 text-center space-y-3 shadow-xs">
        <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-[#18232e] text-slate-400 flex items-center justify-center mx-auto">
          <Inbox className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-[#2D3436] dark:text-slate-200">
            Chọn một phản hồi để xem chi tiết
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
            Nội dung câu hỏi hoặc đoạn thoại gốc, góp ý của bạn và giải trình từ Ban giám tuyển sẽ hiển thị tại đây.
          </p>
        </div>
      </div>
    );
  }

  return (
    <IssueDetailInspectorBody
      key={issue.id}
      issue={issue}
      isDeleting={deletingId === issue.id}
      onWithdrawIssue={onWithdrawIssue}
    />
  );
}

function IssueDetailInspectorBody({
  issue,
  isDeleting,
  onWithdrawIssue,
}: {
  issue: LearnerIssueHistoryDto;
  isDeleting: boolean;
  onWithdrawIssue: (id: string) => Promise<void>;
}) {
  const normalizedStatus = normalizeIssueStatus(issue);
  const statusMeta = ISSUE_STATUS_META[normalizedStatus];
  const StatusIcon = statusMeta.icon;
  const targetInfo = formatTargetType(issue.targetType);
  const TargetIcon = targetInfo.icon;

  const isFinalized =
    normalizedStatus === "Resolved" || normalizedStatus === "Dismissed";
  const snap = issue.reportedSnapshot;
  const ctx = issue.targetContext;

  const [viewMode, setViewMode] = useState<"current" | "snapshot">(
    ctx ? "current" : "snapshot"
  );
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);

  const isArchivedQuestion =
    issue.targetType === "BankQuestion" &&
    isFinalized &&
    ctx?.isActive === false;

  return (
    <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
      {/* Header chi tiết báo cáo */}
      <div className="flex items-start justify-between gap-3 flex-wrap pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
              <TargetIcon className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#7ba989]" />
              <span>{targetInfo.label}</span>
            </span>

            <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-900">
              {formatCategoryVietnamese(issue.category)}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${statusMeta.badgeClass}`}
            >
              <StatusIcon className="w-3.5 h-3.5" />
              <span>{statusMeta.label}</span>
            </span>

            {isArchivedQuestion && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800">
                <Archive className="w-3.5 h-3.5" />
                <span>Đã gỡ khỏi ngân hàng đề</span>
              </span>
            )}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
            Gửi lúc: {formatDateTimeVi(issue.createdAt)}
            {issue.resolvedAt ? ` • Hoàn tất: ${formatDateTimeVi(issue.resolvedAt)}` : ""}
          </p>
        </div>

        {/* Rút lại phản hồi khi còn Pending */}
        {normalizedStatus === "Pending" && !confirmWithdraw && (
          <button
            type="button"
            onClick={() => setConfirmWithdraw(true)}
            disabled={isDeleting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-rose-200 dark:border-rose-900/70 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Rút lại phản hồi</span>
          </button>
        )}
      </div>

      {/* Hộp xác nhận rút lại inline */}
      {normalizedStatus === "Pending" && confirmWithdraw && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 flex items-center justify-between gap-3 flex-wrap text-xs">
          <span className="font-semibold text-rose-800 dark:text-rose-200">
            Xác nhận rút lại phản hồi này?
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmWithdraw(false)}
              disabled={isDeleting}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-700 dark:text-slate-200 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={() => onWithdrawIssue(issue.id)}
              disabled={isDeleting}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer disabled:opacity-60"
            >
              {isDeleting ? "Đang rút..." : "Xác nhận"}
            </button>
          </div>
        </div>
      )}

      {/* Nội dung học liệu được phản ánh */}
      <TargetContentBlock
        issue={issue}
        isFinalized={isFinalized}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        snap={snap}
        ctx={ctx}
      />

      {/* Góp ý của học viên */}
      <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80 space-y-1.5 text-xs">
        <div className="flex items-center gap-1.5 font-bold text-[#2D3436] dark:text-slate-100">
          <MessageSquare className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#7ba989]" />
          <span>Góp ý của bạn</span>
        </div>
        <p className="whitespace-pre-line text-slate-700 dark:text-slate-300 leading-relaxed pl-5">
          {issue.learnerFeedback || "Bạn không để lại nội dung ghi chú bổ sung."}
        </p>
      </div>

      {/* Phản hồi từ Ban giám tuyển / Trạng thái */}
      {issue.curatorNotes ? (
        <div
          className={`p-4 rounded-xl border text-xs leading-relaxed space-y-1.5 ${
            normalizedStatus === "Resolved"
              ? "bg-[#5B8267]/8 dark:bg-[#5B8267]/15 border-[#5B8267]/25 dark:border-[#5B8267]/40 text-[#2D3436] dark:text-slate-100"
              : normalizedStatus === "Dismissed"
              ? "bg-rose-50/70 dark:bg-rose-950/25 border-rose-200 dark:border-rose-900/60 text-rose-950 dark:text-rose-100"
              : "bg-slate-50 dark:bg-[#18232e] border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
          }`}
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 font-bold">
              {normalizedStatus === "Resolved" ? (
                <CheckCircle2 className="w-4 h-4 text-[#5B8267] dark:text-[#84b291] shrink-0" />
              ) : normalizedStatus === "Dismissed" ? (
                <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              ) : (
                <MessageCircle className="w-4 h-4 text-slate-500 shrink-0" />
              )}
              <span>Phản hồi từ Ban giám tuyển</span>
            </div>
            {issue.resolvedAt && (
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {formatDateTimeVi(issue.resolvedAt)}
              </span>
            )}
          </div>
          <p className="whitespace-pre-line font-medium pl-5.5">
            {issue.curatorNotes}
          </p>
        </div>
      ) : (
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80 flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
          <StatusIcon className="w-4 h-4 text-[#5B8267] dark:text-[#7ba989] shrink-0 mt-0.5" />
          <p className="leading-relaxed">{statusMeta.note}</p>
        </div>
      )}
    </div>
  );
}

function TargetContentBlock({
  issue,
  isFinalized,
  viewMode,
  onViewModeChange,
  snap,
  ctx,
}: {
  issue: LearnerIssueHistoryDto;
  isFinalized: boolean;
  viewMode: "current" | "snapshot";
  onViewModeChange: (mode: "current" | "snapshot") => void;
  snap: LearnerIssueHistoryDto["reportedSnapshot"];
  ctx: LearnerIssueHistoryDto["targetContext"];
}) {
  if (issue.targetType === "ShadowingAttempt") {
    const liveShadowing = ctx?.shadowingContext ?? null;
    const sessionId =
      liveShadowing?.sessionId ??
      ctx?.shadowingSessionId ??
      snap?.shadowingSessionId ??
      null;
    const attemptId =
      liveShadowing?.attemptId ?? ctx?.shadowingAttemptId ?? issue.targetId;
    const materialName =
      liveShadowing?.materialName ??
      ctx?.shadowingMaterialName ??
      snap?.shadowingMaterialName ??
      "Bài luyện Shadowing";
    const materialJapaneseName =
      liveShadowing?.materialJapaneseName ??
      snap?.shadowingMaterialJapaneseName ??
      null;
    const roleName =
      liveShadowing?.roleName ??
      ctx?.shadowingRoleName ??
      snap?.shadowingRoleName ??
      null;

    const aiOverall =
      liveShadowing?.automatedAssessment?.overallScore ??
      snap?.shadowingOverallScore ??
      ctx?.shadowingOverallScore ??
      null;
    const aiAcc =
      liveShadowing?.automatedAssessment?.accuracyScore ??
      snap?.shadowingAccuracyScore ??
      ctx?.shadowingAccuracyScore ??
      null;
    const aiPitch =
      liveShadowing?.automatedAssessment?.pitchSimilarityScore ??
      snap?.shadowingPitchSimilarityScore ??
      ctx?.shadowingPitchSimilarityScore ??
      null;
    const aiFeedback =
      liveShadowing?.automatedAssessment?.overallFeedback ??
      snap?.shadowingOverallFeedback ??
      null;

    const curatorAsm = isFinalized ? liveShadowing?.curatorAssessment ?? null : null;
    const hasCuratorResult = Boolean(curatorAsm);
    const scoreDelta =
      typeof aiOverall === "number" &&
      typeof curatorAsm?.overallScore === "number"
        ? curatorAsm.overallScore - aiOverall
        : null;

    return (
      <div className="space-y-3">
        <div className="rounded-xl bg-slate-50/90 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80 p-4 space-y-3">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#5B8267]/12 text-[#476852] dark:text-[#84b291] border border-[#5B8267]/25">
                  <Mic className="w-3 h-3" />
                  <span>Shadowing Attempt</span>
                </span>
                {roleName && (
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Vai: {roleName}
                  </span>
                )}
              </div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {materialName}
              </h4>
              {materialJapaneseName && (
                <p className="text-xs font-japanese text-slate-500 dark:text-slate-400">
                  {materialJapaneseName}
                </p>
              )}
            </div>

            {sessionId && attemptId && (
              <Link
                href={`/shadowing-sessions/${sessionId}/attempts/${attemptId}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#5B8267] hover:bg-[#4c6e57] text-white transition-colors shrink-0"
              >
                <span>Xem chi tiết bài Shadowing</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>

          <div
            className={`grid grid-cols-1 ${
              hasCuratorResult ? "sm:grid-cols-2" : ""
            } gap-3`}
          >
            {/* AI Baseline Score */}
            <div className="rounded-xl bg-white dark:bg-[#121920] border border-slate-200/80 dark:border-slate-800 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>{hasCuratorResult ? "Trước (AI chấm)" : "Kết quả AI lúc gửi yêu cầu"}</span>
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                <div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Tổng</div>
                  <div className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                    {typeof aiOverall === "number" ? `${aiOverall.toFixed(1)}đ` : "—"}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Phát âm</div>
                  <div className="text-sm font-bold text-sky-600 dark:text-sky-400">
                    {typeof aiAcc === "number" ? `${aiAcc.toFixed(1)}đ` : "—"}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Ngữ điệu</div>
                  <div className="text-sm font-bold text-amber-600 dark:text-amber-400">
                    {typeof aiPitch === "number" ? `${aiPitch.toFixed(1)}đ` : "—"}
                  </div>
                </div>
              </div>
              {aiFeedback && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed pt-1 border-t border-slate-100 dark:border-slate-800">
                  {aiFeedback}
                </p>
              )}
            </div>

            {/* Curator Reevaluation Result (only once finalized) */}
            {hasCuratorResult && curatorAsm && (
              <div className="rounded-xl bg-[#5B8267]/8 dark:bg-[#5B8267]/15 border border-[#5B8267]/30 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#395342] dark:text-[#84b291]">
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Sau (Curator thẩm định)</span>
                  </span>
                  {scoreDelta !== null && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10.5px] font-extrabold bg-white/80 dark:bg-[#121920] text-[#395342] dark:text-[#84b291] border border-[#5B8267]/25 tabular-nums">
                      <ArrowRight className="w-3 h-3" />
                      {scoreDelta >= 0 ? `+${scoreDelta.toFixed(1)}đ` : `${scoreDelta.toFixed(1)}đ`}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                  <div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Tổng</div>
                    <div className="text-sm font-extrabold text-[#395342] dark:text-[#84b291]">
                      {typeof curatorAsm.overallScore === "number"
                        ? `${curatorAsm.overallScore.toFixed(1)}đ`
                        : "—"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Phát âm</div>
                    <div className="text-sm font-bold text-sky-600 dark:text-sky-400">
                      {typeof curatorAsm.accuracyScore === "number"
                        ? `${curatorAsm.accuracyScore.toFixed(1)}đ`
                        : "—"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Ngữ điệu</div>
                    <div className="text-sm font-bold text-amber-600 dark:text-amber-400">
                      {typeof curatorAsm.pitchSimilarityScore === "number"
                        ? `${curatorAsm.pitchSimilarityScore.toFixed(1)}đ`
                        : "—"}
                    </div>
                  </div>
                </div>
                {curatorAsm.overallFeedback && (
                  <p className="text-[11px] text-slate-700 dark:text-slate-200 leading-relaxed pt-1 border-t border-[#5B8267]/20">
                    {curatorAsm.overallFeedback}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (issue.targetType === "BankQuestion") {
    const liveAnswers = parseCuratorAnswerOptions(ctx?.answers);
    const liveCorrect = ctx?.correctAnswer || "";
    const liveExplanation = stripHtmlToPlainText(ctx?.explanation);
    const liveQuestion =
      ctx?.questionTitle ||
      (!snap?.questionTitle && issue.targetTitle
        ? issue.targetTitle.replace(/^Câu hỏi:\s*/, "")
        : "");
    const hasLive = Boolean(
      ctx && (ctx.questionTitle || liveAnswers.length > 0 || liveExplanation)
    );

    const snapQuestion = snap?.questionTitle || "";
    const snapAnswers = parseCuratorAnswerOptions(snap?.answers);
    const snapCorrect = snap?.correctAnswer || "";
    const snapExplanation = stripHtmlToPlainText(snap?.explanation);
    const hasSnapshot = Boolean(
      snapQuestion || snapAnswers.length > 0 || snapExplanation
    );

    const hasChanged =
      hasLive &&
      hasSnapshot &&
      (liveQuestion.trim() !== snapQuestion.trim() ||
        liveCorrect.trim().toLowerCase() !== snapCorrect.trim().toLowerCase() ||
        liveExplanation.trim() !== snapExplanation.trim() ||
        JSON.stringify(liveAnswers) !== JSON.stringify(snapAnswers));

    const effectiveMode: "current" | "snapshot" = !isFinalized
      ? hasSnapshot
        ? "snapshot"
        : "current"
      : !hasLive && hasSnapshot
      ? "snapshot"
      : hasChanged
      ? viewMode
      : "current";

    const displayQuestion =
      effectiveMode === "snapshot" ? snapQuestion : liveQuestion;
    const displayAnswers =
      effectiveMode === "snapshot" ? snapAnswers : liveAnswers;
    const displayCorrect =
      effectiveMode === "snapshot" ? snapCorrect : liveCorrect;
    const displayExplanation =
      effectiveMode === "snapshot" ? snapExplanation : liveExplanation;
    const displayExpression =
      effectiveMode === "snapshot"
        ? snap?.expression || ctx?.expression
        : ctx?.expression || snap?.expression;
    const displayReading =
      effectiveMode === "snapshot"
        ? snap?.reading || ctx?.reading
        : ctx?.reading || snap?.reading;
    const displayMeaning =
      effectiveMode === "snapshot"
        ? snap?.meaning || ctx?.meaning
        : ctx?.meaning || snap?.meaning;

    if (!displayQuestion && displayAnswers.length === 0 && !displayExplanation) {
      return null;
    }

    const showDiffToggle = isFinalized && hasChanged;

    return (
      <div className="space-y-3">
        {showDiffToggle && (
          <DiffToggleBar
            effectiveMode={effectiveMode}
            status={issue.status}
            onChange={onViewModeChange}
          />
        )}

        {(displayExpression || displayMeaning) && (
          <div className="p-3 rounded-xl bg-[#5B8267]/8 dark:bg-[#5B8267]/15 border border-[#5B8267]/25 dark:border-[#5B8267]/35 flex items-center justify-between gap-2 flex-wrap text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <BookOpen className="w-4 h-4 text-[#5B8267] dark:text-[#7ba989] shrink-0" />
              <span className="font-bold text-[#5B8267] dark:text-[#7ba989]">
                Từ vựng mục tiêu:
              </span>
              {displayExpression && (
                <span className="font-japanese font-bold text-[#2D3436] dark:text-white px-2 py-0.5 rounded-lg bg-white dark:bg-[#151f28] border border-[#5B8267]/25">
                  {displayExpression}
                </span>
              )}
              {displayReading && (
                <span className="font-japanese text-slate-600 dark:text-slate-300">
                  ({displayReading})
                </span>
              )}
            </div>
            {displayMeaning && (
              <span className="text-slate-700 dark:text-slate-200 font-medium">
                {displayMeaning}
              </span>
            )}
          </div>
        )}

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Nội dung câu hỏi
            </span>
            {(ctx?.questionTypeCode || snap?.questionTypeCode) && (
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-[#5B8267]/10 dark:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#84b291] border border-[#5B8267]/20">
                {effectiveMode === "snapshot"
                  ? snap?.questionTypeCode || ctx?.questionTypeCode
                  : ctx?.questionTypeCode || snap?.questionTypeCode}
              </span>
            )}
          </div>

          {displayQuestion && (
            <p className="text-sm sm:text-base font-bold text-[#2D3436] dark:text-slate-100 leading-relaxed font-japanese">
              {displayQuestion}
            </p>
          )}

          {displayAnswers.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {displayAnswers.map(({ ansId, ansText }, idx) => {
                const isCorrect =
                  displayCorrect !== "" &&
                  (ansId.trim().toLowerCase() ===
                    displayCorrect.trim().toLowerCase() ||
                    ansText.trim().toLowerCase() ===
                      displayCorrect.trim().toLowerCase());
                return (
                  <div
                    key={idx}
                    className={`p-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                      isCorrect
                        ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border-[#5B8267]/40 text-[#2c4734] dark:text-[#a3c4ad] font-bold"
                        : "bg-white dark:bg-[#151f28] border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-5 h-5 rounded flex items-center justify-center font-mono font-bold text-[10px] shrink-0 ${
                          isCorrect
                            ? "bg-[#5B8267] text-white"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        {ansId}
                      </span>
                      <span className="font-japanese truncate">{ansText}</span>
                    </div>
                    {isCorrect && (
                      <span className="text-[10px] font-bold text-[#5B8267] dark:text-[#84b291] shrink-0">
                        Đáp án chuẩn
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {displayExplanation && (
            <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-700/70 space-y-1 text-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Giải thích
              </span>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {displayExplanation}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Video / LearningUnit
  const hasLive = Boolean(
    ctx &&
      (ctx.originalSentenceJp ||
        ctx.subtitleVn ||
        ctx.videoTitle ||
        ctx.startTimeSeconds != null)
  );
  const hasSnapshot = Boolean(
    snap &&
      (snap.originalSentenceJp ||
        snap.subtitleVn ||
        snap.videoTitle ||
        snap.startTimeSeconds != null)
  );

  const liveStart = ctx?.startTimeSeconds ?? null;
  const liveEnd = ctx?.endTimeSeconds ?? null;
  const snapStart = snap?.startTimeSeconds ?? null;
  const snapEnd = snap?.endTimeSeconds ?? null;

  const timingChanged =
    hasLive &&
    hasSnapshot &&
    liveStart != null &&
    liveEnd != null &&
    snapStart != null &&
    snapEnd != null &&
    (Math.abs(liveStart - snapStart) > 0.05 ||
      Math.abs(liveEnd - snapEnd) > 0.05);

  const jpChanged =
    hasLive &&
    hasSnapshot &&
    (ctx?.originalSentenceJp || "").trim() !==
      (snap?.originalSentenceJp || "").trim();

  const vnChanged =
    hasLive &&
    hasSnapshot &&
    (ctx?.subtitleVn || "").trim() !== (snap?.subtitleVn || "").trim();

  const unitChanged =
    hasLive &&
    hasSnapshot &&
    issue.targetType === "LearningUnit" &&
    ((ctx?.expression || ctx?.targetToken || "").trim() !==
      (snap?.expression || snap?.targetToken || "").trim() ||
      (ctx?.meaning || "").trim() !== (snap?.meaning || "").trim() ||
      (snap?.startTokenIndex != null &&
        ctx?.startTokenIndex !== snap.startTokenIndex) ||
      (snap?.endTokenIndex != null &&
        ctx?.endTokenIndex !== snap.endTokenIndex));

  const oovVocabChanged =
    hasLive &&
    hasSnapshot &&
    issue.category === "Oov" &&
    ((ctx?.expression || "").trim() !== (snap?.expression || "").trim() ||
      (ctx?.reading || "").trim() !== (snap?.reading || "").trim() ||
      (ctx?.meaning || "").trim() !== (snap?.meaning || "").trim());

  const isWrongSpeakerIssue = issue.category === "WrongSpeaker";
  const speakerChanged =
    hasLive &&
    hasSnapshot &&
    issue.targetType === "TranscriptSegment" &&
    haveSpeakersChanged(snap, ctx, isWrongSpeakerIssue);

  const hasChanged =
    timingChanged ||
    jpChanged ||
    vnChanged ||
    unitChanged ||
    oovVocabChanged ||
    speakerChanged;
  const effectiveMode: "current" | "snapshot" = !isFinalized
    ? hasSnapshot
      ? "snapshot"
      : "current"
    : !hasLive && hasSnapshot
    ? "snapshot"
    : hasChanged
    ? viewMode
    : "current";

  const displayVideoTitle =
    effectiveMode === "snapshot"
      ? snap?.videoTitle || ctx?.videoTitle || "Video bài học"
      : ctx?.videoTitle || snap?.videoTitle || "Video bài học";
  const displayStart =
    effectiveMode === "snapshot" ? snapStart : liveStart ?? snapStart;
  const displayEnd = effectiveMode === "snapshot" ? snapEnd : liveEnd ?? snapEnd;
  const displayTs =
    effectiveMode === "snapshot"
      ? snapStart != null
        ? formatSecondsMmSs(snapStart)
        : ""
      : ctx?.videoTimestampFormatted ||
        (liveStart ?? snapStart) != null
      ? formatSecondsMmSs(liveStart ?? snapStart)
      : "";
  const displayJp =
    effectiveMode === "snapshot"
      ? snap?.originalSentenceJp || ""
      : ctx?.originalSentenceJp || snap?.originalSentenceJp || "";
  const displayVn =
    effectiveMode === "snapshot"
      ? snap?.subtitleVn || ""
      : ctx?.subtitleVn || snap?.subtitleVn || "";
  const displayExpr =
    effectiveMode === "snapshot"
      ? snap?.expression || snap?.targetToken || ""
      : ctx?.expression || ctx?.targetToken || snap?.expression || "";
  const displayHighlight =
    effectiveMode === "snapshot"
      ? snap?.targetToken || snap?.expression || ""
      : ctx?.targetToken || ctx?.expression || "";
  const displayReading =
    effectiveMode === "snapshot"
      ? snap?.reading || ctx?.reading
      : ctx?.reading || snap?.reading;
  const displayMeaning =
    effectiveMode === "snapshot"
      ? snap?.meaning || ctx?.meaning
      : ctx?.meaning || snap?.meaning;
  const displayStartIdx =
    effectiveMode === "snapshot"
      ? snap?.startTokenIndex
      : ctx?.startTokenIndex ?? snap?.startTokenIndex;
  const displayEndIdx =
    effectiveMode === "snapshot"
      ? snap?.endTokenIndex
      : ctx?.endTokenIndex ?? snap?.endTokenIndex;

  const isOovIssue = issue.category === "Oov";
  const oovStartIdx =
    effectiveMode === "snapshot"
      ? snap?.startCharIndex ?? issue.startCharIndex
      : issue.startCharIndex ?? ctx?.startCharIndex ?? snap?.startCharIndex;
  const oovEndIdx =
    effectiveMode === "snapshot"
      ? snap?.endCharIndex ?? issue.endCharIndex
      : issue.endCharIndex ?? ctx?.endCharIndex ?? snap?.endCharIndex;
  const displayOovText =
    issue.selectedOovText ||
    snap?.selectedOovText ||
    ctx?.selectedOovText ||
    (displayJp &&
    typeof oovStartIdx === "number" &&
    typeof oovEndIdx === "number" &&
    oovStartIdx >= 0 &&
    oovEndIdx > oovStartIdx &&
    oovEndIdx <= displayJp.length
      ? displayJp.slice(oovStartIdx, oovEndIdx)
      : "");

  const effectiveHighlightWord = isOovIssue ? displayOovText : displayHighlight;
  const effectiveHighlightStart = isOovIssue ? oovStartIdx : displayStartIdx;
  const effectiveHighlightEnd = isOovIssue ? oovEndIdx : displayEndIdx;

  if (!displayJp && !displayVn && !displayVideoTitle) {
    return null;
  }

  const showTargetUnitHighlight =
    issue.targetType === "LearningUnit" ||
    issue.category === "IncorrectMatching" ||
    isOovIssue;

  return (
    <div className="space-y-3">
      {isFinalized && hasChanged && (
        <DiffToggleBar
          effectiveMode={effectiveMode}
          status={issue.status}
          onChange={onViewModeChange}
        />
      )}

      <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap pb-2.5 border-b border-slate-200/80 dark:border-slate-700/70">
          <div className="flex items-center gap-2 text-xs font-bold text-[#2D3436] dark:text-slate-100 min-w-0">
            <Video className="w-4 h-4 text-[#5B8267] dark:text-[#7ba989] shrink-0" />
            <span className="truncate">{displayVideoTitle}</span>
          </div>
          {(displayTs || displayStart != null) && (
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-[#5B8267]/10 dark:bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/20 shrink-0">
              <Clock className="w-3 h-3" />
              {displayTs && <span>Mốc {displayTs}</span>}
              {displayStart != null && (
                <span className="font-normal opacity-80">
                  ({displayStart.toFixed(1)}s → {(displayEnd ?? displayStart).toFixed(1)}s)
                </span>
              )}
            </div>
          )}
        </div>

        {displayJp && (
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              Lời thoại tiếng Nhật
            </span>
            <p className="font-japanese text-sm sm:text-base font-bold text-[#2D3436] dark:text-slate-100 leading-relaxed">
              {showTargetUnitHighlight
                ? renderHighlightedSentence(
                    displayJp,
                    effectiveHighlightWord,
                    effectiveHighlightStart,
                    effectiveHighlightEnd
                  )
                : displayJp}
            </p>
          </div>
        )}

        {(isWrongSpeakerIssue ||
          speakerChanged ||
          hasAnySpeakerMetadata(effectiveMode === "snapshot" ? snap : ctx)) &&
          (() => {
            const activeSpeakerSource =
              effectiveMode === "snapshot" ? snap : ctx ?? snap;
            const speakerUi = formatSpeakerDisplay(activeSpeakerSource);
            const isPostResolveChanged =
              isFinalized && speakerChanged && effectiveMode === "current";
            const snapSpeakerUi = speakerChanged
              ? formatSpeakerDisplay(snap)
              : null;

            return (
              <div
                className={`pt-2.5 border-t border-slate-200/80 dark:border-slate-700/70 flex items-center justify-between gap-2 flex-wrap text-xs ${
                  isPostResolveChanged
                    ? "text-emerald-700 dark:text-emerald-300"
                    : ""
                }`}
              >
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {effectiveMode === "snapshot"
                    ? "Nhân vật lúc báo cáo"
                    : isPostResolveChanged
                    ? "Nhân vật sau chỉnh sửa"
                    : "Nhân vật được gán"}
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {isPostResolveChanged && snapSpeakerUi && (
                    <>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium line-through opacity-75 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/60">
                        {snapSpeakerUi.label}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    </>
                  )}
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11.5px] font-bold border ${
                      speakerUi.isUnassigned
                        ? "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                        : ""
                    }`}
                    style={
                      speakerUi.isUnassigned
                        ? undefined
                        : {
                            backgroundColor: `${speakerUi.themeColor}15`,
                            color: speakerUi.themeColor,
                            borderColor: `${speakerUi.themeColor}40`,
                          }
                    }
                  >
                    {speakerUi.avatarUrl && !speakerUi.isUnassigned ? (
                      <img
                        src={speakerUi.avatarUrl}
                        alt={speakerUi.label}
                        className="w-3.5 h-3.5 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <User className="w-3 h-3 shrink-0" />
                    )}
                    <span>{speakerUi.label}</span>
                    {speakerUi.japaneseName && (
                      <span className="font-japanese opacity-80 font-medium">
                        ({speakerUi.japaneseName})
                      </span>
                    )}
                  </span>
                </div>
              </div>
            );
          })()}

        {displayVn && (
          <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-700/70 space-y-1 text-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              Bản dịch tiếng Việt
            </span>
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
              {displayVn}
            </p>
          </div>
        )}
      </div>

      {isOovIssue && (displayOovText || (oovStartIdx != null && oovEndIdx != null)) && (() => {
        const modeExpr =
          effectiveMode === "snapshot"
            ? (snap?.expression || "").trim()
            : (ctx?.expression || "").trim();
        const modeReading =
          effectiveMode === "snapshot"
            ? (snap?.reading || "").trim()
            : (ctx?.reading || "").trim();
        const modeMeaning =
          effectiveMode === "snapshot"
            ? (snap?.meaning || "").trim()
            : (ctx?.meaning || "").trim();
        const hasMappedVocab = Boolean(modeExpr || modeMeaning);

        return (
          <div className="p-3.5 rounded-xl bg-[#5B8267]/8 dark:bg-[#5B8267]/15 border border-[#5B8267]/25 dark:border-[#5B8267]/35 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <BookOpen className="w-4 h-4 text-[#5B8267] dark:text-[#7ba989] shrink-0" />
                <span className="font-bold text-[#5B8267] dark:text-[#7ba989]">
                  {hasMappedVocab
                    ? "Từ mới (OOV) đã được bổ sung:"
                    : "Từ mới (OOV) đã khoanh vùng:"}
                </span>
                {(modeExpr || displayOovText) && (
                  <span className="font-japanese text-sm font-bold text-[#2D3436] dark:text-white px-2.5 py-0.5 rounded-lg bg-white dark:bg-[#151f28] border border-[#5B8267]/25">
                    「{modeExpr || displayOovText}」
                  </span>
                )}
                {modeReading && (
                  <span className="font-japanese text-slate-600 dark:text-slate-300">
                    ({modeReading})
                  </span>
                )}
              </div>
              {oovStartIdx != null && oovEndIdx != null && (
                <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-white dark:bg-[#151f28] text-[#476852] dark:text-[#84b291] border border-[#5B8267]/25">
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
                Chưa có từ vựng trong từ điển / chưa gắn vào câu thoại lúc báo cáo.
              </p>
            )}
          </div>
        );
      })()}

      {!isOovIssue && showTargetUnitHighlight && (displayExpr || displayMeaning) && (
        <div className="p-3.5 rounded-xl bg-[#5B8267]/8 dark:bg-[#5B8267]/15 border border-[#5B8267]/25 dark:border-[#5B8267]/35 flex items-center justify-between gap-2 flex-wrap text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <BookOpen className="w-4 h-4 text-[#5B8267] dark:text-[#7ba989] shrink-0" />
            <span className="font-bold text-[#5B8267] dark:text-[#7ba989]">
              Từ vựng mục tiêu:
            </span>
            {displayExpr && (
              <span className="font-japanese text-sm font-bold text-[#2D3436] dark:text-white px-2.5 py-0.5 rounded-lg bg-white dark:bg-[#151f28] border border-[#5B8267]/25">
                {displayExpr}
              </span>
            )}
            {displayReading && (
              <span className="font-japanese text-slate-600 dark:text-slate-300">
                ({displayReading})
              </span>
            )}
          </div>
          {displayMeaning && (
            <span className="text-slate-700 dark:text-slate-200 font-medium">
              Nghĩa:{" "}
              <strong className="text-[#2D3436] dark:text-white">
                {displayMeaning}
              </strong>
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function DiffToggleBar({
  effectiveMode,
  status,
  onChange,
}: {
  effectiveMode: "current" | "snapshot";
  status: string;
  onChange: (mode: "current" | "snapshot") => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 flex-wrap px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80">
      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
        <History className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#7ba989]" />
        <span>
          {effectiveMode === "current"
            ? status === "Resolved"
              ? "Đang xem bản sau khi Ban giám tuyển sửa"
              : "Đang xem bản hiện tại"
            : "Đang xem nội dung gốc lúc bạn gửi báo cáo"}
        </span>
      </span>

      <div className="inline-flex items-center rounded-lg bg-white dark:bg-[#151f28] p-0.5 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold">
        <button
          type="button"
          onClick={() => onChange("current")}
          className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
            effectiveMode === "current"
              ? "bg-[#5B8267] text-white shadow-2xs"
              : "text-slate-600 dark:text-slate-300 hover:text-[#2D3436] dark:hover:text-white"
          }`}
        >
          Sau chỉnh sửa
        </button>
        <button
          type="button"
          onClick={() => onChange("snapshot")}
          className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
            effectiveMode === "snapshot"
              ? "bg-[#5B8267] text-white shadow-2xs"
              : "text-slate-600 dark:text-slate-300 hover:text-[#2D3436] dark:hover:text-white"
          }`}
        >
          Lúc báo cáo
        </button>
      </div>
    </div>
  );
}
