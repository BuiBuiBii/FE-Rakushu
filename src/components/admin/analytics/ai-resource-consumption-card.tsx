"use client";

import React from "react";
import {
  Cpu,
  Mic,
  BookOpen,
  Bot,
  Video,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Server,
  Zap,
} from "lucide-react";
import {
  MOCK_AI_RESOURCE_METRICS,
  MOCK_SERVICES_HEALTH,
} from "@/services/admin-analytics-data";
import { AiResourceMetrics, ServiceHealthStatus } from "@/types/admin-analytics";

export interface AiResourceConsumptionCardProps {
  metrics?: AiResourceMetrics;
  services?: ServiceHealthStatus[];
  isLoading?: boolean;
}

export function AiResourceConsumptionCard({
  metrics = MOCK_AI_RESOURCE_METRICS,
  services = MOCK_SERVICES_HEALTH,
  isLoading = false,
}: AiResourceConsumptionCardProps) {
  const formatNumber = (num: number) => num.toLocaleString("vi-VN");

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between h-full">
      {/* Header */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                Tài nguyên AI & Hạ tầng Microservices
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400">
                <Activity className="w-3 h-3 animate-pulse" />
                <span>99.9% Uptime</span>
              </span>
            </div>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
              Định mức tiêu thụ mô hình Whisper STT, GiNZA NLP, Token LLM và độ trễ hạ tầng
            </p>
          </div>
        </div>

        {/* 4 Core AI Pipeline Blocks */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
          {/* 1. Whisper ASR */}
          <div className="p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/60">
            <div className="flex items-center justify-between mb-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                <div className="w-6 h-6 rounded-lg bg-emerald-100 text-[#5B8267] dark:bg-emerald-950/40 dark:text-emerald-400 flex items-center justify-center">
                  <Mic className="w-3.5 h-3.5" />
                </div>
                <span>Whisper Japanese STT</span>
              </span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-100/70 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                Large-v3
              </span>
            </div>

            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-black text-slate-900 dark:text-white tabular-nums">
                {formatNumber(metrics.whisperHoursProcessed)}h
              </span>
              <span className="text-xs text-slate-500 font-medium">
                Audio đã xử lý
              </span>
            </div>

            <div className="mt-2 pt-2 border-t border-slate-200/50 dark:border-slate-700/50 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Độ trễ: <strong className="text-slate-700 dark:text-slate-200">{metrics.whisperAvgLatencyMs}ms</strong></span>
              <span>Độ chuẩn: <strong className="text-emerald-600 dark:text-emerald-400">{metrics.whisperSuccessRate}%</strong></span>
            </div>
          </div>

          {/* 2. GiNZA NLP */}
          <div className="p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/60">
            <div className="flex items-center justify-between mb-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                <div className="w-6 h-6 rounded-lg bg-blue-100 text-[#2E90D9] dark:bg-blue-950/40 dark:text-blue-400 flex items-center justify-center">
                  <BookOpen className="w-3.5 h-3.5" />
                </div>
                <span>GiNZA NLP & Segmenter</span>
              </span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-100/70 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300">
                Sudachi
              </span>
            </div>

            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-black text-slate-900 dark:text-white tabular-nums">
                {(metrics.ginzaCharactersParsed / 1_000_000).toFixed(1)}M
              </span>
              <span className="text-xs text-slate-500 font-medium">
                Ký tự đã bóc tách
              </span>
            </div>

            <div className="mt-2 pt-2 border-t border-slate-200/50 dark:border-slate-700/50 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Tra cứu: <strong className="text-slate-700 dark:text-slate-200">{metrics.ginzaLookupSpeedMs}ms</strong></span>
              <span>Cache Hit: <strong className="text-[#2E90D9]">{metrics.cacheHitRatePercent}%</strong></span>
            </div>
          </div>

          {/* 3. AI Tutor & LLM Tokens */}
          <div className="p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/60">
            <div className="flex items-center justify-between mb-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                <div className="w-6 h-6 rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 flex items-center justify-center">
                  <Bot className="w-3.5 h-3.5" />
                </div>
                <span>AI Tutor & Sinh câu hỏi</span>
              </span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100/70 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                Tokens LLM
              </span>
            </div>

            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-black text-slate-900 dark:text-white tabular-nums">
                {((metrics.llmPromptTokens + metrics.llmCompletionTokens) / 1_000_000).toFixed(1)}M
              </span>
              <span className="text-xs text-slate-500 font-medium">
                Tổng Tokens
              </span>
            </div>

            <div className="mt-2 pt-2 border-t border-slate-200/50 dark:border-slate-700/50 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Chi phí: <strong className="text-slate-700 dark:text-slate-200">${metrics.llmTotalCostUsd} (~{new Intl.NumberFormat("vi-VN").format(metrics.llmTotalCostVnd)}₫)</strong></span>
            </div>
          </div>

          {/* 4. Video Streaming CDN */}
          <div className="p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/60">
            <div className="flex items-center justify-between mb-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                <div className="w-6 h-6 rounded-lg bg-purple-100 text-purple-700 dark:bg-purple-950/40 dark:text-purple-400 flex items-center justify-center">
                  <Video className="w-3.5 h-3.5" />
                </div>
                <span>HLS Media Streaming</span>
              </span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-purple-100/70 text-purple-800 dark:bg-purple-950/50 dark:text-purple-300">
                Cloudflare CDN
              </span>
            </div>

            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-black text-slate-900 dark:text-white tabular-nums">
                {metrics.streamingBandwidthTb} TB
              </span>
              <span className="text-xs text-slate-500 font-medium">
                Băng thông phát video
              </span>
            </div>

            <div className="mt-2 pt-2 border-t border-slate-200/50 dark:border-slate-700/50 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Đỉnh tải: <strong className="text-slate-700 dark:text-slate-200">{formatNumber(metrics.activeStreamingConnections)} streams</strong></span>
              <span>Uptime: <strong className="text-emerald-600 dark:text-emerald-400">99.98%</strong></span>
            </div>
          </div>
        </div>
      </div>

      {/* Microservices Health Status */}
      <div>
        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Server className="w-3.5 h-3.5 text-slate-400" />
            <span>Trạng thái cụm dịch vụ Microservices</span>
          </span>
          <span className="text-[10px] text-slate-400">
            Giám sát tự động 30s
          </span>
        </div>

        <div className="space-y-1.5">
          {services.map((svc) => (
            <div
              key={svc.id}
              className="px-3 py-2 rounded-xl bg-slate-50/70 dark:bg-slate-800/30 border border-slate-100 dark:border-slate-800/60 flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    svc.status === "healthy"
                      ? "bg-emerald-500 shadow-xs shadow-emerald-500/50"
                      : svc.status === "degraded"
                      ? "bg-amber-500 shadow-xs shadow-amber-500/50"
                      : "bg-rose-500 shadow-xs shadow-rose-500/50"
                  }`}
                />
                <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
                  {svc.name}
                </span>
              </div>

              <div className="flex items-center gap-3 shrink-0 text-[11px]">
                <span className="text-slate-400 font-mono">
                  {svc.latencyMs}ms
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                    svc.status === "healthy"
                      ? "bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400"
                      : svc.status === "degraded"
                      ? "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"
                      : "bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400"
                  }`}
                >
                  {svc.status === "healthy" ? "Ổn định" : svc.status === "degraded" ? "Tải cao" : "Gặp sự cố"}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
          <span>Chi phí AI ước tính chỉ chiếm ~0.48% doanh thu gói học</span>
          <span className="font-semibold text-emerald-600 dark:text-emerald-400">Hiệu năng tối ưu</span>
        </div>
      </div>
    </div>
  );
}
