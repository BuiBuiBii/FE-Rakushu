"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  AudioLines,
  CheckCircle2,
  Cloud,
  CreditCard,
  KeyRound,
  Layers,
  Loader2,
  RefreshCcw,
  RotateCcw,
  Save,
  Search,
  Settings,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { systemConfigurationApi } from "@/api";
import {
  SystemConfigurationDto,
  SystemConfigurationGroupDto,
} from "@/types/system-configuration";
import { getApiErrorMessage } from "@/lib/api-error";
import { ConfigFieldCard } from "@/components/admin/system/config-field-card";
import {
  getGroupTabMeta,
  groupConfigsIntoSections,
  isIntegerDataType,
} from "@/components/admin/system/config-helpers";

function getGroupIcon(groupName?: string | null) {
  switch ((groupName || "").trim()) {
    case "AwsSettings":
      return Cloud;
    case "AzureSettings":
      return AudioLines;
    case "JwtSettings":
      return KeyRound;
    case "VnPaySettings":
      return CreditCard;
    default:
      return SlidersHorizontal;
  }
}

export default function AdminSystemPage() {
  const [groups, setGroups] = useState<SystemConfigurationGroupDto[]>([]);
  const [activeGroupName, setActiveGroupName] = useState<string>("");
  const [draftValues, setDraftValues] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const [savingIds, setSavingIds] = useState<Record<string, boolean>>({});
  const [switchingTarget, setSwitchingTarget] = useState<{
    id: string;
    version: number;
  } | null>(null);
  const [isSavingBatch, setIsSavingBatch] = useState<boolean>(false);

  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  const showToast = useCallback(
    (message: string, type: "success" | "error" = "success") => {
      setToast({ message, type });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const syncDraftsFromGroups = useCallback(
    (loadedGroups: SystemConfigurationGroupDto[], preserveDirty = false) => {
      setDraftValues((prev) => {
        const next: Record<string, string> = {};
        for (const group of loadedGroups) {
          for (const cfg of group.configurations || []) {
            const serverVal = cfg.configValue ?? "";
            if (preserveDirty && cfg.id in prev) {
              next[cfg.id] = prev[cfg.id];
            } else {
              next[cfg.id] = serverVal;
            }
          }
        }
        return next;
      });
    },
    []
  );

  const fetchConfigurations = useCallback(
    async (showRefreshSpinner = false) => {
      if (showRefreshSpinner) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setApiError(null);

      try {
        const data = await systemConfigurationApi.getSystemConfigurations();
        const normalized = Array.isArray(data) ? data : [];
        setGroups(normalized);
        syncDraftsFromGroups(normalized, false);

        setActiveGroupName((prevActive) => {
          if (
            prevActive &&
            normalized.some((g) => (g.groupName || "") === prevActive)
          ) {
            return prevActive;
          }
          return normalized[0]?.groupName || "";
        });
      } catch (err) {
        const msg = getApiErrorMessage(
          err,
          "Không thể tải danh sách cấu hình hệ thống từ máy chủ."
        );
        setApiError(msg);
        setGroups([]);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [syncDraftsFromGroups]
  );

  useEffect(() => {
    fetchConfigurations(false);
  }, [fetchConfigurations]);

  const activeGroup = useMemo(() => {
    if (groups.length === 0) return null;
    return (
      groups.find((g) => (g.groupName || "") === activeGroupName) || groups[0]
    );
  }, [groups, activeGroupName]);

  const activeConfigs = useMemo(
    () => activeGroup?.configurations || [],
    [activeGroup]
  );

  const filteredConfigs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeConfigs;
    return activeConfigs.filter(
      (c) =>
        (c.configKey || "").toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q) ||
        (c.configValue || "").toLowerCase().includes(q)
    );
  }, [activeConfigs, searchQuery]);

  const sections = useMemo(
    () => groupConfigsIntoSections(activeGroup?.groupName, filteredConfigs),
    [activeGroup?.groupName, filteredConfigs]
  );

  const dirtyConfigsInActiveTab = useMemo(
    () =>
      activeConfigs.filter((c) => {
        const currentDraft = draftValues[c.id] ?? c.configValue ?? "";
        return currentDraft !== (c.configValue ?? "");
      }),
    [activeConfigs, draftValues]
  );

  const getGroupDirtyCount = useCallback(
    (group: SystemConfigurationGroupDto) => {
      return (group.configurations || []).filter((c) => {
        const currentDraft = draftValues[c.id] ?? c.configValue ?? "";
        return currentDraft !== (c.configValue ?? "");
      }).length;
    },
    [draftValues]
  );

  const handleDraftChange = useCallback((id: string, value: string) => {
    setDraftValues((prev) => ({ ...prev, [id]: value }));
  }, []);

  const handleLoadDetail = useCallback(
    async (id: string): Promise<SystemConfigurationDto | null> => {
      try {
        const detail = await systemConfigurationApi.getSystemConfigurationById(id);
        return detail;
      } catch (err) {
        showToast(
          getApiErrorMessage(err, "Không thể tải chi tiết cấu hình từ máy chủ."),
          "error"
        );
        return null;
      }
    },
    [showToast]
  );

  const handleSaveSingleConfig = useCallback(
    async (config: SystemConfigurationDto) => {
      const nextValue = draftValues[config.id] ?? config.configValue ?? "";
      if (
        isIntegerDataType(config.dataType) &&
        !/^-?\d+$/.test(nextValue.trim())
      ) {
        showToast(
          `Giá trị cho ${config.configKey || "cấu hình"} phải là số nguyên hợp lệ.`,
          "error"
        );
        return;
      }

      setSavingIds((prev) => ({ ...prev, [config.id]: true }));
      try {
        await systemConfigurationApi.updateSystemConfiguration(config.id, {
          configValue: nextValue,
        });
        await fetchConfigurations(true);
        showToast(
          `Đã lưu phiên bản mới cho ${config.configKey || "cấu hình"}.`
        );
      } catch (err) {
        showToast(
          getApiErrorMessage(err, "Không thể cập nhật cấu hình hệ thống."),
          "error"
        );
      } finally {
        setSavingIds((prev) => ({ ...prev, [config.id]: false }));
      }
    },
    [draftValues, fetchConfigurations, showToast]
  );

  const handleSwitchVersion = useCallback(
    async (config: SystemConfigurationDto, version: number) => {
      setSwitchingTarget({ id: config.id, version });
      try {
        await systemConfigurationApi.updateSystemConfiguration(config.id, {
          version,
        });
        await fetchConfigurations(true);
        showToast(
          `Đã chuyển ${config.configKey || "cấu hình"} sang phiên bản v${version}.`
        );
      } catch (err) {
        showToast(
          getApiErrorMessage(err, "Không thể chuyển phiên bản cấu hình."),
          "error"
        );
      } finally {
        setSwitchingTarget(null);
      }
    },
    [fetchConfigurations, showToast]
  );

  const handleRevertActiveTab = () => {
    setDraftValues((prev) => {
      const next = { ...prev };
      for (const c of activeConfigs) {
        next[c.id] = c.configValue ?? "";
      }
      return next;
    });
  };

  const handleSaveActiveTabChanges = async () => {
    if (dirtyConfigsInActiveTab.length === 0) return;

    const invalidInt = dirtyConfigsInActiveTab.find((c) => {
      const val = draftValues[c.id] ?? c.configValue ?? "";
      return isIntegerDataType(c.dataType) && !/^-?\d+$/.test(val.trim());
    });

    if (invalidInt) {
      showToast(
        `Giá trị của ${invalidInt.configKey || "cấu hình"} phải là số nguyên hợp lệ.`,
        "error"
      );
      return;
    }

    setIsSavingBatch(true);
    let savedCount = 0;
    try {
      for (const cfg of dirtyConfigsInActiveTab) {
        const val = draftValues[cfg.id] ?? cfg.configValue ?? "";
        await systemConfigurationApi.updateSystemConfiguration(cfg.id, {
          configValue: val,
        });
        savedCount += 1;
      }
      await fetchConfigurations(true);
      showToast(
        `Đã lưu ${savedCount} cấu hình trong nhóm ${activeGroup?.groupName || ""} thành công.`
      );
    } catch (err) {
      if (savedCount > 0) {
        await fetchConfigurations(true);
      }
      showToast(
        getApiErrorMessage(err, "Đã xảy ra lỗi khi lưu thay đổi cấu hình."),
        "error"
      );
    } finally {
      setIsSavingBatch(false);
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-fadeIn">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-2xl text-xs font-semibold border animate-in fade-in slide-in-from-bottom-2 ${
            toast.type === "error"
              ? "bg-rose-600 text-white border-rose-500/40"
              : "bg-[#5B8267] text-white border-white/20"
          }`}
        >
          {toast.type === "error" ? (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-1 opacity-80 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400">
              <Settings className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Cấu hình hệ thống
            </h1>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Quản lý tham số vận hành theo từng nhóm dịch vụ và kiểm soát lịch sử phiên bản trực tiếp từ máy chủ.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchConfigurations(true)}
          disabled={isLoading || isRefreshing || isSavingBatch}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors self-start sm:self-auto cursor-pointer"
        >
          <RefreshCcw
            className={`w-3.5 h-3.5 ${
              isRefreshing ? "animate-spin text-[#5B8267]" : ""
            }`}
          />
          <span>{isRefreshing ? "Đang đồng bộ..." : "Làm mới cấu hình"}</span>
        </button>
      </div>

      {/* Loading Skeleton */}
      {isLoading ? (
        <div className="space-y-4 animate-pulse">
          <div className="h-14 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800" />
          <div className="h-64 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800" />
          <div className="h-56 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800" />
        </div>
      ) : apiError ? (
        /* API Error State */
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Không thể tải cấu hình hệ thống
          </h2>
          <p className="text-xs sm:text-sm text-rose-700 dark:text-rose-300 max-w-md mx-auto">
            {apiError}
          </p>
          <button
            type="button"
            onClick={() => fetchConfigurations(false)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white transition-colors cursor-pointer"
          >
            <RefreshCcw className="w-3.5 h-3.5" />
            <span>Thử tải lại</span>
          </button>
        </div>
      ) : groups.length === 0 ? (
        /* Empty State */
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151f28] p-12 text-center space-y-2">
          <Layers className="w-10 h-10 text-slate-400 mx-auto" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Chưa có nhóm cấu hình nào
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            API hiện chưa trả về dữ liệu cấu hình hệ thống.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Horizontal Settings Tabs Bar (inspired by Settings reference layout) */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-[#111922] p-2">
            <div className="flex flex-wrap items-center gap-2">
              {groups.map((group) => {
                const name = group.groupName || "";
                const isActive = (activeGroup?.groupName || "") === name;
                const Icon = getGroupIcon(name);
                const meta = getGroupTabMeta(name);
                const count = group.configurations?.length ?? 0;
                const dirtyCount = getGroupDirtyCount(group);

                return (
                  <button
                    key={name || meta.label}
                    type="button"
                    onClick={() => {
                      setActiveGroupName(name);
                      setSearchQuery("");
                    }}
                    className={`group flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left transition-all cursor-pointer ${
                      isActive
                        ? "bg-white dark:bg-[#151f28] text-slate-900 dark:text-white border border-[#5B8267] ring-2 ring-[#5B8267]/15 shadow-xs"
                        : "bg-transparent text-slate-600 dark:text-slate-400 border border-transparent hover:bg-white/70 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive
                          ? "text-[#5B8267] dark:text-emerald-400"
                          : "text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300"
                      }`}
                    />
                    <span className="text-xs sm:text-sm font-bold whitespace-nowrap">
                      {name || meta.label}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-semibold ${
                        isActive
                          ? "bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400"
                          : "bg-slate-200/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {count}
                    </span>
                    {dirtyCount > 0 && (
                      <span
                        className="w-2 h-2 rounded-full bg-amber-500 shrink-0"
                        title={`${dirtyCount} thay đổi chưa lưu`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Tab Summary & Search */}
          {activeGroup && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {getGroupTabMeta(activeGroup.groupName).label}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {getGroupTabMeta(activeGroup.groupName).subtitle} •{" "}
                  {activeConfigs.length} tham số cấu hình
                </p>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm theo key, giá trị hoặc mô tả..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] pl-8 pr-8 py-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Section Cards inside Active Tab */}
          {sections.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151f28] p-10 text-center space-y-2">
              <Search className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Không tìm thấy tham số cấu hình phù hợp
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Thử xóa hoặc đổi từ khóa tìm kiếm trong tab {activeGroup?.groupName}.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {sections.map((section) => {
                const SectionIcon = getGroupIcon(activeGroup?.groupName);
                return (
                  <section
                    key={section.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] p-5 sm:p-6 shadow-xs space-y-4"
                  >
                    {/* Section Card Header (mirrors reference Settings card) */}
                    <div className="space-y-1 pb-2 border-b border-slate-100 dark:border-slate-800/80">
                      <div className="flex items-center gap-2">
                        <SectionIcon className="w-4 h-4 text-[#5B8267] dark:text-emerald-400 shrink-0" />
                        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                          {section.title}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {section.subtitle}
                      </p>
                    </div>

                    {/* Section Fields Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {section.items.map((cfg) => (
                        <ConfigFieldCard
                          key={cfg.id}
                          config={cfg}
                          groupName={activeGroup?.groupName}
                          draftValue={draftValues[cfg.id] ?? cfg.configValue ?? ""}
                          onDraftChange={handleDraftChange}
                          onSaveNewVersion={handleSaveSingleConfig}
                          onSwitchVersion={handleSwitchVersion}
                          onLoadDetail={handleLoadDetail}
                          isSaving={Boolean(savingIds[cfg.id]) || isSavingBatch}
                          switchingVersion={
                            switchingTarget?.id === cfg.id
                              ? switchingTarget.version
                              : null
                          }
                        />
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}

          {/* Bottom Action Bar (Save changes like reference Settings footer) */}
          <div className="sticky bottom-4 z-20 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#151f28]/95 backdrop-blur-md px-5 py-3.5 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-600 dark:text-slate-300">
              {dirtyConfigsInActiveTab.length > 0 ? (
                <span className="font-semibold text-amber-600 dark:text-amber-400">
                  Có {dirtyConfigsInActiveTab.length} tham số đã chỉnh sửa trong tab{" "}
                  <span className="font-mono">{activeGroup?.groupName}</span> chưa lưu.
                </span>
              ) : (
                <span>
                  Tất cả cấu hình trong tab{" "}
                  <span className="font-mono font-semibold">
                    {activeGroup?.groupName}
                  </span>{" "}
                  đang khớp với máy chủ.
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <button
                type="button"
                onClick={handleRevertActiveTab}
                disabled={dirtyConfigsInActiveTab.length === 0 || isSavingBatch}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Hoàn tác</span>
              </button>

              <button
                type="button"
                onClick={handleSaveActiveTabChanges}
                disabled={dirtyConfigsInActiveTab.length === 0 || isSavingBatch}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-xs disabled:opacity-40 transition-colors cursor-pointer"
              >
                {isSavingBatch ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>
                  {isSavingBatch
                    ? "Đang lưu..."
                    : dirtyConfigsInActiveTab.length > 0
                    ? `Lưu thay đổi (${dirtyConfigsInActiveTab.length})`
                    : "Lưu thay đổi"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
