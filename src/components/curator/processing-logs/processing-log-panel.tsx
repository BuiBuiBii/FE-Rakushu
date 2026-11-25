"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  Database,
  Download,
  FileCode2,
  ListChecks,
  Loader2,
  Search,
  Server,
  X,
  XCircle,
} from "lucide-react";
import { ProcessingJobLogDetail } from "@/types/processing-job-log";
import { AttemptDetailDto } from "@/types/shadowing-attempt";
import {
  formatBytesApprox,
  formatDuration,
  formatJobDisplayLabel,
  formatLogTimestamp,
  formatMaybeJson,
  getDurationMs,
  getLogState,
  JOB_TYPE_LABELS,
  TARGET_TYPE_LABELS,
} from "./log-helpers";
import { StructuredPayloadViewer } from "./structured-payload-viewer";
import { ShadowingSpeakerLinesInput } from "./shadowing-speaker-lines-input";
import { AssessmentAudioComparison } from "./assessment-audio-comparison";

interface ProcessingLogPanelProps {
  logs: ProcessingJobLogDetail[];
  selectedLog: ProcessingJobLogDetail | null;
  onSelectLog: (log: ProcessingJobLogDetail) => void;
  activeSubTab: "list" | "detail";
  onChangeSubTab: (tab: "list" | "detail") => void;
  selectedVideoId?: string | null;
  selectedMaterialId?: string | null;
  selectedAttemptDetail?: AttemptDetailDto | null;
  nowMs?: number;
}

const LINE_HEIGHT_PX = 18;
const VIEWPORT_HEIGHT_PX = 224;
const OVERSCAN_LINES = 10;

function VirtualPayloadViewer({
  text,
  emptyLabel,
  className,
}: {
  text: string;
  emptyLabel: string;
  className: string;
}) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [scrollTop, setScrollTop] = useState(0);

  const lines = useMemo(() => (text ? text.split("\n") : []), [text]);

  useEffect(() => {
    setScrollTop(0);
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [text]);

  if (!text) {
    return (
      <pre className={`${className} p-3 whitespace-pre-wrap break-words`}>
        {emptyLabel}
      </pre>
    );
  }

  // Short payloads render directly without virtualization
  if (lines.length <= 200 && text.length <= 15_000) {
    return (
      <pre className={`${className} p-3 whitespace-pre-wrap break-words`}>
        {text}
      </pre>
    );
  }

  const totalHeight = lines.length * LINE_HEIGHT_PX;
  const startLine = Math.max(
    0,
    Math.floor(scrollTop / LINE_HEIGHT_PX) - OVERSCAN_LINES
  );
  const visibleCount =
    Math.ceil(VIEWPORT_HEIGHT_PX / LINE_HEIGHT_PX) + OVERSCAN_LINES * 2;
  const endLine = Math.min(lines.length, startLine + visibleCount);
  const visibleLines = lines.slice(startLine, endLine);

  return (
    <div
      ref={scrollRef}
      onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
      className={`${className} p-3`}
    >
      <div
        style={{ height: totalHeight, position: "relative", minWidth: "max-content" }}
      >
        <div
          style={{
            position: "absolute",
            top: startLine * LINE_HEIGHT_PX,
            left: 0,
            right: 0,
          }}
        >
          {visibleLines.map((line, idx) => (
            <div
              key={startLine + idx}
              style={{ height: LINE_HEIGHT_PX, lineHeight: `${LINE_HEIGHT_PX}px` }}
              className="whitespace-pre"
            >
              {line || " "}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ProcessingLogPanel({
  logs,
  selectedLog,
  onSelectLog,
  activeSubTab,
  onChangeSubTab,
  selectedVideoId,
  selectedMaterialId,
  selectedAttemptDetail,
  nowMs,
}: ProcessingLogPanelProps) {
  const effectiveNowMs = nowMs ?? Date.now();
  const [localSearch, setLocalSearch] = useState("");
  const [stateFilter, setStateFilter] = useState<"all" | "success" | "failed" | "running">("all");
  const [payloadViewMode, setPayloadViewMode] = useState<"data" | "raw">("data");
  const [copiedField, setCopiedField] = useState<"input" | "output" | null>(null);
  const rowRefs = useRef<Record<string, HTMLTableRowElement | null>>({});

  useEffect(() => {
    setCopiedField(null);
  }, [selectedLog?.id]);

  const formattedInput = useMemo(
    () =>
      payloadViewMode === "raw" ? formatMaybeJson(selectedLog?.input) : "",
    [selectedLog?.input, payloadViewMode]
  );

  const formattedOutput = useMemo(
    () =>
      payloadViewMode === "raw" ? formatMaybeJson(selectedLog?.output) : "",
    [selectedLog?.output, payloadViewMode]
  );

  const handleCopyPayload = (field: "input" | "output", raw?: string | null) => {
    if (!raw || typeof navigator === "undefined" || !navigator.clipboard) return;
    navigator.clipboard.writeText(raw).then(() => {
      setCopiedField(field);
      setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 2000);
    }).catch(() => { });
  };

  const handleDownloadPayload = (
    field: "input" | "output",
    raw?: string | null,
    log?: ProcessingJobLogDetail
  ) => {
    if (!raw || !log) return;
    const blob = new Blob([raw], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `job-${log.sequence}-${log.jobType}-${field}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    if (activeSubTab !== "list" || !selectedLog?.id) return;
    const rowEl = rowRefs.current[selectedLog.id];
    if (rowEl) {
      rowEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [selectedLog?.id, activeSubTab]);

  const stats = useMemo(() => {
    let success = 0;
    let failed = 0;
    let running = 0;
    let earliestStart: number | null = null;
    let latestEnd: number | null = null;
    let totalTasksDurationMs = 0;
    let hasMeasuredTaskDuration = false;

    for (const log of logs) {
      const st = getLogState(log);
      if (st === "success") success += 1;
      else if (st === "failed") failed += 1;
      else running += 1;

      const s = new Date(log.startAt).getTime();
      if (!Number.isNaN(s) && (earliestStart === null || s < earliestStart)) {
        earliestStart = s;
      }
      if (log.endAt) {
        const e = new Date(log.endAt).getTime();
        if (!Number.isNaN(e) && (latestEnd === null || e > latestEnd)) {
          latestEnd = e;
        }
      }

      const d = getDurationMs(
        log.startAt,
        log.endAt,
        st === "running" ? effectiveNowMs : undefined
      );
      if (d !== null) {
        totalTasksDurationMs += d;
        hasMeasuredTaskDuration = true;
      }
    }

    const effectiveEndMs =
      running > 0
        ? Math.max(latestEnd ?? 0, effectiveNowMs)
        : latestEnd;

    return {
      total: logs.length,
      success,
      failed,
      running,
      startIso: earliestStart ? new Date(earliestStart).toISOString() : null,
      endIso: latestEnd ? new Date(latestEnd).toISOString() : null,
      spanMs:
        earliestStart !== null &&
        effectiveEndMs !== null &&
        effectiveEndMs >= earliestStart
          ? effectiveEndMs - earliestStart
          : null,
      totalTasksDurationMs: hasMeasuredTaskDuration ? totalTasksDurationMs : null,
    };
  }, [logs, effectiveNowMs]);

  const filteredLogs = useMemo(() => {
    const q = localSearch.trim().toLowerCase();
    return logs.filter((log) => {
      const st = getLogState(log);
      if (stateFilter !== "all" && st !== stateFilter) return false;
      if (!q) return true;
      return (
        (log.jobLabel || "").toLowerCase().includes(q) ||
        log.jobType.toLowerCase().includes(q) ||
        (log.serviceName || "").toLowerCase().includes(q) ||
        log.targetId.toLowerCase().includes(q) ||
        String(log.sequence).includes(q)
      );
    });
  }, [logs, localSearch, stateFilter]);

  return (
    <div className="h-full flex flex-col bg-white dark:bg-[#151f28] overflow-hidden">
      {/* Top Run Summary Header (mirrors Airflow Right Drawer header) */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0e161e]/60 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold text-slate-900 dark:text-white">
              Nhật ký thực thi
            </span>
            {stats.failed > 0 ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30">
                <XCircle className="w-3 h-3" />
                {stats.failed} Thất bại
              </span>
            ) : stats.running > 0 ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30">
                <Loader2 className="w-3 h-3 animate-spin" />
                {stats.running} Đang chạy
              </span>
            ) : stats.total > 0 ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/30">
                <CheckCircle2 className="w-3 h-3" />
                Hoàn tất
              </span>
            ) : null}
          </div>

          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            Tổng: <strong>{stats.total}</strong> jobs
          </span>
        </div>

        {/* Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
          <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#151f28] px-2.5 py-1.5">
            <span className="text-slate-400 block text-[10px]">Bắt đầu sớm nhất</span>
            <span className="font-mono font-semibold text-slate-700 dark:text-slate-200 truncate block">
              {formatLogTimestamp(stats.startIso)}
            </span>
          </div>
          <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#151f28] px-2.5 py-1.5">
            <span className="text-slate-400 block text-[10px]">Kết thúc muộn nhất</span>
            <span className="font-mono font-semibold text-slate-700 dark:text-slate-200 truncate block">
              {formatLogTimestamp(stats.endIso)}
            </span>
          </div>
          <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#151f28] px-2.5 py-1.5">
            <span className="text-slate-400 block text-[10px]">Thời lượng luồng</span>
            <span
              className={`font-mono font-semibold ${stats.running > 0
                ? "text-sky-600 dark:text-sky-400"
                : "text-[#5B8267] dark:text-[#b5dec0]"
                }`}
            >
              {stats.spanMs !== null
                ? formatDuration(stats.spanMs, stats.running > 0)
                : "—"}
            </span>
          </div>
          <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#151f28] px-2.5 py-1.5">
            <span className="text-slate-400 block text-[10px]">Tổng tất cả tác vụ</span>
            <span
              className={`font-mono font-semibold ${stats.running > 0
                ? "text-sky-600 dark:text-sky-400"
                : "text-[#5B8267] dark:text-[#b5dec0]"
                }`}
              title={`Cộng thời gian của ${stats.total} tác vụ`}
            >
              {stats.totalTasksDurationMs !== null
                ? formatDuration(stats.totalTasksDurationMs, stats.running > 0)
                : "—"}
            </span>
          </div>
        </div>

        {/* Sub-tabs: Danh sách | Chi tiết */}
        <div className="flex items-center gap-4 pt-1 border-t border-slate-200/70 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => onChangeSubTab("list")}
            className={`inline-flex items-center gap-1.5 pb-1.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${activeSubTab === "list"
              ? "border-[#5B8267] dark:border-[#7da78c] text-[#5B8267] dark:text-[#b5dec0]"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
          >
            <ListChecks className="w-3.5 h-3.5" />
            <span>Danh sách Jobs ({filteredLogs.length})</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeSubTab("detail")}
            className={`inline-flex items-center gap-1.5 pb-1.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${activeSubTab === "detail"
              ? "border-[#5B8267] dark:border-[#7da78c] text-[#5B8267] dark:text-[#b5dec0]"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>
              Chi tiết Log {selectedLog ? `(#${selectedLog.sequence})` : ""}
            </span>
          </button>
        </div>
      </div>

      {/* Sub-tab Content */}
      {activeSubTab === "list" ? (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Quick Search & State Filter inside right panel */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Tìm nhanh job, service..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-[#0e161e] pl-8 pr-7 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
              />
              {localSearch && (
                <button
                  type="button"
                  onClick={() => setLocalSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value as any)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-[#0e161e] px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 cursor-pointer"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="success">Thành công</option>
              <option value="failed">Thất bại</option>
              <option value="running">Đang chạy</option>
            </select>
          </div>

          {/* Task Instances Table */}
          <div className="flex-1 overflow-auto">
            {filteredLogs.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                Không có bản ghi job nào khớp bộ lọc hiện tại.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-[#0e161e] border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-2.5 pl-4 pr-2 w-12">Seq</th>
                    <th className="py-2.5 px-2">Job / Service</th>
                    <th className="py-2.5 px-2">Trạng thái</th>
                    <th className="py-2.5 px-2 hidden sm:table-cell">Bắt đầu</th>
                    <th className="py-2.5 px-2 text-right">Thời lượng</th>
                    <th className="py-2.5 pl-1 pr-3 w-8" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredLogs.map((log) => {
                    const state = getLogState(log);
                    const isSelected = selectedLog?.id === log.id;
                    const durationMs = getDurationMs(
                      log.startAt,
                      log.endAt,
                      state === "running" ? effectiveNowMs : undefined
                    );

                    return (
                      <tr
                        key={log.id}
                        ref={(el) => {
                          rowRefs.current[log.id] = el;
                        }}
                        onClick={() => {
                          onSelectLog(log);
                        }}
                        className={`transition-colors cursor-pointer ${isSelected
                          ? "bg-amber-50/85 dark:bg-amber-500/10 shadow-[inset_4px_0_0_0_#fbbf24]"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                          }`}
                      >
                        <td
                          className={`py-2.5 pl-4 pr-2 font-mono font-bold align-middle ${isSelected
                            ? "text-amber-600 dark:text-amber-300"
                            : "text-slate-500 dark:text-slate-400"
                            }`}
                        >
                          #{log.sequence}
                        </td>
                        <td className="py-2.5 px-2 align-middle min-w-0 max-w-[180px]">
                          <div className="font-bold text-slate-900 dark:text-white truncate">
                            {JOB_TYPE_LABELS[log.jobType] || log.jobType}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 truncate">
                            {log.serviceName || log.jobType}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 align-middle whitespace-nowrap">
                          {state === "success" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0]">
                              <CheckCircle2 className="w-3 h-3" />
                              Thành công
                            </span>
                          ) : state === "failed" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-400">
                              <XCircle className="w-3 h-3" />
                              Thất bại
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/15 text-sky-700 dark:text-sky-400">
                              <Loader2 className="w-3 h-3 animate-spin" />
                              Đang chạy
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 font-mono text-[10px] text-slate-500 dark:text-slate-400 hidden sm:table-cell whitespace-nowrap">
                          {formatLogTimestamp(log.startAt)}
                        </td>
                        <td
                          className={`py-2.5 px-2 font-mono text-[11px] font-semibold text-right whitespace-nowrap ${state === "running"
                            ? "text-sky-600 dark:text-sky-400"
                            : "text-slate-700 dark:text-slate-200"
                            }`}
                        >
                          {formatDuration(durationMs, state === "running")}
                        </td>
                        <td className="py-2.5 pl-1 pr-3 text-right align-middle">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectLog(log);
                              onChangeSubTab("detail");
                            }}
                            className="p-1 rounded-md text-slate-400 hover:text-[#5B8267] hover:bg-[#5B8267]/10 transition-colors cursor-pointer"
                            title="Xem chi tiết Input / Output"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      ) : (
        /* Detail Inspector Tab */
        <div className="flex-1 overflow-auto p-4 space-y-4">
          {!selectedLog ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-xs text-slate-500 dark:text-slate-400 p-6">
              <FileCode2 className="w-8 h-8 text-slate-400 mb-2" />
              <p className="font-semibold text-slate-700 dark:text-slate-200">
                Chưa chọn node nào
              </p>
              <p className="mt-1">
                Hãy bấm vào một node trên sơ đồ bên trái hoặc một dòng trong danh sách để xem Input / Output.
              </p>
            </div>
          ) : (
            (() => {
              const state = getLogState(selectedLog);
              const durationMs = getDurationMs(
                selectedLog.startAt,
                selectedLog.endAt,
                state === "running" ? effectiveNowMs : undefined
              );

              return (
                <>
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0e161e] p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                          #{selectedLog.sequence} ·{" "}
                          {JOB_TYPE_LABELS[selectedLog.jobType] ||
                            selectedLog.jobType}
                        </h3>
                        <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                          {selectedLog.jobType}
                        </p>
                      </div>

                      {state === "success" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Thành công
                        </span>
                      ) : state === "failed" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-400">
                          <XCircle className="w-3.5 h-3.5" />
                          Thất bại
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-700 dark:text-sky-400">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Đang chạy
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-2 border-t border-slate-200/80 dark:border-slate-800">
                      <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                        <Server className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
                        <span className="text-slate-400">Service:</span>
                        <span className="font-mono font-semibold truncate">
                          {selectedLog.serviceName || "—"}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                        <Clock className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
                        <span className="text-slate-400">Thời lượng:</span>
                        <span
                          className={`font-mono font-semibold ${state === "running"
                            ? "text-sky-600 dark:text-sky-400"
                            : ""
                            }`}
                        >
                          {formatDuration(durationMs, state === "running")}
                        </span>
                      </div>
                      <div className="sm:col-span-2 text-slate-600 dark:text-slate-300">
                        <span className="text-slate-400">Job Label: </span>
                        <span className="font-mono font-semibold break-all">
                          {selectedLog.jobLabel
                            ? formatJobDisplayLabel(selectedLog)
                            : "—"}
                        </span>
                      </div>
                      <div className="sm:col-span-2 text-slate-600 dark:text-slate-300">
                        <span className="text-slate-400">Đối tượng: </span>
                        <span className="font-semibold">
                          {TARGET_TYPE_LABELS[selectedLog.targetType] ||
                            selectedLog.targetType}
                        </span>
                      </div>
                      <div className="text-slate-600 dark:text-slate-300">
                        <span className="text-slate-400">Bắt đầu: </span>
                        <span className="font-mono">
                          {formatLogTimestamp(selectedLog.startAt)}
                        </span>
                      </div>
                      <div className="text-slate-600 dark:text-slate-300">
                        <span className="text-slate-400">Kết thúc: </span>
                        <span className="font-mono">
                          {formatLogTimestamp(selectedLog.endAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Payload View Mode Switcher: Dữ liệu | Raw JSON */}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      Nội dung Input / Output
                    </span>
                    <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setPayloadViewMode("data")}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${payloadViewMode === "data"
                          ? "bg-[#5B8267] text-white shadow-2xs"
                          : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                          }`}
                      >
                        <Database className="w-3 h-3" />
                        <span>Dữ liệu</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPayloadViewMode("raw")}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${payloadViewMode === "raw"
                          ? "bg-[#5B8267] text-white shadow-2xs"
                          : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                          }`}
                      >
                        <FileCode2 className="w-3 h-3" />
                        <span>Raw JSON</span>
                      </button>
                    </div>
                  </div>

                  {/* Input Payload */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Input
                        </span>
                        {selectedLog.input && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                            {formatBytesApprox(selectedLog.input.length)}
                          </span>
                        )}
                      </div>

                      {selectedLog.input && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyPayload(
                                "input",
                                formattedInput || formatMaybeJson(selectedLog.input)
                              )
                            }
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:text-[#5B8267] hover:border-[#5B8267]/50 transition-colors cursor-pointer"
                            title="Sao chép toàn bộ Input"
                          >
                            {copiedField === "input" ? (
                              <>
                                <Check className="w-3 h-3 text-[#5B8267] dark:text-[#b5dec0]" />
                                <span>Đã chép</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Sao chép</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleDownloadPayload(
                                "input",
                                formattedInput || formatMaybeJson(selectedLog.input),
                                selectedLog
                              )
                            }
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:text-[#5B8267] hover:border-[#5B8267]/50 transition-colors cursor-pointer"
                            title="Tải xuống toàn bộ Input (.json)"
                          >
                            <Download className="w-3 h-3" />
                            <span>Tải JSON</span>
                          </button>
                        </div>
                      )}
                    </div>
                    {payloadViewMode === "data" ? (
                      <div className="space-y-2.5">
                        {selectedLog.targetType === "ShadowingMaterial" && (
                          <ShadowingSpeakerLinesInput
                            materialId={selectedLog.targetId}
                            videoId={selectedVideoId}
                            rawInput={selectedLog.input}
                            jobLabel={selectedLog.jobLabel}
                          />
                        )}
                        {selectedLog.targetType ===
                          "ShadowingAttemptDetail" &&
                          (selectedLog.jobType === "PronunciationAssessment" ||
                            selectedLog.jobType === "PitchAssessment") && (
                            <AssessmentAudioComparison
                              rawInput={selectedLog.input}
                              attemptDetail={selectedAttemptDetail}
                              videoId={selectedVideoId}
                              materialId={selectedMaterialId}
                            />
                          )}
                        {(selectedLog.targetType !== "ShadowingMaterial" ||
                          Boolean(selectedLog.input?.trim())) && (
                            <StructuredPayloadViewer
                              raw={selectedLog.input}
                              emptyLabel="(Không có dữ liệu Input)"
                              segmentStartIndex={(() => {
                                const m = selectedLog.jobLabel?.match(/segment\s+(\d+)/i);
                                return m ? parseInt(m[1], 10) || 1 : 1;
                              })()}
                            />
                          )}
                      </div>
                    ) : (
                      <VirtualPayloadViewer
                        text={formattedInput}
                        emptyLabel="(Không có dữ liệu Input)"
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0e161e] text-[11px] font-mono text-slate-700 dark:text-slate-200 overflow-auto max-h-56"
                      />
                    )}
                  </div>

                  {/* Output / Error Payload */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Output
                        </span>
                        {selectedLog.output && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                            {formatBytesApprox(selectedLog.output.length)}
                          </span>
                        )}
                      </div>

                      {selectedLog.output && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyPayload(
                                "output",
                                formattedOutput || formatMaybeJson(selectedLog.output)
                              )
                            }
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:text-[#5B8267] hover:border-[#5B8267]/50 transition-colors cursor-pointer"
                            title="Sao chép toàn bộ Output"
                          >
                            {copiedField === "output" ? (
                              <>
                                <Check className="w-3 h-3 text-[#5B8267] dark:text-[#b5dec0]" />
                                <span>Đã chép</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Sao chép</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleDownloadPayload(
                                "output",
                                formattedOutput || formatMaybeJson(selectedLog.output),
                                selectedLog
                              )
                            }
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:text-[#5B8267] hover:border-[#5B8267]/50 transition-colors cursor-pointer"
                            title="Tải xuống toàn bộ Output (.json)"
                          >
                            <Download className="w-3 h-3" />
                            <span>Tải JSON</span>
                          </button>
                        </div>
                      )}
                    </div>
                    {payloadViewMode === "data" ? (
                      <StructuredPayloadViewer
                        raw={selectedLog.output}
                        emptyLabel="(Không có dữ liệu Output)"
                        isFailed={state === "failed"}
                        segmentStartIndex={(() => {
                          const m = selectedLog.jobLabel?.match(/segment\s+(\d+)/i);
                          return m ? parseInt(m[1], 10) || 1 : 1;
                        })()}
                      />
                    ) : (
                      <VirtualPayloadViewer
                        text={formattedOutput}
                        emptyLabel="(Không có dữ liệu Output)"
                        className={`rounded-xl border text-[11px] font-mono overflow-auto max-h-56 ${state === "failed"
                          ? "border-rose-300/70 dark:border-rose-800/70 bg-rose-50/70 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200"
                          : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0e161e] text-slate-700 dark:text-slate-200"
                          }`}
                      />
                    )}
                  </div>
                </>
              );
            })()
          )}
        </div>
      )}
    </div>
  );
}
