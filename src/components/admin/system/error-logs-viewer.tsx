"use client";

import React, { useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  Search,
  CheckCircle2,
  X,
  Code2,
  Clock,
  Terminal,
  ChevronRight,
  ShieldAlert,
  HelpCircle,
} from "lucide-react";
import {
  SystemErrorLog,
  ErrorLogLevel,
  ErrorLogStatus,
} from "@/types/admin-analytics";
import { cn } from "@/lib/utils";

interface ErrorLogsViewerProps {
  logs: SystemErrorLog[];
  onUpdateLogStatus: (logId: string, status: ErrorLogStatus) => void;
}

export function ErrorLogsViewer({
  logs,
  onUpdateLogStatus,
}: ErrorLogsViewerProps) {
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedLevel, setSelectedLevel] = useState<"all" | ErrorLogLevel>("all");
  const [selectedStatus, setSelectedStatus] = useState<"all" | ErrorLogStatus>("all");
  const [inspectedLog, setInspectedLog] = useState<SystemErrorLog | null>(null);

  const filteredLogs = logs.filter((l) => {
    if (selectedLevel !== "all" && l.level !== selectedLevel) return false;
    if (selectedStatus !== "all" && l.status !== selectedStatus) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchMsg = l.message.toLowerCase().includes(q);
      const matchSvc = l.service.toLowerCase().includes(q);
      const matchTrace = l.traceId.toLowerCase().includes(q);
      const matchEndpoint = l.endpoint?.toLowerCase().includes(q) || false;
      if (!matchMsg && !matchSvc && !matchTrace && !matchEndpoint) return false;
    }

    return true;
  });

  const getLevelBadge = (level: ErrorLogLevel) => {
    switch (level) {
      case "critical":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30">
            Critical
          </span>
        );
      case "error":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20">
            Error
          </span>
        );
      case "warning":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            Warning
          </span>
        );
      case "info":
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
            Info
          </span>
        );
    }
  };

  const getStatusBadge = (status: ErrorLogStatus) => {
    switch (status) {
      case "resolved":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
            <CheckCircle2 className="w-3 h-3" />
            Đã xử lý
          </span>
        );
      case "investigating":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40">
            Đang xử lý
          </span>
        );
      case "unresolved":
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-800/40">
            Chưa xử lý
          </span>
        );
    }
  };

  return (
    <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f2b] shadow-sm space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800 dark:text-white">
              Nhật ký lỗi hệ thống (System Error Logs)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tra cứu mã lỗi, stack trace và theo dõi tiến độ xử lý sự cố máy chủ
            </p>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Tìm theo nội dung lỗi, service hoặc Trace ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white dark:bg-[#16212e] border border-slate-200 dark:border-slate-700/80 rounded-xl text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40 focus:border-[#5B8267]"
          />
        </div>

        {/* Level Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
          <div className="flex items-center bg-slate-200/60 dark:bg-slate-800 p-1 rounded-xl shrink-0 text-xs">
            {(
              [
                { label: "Tất cả", value: "all" },
                { label: "Critical", value: "critical" },
                { label: "Error", value: "error" },
                { label: "Warning", value: "warning" },
              ] as const
            ).map((lvl) => (
              <button
                key={lvl.value}
                onClick={() => setSelectedLevel(lvl.value)}
                className={cn(
                  "px-2.5 py-1 rounded-lg font-semibold transition-all whitespace-nowrap",
                  selectedLevel === lvl.value
                    ? "bg-white dark:bg-[#1a2636] text-[#5B8267] dark:text-emerald-400 shadow-sm font-bold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                {lvl.label}
              </button>
            ))}
          </div>

          {/* Status filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value as "all" | ErrorLogStatus)}
            className="px-3 py-1.5 bg-white dark:bg-[#16212e] border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/40"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="unresolved">Chưa xử lý</option>
            <option value="investigating">Đang xử lý</option>
            <option value="resolved">Đã xử lý</option>
          </select>
        </div>
      </div>

      {/* Logs Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-[#121a24] text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <th className="px-4 py-3">Thời gian & Mức độ</th>
              <th className="px-4 py-3">Dịch vụ & Endpoint</th>
              <th className="px-4 py-3">Nội dung lỗi (Message)</th>
              <th className="px-4 py-3">Trace ID</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                  Không tìm thấy bản ghi lỗi nào phù hợp
                </td>
              </tr>
            ) : (
              filteredLogs.map((log) => (
                <tr
                  key={log.id}
                  className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                >
                  {/* Timestamp & Level */}
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      {getLevelBadge(log.level)}
                      <span className="font-mono text-slate-500 dark:text-slate-400 text-[11px]">
                        {log.timestamp}
                      </span>
                    </div>
                  </td>

                  {/* Service & Endpoint */}
                  <td className="px-4 py-3 whitespace-nowrap">
                    <p className="font-bold text-slate-800 dark:text-white">
                      {log.service}
                    </p>
                    {log.endpoint && (
                      <p className="font-mono text-[10px] text-slate-400 mt-0.5">
                        {log.statusCode && (
                          <span className="font-bold text-rose-500 mr-1">
                            [{log.statusCode}]
                          </span>
                        )}
                        {log.endpoint}
                      </p>
                    )}
                  </td>

                  {/* Message */}
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-800 dark:text-slate-200 line-clamp-2 max-w-md">
                      {log.message}
                    </p>
                    {log.occurrences > 1 && (
                      <span className="inline-block text-[10px] text-slate-400 mt-0.5">
                        Lặp lại {log.occurrences} lần
                      </span>
                    )}
                  </td>

                  {/* Trace ID */}
                  <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px] text-slate-400">
                    {log.traceId}
                  </td>

                  {/* Status */}
                  <td className="px-4 py-3 whitespace-nowrap">
                    {getStatusBadge(log.status)}
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => setInspectedLog(log)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-[#5B8267] hover:text-white text-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-[#5B8267] dark:hover:text-white transition-colors"
                      >
                        <Code2 className="w-3.5 h-3.5" />
                        <span>Xem Stack</span>
                      </button>

                      {log.status !== "resolved" ? (
                        <button
                          onClick={() => onUpdateLogStatus(log.id, "resolved")}
                          title="Đánh dấu đã giải quyết"
                          className="p-1 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          onClick={() => onUpdateLogStatus(log.id, "investigating")}
                          title="Mở lại điều tra"
                          className="p-1 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Clock className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Stack Trace Inspection Modal */}
      {inspectedLog &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[9999] w-screen h-screen bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
            <div className="relative w-full max-w-2xl bg-white dark:bg-[#121c27] rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh] animate-scaleUp">
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400">
                    <Terminal className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-800 dark:text-white">
                      Chi tiết Stack Trace lỗi
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Trace ID: <span className="font-mono">{inspectedLog.traceId}</span> • {inspectedLog.service}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setInspectedLog(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 overflow-y-auto space-y-4 text-xs">
                <div>
                  <span className="font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    Thông điệp lỗi (Message)
                  </span>
                  <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/80 font-mono text-slate-800 dark:text-slate-200">
                    {inspectedLog.message}
                  </div>
                </div>

                {inspectedLog.stackTrace && (
                  <div>
                    <span className="font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      Chi tiết Stack Trace
                    </span>
                    <pre className="p-4 rounded-xl bg-slate-950 text-emerald-400 font-mono text-[11px] overflow-x-auto leading-relaxed border border-slate-800">
                      {inspectedLog.stackTrace}
                    </pre>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div>
                    <span className="text-slate-400 block text-[11px]">Thời điểm ghi nhận:</span>
                    <span className="font-mono font-bold text-slate-700 dark:text-slate-200">
                      {inspectedLog.timestamp}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Endpoint / Route:</span>
                    <span className="font-mono font-bold text-slate-700 dark:text-slate-200">
                      {inspectedLog.endpoint || "N/A"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40">
                <span className="text-xs text-slate-400">
                  Trạng thái hiện tại: {getStatusBadge(inspectedLog.status)}
                </span>
                <div className="flex items-center gap-2">
                  {inspectedLog.status !== "resolved" && (
                    <button
                      onClick={() => {
                        onUpdateLogStatus(inspectedLog.id, "resolved");
                        setInspectedLog(null);
                      }}
                      className="px-4 py-2 text-xs font-semibold rounded-xl text-white bg-[#5B8267] hover:bg-[#476852] transition-colors"
                    >
                      Đánh dấu đã khắc phục
                    </button>
                  )}
                  <button
                    onClick={() => setInspectedLog(null)}
                    className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    Đóng
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

