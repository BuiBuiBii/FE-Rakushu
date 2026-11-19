"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  AudioLines,
  Bot,
  CheckCircle2,
  CreditCard,
  HardDrive,
  KeyRound,
  Layers,
  Mail,
  RefreshCcw,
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
  ConfigUpdateWarningModal,
  PendingConfigUpdateAction,
} from "@/components/admin/system/config-update-warning-modal";
import {
  buildServiceTabsFromGroups,
  groupTabConfigsIntoSections,
  isIntegerDataType,
  ServiceTabDefinition,
} from "@/components/admin/system/config-helpers";

function getServiceTabIcon(serviceType: ServiceTabDefinition["serviceType"]) {
  switch (serviceType) {
    case "bedrock":
      return Bot;
    case "s3":
      return HardDrive;
    case "ses":
      return Mail;
    case "azure":
      return AudioLines;
    case "jwt":
      return KeyRound;
    case "vnpay":
      return CreditCard;
    default:
      return SlidersHorizontal;
  }
}

export default function AdminSystemPage() {
  const [groups, setGroups] = useState<SystemConfigurationGroupDto[]>([]);
  const [activeTabId, setActiveTabId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const [pendingUpdate, setPendingUpdate] =
    useState<PendingConfigUpdateAction | null>(null);
  const [isConfirmSubmitting, setIsConfirmSubmitting] = useState<boolean>(false);
  const [savedTokens, setSavedTokens] = useState<Record<string, number>>({});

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

  const serviceTabs = useMemo(
    () => buildServiceTabsFromGroups(groups),
    [groups]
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

        const nextTabs = buildServiceTabsFromGroups(normalized);
        setActiveTabId((prevId) => {
          if (prevId && nextTabs.some((t) => t.id === prevId)) {
            return prevId;
          }
          return nextTabs[0]?.id || "";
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
    []
  );

  useEffect(() => {
    fetchConfigurations(false);
  }, [fetchConfigurations]);

  const activeTab = useMemo(() => {
    if (serviceTabs.length === 0) return null;
    return serviceTabs.find((t) => t.id === activeTabId) || serviceTabs[0];
  }, [serviceTabs, activeTabId]);

  const activeConfigs = useMemo(
    () => activeTab?.configurations || [],
    [activeTab]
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
    () => groupTabConfigsIntoSections(activeTab, filteredConfigs),
    [activeTab, filteredConfigs]
  );

  const handleLoadDetail = useCallback(
    async (id: string): Promise<SystemConfigurationDto | null> => {
      try {
        return await systemConfigurationApi.getSystemConfigurationById(id);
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

  const handleRequestUpdateValue = useCallback(
    (config: SystemConfigurationDto, nextValue: string) => {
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

      setPendingUpdate({
        config,
        groupName: activeTab?.sourceGroupName,
        mode: "value",
        nextValue,
      });
    },
    [activeTab?.sourceGroupName, showToast]
  );

  const handleRequestSwitchVersion = useCallback(
    (config: SystemConfigurationDto, version: number) => {
      setPendingUpdate({
        config,
        groupName: activeTab?.sourceGroupName,
        mode: "version",
        targetVersion: version,
      });
    },
    [activeTab?.sourceGroupName]
  );

  const handleConfirmPendingUpdate = async () => {
    if (!pendingUpdate) return;

    const { config, mode, nextValue, targetVersion } = pendingUpdate;
    setIsConfirmSubmitting(true);

    try {
      if (mode === "version" && typeof targetVersion === "number") {
        await systemConfigurationApi.updateSystemConfiguration(config.id, {
          version: targetVersion,
        });
        await fetchConfigurations(true);
        setSavedTokens((prev) => ({ ...prev, [config.id]: Date.now() }));
        showToast(
          `Đã chuyển ${config.configKey || "cấu hình"} sang phiên bản v${targetVersion}.`
        );
      } else {
        await systemConfigurationApi.updateSystemConfiguration(config.id, {
          configValue: nextValue ?? "",
        });
        await fetchConfigurations(true);
        setSavedTokens((prev) => ({ ...prev, [config.id]: Date.now() }));
        showToast(
          `Đã cập nhật phiên bản mới cho ${config.configKey || "cấu hình"}.`
        );
      }
      setPendingUpdate(null);
    } catch (err) {
      showToast(
        getApiErrorMessage(err, "Không thể cập nhật cấu hình hệ thống."),
        "error"
      );
    } finally {
      setIsConfirmSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-fadeIn">
      {/* 5-Second Warning Confirmation Popup before PUT /api/system-configurations/{id} */}
      <ConfigUpdateWarningModal
        action={pendingUpdate}
        isSubmitting={isConfirmSubmitting}
        onCancel={() => {
          if (!isConfirmSubmitting) {
            setPendingUpdate(null);
          }
        }}
        onConfirm={handleConfirmPendingUpdate}
      />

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
            Quản lý và chỉnh sửa riêng từng tham số theo từng dịch vụ trực tiếp từ máy chủ.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchConfigurations(true)}
          disabled={isLoading || isRefreshing || isConfirmSubmitting}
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
      ) : serviceTabs.length === 0 ? (
        /* Empty State */
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151f28] p-12 text-center space-y-2">
          <Layers className="w-10 h-10 text-slate-400 mx-auto" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Chưa có cấu hình nào
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            API hiện chưa trả về dữ liệu cấu hình hệ thống.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Horizontal Service Tabs Bar (AWS split by service: Bedrock, S3, SES + Azure, JWT, VNPay) */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-[#111922] p-1.5">
            <div className="flex flex-wrap items-stretch gap-1.5">
              {serviceTabs.map((tab) => {
                const isActive = activeTab?.id === tab.id;
                const Icon = getServiceTabIcon(tab.serviceType);
                const count = tab.configurations.length;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTabId(tab.id);
                      setSearchQuery("");
                    }}
                    className={`group flex-1 min-w-fit flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-center transition-all cursor-pointer ${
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
                      {tab.shortLabel}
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
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Service Tab Summary & Search */}
          {activeTab && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {activeTab.label}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeTab.subtitle} • {activeConfigs.length} tham số cấu hình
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

          {/* Section Cards inside Active Tab (Each config edited and updated individually) */}
          {sections.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151f28] p-10 text-center space-y-2">
              <Search className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Không tìm thấy tham số cấu hình phù hợp
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Thử xóa hoặc đổi từ khóa tìm kiếm trong tab {activeTab?.label}.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {sections.map((section) => {
                const SectionIcon = activeTab
                  ? getServiceTabIcon(activeTab.serviceType)
                  : SlidersHorizontal;
                return (
                  <section
                    key={section.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] p-5 sm:p-6 shadow-xs space-y-4"
                  >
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

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {section.items.map((cfg) => (
                        <ConfigFieldCard
                          key={cfg.id}
                          config={cfg}
                          groupName={activeTab?.sourceGroupName}
                          onRequestUpdateValue={handleRequestUpdateValue}
                          onRequestSwitchVersion={handleRequestSwitchVersion}
                          onLoadDetail={handleLoadDetail}
                          isUpdatingThis={
                            isConfirmSubmitting &&
                            pendingUpdate?.config.id === cfg.id
                          }
                          lastSavedAtToken={savedTokens[cfg.id] || 0}
                        />
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
