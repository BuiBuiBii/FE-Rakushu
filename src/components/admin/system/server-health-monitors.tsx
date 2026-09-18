import React from "react";
import {
  Cpu,
  HardDrive,
  Activity,
  Server,
  Network,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from "lucide-react";
import { ServerResourceMetrics, ServiceHealthStatus } from "@/types/admin-analytics";
import { cn } from "@/lib/utils";

interface ServerHealthMonitorsProps {
  resources: ServerResourceMetrics;
  services: ServiceHealthStatus[];
}

export function ServerHealthMonitors({
  resources,
  services,
}: ServerHealthMonitorsProps) {
  const getStatusBadge = (status: ServiceHealthStatus["status"]) => {
    switch (status) {
      case "healthy":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
            <CheckCircle2 className="w-3 h-3 text-emerald-500" />
            Bình thường
          </span>
        );
      case "degraded":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40">
            <AlertTriangle className="w-3 h-3 text-amber-500" />
            Độ trễ cao
          </span>
        );
      case "outage":
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-800/40">
            <XCircle className="w-3 h-3 text-rose-500" />
            Gián đoạn
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top 4 Hardware Resource Gauges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* CPU */}
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f2b] shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <div className="p-2 rounded-xl bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400">
                <Cpu className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider">CPU Load</span>
            </div>
            <span className="text-lg font-bold font-mono text-slate-900 dark:text-white">
              {resources.cpuUsagePercent}%
            </span>
          </div>
          <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#5B8267] rounded-full transition-all duration-500"
              style={{ width: `${resources.cpuUsagePercent}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>8 Cores / 16 Threads</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">Tải ổn định</span>
          </div>
        </div>

        {/* RAM Memory */}
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f2b] shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <div className="p-2 rounded-xl bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400">
                <Server className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider">Bộ nhớ RAM</span>
            </div>
            <span className="text-lg font-bold font-mono text-slate-900 dark:text-white">
              {resources.memoryUsagePercent}%
            </span>
          </div>
          <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#5B8267] rounded-full transition-all duration-500"
              style={{ width: `${resources.memoryUsagePercent}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>{resources.memoryUsedGb} GB / {resources.memoryTotalGb} GB</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">Khả dụng: 12.2 GB</span>
          </div>
        </div>

        {/* Storage */}
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f2b] shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <div className="p-2 rounded-xl bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400">
                <HardDrive className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider">Ổ cứng NVMe</span>
            </div>
            <span className="text-lg font-bold font-mono text-slate-900 dark:text-white">
              {resources.diskUsagePercent}%
            </span>
          </div>
          <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#5B8267] rounded-full transition-all duration-500"
              style={{ width: `${resources.diskUsagePercent}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>{resources.diskUsedGb} GB / {resources.diskTotalGb} GB</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">Dung lượng an toàn</span>
          </div>
        </div>

        {/* Network & Uptime */}
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f2b] shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <div className="p-2 rounded-xl bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400">
                <Network className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider">Băng thông & Uptime</span>
            </div>
            <span className="text-xs font-bold font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
              {resources.uptimeDays} ngày online
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs pt-1">
            <div>
              <span className="text-slate-400 block text-[10px]">Tải vào (In)</span>
              <span className="font-bold text-slate-800 dark:text-white font-mono">
                {resources.networkInMbps} Mbps
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Tải ra (Out)</span>
              <span className="font-bold text-slate-800 dark:text-white font-mono">
                {resources.networkOutMbps} Mbps
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
            <span>Kết nối đồng thời</span>
            <span className="font-mono font-bold text-slate-700 dark:text-slate-200">
              {resources.activeConnections.toLocaleString()} sockets
            </span>
          </div>
        </div>
      </div>

      {/* Services Health Status Table */}
      <div className="p-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f2b] shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800 dark:text-white">
                Trạng thái hoạt động của các dịch vụ lõi (Microservices)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Giám sát thời gian hoạt động (uptime) và độ trễ phản hồi thời gian thực
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-[#121a24] text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="px-4 py-3">Dịch vụ</th>
                <th className="px-4 py-3">Phân loại</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Tỷ lệ hoạt động (Uptime)</th>
                <th className="px-4 py-3">Độ trễ phản hồi (Latency)</th>
                <th className="px-4 py-3 text-right">Kiểm tra lần cuối</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-sm">
              {services.map((svc) => (
                <tr
                  key={svc.id}
                  className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white">
                    {svc.name}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {svc.category}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    {getStatusBadge(svc.status)}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap font-mono text-xs font-bold text-slate-700 dark:text-slate-300">
                    {svc.uptimePercentage}%
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span
                      className={cn(
                        "font-mono text-xs font-semibold",
                        svc.latencyMs < 100
                          ? "text-[#5B8267] dark:text-emerald-400"
                          : svc.latencyMs < 250
                          ? "text-slate-700 dark:text-slate-300"
                          : "text-amber-500"
                      )}
                    >
                      {svc.latencyMs} ms
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap text-xs text-slate-400">
                    {svc.lastChecked}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

