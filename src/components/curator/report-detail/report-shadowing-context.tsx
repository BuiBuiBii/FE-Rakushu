"use client";

import React from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Mic,
  Sparkles,
  User,
  UserCheck,
  AlertTriangle,
} from "lucide-react";
import { CuratorReportDetailDto } from "@/types/curation";
import { formatDateTimeVi } from "./report-detail-helpers";

interface ReportShadowingContextProps {
  report: CuratorReportDetailDto;
}

export function ReportShadowingContext({
  report,
}: ReportShadowingContextProps) {
  const ctx =
    report.shadowingContext ?? report.context?.shadowingContext ?? null;
  const snap = report.reportedSnapshot ?? null;

  const materialName =
    ctx?.materialName ||
    snap?.shadowingMaterialName ||
    snap?.videoTitle ||
    "Bài luyện Shadowing";
  const materialJapaneseName =
    ctx?.materialJapaneseName || snap?.shadowingMaterialJapaneseName || null;
  const sessionTitle =
    ctx?.sessionTitle || snap?.shadowingSessionTitle || null;
  const roleName = ctx?.roleName || snap?.shadowingRoleName || null;
  const learnerName =
    ctx?.learnerName ||
    snap?.shadowingLearnerName ||
    report.feedbacks?.[0]?.userName ||
    null;

  const assessedLines =
    ctx?.assessedLinesCount ?? snap?.shadowingAssessedLineCount ?? null;
  const skippedLines =
    ctx?.skippedLinesCount ?? snap?.shadowingSkippedLineCount ?? null;
  const totalLines =
    ctx?.totalLinesCount ??
    (assessedLines !== null && skippedLines !== null
      ? assessedLines + skippedLines
      : null);

  const aiAsm = ctx?.automatedAssessment ?? null;
  const curatorAsm = ctx?.curatorAssessment ?? null;
  const hasCuratorReevaluation = Boolean(
    ctx?.hasCuratorReevaluation || curatorAsm
  );

  const aiOverall = aiAsm?.overallScore ?? snap?.shadowingOverallScore ?? null;
  const aiAcc = aiAsm?.accuracyScore ?? snap?.shadowingAccuracyScore ?? null;
  const aiPitch =
    aiAsm?.pitchSimilarityScore ?? snap?.shadowingPitchSimilarityScore ?? null;
  const aiFeedback =
    aiAsm?.overallFeedback ?? snap?.shadowingOverallFeedback ?? null;

  const curatorOverall = curatorAsm?.overallScore ?? null;
  const curatorAcc = curatorAsm?.accuracyScore ?? null;
  const curatorPitch = curatorAsm?.pitchSimilarityScore ?? null;
  const curatorFeedback = curatorAsm?.overallFeedback ?? null;

  const scoreDelta =
    typeof aiOverall === "number" && typeof curatorOverall === "number"
      ? curatorOverall - aiOverall
      : null;

  return (
    <div className="bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
      {/* Header Metadata */}
      <div className="space-y-2.5 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#395342] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45 text-xs font-bold">
              <Mic className="w-3.5 h-3.5" />
              <span>Luyện Shadowing</span>
            </span>
            {roleName && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#18232e] text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold">
                Vai: {roleName}
              </span>
            )}
            {learnerName && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                <User className="w-3.5 h-3.5 text-slate-400" />
                <span>{learnerName}</span>
              </span>
            )}
          </div>

          {totalLines !== null && (
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              {assessedLines ?? 0}/{totalLines} câu đã đọc
              {skippedLines ? ` · ${skippedLines} bỏ qua` : ""}
            </span>
          )}
        </div>

        <div className="space-y-1">
          <h2 className="text-base sm:text-lg font-extrabold text-[#2D3436] dark:text-slate-50">
            {materialName}
          </h2>
          {materialJapaneseName && (
            <p className="text-sm font-japanese text-slate-500 dark:text-slate-400">
              {materialJapaneseName}
            </p>
          )}
          {sessionTitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Phòng luyện: <span className="font-semibold text-slate-700 dark:text-slate-300">{sessionTitle}</span>
            </p>
          )}
        </div>
      </div>

      {/* Re-evaluation Status Banner */}
      {hasCuratorReevaluation ? (
        <div className="rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/22 border border-[#5B8267]/30 dark:border-[#7da78c]/45 px-4 py-3 flex items-start gap-2.5 text-xs">
          <CheckCircle2 className="w-4 h-4 text-[#476852] dark:text-[#b5dec0] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-bold text-[#395342] dark:text-[#c7dccd]">
              Đã hoàn tất đánh giá lại (CuratorReevaluation)
              {curatorAsm?.createdAt
                ? ` lúc ${formatDateTimeVi(curatorAsm.createdAt)}`
                : ""}
            </p>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              Kiểm tra ghi chú phản hồi bên cột phải và bấm{" "}
              <strong>Tiếp thu &amp; Đã sửa lỗi</strong> để hoàn tất vé báo cáo.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl bg-[#E8A33D]/12 dark:bg-[#E8A33D]/15 border border-[#E8A33D]/35 px-4 py-3 flex items-start gap-2.5 text-xs">
          <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-bold text-amber-900 dark:text-amber-200">
              Chưa có bản đánh giá lại của Curator
            </p>
            <p className="text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
              Tiếp nhận thẩm định, mở <strong>Trang chấm lại Shadowing</strong> để nghe bản ghi âm của học viên và gửi{" "}
              <strong>CuratorReevaluation</strong> trước khi đánh dấu Đã xử lý (hoặc dùng{" "}
              <strong>Bác bỏ báo cáo</strong> nếu kết quả AI đã hợp lý).
            </p>
          </div>
        </div>
      )}

      {/* Before (AI) vs After (Curator) Score Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* AI Automated Card */}
        <div className="rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200/80 dark:border-slate-700/80 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Trước: AI chấm tự động</span>
            </span>
            {aiAsm?.createdAt && (
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-400">
                <Clock className="w-3 h-3" />
                {formatDateTimeVi(aiAsm.createdAt)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
            <div className="p-2.5 rounded-lg bg-white dark:bg-[#121920] border border-slate-200/70 dark:border-slate-800">
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                Tổng điểm
              </div>
              <div className="text-base font-extrabold text-slate-800 dark:text-slate-100 mt-0.5">
                {typeof aiOverall === "number" ? `${aiOverall.toFixed(1)}đ` : "—"}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-white dark:bg-[#121920] border border-slate-200/70 dark:border-slate-800">
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                Phát âm
              </div>
              <div className="text-base font-bold text-[#2E90D9] mt-0.5">
                {typeof aiAcc === "number" ? `${aiAcc.toFixed(1)}đ` : "—"}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-white dark:bg-[#121920] border border-slate-200/70 dark:border-slate-800">
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                Ngữ điệu
              </div>
              <div className="text-base font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                {typeof aiPitch === "number" ? `${aiPitch.toFixed(1)}đ` : "—"}
              </div>
            </div>
          </div>

          {aiFeedback && (
            <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Nhận xét AI:{" "}
              </span>
              {aiFeedback}
            </div>
          )}
        </div>

        {/* Curator Reevaluation Card */}
        <div
          className={`rounded-xl border p-4 space-y-3 ${
            hasCuratorReevaluation
              ? "bg-[#5B8267]/8 dark:bg-[#5B8267]/14 border-[#5B8267]/30"
              : "bg-slate-50/60 dark:bg-[#18232e]/50 border-dashed border-slate-300 dark:border-slate-700"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#395342] dark:text-[#b5dec0]">
              <UserCheck className="w-3.5 h-3.5" />
              <span>Sau: Curator thẩm định</span>
            </span>
            {scoreDelta !== null && (
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-white dark:bg-[#121920] text-[#395342] dark:text-[#b5dec0] border border-[#5B8267]/30 dark:border-[#7da78c]/45 tabular-nums">
                <ArrowRight className="w-3 h-3" />
                {scoreDelta >= 0
                  ? `+${scoreDelta.toFixed(1)}đ`
                  : `${scoreDelta.toFixed(1)}đ`}
              </span>
            )}
          </div>

          {hasCuratorReevaluation ? (
            <>
              <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                <div className="p-2.5 rounded-lg bg-white dark:bg-[#121920] border border-[#5B8267]/25">
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                    Tổng điểm
                  </div>
                  <div className="text-base font-extrabold text-[#395342] dark:text-[#b5dec0] mt-0.5">
                    {typeof curatorOverall === "number"
                      ? `${curatorOverall.toFixed(1)}đ`
                      : "—"}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white dark:bg-[#121920] border border-[#5B8267]/25">
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                    Phát âm
                  </div>
                  <div className="text-base font-bold text-[#2E90D9] mt-0.5">
                    {typeof curatorAcc === "number"
                      ? `${curatorAcc.toFixed(1)}đ`
                      : "—"}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-white dark:bg-[#121920] border border-[#5B8267]/25">
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400">
                    Ngữ điệu
                  </div>
                  <div className="text-base font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                    {typeof curatorPitch === "number"
                      ? `${curatorPitch.toFixed(1)}đ`
                      : "—"}
                  </div>
                </div>
              </div>

              {curatorFeedback && (
                <div className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed pt-2 border-t border-[#5B8267]/20">
                  <span className="font-semibold text-[#395342] dark:text-[#c7dccd]">
                    Nhận xét Curator:{" "}
                  </span>
                  {curatorFeedback}
                </div>
              )}
            </>
          ) : (
            <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400 space-y-1">
              <p className="font-semibold text-slate-600 dark:text-slate-300">
                Đang chờ Curator đánh giá lại
              </p>
              <p className="text-[11px]">
                Kết quả điểm mới và nhận xét tổng quan sẽ tự động hiển thị tại đây sau khi lưu ở Trang chấm lại Shadowing.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
