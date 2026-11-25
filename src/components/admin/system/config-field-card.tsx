"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  History,
  Loader2,
  RotateCcw,
  Save,
  X,
} from "lucide-react";
import {
  SystemConfigurationDto,
  SystemConfigurationVersionDto,
} from "@/types/system-configuration";
import {
  formatConfigDateTime,
  formatConfigTitle,
  isIntegerDataType,
  isMultilineConfig,
  isSensitiveConfigKey,
} from "./config-helpers";

interface ConfigFieldCardProps {
  config: SystemConfigurationDto;
  groupName?: string | null;
  onRequestUpdateValue: (config: SystemConfigurationDto, nextValue: string) => void;
  onRequestSwitchVersion: (config: SystemConfigurationDto, version: number) => void;
  onLoadDetail: (id: string) => Promise<SystemConfigurationDto | null>;
  isUpdatingThis: boolean;
  lastSavedAtToken?: number;
}

export function ConfigFieldCard({
  config,
  groupName,
  onRequestUpdateValue,
  onRequestSwitchVersion,
  onLoadDetail,
  isUpdatingThis,
  lastSavedAtToken = 0,
}: ConfigFieldCardProps) {
  const serverValue = config.configValue ?? "";

  const [isEditing, setIsEditing] = useState(false);
  const [localValue, setLocalValue] = useState(serverValue);
  const [showSecret, setShowSecret] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [detailData, setDetailData] = useState<SystemConfigurationDto | null>(null);

  // Đồng bộ lại state khi dữ liệu server thay đổi hoặc sau khi cập nhật thành công
  useEffect(() => {
    setLocalValue(config.configValue ?? "");
    setIsEditing(false);
  }, [config.id, config.configValue, config.versionInUsed, lastSavedAtToken]);

  const isDirty = localValue !== serverValue;
  const isSensitive = isSensitiveConfigKey(config.configKey);
  const isMultiline = isMultilineConfig(config);
  const isInteger = isIntegerDataType(config.dataType);

  const hasFreshDetail =
    detailData &&
    detailData.id === config.id &&
    detailData.versionInUsed === config.versionInUsed &&
    detailData.updatedAt === config.updatedAt;
  const activeData = hasFreshDetail ? detailData : config;
  const histories: SystemConfigurationVersionDto[] = Array.isArray(activeData.histories)
    ? [...activeData.histories].sort((a, b) => b.version - a.version)
    : [];

  const isInvalidInteger =
    isEditing && isInteger && !/^-?\d+$/.test(localValue.trim());

  const handleStartEdit = () => {
    setLocalValue(serverValue);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setLocalValue(serverValue);
    setIsEditing(false);
  };

  const handleToggleHistory = async () => {
    const nextOpen = !isHistoryOpen;
    setIsHistoryOpen(nextOpen);
    if (nextOpen) {
      setIsLoadingHistory(true);
      try {
        const fresh = await onLoadDetail(config.id);
        if (fresh) {
          setDetailData(fresh);
        }
      } finally {
        setIsLoadingHistory(false);
      }
    }
  };

  return (
    <div
      className={`rounded-xl border p-4 transition-colors ${
        isEditing
          ? "border-[#5B8267] bg-[#5B8267]/[0.03] dark:bg-[#5B8267]/[0.07] ring-2 ring-[#5B8267]/15"
          : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0e161e]/50"
      } ${isMultiline ? "md:col-span-2" : ""}`}
    >
      {/* Top label & action buttons */}
      <div className="flex flex-wrap items-start justify-between gap-2 mb-2.5">
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor={`config-input-${config.id}`}
              className="text-sm font-bold text-slate-900 dark:text-white"
            >
              {formatConfigTitle(config.configKey, groupName)}
            </label>
            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-[#5B8267]/20 dark:border-[#7da78c]/45 font-mono">
              v{config.versionInUsed}
            </span>
            {config.dataType && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono">
                {config.dataType}
              </span>
            )}
            {isEditing && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-400/30">
                Đang chỉnh sửa
              </span>
            )}
          </div>
          {config.configKey && (
            <p className="text-[11px] font-mono text-slate-400 dark:text-slate-500 truncate">
              {config.configKey}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isEditing && (
            <button
              type="button"
              onClick={handleStartEdit}
              disabled={isUpdatingThis}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/45 hover:bg-[#5B8267]/20 disabled:opacity-50 transition-colors cursor-pointer"
              title="Chỉnh sửa riêng cấu hình này"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Chỉnh sửa</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleHistory}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
              isHistoryOpen
                ? "bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100"
                : "bg-white dark:bg-[#151f28] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
            title="Xem và chuyển đổi lịch sử phiên bản"
          >
            {isLoadingHistory ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <History className="w-3.5 h-3.5" />
            )}
            <span>Lịch sử ({histories.length})</span>
          </button>
        </div>
      </div>

      {/* Value Display (Read-only) OR Individual Edit Mode */}
      <div className="mt-2">
        {isEditing ? (
          isMultiline ? (
            <textarea
              id={`config-input-${config.id}`}
              rows={5}
              value={localValue}
              onChange={(e) => setLocalValue(e.target.value)}
              disabled={isUpdatingThis}
              className="w-full rounded-xl border border-[#5B8267]/60 bg-white dark:bg-[#151f28] px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 dark:text-slate-100 font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267] disabled:opacity-60 transition-all"
              placeholder="Nhập giá trị cấu hình..."
            />
          ) : (
            <div className="flex items-center gap-2">
              <input
                id={`config-input-${config.id}`}
                type={isSensitive && !showSecret ? "password" : isInteger ? "number" : "text"}
                step={isInteger ? 1 : undefined}
                inputMode={isInteger ? "numeric" : undefined}
                value={localValue}
                onChange={(e) => setLocalValue(e.target.value)}
                disabled={isUpdatingThis}
                className="flex-1 min-w-0 rounded-xl border border-[#5B8267]/60 bg-white dark:bg-[#151f28] px-3.5 py-2 text-xs sm:text-sm text-slate-800 dark:text-slate-100 font-mono focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267] disabled:opacity-60 transition-all"
                placeholder="Nhập giá trị cấu hình..."
              />
              {isSensitive && (
                <button
                  type="button"
                  onClick={() => setShowSecret((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                  title={showSecret ? "Ẩn giá trị" : "Hiện giá trị"}
                >
                  {showSecret ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Ẩn</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Hiện</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )
        ) : (
          <div className="flex items-start gap-2">
            <div
              className={`flex-1 min-w-0 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#151f28] px-3.5 py-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200 font-mono ${
                isMultiline
                  ? "max-h-40 overflow-y-auto whitespace-pre-wrap leading-relaxed"
                  : "truncate"
              }`}
            >
              {isSensitive && !showSecret ? (
                <span className="tracking-widest text-slate-400">
                  ••••••••••••••••••••••••
                </span>
              ) : serverValue ? (
                serverValue
              ) : (
                <span className="italic text-slate-400">(rỗng)</span>
              )}
            </div>

            {isSensitive && (
              <button
                type="button"
                onClick={() => setShowSecret((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                title={showSecret ? "Ẩn giá trị" : "Hiện giá trị"}
              >
                {showSecret ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Ẩn</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Hiện</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}

        {isInvalidInteger && (
          <p className="mt-1.5 text-[11px] font-medium text-rose-500">
            Giá trị phải là số nguyên hợp lệ (Integer).
          </p>
        )}
      </div>

      {/* Description & individual edit controls */}
      <div className="mt-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          {config.description && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {config.description}
            </p>
          )}
          <p className="inline-flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500">
            <Clock className="w-3 h-3 shrink-0" />
            <span>Cập nhật: {formatConfigDateTime(config.updatedAt)}</span>
          </p>
        </div>

        {isEditing && (
          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
            <button
              type="button"
              onClick={handleCancelEdit}
              disabled={isUpdatingThis}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>Hủy</span>
            </button>
            <button
              type="button"
              onClick={() => onRequestUpdateValue(config, localValue)}
              disabled={!isDirty || isInvalidInteger || isUpdatingThis}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-xs disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {isUpdatingThis ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>{isUpdatingThis ? "Đang cập nhật..." : "Cập nhật"}</span>
            </button>
          </div>
        )}
      </div>

      {/* Expandable Version History Drawer */}
      {isHistoryOpen && (
        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Lịch sử phiên bản (GET /api/system-configurations/&#123;id&#125;)
            </span>
            {isLoadingHistory && (
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                <Loader2 className="w-3 h-3 animate-spin" />
                Đang tải từ máy chủ...
              </span>
            )}
          </div>

          {histories.length === 0 ? (
            <p className="text-xs text-slate-400 py-2">
              Chưa có dữ liệu lịch sử phiên bản.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
              {histories.map((h) => {
                const displayHistoryVal =
                  isSensitive && !showSecret
                    ? "••••••••••••••••••••"
                    : h.configValue ?? "";

                return (
                  <div
                    key={h.version}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                      h.isActive
                        ? "border-[#5B8267]/45 dark:border-[#7da78c]/55 bg-[#5B8267]/8 dark:bg-[#5B8267]/20"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28]"
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                          v{h.version}
                        </span>
                        {h.isActive ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#5B8267]/15 dark:bg-[#5B8267]/30 text-[#3d654a] dark:text-[#b5dec0]">
                            <Check className="w-2.5 h-2.5" />
                            Đang áp dụng
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                            Không hoạt động
                          </span>
                        )}
                        <span className="text-[11px] text-slate-400">
                          {formatConfigDateTime(h.createdAt)}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] text-slate-600 dark:text-slate-300 truncate">
                        {displayHistoryVal || (
                          <span className="italic text-slate-400">(rỗng)</span>
                        )}
                      </p>
                    </div>

                    {!h.isActive && (
                      <button
                        type="button"
                        onClick={() => onRequestSwitchVersion(config, h.version)}
                        disabled={isUpdatingThis}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-[#5B8267]/40 dark:border-[#7da78c]/55 text-[#5B8267] dark:text-[#b5dec0] hover:bg-[#5B8267]/10 dark:hover:bg-[#5B8267]/25 disabled:opacity-50 transition-colors shrink-0 cursor-pointer self-start sm:self-center"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Kích hoạt v{h.version}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
