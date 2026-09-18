"use client";

import React, { useState } from "react";
import { Activity, RefreshCcw } from "lucide-react";
import {
  MOCK_SERVER_RESOURCES,
  MOCK_SERVICES_HEALTH,
  INITIAL_SYSTEM_ERROR_LOGS,
} from "@/services/admin-analytics-data";
import { ServerHealthMonitors } from "@/components/admin/system/server-health-monitors";
import { ErrorLogsViewer } from "@/components/admin/system/error-logs-viewer";
import { SystemErrorLog, ErrorLogStatus } from "@/types/admin-analytics";

export default function AdminSystemPage() {
  const [logs, setLogs] = useState<SystemErrorLog[]>(INITIAL_SYSTEM_ERROR_LOGS);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleUpdateLogStatus = (logId: string, status: ErrorLogStatus) => {
    setLogs((prev) =>
      prev.map((log) => (log.id === logId ? { ...log, status } : log))
    );
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 600);
  };

  return (
    <div className="space-y-6 pb-12 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400">
              <Activity className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Sức khỏe máy chủ & Nhật ký lỗi hệ thống
            </h1>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Giám sát tài nguyên phần cứng thời gian thực, độ khả dụng của microservices và quản lý sự cố lỗi phát sinh.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
          >
            <RefreshCcw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-[#5B8267]" : ""}`} />
            <span>{isRefreshing ? "Đang đồng bộ..." : "Làm mới giám sát"}</span>
          </button>
        </div>
      </div>

      {/* 1. Server Hardware Resources & Microservices Health */}
      <ServerHealthMonitors
        resources={MOCK_SERVER_RESOURCES}
        services={MOCK_SERVICES_HEALTH}
      />

      {/* 2. Searchable Error Logs with Stack Trace Modal */}
      <ErrorLogsViewer
        logs={logs}
        onUpdateLogStatus={handleUpdateLogStatus}
      />
    </div>
  );
}

