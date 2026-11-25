"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  CheckCircle2,
  ChevronRight,
  Clock,
  GitBranch,
  Layers,
  LayoutGrid,
  Loader2,
  Maximize2,
  RotateCcw,
  Timer,
  XCircle,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { ProcessingJobLogDetail } from "@/types/processing-job-log";
import {
  buildPipelineChains,
  DiagramViewMode,
  formatDuration,
  getDurationMs,
  getLogState,
  JOB_TYPE_LABELS,
  TARGET_TYPE_LABELS,
} from "./log-helpers";

interface ProcessingDiagramCanvasProps {
  logs: ProcessingJobLogDetail[];
  selectedLogId: string | null;
  onSelectLog: (log: ProcessingJobLogDetail) => void;
  isLoading: boolean;
  requiresFilterSelection?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  nowMs?: number;
}

const NODE_WIDTH = 216;
const NODE_HEIGHT = 94;
const COL_GAP = 56;
const ROW_GAP = 22;
const TERMINAL_SIZE = 28;
const TERMINAL_GAP = 40;

export function ProcessingDiagramCanvas({
  logs,
  selectedLogId,
  onSelectLog,
  isLoading,
  requiresFilterSelection = false,
  emptyTitle,
  emptyDescription,
  nowMs,
}: ProcessingDiagramCanvasProps) {
  const effectiveNowMs = nowMs ?? Date.now();
  const [viewMode, setViewMode] = useState<DiagramViewMode>("dag");
  const [zoom, setZoom] = useState<number>(1);
  const [expandedChunkChains, setExpandedChunkChains] = useState<
    Record<string, boolean>
  >({});
  const nodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const toggleChunkChain = (chainKey: string) => {
    setExpandedChunkChains((prev) => ({
      ...prev,
      [chainKey]: !prev[chainKey],
    }));
  };

  useEffect(() => {
    if (!selectedLogId) return;
    const targetEl = nodeRefs.current[selectedLogId];
    if (targetEl) {
      targetEl.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
  }, [selectedLogId, viewMode]);

  const chains = useMemo(() => buildPipelineChains(logs), [logs]);

  // Tính phạm vi thời gian toàn cục cho sơ đồ Timeline
  const timelineRange = useMemo(() => {
    if (logs.length === 0) return { minStart: 0, maxEnd: 1 };
    let minStart = Infinity;
    let maxEnd = -Infinity;
    for (const log of logs) {
      const s = new Date(log.startAt).getTime();
      const e = log.endAt
        ? new Date(log.endAt).getTime()
        : Math.max(s + 1000, effectiveNowMs);
      if (!Number.isNaN(s) && s < minStart) minStart = s;
      if (!Number.isNaN(e) && e > maxEnd) maxEnd = e;
    }
    if (!Number.isFinite(minStart) || !Number.isFinite(maxEnd) || maxEnd <= minStart) {
      return { minStart: 0, maxEnd: 1000 };
    }
    return { minStart, maxEnd };
  }, [logs, effectiveNowMs]);

  // Gom nhóm theo jobType cho sơ đồ Matrix
  const matrixByJobType = useMemo(() => {
    const groups = new Map<string, ProcessingJobLogDetail[]>();
    for (const log of logs) {
      const list = groups.get(log.jobType) || [];
      list.push(log);
      groups.set(log.jobType, list);
    }
    return Array.from(groups.entries());
  }, [logs]);

  return (
    <div className="relative h-full flex flex-col bg-slate-50 dark:bg-[#0b1118] overflow-hidden select-none">
      {/* Top Diagram Toolbar (like Airflow top-left view mode switcher) */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#151f28]/90 backdrop-blur-xs z-10">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setViewMode("dag")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${viewMode === "dag"
              ? "bg-[#5B8267] text-white shadow-xs"
              : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              }`}
            title="Sơ đồ luồng xử lý (DAG)"
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>Sơ đồ Luồng</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("timeline")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${viewMode === "timeline"
              ? "bg-[#5B8267] text-white shadow-xs"
              : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              }`}
            title="Sơ đồ dòng thời gian thực thi"
          >
            <Timer className="w-3.5 h-3.5" />
            <span>Timeline</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("matrix")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${viewMode === "matrix"
              ? "bg-[#5B8267] text-white shadow-xs"
              : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              }`}
            title="Sơ đồ ma trận theo loại tác vụ"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Ma trận</span>
          </button>
        </div>

        {/* Legend Pills */}
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45">
            <span className="w-2 h-2 rounded-full bg-[#5B8267] dark:bg-[#7da78c]" />
            Thành công
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            Thất bại
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-700 dark:text-sky-400 border border-sky-500/20">
            <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse" />
            Đang chạy
          </span>
        </div>
      </div>

      {/* Dotted Canvas Workspace */}
      <div
        className="relative flex-1 overflow-auto p-5"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(148, 163, 184, 0.28) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      >
        {isLoading ? (
          <div className="h-full flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-[#5B8267]" />
            <p className="text-xs font-semibold">Đang tải sơ đồ nhật ký xử lý...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center gap-2 p-6">
            <div className="w-12 h-12 rounded-2xl bg-slate-200/70 dark:bg-slate-800/80 text-slate-400 flex items-center justify-center">
              <Activity className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              {emptyTitle
                ? emptyTitle
                : requiresFilterSelection
                  ? "Vui lòng chọn đối tượng và tiến trình"
                  : "Chưa có dữ liệu luồng xử lý"}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
              {emptyDescription
                ? emptyDescription
                : requiresFilterSelection
                  ? "Hãy chọn một video ở danh sách bên trái, hoặc chọn đầy đủ loại đối tượng và loại tiến trình ở thanh bộ lọc phía trên."
                  : "Không tìm thấy bước xử lý phù hợp với bộ lọc hiện tại."}
            </p>
          </div>
        ) : viewMode === "dag" ? (
          /* ── VIEW 1: DAG FLOW DIAGRAM (Airflow Graph style) ── */
          <div
            className="space-y-6 origin-top-left transition-transform duration-150"
            style={{
              transform: `scale(${zoom})`,
              width: zoom < 1 ? `${100 / zoom}%` : "max-content",
            }}
          >
            {chains.map((chain, chainIdx) => {
              const translationLogs = chain.logs.filter(
                (l) => l.jobType === "Translation"
              );
              const hasMultiChunks = translationLogs.length > 1;
              const isChunksExpanded = Boolean(expandedChunkChains[chain.key]);

              const translationSeq = hasMultiChunks
                ? Math.min(...translationLogs.map((l) => l.sequence))
                : Infinity;
              const preColumns = hasMultiChunks
                ? chain.columns.filter((c) => c.sequence < translationSeq)
                : chain.columns;

              const postOtherColumns = hasMultiChunks
                ? (() => {
                  const postLogs = chain.logs.filter(
                    (l) =>
                      l.jobType !== "Translation" &&
                      l.sequence >= translationSeq
                  );
                  const colMap = new Map<number, ProcessingJobLogDetail[]>();
                  for (const item of postLogs) {
                    const col = colMap.get(item.sequence) || [];
                    col.push(item);
                    colMap.set(item.sequence, col);
                  }
                  return Array.from(colMap.entries())
                    .sort((a, b) => a[0] - b[0])
                    .map(([sequence, items]) => ({ sequence, items }));
                })()
                : [];

              const topRowLogs = hasMultiChunks
                ? isChunksExpanded
                  ? translationLogs
                  : [translationLogs[0]]
                : [];

              const preColsCount = preColumns.length;
              const topColsCount = topRowLogs.length;
              const bottomColsCount = postOtherColumns.length;
              const totalCols = hasMultiChunks
                ? preColsCount + Math.max(topColsCount, bottomColsCount)
                : chain.columns.length;

              const maxPreRows = Math.max(
                1,
                ...preColumns.map((c) => c.items.length)
              );
              const bottomMaxRows = hasMultiChunks
                ? Math.max(0, ...postOtherColumns.map((c) => c.items.length))
                : 0;
              const rightRows = hasMultiChunks ? 1 + bottomMaxRows : 1;
              const effectiveRowGap =
                hasMultiChunks && isChunksExpanded ? 26 : ROW_GAP;
              const rightTopPad = hasMultiChunks && isChunksExpanded ? 26 : 0;
              const rightBottomPad =
                hasMultiChunks && isChunksExpanded ? 12 : 0;

              const preContentHeight =
                maxPreRows * NODE_HEIGHT +
                Math.max(0, maxPreRows - 1) * ROW_GAP;
              const rightContentHeight = hasMultiChunks
                ? rightRows * NODE_HEIGHT +
                Math.max(0, rightRows - 1) * effectiveRowGap +
                rightTopPad +
                rightBottomPad
                : preContentHeight;

              const nodesStartX = 8 + TERMINAL_SIZE + TERMINAL_GAP;
              const nodesSpanWidth =
                totalCols * NODE_WIDTH + Math.max(0, totalCols - 1) * COL_GAP;
              const canvasWidth =
                nodesStartX + nodesSpanWidth + TERMINAL_GAP + TERMINAL_SIZE + 8;
              const canvasHeight =
                Math.max(preContentHeight, rightContentHeight) + 16;

              const startCircleX = 8;
              const endCircleX = nodesStartX + nodesSpanWidth + TERMINAL_GAP;
              const terminalY = (canvasHeight - TERMINAL_SIZE) / 2;

              // Pre-calculate node positions for SVG Bezier edges
              const nodeCoords = new Map<
                string,
                { x: number; y: number; colIdx: number }
              >();

              preColumns.forEach((col, colIdx) => {
                const colTotalHeight =
                  col.items.length * NODE_HEIGHT +
                  Math.max(0, col.items.length - 1) * ROW_GAP;
                const startY = Math.max(8, (canvasHeight - colTotalHeight) / 2);
                const x = nodesStartX + colIdx * (NODE_WIDTH + COL_GAP);
                col.items.forEach((item, rowIdx) => {
                  const y = startY + rowIdx * (NODE_HEIGHT + ROW_GAP);
                  nodeCoords.set(item.id, { x, y, colIdx });
                });
              });

              if (hasMultiChunks) {
                const rightStartY = Math.max(
                  8 + rightTopPad,
                  (canvasHeight - rightContentHeight) / 2 + rightTopPad
                );

                // Top row: Translation chunks aligned straight horizontally at top
                topRowLogs.forEach((item, idx) => {
                  const colIdx = preColsCount + idx;
                  const x = nodesStartX + colIdx * (NODE_WIDTH + COL_GAP);
                  nodeCoords.set(item.id, { x, y: rightStartY, colIdx });
                });

                // Bottom row: NLP -> LearningUnitMatching below Translation row
                postOtherColumns.forEach((col, cIdx) => {
                  const colIdx = preColsCount + cIdx;
                  const x = nodesStartX + colIdx * (NODE_WIDTH + COL_GAP);
                  col.items.forEach((item, rIdx) => {
                    const y =
                      rightStartY + (1 + rIdx) * (NODE_HEIGHT + effectiveRowGap);
                    nodeCoords.set(item.id, { x, y, colIdx });
                  });
                });
              }

              const firstTopPos =
                hasMultiChunks && isChunksExpanded && topRowLogs[0]
                  ? nodeCoords.get(topRowLogs[0].id)
                  : undefined;
              const chunkGroupBox = firstTopPos
                ? {
                  x: firstTopPos.x - 12,
                  y: firstTopPos.y - 26,
                  width:
                    topRowLogs.length * NODE_WIDTH +
                    Math.max(0, topRowLogs.length - 1) * COL_GAP +
                    24,
                  height: NODE_HEIGHT + 26 + 12,
                }
                : null;

              const chunkTotalDurationMs = hasMultiChunks
                ? translationLogs.reduce((acc, l) => {
                  const d = getDurationMs(
                    l.startAt,
                    l.endAt,
                    getLogState(l) === "running" ? effectiveNowMs : undefined
                  );
                  return d !== null ? acc + d : acc;
                }, 0)
                : null;

              const chainHasRunning = chain.logs.some(
                (l) => getLogState(l) === "running"
              );
              const chainTotalTasksMs = chain.logs.reduce((acc, l) => {
                const d = getDurationMs(
                  l.startAt,
                  l.endAt,
                  getLogState(l) === "running" ? effectiveNowMs : undefined
                );
                return d !== null ? acc + d : acc;
              }, 0);

              const firstPreCol = preColumns[0];
              const lastPreCol = preColumns[preColumns.length - 1];
              const lastPostOtherCol =
                postOtherColumns[postOtherColumns.length - 1];
              const lastNormalCol = chain.columns[chain.columns.length - 1];

              const endSourceItems = hasMultiChunks
                ? [
                  topRowLogs[topRowLogs.length - 1],
                  ...(lastPostOtherCol ? lastPostOtherCol.items : []),
                ].filter(Boolean)
                : lastNormalCol
                  ? lastNormalCol.items
                  : [];

              const endSourceStates = endSourceItems.map((item) =>
                getLogState(item)
              );
              const endState = endSourceStates.includes("running")
                ? "running"
                : endSourceStates.includes("failed") &&
                  !endSourceStates.includes("success")
                  ? "failed"
                  : "success";

              const stateColor = (st: "success" | "failed" | "running") =>
                st === "failed"
                  ? "#f43f5e"
                  : st === "success"
                    ? "#5B8267"
                    : "#38bdf8";

              const chunkAggregateState: "success" | "failed" | "running" =
                hasMultiChunks
                  ? translationLogs.some((l) => getLogState(l) === "failed")
                    ? "failed"
                    : translationLogs.some((l) => getLogState(l) === "running")
                      ? "running"
                      : "success"
                  : "success";

              const visibleChainLogs = hasMultiChunks
                ? isChunksExpanded
                  ? chain.logs
                  : chain.logs.filter(
                    (l) =>
                      l.jobType !== "Translation" ||
                      l.id === translationLogs[0]?.id
                  )
                : chain.logs;

              return (
                <div
                  key={chain.key}
                  className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/75 dark:bg-[#111922]/85 backdrop-blur-xs p-4 shadow-xs"
                >
                  {/* Target Chain Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b border-slate-200/70 dark:border-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/25">
                        {TARGET_TYPE_LABELS[chain.targetType] || chain.targetType}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 truncate">
                        Luồng xử lý #{chainIdx + 1}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">
                      {chain.logs.length} bước · Tổng tác vụ:{" "}
                      <strong
                        className={
                          chainHasRunning
                            ? "text-sky-600 dark:text-sky-400"
                            : "text-slate-700 dark:text-slate-200"
                        }
                      >
                        {formatDuration(chainTotalTasksMs, chainHasRunning)}
                      </strong>
                    </span>
                  </div>

                  {/* Interactive DAG Canvas */}
                  <div
                    className="relative"
                    style={{ width: canvasWidth, height: canvasHeight }}
                  >
                    {/* SVG Bezier Connectors */}
                    <svg
                      className="absolute inset-0 pointer-events-none"
                      width={canvasWidth}
                      height={canvasHeight}
                    >
                      {/* Start circle -> First items */}
                      {(firstPreCol
                        ? firstPreCol.items
                        : [
                          ...topRowLogs.slice(0, 1),
                          ...(postOtherColumns[0]?.items ?? []),
                        ]
                      ).map((dst) => {
                        const dstPos = nodeCoords.get(dst.id);
                        if (!dstPos) return null;

                        const x1 = startCircleX + TERMINAL_SIZE;
                        const y1 = canvasHeight / 2;
                        const x2 = dstPos.x;
                        const y2 = dstPos.y + NODE_HEIGHT / 2;
                        const cx1 = x1 + TERMINAL_GAP * 0.5;
                        const cx2 = x2 - TERMINAL_GAP * 0.5;

                        return (
                          <path
                            key={`start->${dst.id}`}
                            d={`M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`}
                            fill="none"
                            stroke={stateColor(getLogState(dst))}
                            strokeOpacity={0.55}
                            strokeWidth={2}
                          />
                        );
                      })}

                      {/* Pre-columns (or normal columns when no multi-chunk split) */}
                      {preColumns.slice(0, -1).map((col, colIdx) => {
                        const nextCol = preColumns[colIdx + 1];
                        return col.items.flatMap((src) => {
                          const srcPos = nodeCoords.get(src.id);
                          if (!srcPos) return [];
                          return nextCol.items.map((dst) => {
                            const dstPos = nodeCoords.get(dst.id);
                            if (!dstPos) return null;

                            const x1 = srcPos.x + NODE_WIDTH;
                            const y1 = srcPos.y + NODE_HEIGHT / 2;
                            const x2 = dstPos.x;
                            const y2 = dstPos.y + NODE_HEIGHT / 2;
                            const cx1 = x1 + COL_GAP * 0.5;
                            const cx2 = x2 - COL_GAP * 0.5;

                            return (
                              <path
                                key={`${src.id}->${dst.id}`}
                                d={`M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`}
                                fill="none"
                                stroke={stateColor(getLogState(dst))}
                                strokeOpacity={0.55}
                                strokeWidth={2}
                              />
                            );
                          });
                        });
                      })}

                      {/* Multi-chunk split edges */}
                      {hasMultiChunks && (
                        <>
                          {/* Last pre-column -> First Translation chunk & First bottom-row node */}
                          {lastPreCol?.items.flatMap((src) => {
                            const srcPos = nodeCoords.get(src.id);
                            if (!srcPos) return [];
                            const splitTargets = [
                              ...(topRowLogs[0] ? [topRowLogs[0]] : []),
                              ...(postOtherColumns[0]?.items ?? []),
                            ];
                            return splitTargets.map((dst) => {
                              const dstPos = nodeCoords.get(dst.id);
                              if (!dstPos) return null;

                              const x1 = srcPos.x + NODE_WIDTH;
                              const y1 = srcPos.y + NODE_HEIGHT / 2;
                              const x2 = dstPos.x;
                              const y2 = dstPos.y + NODE_HEIGHT / 2;
                              const cx1 = x1 + COL_GAP * 0.5;
                              const cx2 = x2 - COL_GAP * 0.5;

                              return (
                                <path
                                  key={`${src.id}->${dst.id}`}
                                  d={`M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`}
                                  fill="none"
                                  stroke={stateColor(getLogState(dst))}
                                  strokeOpacity={0.55}
                                  strokeWidth={2}
                                />
                              );
                            });
                          })}

                          {/* Horizontal chain between Translation chunks: chunk 1 -> chunk 2 -> chunk 3 */}
                          {topRowLogs.slice(0, -1).map((src, idx) => {
                            const dst = topRowLogs[idx + 1];
                            const srcPos = nodeCoords.get(src.id);
                            const dstPos = nodeCoords.get(dst.id);
                            if (!srcPos || !dstPos) return null;

                            const x1 = srcPos.x + NODE_WIDTH;
                            const y1 = srcPos.y + NODE_HEIGHT / 2;
                            const x2 = dstPos.x;
                            const y2 = dstPos.y + NODE_HEIGHT / 2;
                            const cx1 = x1 + COL_GAP * 0.5;
                            const cx2 = x2 - COL_GAP * 0.5;

                            return (
                              <path
                                key={`chunk-${src.id}->${dst.id}`}
                                d={`M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`}
                                fill="none"
                                stroke={stateColor(getLogState(dst))}
                                strokeOpacity={0.55}
                                strokeWidth={2}
                              />
                            );
                          })}

                          {/* Bottom row edges: NLP -> LearningUnitMatching */}
                          {postOtherColumns.slice(0, -1).map((col, colIdx) => {
                            const nextCol = postOtherColumns[colIdx + 1];
                            return col.items.flatMap((src) => {
                              const srcPos = nodeCoords.get(src.id);
                              if (!srcPos) return [];
                              return nextCol.items.map((dst) => {
                                const dstPos = nodeCoords.get(dst.id);
                                if (!dstPos) return null;

                                const x1 = srcPos.x + NODE_WIDTH;
                                const y1 = srcPos.y + NODE_HEIGHT / 2;
                                const x2 = dstPos.x;
                                const y2 = dstPos.y + NODE_HEIGHT / 2;
                                const cx1 = x1 + COL_GAP * 0.5;
                                const cx2 = x2 - COL_GAP * 0.5;

                                return (
                                  <path
                                    key={`post-${src.id}->${dst.id}`}
                                    d={`M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`}
                                    fill="none"
                                    stroke={stateColor(getLogState(dst))}
                                    strokeOpacity={0.55}
                                    strokeWidth={2}
                                  />
                                );
                              });
                            });
                          })}
                        </>
                      )}

                      {/* Terminal edges -> End circle (straight orthogonal alignment) */}
                      {endSourceItems.map((src) => {
                        const srcPos = nodeCoords.get(src.id);
                        if (!srcPos) return null;

                        const x1 = srcPos.x + NODE_WIDTH;
                        const y1 = srcPos.y + NODE_HEIGHT / 2;
                        const x2 = endCircleX;
                        const y2 = canvasHeight / 2;
                        const joinX = x2 - TERMINAL_GAP * 0.45;

                        let pathD: string;
                        if (Math.abs(y2 - y1) < 1) {
                          pathD = `M ${x1} ${y1} L ${x2} ${y2}`;
                        } else {
                          const sign = y2 > y1 ? 1 : -1;
                          const r = Math.min(
                            6,
                            Math.abs(y2 - y1) / 2,
                            Math.max(0, (joinX - x1) / 2),
                            Math.max(0, (x2 - joinX) / 2)
                          );
                          pathD = `M ${x1} ${y1} L ${joinX - r} ${y1} Q ${joinX} ${y1} ${joinX} ${y1 + sign * r} L ${joinX} ${y2 - sign * r} Q ${joinX} ${y2} ${joinX + r} ${y2} L ${x2} ${y2}`;
                        }

                        const edgeState =
                          hasMultiChunks &&
                            !isChunksExpanded &&
                            src.id === translationLogs[0]?.id
                            ? chunkAggregateState
                            : getLogState(src);

                        return (
                          <path
                            key={`${src.id}->end`}
                            d={pathD}
                            fill="none"
                            stroke={stateColor(edgeState)}
                            strokeOpacity={0.55}
                            strokeWidth={2}
                          />
                        );
                      })}
                    </svg>

                    {/* State Machine Start Circle (Solid filled dot) */}
                    <div
                      style={{
                        left: startCircleX,
                        top: terminalY,
                        width: TERMINAL_SIZE,
                        height: TERMINAL_SIZE,
                      }}
                      className="absolute rounded-full bg-[#5B8267] dark:bg-[#6b9678] ring-4 ring-[#5B8267]/20 dark:ring-[#7da78c]/25 shadow-xs"
                      title="Bắt đầu"
                      aria-label="Bắt đầu"
                    />

                    {/* State Machine End Circle (Bullseye outer ring + inner filled dot) */}
                    <div
                      style={{
                        left: endCircleX,
                        top: terminalY,
                        width: TERMINAL_SIZE,
                        height: TERMINAL_SIZE,
                      }}
                      className={`absolute rounded-full border-2 flex items-center justify-center bg-white dark:bg-[#151f28] shadow-xs ${endState === "failed"
                        ? "border-rose-500/80 ring-4 ring-rose-500/15"
                        : endState === "running"
                          ? "border-sky-400/80 ring-4 ring-sky-400/15"
                          : "border-[#5B8267] dark:border-[#7da78c] ring-4 ring-[#5B8267]/15 dark:ring-[#7da78c]/20"
                        }`}
                      title="Kết thúc"
                      aria-label="Kết thúc"
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded-full ${endState === "failed"
                          ? "bg-rose-500"
                          : endState === "running"
                            ? "bg-sky-400 animate-pulse"
                            : "bg-[#5B8267] dark:bg-[#6b9678]"
                          }`}
                      />
                    </div>

                    {/* Dashed Group Container when Translation sub-chunks are expanded */}
                    {chunkGroupBox && (
                      <div
                        style={{
                          left: chunkGroupBox.x,
                          top: chunkGroupBox.y,
                          width: chunkGroupBox.width,
                          height: chunkGroupBox.height,
                        }}
                        className="absolute rounded-2xl border-2 border-dashed border-[#5B8267]/55 dark:border-[#7da78c]/55 bg-[#5B8267]/[0.04] dark:bg-[#5B8267]/[0.08] pointer-events-none z-0"
                      >
                        <div className="flex items-center justify-between px-3 pt-1">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#5B8267] dark:text-[#b5dec0]">
                            <Layers className="w-3 h-3" />
                            <span>
                              Nhóm Dịch nghĩa ({translationLogs.length} phân đoạn)
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleChunkChain(chain.key)}
                            className="pointer-events-auto text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/90 dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#5B8267] hover:text-[#5B8267] transition-colors cursor-pointer shadow-2xs"
                            title="Gom các sub-job thành 1 nhóm"
                          >
                            Gom lại
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Nodes */}
                    {visibleChainLogs.map((log) => {
                      const pos = nodeCoords.get(log.id);
                      if (!pos) return null;
                      const isTranslationChunk =
                        hasMultiChunks && log.jobType === "Translation";
                      const isCollapsedChunkSummary =
                        isTranslationChunk && !isChunksExpanded;
                      const isExpandedChunkNode =
                        isTranslationChunk && isChunksExpanded;
                      const state = isCollapsedChunkSummary
                        ? chunkAggregateState
                        : getLogState(log);
                      const isSelected = selectedLogId === log.id;
                      const durationMs = isCollapsedChunkSummary
                        ? chunkTotalDurationMs
                        : getDurationMs(
                          log.startAt,
                          log.endAt,
                          state === "running" ? effectiveNowMs : undefined
                        );

                      const stackBorderClass =
                        state === "failed"
                          ? "border-rose-500/45"
                          : state === "success"
                            ? "border-[#5B8267]/50 dark:border-[#7da78c]/50"
                            : "border-sky-400/50";

                      return (
                        <React.Fragment key={log.id}>
                          {/* Visual stacked-card layers behind collapsed multi-chunk node */}
                          {isCollapsedChunkSummary && (
                            <>
                              <div
                                style={{
                                  left: pos.x + 8,
                                  top: pos.y + 8,
                                  width: NODE_WIDTH,
                                  height: NODE_HEIGHT,
                                }}
                                aria-hidden="true"
                                className={`absolute rounded-xl border-2 border-dashed ${stackBorderClass} bg-slate-100/90 dark:bg-[#0e161e] pointer-events-none z-[1]`}
                              />
                              <div
                                style={{
                                  left: pos.x + 4,
                                  top: pos.y + 4,
                                  width: NODE_WIDTH,
                                  height: NODE_HEIGHT,
                                }}
                                aria-hidden="true"
                                className={`absolute rounded-xl border-2 ${stackBorderClass} bg-slate-50 dark:bg-[#121b24] pointer-events-none z-[2]`}
                              />
                            </>
                          )}

                          <button
                            ref={(el) => {
                              nodeRefs.current[log.id] = el;
                            }}
                            type="button"
                            onClick={() => {
                              if (isCollapsedChunkSummary) {
                                toggleChunkChain(chain.key);
                                onSelectLog(log);
                                return;
                              }
                              if (isExpandedChunkNode && isSelected) {
                                toggleChunkChain(chain.key);
                                return;
                              }
                              onSelectLog(log);
                            }}
                            style={{
                              left: pos.x,
                              top: pos.y,
                              width: NODE_WIDTH,
                              height: NODE_HEIGHT,
                            }}
                            title={
                              isCollapsedChunkSummary
                                ? `Nhóm gồm ${translationLogs.length} phân đoạn Dịch nghĩa — Bấm để mở rộng`
                                : isExpandedChunkNode
                                  ? "Bấm để xem chi tiết phân đoạn; bấm lần nữa hoặc bấm Gom lại để thu gọn"
                                  : undefined
                            }
                            className={`absolute text-left rounded-xl border-2 px-3 py-2 flex flex-col justify-between transition-all cursor-pointer ${isSelected
                              ? "border-amber-400 dark:border-amber-300 bg-amber-50/90 dark:bg-[#1e2a28] ring-4 ring-amber-400/30 shadow-[0_10px_28px_-6px_rgba(251,191,36,0.45)] scale-[1.04] z-20"
                              : `${state === "failed"
                                ? "border-rose-500/75"
                                : state === "success"
                                  ? "border-[#5B8267]/80 dark:border-[#7da78c]/75"
                                  : "border-sky-400/80"
                              } bg-white dark:bg-[#151f28] shadow-xs hover:shadow-md z-10 ${selectedLogId ? "opacity-80 hover:opacity-100" : ""
                              }`
                              }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-start justify-between gap-1.5">
                                <span
                                  className="text-[11px] font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug"
                                  title={JOB_TYPE_LABELS[log.jobType] || log.jobType}
                                >
                                  {JOB_TYPE_LABELS[log.jobType] || log.jobType}
                                </span>
                                {isCollapsedChunkSummary ? (
                                  <span className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-[#5B8267]/30 dark:border-[#7da78c]/45 shrink-0">
                                    <Layers className="w-2.5 h-2.5" />
                                    <span>{translationLogs.length} phân đoạn</span>
                                    <ChevronRight className="w-2.5 h-2.5" />
                                  </span>
                                ) : (
                                  <span
                                    className={`text-[10px] font-mono font-bold shrink-0 px-1.5 py-0.2 rounded ${isSelected
                                      ? "bg-amber-400 text-slate-950"
                                      : "text-slate-400"
                                      }`}
                                  >
                                    #{log.sequence}
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                @{log.serviceName || log.jobType}
                              </p>
                            </div>

                            <div className="flex items-center justify-between gap-1.5 pt-1">
                              {state === "success" ? (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0]">
                                  <CheckCircle2 className="w-2.5 h-2.5" />
                                  Thành công
                                </span>
                              ) : state === "failed" ? (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-400">
                                  <XCircle className="w-2.5 h-2.5" />
                                  Thất bại
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-sky-500/15 text-sky-700 dark:text-sky-400">
                                  <Loader2 className="w-2.5 h-2.5 animate-spin" />
                                  Đang chạy
                                </span>
                              )}
                              <span
                                className={`text-[10px] font-mono ${state === "running"
                                  ? "text-sky-600 dark:text-sky-400 font-semibold"
                                  : "text-slate-400"
                                  }`}
                              >
                                {formatDuration(durationMs, state === "running")}
                              </span>
                            </div>
                          </button>
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : viewMode === "timeline" ? (
          /* ── VIEW 2: TIMELINE / GANTT CHART ── */
          <div className="space-y-4">
            {chains.map((chain, chainIdx) => {
              const totalSpan = Math.max(
                1,
                timelineRange.maxEnd - timelineRange.minStart
              );
              const chainHasRunning = chain.logs.some(
                (l) => getLogState(l) === "running"
              );
              const chainTotalTasksMs = chain.logs.reduce((acc, l) => {
                const d = getDurationMs(
                  l.startAt,
                  l.endAt,
                  getLogState(l) === "running" ? effectiveNowMs : undefined
                );
                return d !== null ? acc + d : acc;
              }, 0);

              return (
                <div
                  key={chain.key}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#111922]/90 p-4 space-y-2.5 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0]">
                        {TARGET_TYPE_LABELS[chain.targetType] || chain.targetType}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 truncate">
                        Luồng xử lý #{chainIdx + 1}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">
                      {chain.logs.length} bước · Tổng tác vụ:{" "}
                      <strong
                        className={
                          chainHasRunning
                            ? "text-sky-600 dark:text-sky-400"
                            : "text-slate-700 dark:text-slate-200"
                        }
                      >
                        {formatDuration(chainTotalTasksMs, chainHasRunning)}
                      </strong>
                    </span>
                  </div>

                  <div className="space-y-2">
                    {chain.logs.map((log) => {
                      const state = getLogState(log);
                      const s = new Date(log.startAt).getTime();
                      const e = log.endAt
                        ? new Date(log.endAt).getTime()
                        : timelineRange.maxEnd;
                      const leftPct = Math.max(
                        0,
                        Math.min(
                          95,
                          ((s - timelineRange.minStart) / totalSpan) * 100
                        )
                      );
                      const widthPct = Math.max(
                        3,
                        Math.min(
                          100 - leftPct,
                          ((Math.max(s, e) - s) / totalSpan) * 100
                        )
                      );
                      const durationMs = getDurationMs(
                        log.startAt,
                        log.endAt,
                        state === "running" ? effectiveNowMs : undefined
                      );
                      const isSelected = selectedLogId === log.id;

                      return (
                        <button
                          key={log.id}
                          ref={(el) => {
                            nodeRefs.current[log.id] = el;
                          }}
                          type="button"
                          onClick={() => onSelectLog(log)}
                          className={`w-full text-left grid grid-cols-12 items-center gap-3 px-2.5 py-2 rounded-xl border-2 transition-all cursor-pointer ${isSelected
                            ? "border-amber-400 dark:border-amber-300 bg-amber-50/85 dark:bg-amber-500/10 ring-2 ring-amber-400/25 shadow-sm"
                            : "border-transparent hover:bg-slate-100/80 dark:hover:bg-slate-800/50"
                            }`}
                        >
                          <div className="col-span-4 min-w-0">
                            <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                              #{log.sequence}{" "}
                              {JOB_TYPE_LABELS[log.jobType] || log.jobType}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400 truncate">
                              {log.serviceName || log.jobType}
                            </div>
                          </div>

                          <div className="col-span-6 h-5 rounded-md bg-slate-100 dark:bg-slate-800/80 relative overflow-hidden">
                            <div
                              style={{
                                left: `${leftPct}%`,
                                width: `${widthPct}%`,
                              }}
                              className={`absolute top-1 bottom-1 rounded-sm ${state === "failed"
                                ? "bg-rose-500"
                                : state === "success"
                                  ? "bg-[#5B8267] dark:bg-[#6b9678]"
                                  : "bg-sky-500 animate-pulse"
                                }`}
                            />
                          </div>

                          <div
                            className={`col-span-2 text-right font-mono text-[11px] font-semibold ${state === "running"
                              ? "text-sky-600 dark:text-sky-400"
                              : "text-slate-600 dark:text-slate-300"
                              }`}
                          >
                            {formatDuration(durationMs, state === "running")}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* ── VIEW 3: MATRIX CLUSTER VIEW ── */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {matrixByJobType.map(([jobType, items]) => {
              const successCount = items.filter((i) => i.isSuccess).length;
              const failedCount = items.filter((i) => i.isFailed).length;
              return (
                <div
                  key={jobType}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#111922]/90 p-4 space-y-3 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        {JOB_TYPE_LABELS[jobType as keyof typeof JOB_TYPE_LABELS] ||
                          jobType}
                      </h3>
                      <p className="text-[10px] font-mono text-slate-400 truncate">
                        {jobType}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold shrink-0">
                      <span className="px-1.5 py-0.5 rounded bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0]">
                        {successCount} OK
                      </span>
                      {failedCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-700 dark:text-rose-400">
                          {failedCount} Lỗi
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {items.map((log) => {
                      const state = getLogState(log);
                      const isSelected = selectedLogId === log.id;
                      return (
                        <button
                          key={log.id}
                          ref={(el) => {
                            nodeRefs.current[log.id] = el;
                          }}
                          type="button"
                          onClick={() => onSelectLog(log)}
                          title={`#${log.sequence} • ${TARGET_TYPE_LABELS[log.targetType] || log.targetType}`}
                          className={`px-2 py-1.5 rounded-lg text-[10px] font-mono font-bold border-2 transition-all cursor-pointer ${isSelected
                            ? "border-amber-400 dark:border-amber-300 bg-amber-100/90 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 ring-2 ring-amber-400/35 scale-105 shadow-md"
                            : state === "failed"
                              ? "bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-300"
                              : state === "success"
                                ? "bg-[#5B8267]/15 dark:bg-[#5B8267]/25 border-[#5B8267]/40 dark:border-[#7da78c]/50 text-[#5B8267] dark:text-[#b5dec0]"
                                : "bg-sky-500/15 border-sky-500/40 text-sky-700 dark:text-sky-300"
                            }`}
                        >
                          #{log.sequence} · {log.serviceName || log.targetType}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Zoom Controls & Mini-summary (Airflow bottom controls) */}
      {viewMode === "dag" && logs.length > 0 && (
        <div className="absolute bottom-3 left-3 flex flex-col gap-1 bg-white/95 dark:bg-[#151f28]/95 border border-slate-200 dark:border-slate-700 rounded-xl p-1 shadow-md z-10">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.1).toFixed(1))))}
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title="Phóng to"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(1))))}
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title="Thu nhỏ"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title="Đặt lại tỉ lệ 100%"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Bottom-right Compact Minimap Overview (DAG mode) */}
      {viewMode === "dag" && chains.length > 0 && (
        <div className="hidden sm:flex flex-col gap-1.5 absolute bottom-3 right-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-[#151f28]/95 p-2.5 shadow-md z-10 max-w-[190px]">
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Thu phóng {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="text-[#5B8267] hover:underline cursor-pointer"
              title="Reset zoom"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
          <div className="flex flex-wrap gap-1">
            {logs.slice(0, 24).map((log) => {
              const state = getLogState(log);
              const isSelected = selectedLogId === log.id;
              return (
                <button
                  key={log.id}
                  type="button"
                  onClick={() => onSelectLog(log)}
                  className={`w-3.5 h-2 rounded-xs transition-transform cursor-pointer ${isSelected
                    ? "bg-amber-400 scale-125 ring-2 ring-white dark:ring-amber-200"
                    : state === "failed"
                      ? "bg-rose-500"
                      : state === "success"
                        ? "bg-[#5B8267] dark:bg-[#6b9678]"
                        : "bg-sky-400"
                    }`}
                  title={`#${log.sequence} ${log.jobType}`}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
