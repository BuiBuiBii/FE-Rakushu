"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Filter,
  GripVertical,
  Home,
  RotateCcw,
  X,
} from "lucide-react";
import { processingJobLogApi } from "@/api";
import {
  GetProcessingJobLogsParams,
  ProcessingJobLogDetail,
  ProcessingJobTargetType,
  ProcessingJobType,
} from "@/types/processing-job-log";
import { getApiErrorMessage } from "@/lib/api-error";
import { ProcessingDiagramCanvas } from "@/components/curator/processing-logs/processing-diagram-canvas";
import { ProcessingLogPanel } from "@/components/curator/processing-logs/processing-log-panel";
import {
  JOB_TYPE_LABELS,
  PROCESSING_JOB_TYPES,
  PROCESSING_TARGET_TYPES,
  TARGET_TYPE_LABELS,
} from "@/components/curator/processing-logs/log-helpers";

const MIN_LEFT_PCT = 28;
const MAX_LEFT_PCT = 78;

interface ProcessingLogsWorkspaceProps {
  portalHref: string;
  portalLabel: string;
}

export function ProcessingLogsWorkspace({
  portalHref,
  portalLabel,
}: ProcessingLogsWorkspaceProps) {
  const [logs, setLogs] = useState<ProcessingJobLogDetail[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);

  // API Filter Parameters (GET /api/processing-job-logs)
  const [targetIdInput, setTargetIdInput] = useState<string>("");
  const [targetTypeFilter, setTargetTypeFilter] = useState<
    ProcessingJobTargetType | ""
  >("");
  const [jobTypeFilter, setJobTypeFilter] = useState<ProcessingJobType | "">("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "success" | "failed"
  >("all");

  // Selection & Right Drawer State
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);
  const [rightSubTab, setRightSubTab] = useState<"list" | "detail">("list");

  // Resizable Split Pane State ("nút kéo thủ công")
  const [leftWidthPct, setLeftWidthPct] = useState<number>(56);
  const [isRightCollapsed, setIsRightCollapsed] = useState<boolean>(false);
  const [isDraggingSplit, setIsDraggingSplit] = useState<boolean>(false);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);

  const fetchLogs = useCallback(async () => {
    setIsLoading(true);
    setApiError(null);

    try {
      const params: GetProcessingJobLogsParams = {};
      if (targetIdInput.trim()) params.targetId = targetIdInput.trim();
      if (targetTypeFilter) params.targetType = targetTypeFilter;
      if (jobTypeFilter) params.jobType = jobTypeFilter;
      if (statusFilter === "success") params.isSuccess = true;
      if (statusFilter === "failed") params.isFailed = true;

      const data = await processingJobLogApi.getProcessingJobLogs(params);
      const sorted = [...data].sort((a, b) => a.sequence - b.sequence);
      setLogs(sorted);
      setSelectedLogId((prev) =>
        prev && sorted.some((l) => l.id === prev)
          ? prev
          : sorted[0]?.id ?? null
      );
    } catch (err) {
      setApiError(
        getApiErrorMessage(
          err,
          "Không thể tải nhật ký tiến trình xử lý từ máy chủ."
        )
      );
      setLogs([]);
    } finally {
      setIsLoading(false);
    }
  }, [targetIdInput, targetTypeFilter, jobTypeFilter, statusFilter]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  // Pointer drag handler for manual resizing between left diagram & right list
  useEffect(() => {
    if (!isDraggingSplit) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const rawPct = ((e.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.min(MAX_LEFT_PCT, Math.max(MIN_LEFT_PCT, rawPct));
      setLeftWidthPct(Math.round(clamped * 10) / 10);
      if (isRightCollapsed) {
        setIsRightCollapsed(false);
      }
    };

    const handlePointerUp = () => {
      setIsDraggingSplit(false);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [isDraggingSplit, isRightCollapsed]);

  const selectedLog = useMemo(
    () => logs.find((l) => l.id === selectedLogId) || null,
    [logs, selectedLogId]
  );

  const handleSelectLogFromDiagram = useCallback(
    (log: ProcessingJobLogDetail) => {
      setSelectedLogId(log.id);
      if (isRightCollapsed) {
        setIsRightCollapsed(false);
      }
      setRightSubTab("detail");
    },
    [isRightCollapsed]
  );

  const handleSelectLogFromList = useCallback((log: ProcessingJobLogDetail) => {
    setSelectedLogId(log.id);
  }, []);

  const hasActiveFilters =
    Boolean(targetIdInput.trim()) ||
    Boolean(targetTypeFilter) ||
    Boolean(jobTypeFilter) ||
    statusFilter !== "all";

  const resetFilters = () => {
    setTargetIdInput("");
    setTargetTypeFilter("");
    setJobTypeFilter("");
    setStatusFilter("all");
  };

  return (
    <div className="w-full space-y-4 pb-6">
      {/* ── Breadcrumb Navigation ── */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap pb-1"
      >
        <Link
          href={portalHref}
          className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>{portalLabel}</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          Nhật ký xử lý Job
        </span>
      </nav>

      {/* API Query Filter Bar */}
      <div className="bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center">
          {/* targetId UUID */}
          <div className="lg:col-span-4 relative">
            <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={targetIdInput}
              onChange={(e) => setTargetIdInput(e.target.value)}
              placeholder="Lọc theo mã đối tượng..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0e161e] pl-8 pr-7 py-2 text-xs font-mono text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
            />
            {targetIdInput && (
              <button
                type="button"
                onClick={() => setTargetIdInput("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* targetType */}
          <div className="lg:col-span-3">
            <select
              value={targetTypeFilter}
              onChange={(e) =>
                setTargetTypeFilter(e.target.value as ProcessingJobTargetType | "")
              }
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0e161e] px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 cursor-pointer"
            >
              <option value="">Tất cả loại đối tượng</option>
              {PROCESSING_TARGET_TYPES.map((t) => (
                <option key={t} value={t}>
                  {TARGET_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>

          {/* jobType */}
          <div className="lg:col-span-3">
            <select
              value={jobTypeFilter}
              onChange={(e) =>
                setJobTypeFilter(e.target.value as ProcessingJobType | "")
              }
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0e161e] px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 cursor-pointer"
            >
              <option value="">Tất cả loại tiến trình</option>
              {PROCESSING_JOB_TYPES.map((jt) => (
                <option key={jt} value={jt}>
                  {JOB_TYPE_LABELS[jt]}
                </option>
              ))}
            </select>
          </div>

          {/* isSuccess / isFailed + Reset */}
          <div className="lg:col-span-2 flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "all" | "success" | "failed")
              }
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0e161e] px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 cursor-pointer"
            >
              <option value="all">Mọi kết quả</option>
              <option value="success">Thành công</option>
              <option value="failed">Thất bại</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                title="Đặt lại bộ lọc"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* API Error Banner */}
      {apiError && (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/80 dark:bg-rose-950/30 px-4 py-3 flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{apiError}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchLogs()}
            className="px-3 py-1 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700 transition-colors shrink-0 cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Split Workspace: Left Diagram Canvas + Manual Resizer Handle + Right Task List / Details */}
      <div
        ref={splitContainerRef}
        className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] shadow-sm overflow-hidden flex flex-col lg:flex-row lg:h-[calc(100vh-12rem)] lg:min-h-[580px] ${
          isDraggingSplit ? "select-none cursor-col-resize" : ""
        }`}
      >
        {/* LEFT PANE: Interactive Diagrams (DAG / Timeline / Matrix) */}
        <div
          style={
            !isRightCollapsed
              ? ({
                  ["--left-pane-width"]: `${leftWidthPct}%`,
                } as React.CSSProperties)
              : undefined
          }
          className={`min-h-[420px] lg:min-h-0 lg:h-full shrink-0 ${
            isDraggingSplit ? "" : "transition-[width] duration-75"
          } ${
            isRightCollapsed
              ? "w-full flex-1"
              : "w-full lg:w-[var(--left-pane-width)]"
          }`}
        >
          <ProcessingDiagramCanvas
            logs={logs}
            selectedLogId={selectedLogId}
            onSelectLog={handleSelectLogFromDiagram}
            isLoading={isLoading}
          />
        </div>

        {/* MANUAL DRAG RESIZER HANDLE */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Kéo để thay đổi kích thước giữa sơ đồ và danh sách"
          onPointerDown={(e) => {
            if (isRightCollapsed) return;
            e.preventDefault();
            setIsDraggingSplit(true);
          }}
          className={`hidden lg:flex relative w-3 shrink-0 items-center justify-center border-x border-slate-200 dark:border-slate-800 transition-colors z-20 ${
            isRightCollapsed
              ? "bg-slate-100 dark:bg-[#0e161e] cursor-default"
              : isDraggingSplit
              ? "bg-[#5B8267]/25 cursor-col-resize"
              : "bg-slate-100/90 dark:bg-[#0e161e] hover:bg-[#5B8267]/15 cursor-col-resize"
          }`}
          title={
            isRightCollapsed
              ? "Bấm nút mũi tên để mở danh sách"
              : "Kéo trái/phải để điều chỉnh độ rộng danh sách"
          }
        >
          {/* Quick collapse/expand pill button on divider */}
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => setIsRightCollapsed((prev) => !prev)}
            className="absolute top-1/2 -translate-y-1/2 -left-2.5 w-6 h-12 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-500 hover:text-[#5B8267] hover:border-[#5B8267] shadow-md flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer z-30"
            title={
              isRightCollapsed
                ? "Mở khung danh sách bên phải"
                : "Thu gọn khung danh sách / Kéo thanh chia để chỉnh độ rộng"
            }
          >
            {isRightCollapsed ? (
              <ChevronLeft className="w-3.5 h-3.5" />
            ) : (
              <>
                <GripVertical className="w-3 h-3 opacity-75" />
                <ChevronRight className="w-3 h-3" />
              </>
            )}
          </button>
        </div>

        {/* RIGHT PANE: Task List & Log Details */}
        {!isRightCollapsed && (
          <div className="flex-1 min-w-0 min-h-[380px] lg:min-h-0 lg:h-full border-t lg:border-t-0 border-slate-200 dark:border-slate-800">
            <ProcessingLogPanel
              logs={logs}
              selectedLog={selectedLog}
              onSelectLog={handleSelectLogFromList}
              activeSubTab={rightSubTab}
              onChangeSubTab={setRightSubTab}
            />
          </div>
        )}
      </div>
    </div>
  );
}
