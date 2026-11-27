"use client";

import React, { useState, useMemo } from "react";
import {
  Workflow,
  Sparkles,
  RotateCcw,
  XCircle,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Eye,
  FileCode,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X,
  Filter,
  CheckCircle,
} from "lucide-react";
import { ProcessingJobLogDetail } from "@/types/processing-job-log";
import { LearnerVideoItem } from "@/types/video-api";
import {
  PIPELINE_STAGES,
  resolvePipelineStage,
  computeJobExecutionSeconds,
} from "@/services/admin-materials.service";
import { processingJobLogApi } from "@/api/processing-job-log.api";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";

interface MaterialsPipelineMonitorProps {
  logs: ProcessingJobLogDetail[];
  videos: LearnerVideoItem[];
  isLoading: boolean;
  onRefreshLogs: () => Promise<void>;
}

export function MaterialsPipelineMonitor({
  logs,
  videos,
  isLoading,
  onRefreshLogs,
}: MaterialsPipelineMonitorProps) {
  const [filterResult, setFilterResult] = useState<"ALL" | "FAILED" | "SUCCESS" | "RUNNING">("ALL");
  const [selectedErrorLog, setSelectedErrorLog] = useState<ProcessingJobLogDetail | null>(null);
  const [isRetryingJobId, setIsRetryingJobId] = useState<string | null>(null);
  const [isCancelingJobId, setIsCancelingJobId] = useState<string | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Video title lookup map
  const videoTitleMap = useMemo(() => {
    const map: Record<string, string> = {};
    videos.forEach((v) => {
      map[v.id] = v.title;
    });
    return map;
  }, [videos]);

  // Filter logs
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      if (filterResult === "FAILED") return log.isFailed;
      if (filterResult === "SUCCESS") return log.isSuccess;
      if (filterResult === "RUNNING") return !log.isSuccess && !log.isFailed;
      return true;
    });
  }, [logs, filterResult]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
  const paginatedLogs = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredLogs.slice(start, start + pageSize);
  }, [filteredLogs, currentPage, pageSize]);

  // Retry handler
  const handleRetryJob = async (log: ProcessingJobLogDetail) => {
    setIsRetryingJobId(log.id);
    try {
      await processingJobLogApi.retryJob(log.id);
      toast.success(`Đã kích hoạt chạy lại tác vụ xử lý cho Video ID ${log.targetId.slice(0, 8)}...`);
      await onRefreshLogs();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Không thể kích hoạt chạy lại tác vụ.");
    } finally {
      setIsRetryingJobId(null);
    }
  };

  // Cancel handler
  const handleCancelJob = async (log: ProcessingJobLogDetail) => {
    setIsCancelingJobId(log.id);
    try {
      await processingJobLogApi.cancelJob(log.id);
      toast.success(`Đã hủy tác vụ xử lý ID ${log.id.slice(0, 8)}.`);
      await onRefreshLogs();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Không thể hủy tác vụ.");
    } finally {
      setIsCancelingJobId(null);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-5 sm:p-6 shadow-sm">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white font-sans flex items-center gap-2">
            <span>Quy trình AI tự động tạo phụ đề & bóc tách bài học</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Theo dõi 5 bước xử lý tự động từ tệp video thô đến bài học tương tác
          </p>
        </div>

        {/* Filter buttons */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900 rounded-2xl border border-slate-200/60 dark:border-slate-800 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => {
              setFilterResult("ALL");
              setCurrentPage(1);
            }}
            className={cn(
              "px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer",
              filterResult === "ALL"
                ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            )}
          >
            Tất cả ({logs.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setFilterResult("FAILED");
              setCurrentPage(1);
            }}
            className={cn(
              "px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1",
              filterResult === "FAILED"
                ? "bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-rose-600"
            )}
          >
            <AlertTriangle className="w-3 h-3 text-rose-500" />
            <span>Gặp lỗi ({logs.filter((l) => l.isFailed).length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFilterResult("RUNNING");
              setCurrentPage(1);
            }}
            className={cn(
              "px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer",
              filterResult === "RUNNING"
                ? "bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-amber-600"
            )}
          >
            Đang xử lý ({logs.filter((l) => !l.isSuccess && !l.isFailed).length})
          </button>
          <button
            type="button"
            onClick={() => {
              setFilterResult("SUCCESS");
              setCurrentPage(1);
            }}
            className={cn(
              "px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer",
              filterResult === "SUCCESS"
                ? "bg-white dark:bg-slate-800 text-[#5B8267] dark:text-[#b5dec0] shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-[#5B8267]"
            )}
          >
            Hoàn thành ({logs.filter((l) => l.isSuccess).length})
          </button>
        </div>
      </div>

      {/* 5-STAGE PIPELINE ROADMAP BANNER */}
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 mb-5">
        {PIPELINE_STAGES.map((stg) => (
          <div
            key={stg.step}
            className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 shadow-2xs"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-200 mb-1">
              <span className="w-4 h-4 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-[#b5dec0] flex items-center justify-center text-[10px] shrink-0 font-mono">
                {stg.step}
              </span>
              <span className="truncate">{stg.name}</span>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
              {stg.description}
            </p>
          </div>
        ))}
      </div>

      {/* RECENT AI TASKS TABLE */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50/70 dark:bg-slate-900/60 border-b border-slate-200/80 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
              <th className="py-3 px-4 min-w-[200px]">Tên bài học & ID</th>
              <th className="py-3 px-4 min-w-[220px]">Bước xử lý hiện tại</th>
              <th className="py-3 px-4 w-32 text-center">Thời gian xử lý</th>
              <th className="py-3 px-4 w-32 text-center">Kết quả</th>
              <th className="py-3 px-4 w-36 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
            {isLoading ? (
              [1, 2, 3, 4].map((i) => (
                <tr key={i} className="animate-pulse">
                  <td className="py-3 px-4 space-y-1.5">
                    <div className="w-40 h-3.5 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="w-24 h-3 bg-slate-100 dark:bg-slate-800/60 rounded" />
                  </td>
                  <td className="py-3 px-4">
                    <div className="w-44 h-5 bg-slate-200 dark:bg-slate-800 rounded" />
                  </td>
                  <td className="py-3 px-4 text-center">
                    <div className="w-16 h-4 bg-slate-200 dark:bg-slate-800 rounded mx-auto" />
                  </td>
                  <td className="py-3 px-4 text-center">
                    <div className="w-20 h-5 bg-slate-200 dark:bg-slate-800 rounded mx-auto" />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="w-16 h-6 bg-slate-200 dark:bg-slate-800 rounded ml-auto" />
                  </td>
                </tr>
              ))
            ) : paginatedLogs.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-slate-400">
                  <Workflow className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Không có tác vụ xử lý nào phù hợp với bộ lọc.
                  </p>
                </td>
              </tr>
            ) : (
              paginatedLogs.map((log) => {
                const stage = resolvePipelineStage(log.jobType);
                const exec = computeJobExecutionSeconds(log.startAt, log.endAt);
                const videoTitle = videoTitleMap[log.targetId] || `Video ID: ${log.targetId.slice(0, 8)}...`;

                const isFailed = log.isFailed;
                const isSuccess = log.isSuccess;
                const isRunning = !isSuccess && !isFailed;

                return (
                  <tr
                    key={log.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    {/* Video ID & Title */}
                    <td className="py-3 px-4 max-w-sm">
                      <div className="font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
                        {videoTitle}
                      </div>
                      <div className="font-mono text-[10px] text-slate-400 dark:text-slate-500">
                        Target ID: {log.targetId} · Seq: #{log.sequence}
                      </div>
                    </td>

                    {/* Current Stage */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-md bg-[#5B8267]/15 text-[#5B8267] dark:text-[#b5dec0] flex items-center justify-center text-[10px] font-mono font-bold shrink-0">
                          {stage.step}
                        </span>
                        <div>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {stage.name}
                          </span>
                          <div className="w-32 h-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mt-1">
                            <div
                              className="h-full bg-[#5B8267] rounded-full"
                              style={{ width: `${stage.progressPercent}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Execution Time */}
                    <td className="py-3 px-4 text-center font-mono text-[11px] text-slate-600 dark:text-slate-300">
                      <div className="inline-flex items-center gap-1">
                        {exec.isRunning && <Loader2 className="w-3 h-3 animate-spin text-amber-500" />}
                        <span>{exec.formatted}</span>
                      </div>
                    </td>

                    {/* Result */}
                    <td className="py-3 px-4 text-center">
                      {isSuccess ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#5B8267]/12 text-[#3d654a] border border-[#5B8267]/25 dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/45">
                          <CheckCircle2 className="w-3 h-3 text-[#5B8267] dark:text-[#b5dec0]" />
                          <span>Thành công</span>
                        </span>
                      ) : isFailed ? (
                        <div className="inline-flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                            <XCircle className="w-3 h-3 text-rose-600" />
                            <span>Thất bại</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedErrorLog(log)}
                            className="p-1 rounded-md text-rose-600 hover:text-rose-800 hover:bg-rose-100 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
                            title="Xem chi tiết log lỗi & stack trace"
                          >
                            <Eye className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                          <Loader2 className="w-3 h-3 animate-spin text-amber-600" />
                          <span>Đang chạy</span>
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Retry button */}
                        <button
                          type="button"
                          onClick={() => handleRetryJob(log)}
                          disabled={isRetryingJobId === log.id}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-[#5B8267] hover:text-white dark:hover:bg-[#5B8267] text-slate-700 dark:text-slate-300 transition-colors cursor-pointer disabled:opacity-50"
                          title="Chạy lại tác vụ từ đầu"
                        >
                          {isRetryingJobId === log.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <RotateCcw className="w-3 h-3" />
                          )}
                          <span>Retry</span>
                        </button>

                        {/* Cancel button if running */}
                        {isRunning && (
                          <button
                            type="button"
                            onClick={() => handleCancelJob(log)}
                            disabled={isCancelingJobId === log.id}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-xl text-xs font-semibold bg-rose-50 dark:bg-rose-950/60 text-rose-700 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                            title="Hủy tác vụ treo để giải phóng tài nguyên"
                          >
                            {isCancelingJobId === log.id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <X className="w-3 h-3" />
                            )}
                            <span>Hủy</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-3">
          <div>
            Hiển thị {paginatedLogs.length} / {filteredLogs.length} tác vụ AI
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 font-medium">
              Trang {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ERROR LOG MODAL */}
      {selectedErrorLog && (
        <ErrorLogModal
          log={selectedErrorLog}
          isOpen={!!selectedErrorLog}
          onClose={() => setSelectedErrorLog(null)}
        />
      )}
    </div>
  );
}

function ErrorLogModal({
  log,
  isOpen,
  onClose,
}: {
  log: ProcessingJobLogDetail;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const rawOutput = log.output || "Không có stack trace chi tiết từ server.";

  const handleCopy = () => {
    navigator.clipboard.writeText(rawOutput);
    setCopied(true);
    toast.success("Đã sao chép log lỗi vào clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center shrink-0">
              <FileCode className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Chi tiết Log lỗi Job ID: {log.id.slice(0, 12)}...
              </h3>
              <p className="text-[11px] text-slate-500 font-mono">
                {log.jobType} &middot; Target: {log.targetType} ({log.targetId})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? "Đã copy" : "Sao chép"}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto mt-4 p-4 rounded-2xl bg-slate-950 text-slate-200 font-mono text-xs [scrollbar-width:thin] select-text">
          <pre className="whitespace-pre-wrap leading-relaxed">{rawOutput}</pre>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span>Thời gian bắt đầu: {log.startAt}</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
