"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  AudioLines,
  Bot,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  HardDrive,
  Home,
  KeyRound,
  Layers,
  Mail,
  RefreshCcw,
  Search,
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
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [slideDirection, setSlideDirection] = useState<"initial" | "forward" | "back">("initial");
  const [listSearchQuery, setListSearchQuery] = useState<string>("");
  const [detailSearchQuery, setDetailSearchQuery] = useState<string>("");

  const [isLoading, setIsLoading] = useState<boolean>(true);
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

  // Đồng bộ URL query ?service=... và nút Back/Forward của trình duyệt
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const initialService = params.get("service");
    if (initialService) {
      setSelectedServiceId(initialService);
    }

    const handlePopState = () => {
      const nextParams = new URLSearchParams(window.location.search);
      const nextService = nextParams.get("service");
      setSlideDirection(nextService ? "forward" : "back");
      setSelectedServiceId(nextService);
      setDetailSearchQuery("");
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const serviceTabs = useMemo(
    () => buildServiceTabsFromGroups(groups),
    [groups]
  );

  const selectedService = useMemo(() => {
    if (!selectedServiceId) return null;
    return serviceTabs.find((s) => s.id === selectedServiceId) || null;
  }, [serviceTabs, selectedServiceId]);

  const navigateToService = useCallback((serviceId: string) => {
    setSlideDirection("forward");
    setSelectedServiceId(serviceId);
    setDetailSearchQuery("");
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("service", serviceId);
      window.history.pushState({}, "", `${url.pathname}${url.search}`);
    }
  }, []);

  const navigateBackToList = useCallback(() => {
    setSlideDirection("back");
    setSelectedServiceId(null);
    setDetailSearchQuery("");
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("service");
      window.history.pushState({}, "", `${url.pathname}${url.search}`);
    }
  }, []);

  const fetchConfigurations = useCallback(
    async (silentRefresh = false) => {
      if (!silentRefresh) {
        setIsLoading(true);
      }
      setApiError(null);

      try {
        const data = await systemConfigurationApi.getSystemConfigurations();
        const normalized = Array.isArray(data) ? data : [];
        setGroups(normalized);
      } catch (err) {
        const msg = getApiErrorMessage(
          err,
          "Không thể tải danh sách cấu hình hệ thống từ máy chủ."
        );
        setApiError(msg);
        setGroups([]);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchConfigurations(false);
  }, [fetchConfigurations]);

  const normalizedListQuery = listSearchQuery.trim().toLowerCase();

  const visibleServices = useMemo(() => {
    if (!normalizedListQuery) {
      return serviceTabs.map((service) => ({
        service,
        matchedCount: service.configurations.length,
      }));
    }

    return serviceTabs
      .map((service) => {
        const matchesServiceTitle =
          service.label.toLowerCase().includes(normalizedListQuery) ||
          service.subtitle.toLowerCase().includes(normalizedListQuery);
        if (matchesServiceTitle) {
          return { service, matchedCount: service.configurations.length };
        }
        const matchedCount = service.configurations.filter(
          (c) =>
            (c.configKey || "").toLowerCase().includes(normalizedListQuery) ||
            (c.description || "").toLowerCase().includes(normalizedListQuery) ||
            (c.configValue || "").toLowerCase().includes(normalizedListQuery)
        ).length;
        return { service, matchedCount };
      })
      .filter((entry) => entry.matchedCount > 0);
  }, [serviceTabs, normalizedListQuery]);

  const filteredDetailConfigs = useMemo(() => {
    if (!selectedService) return [];
    const q = detailSearchQuery.trim().toLowerCase();
    if (!q) return selectedService.configurations;
    return selectedService.configurations.filter(
      (c) =>
        (c.configKey || "").toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q) ||
        (c.configValue || "").toLowerCase().includes(q)
    );
  }, [selectedService, detailSearchQuery]);

  const detailSections = useMemo(
    () => groupTabConfigsIntoSections(selectedService, filteredDetailConfigs),
    [selectedService, filteredDetailConfigs]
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
    (
      config: SystemConfigurationDto,
      nextValue: string,
      groupName?: string | null
    ) => {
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
        groupName,
        mode: "value",
        nextValue,
      });
    },
    [showToast]
  );

  const handleRequestSwitchVersion = useCallback(
    (
      config: SystemConfigurationDto,
      version: number,
      groupName?: string | null
    ) => {
      setPendingUpdate({
        config,
        groupName,
        mode: "version",
        targetVersion: version,
      });
    },
    []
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
    <div className="space-y-5 pb-12 overflow-x-hidden">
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

      {/* ── Breadcrumb Navigation (chuẩn của dự án) ── */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap pb-1"
      >
        <Link
          href="/admin"
          className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>Admin</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        {selectedService ? (
          <>
            <button
              type="button"
              onClick={navigateBackToList}
              className="hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors cursor-pointer"
            >
              Quản lý cấu hình
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {selectedService.label}
            </span>
          </>
        ) : (
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            Quản lý cấu hình
          </span>
        )}
      </nav>

      {/* Loading Skeleton */}
      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-20 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800"
            />
          ))}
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
      ) : selectedService ? (
        /* ── VIEW 2: SERVICE DETAIL (Slide in from Right) ── */
        <div
          key={`detail-${selectedService.id}`}
          className="space-y-4 animate-slideInRight"
        >
          {/* Detail Header Card with Quick Search */}
          <div className="rounded-2xl border border-[#5B8267]/50 bg-white dark:bg-[#151f28] px-5 py-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              {(() => {
                const Icon = getServiceTabIcon(selectedService.serviceType);
                return (
                  <div className="w-10 h-10 rounded-xl bg-[#5B8267] text-white flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                );
              })()}

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                    {selectedService.label}
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-[#5B8267]/15 text-[#5B8267] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border dark:border-[#7da78c]/45">
                    {selectedService.configurations.length} cấu hình
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {selectedService.subtitle}
                </p>
              </div>
            </div>

            <div className="relative w-full lg:w-72 shrink-0">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={detailSearchQuery}
                onChange={(e) => setDetailSearchQuery(e.target.value)}
                placeholder={`Tìm trong ${selectedService.label}...`}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0e161e] pl-8 pr-8 py-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
              />
              {detailSearchQuery && (
                <button
                  type="button"
                  onClick={() => setDetailSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Detail Sections & Individual Config Cards */}
          {detailSections.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151f28] p-10 text-center space-y-2">
              <Search className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Không tìm thấy tham số cấu hình phù hợp
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Thử xóa hoặc đổi từ khóa tìm kiếm trong dịch vụ {selectedService.label}.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {detailSections.map((section) => {
                const SectionIcon = getServiceTabIcon(selectedService.serviceType);
                return (
                  <section
                    key={section.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] p-5 sm:p-6 shadow-xs space-y-4"
                  >
                    <div className="space-y-1 pb-2 border-b border-slate-100 dark:border-slate-800/80">
                      <div className="flex items-center gap-2">
                        <SectionIcon className="w-4 h-4 text-[#5B8267] dark:text-[#b5dec0] shrink-0" />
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
                          groupName={selectedService.sourceGroupName}
                          onRequestUpdateValue={(targetCfg, nextVal) =>
                            handleRequestUpdateValue(
                              targetCfg,
                              nextVal,
                              selectedService.sourceGroupName
                            )
                          }
                          onRequestSwitchVersion={(targetCfg, ver) =>
                            handleRequestSwitchVersion(
                              targetCfg,
                              ver,
                              selectedService.sourceGroupName
                            )
                          }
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
      ) : (
        /* ── VIEW 1: SERVICES LIST (Slide in from Left when returning) ── */
        <div
          key="service-list"
          className={`space-y-4 ${
            slideDirection === "back" ? "animate-slideInLeft" : "animate-fadeIn"
          }`}
        >
          {/* Search Bar across all Services */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Tổng cộng{" "}
              <strong className="text-slate-800 dark:text-slate-200">
                {serviceTabs.length}
              </strong>{" "}
              dịch vụ cấu hình • Ấn vào từng dịch vụ để mở trang chi tiết
            </p>

            <div className="relative w-full sm:w-80">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={listSearchQuery}
                onChange={(e) => setListSearchQuery(e.target.value)}
                placeholder="Tìm dịch vụ, config key, mô tả..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] pl-8 pr-8 py-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
              />
              {listSearchQuery && (
                <button
                  type="button"
                  onClick={() => setListSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {visibleServices.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151f28] p-10 text-center space-y-2">
              <Search className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Không tìm thấy dịch vụ hoặc tham số cấu hình phù hợp
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Thử xóa hoặc nhập từ khóa tìm kiếm khác.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {visibleServices.map(({ service, matchedCount }) => {
                const Icon = getServiceTabIcon(service.serviceType);

                return (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => navigateToService(service.id)}
                    className="group w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] hover:border-[#5B8267]/60 hover:ring-1 hover:ring-[#5B8267]/20 hover:shadow-sm px-5 py-4 flex items-center justify-between gap-4 text-left transition-all cursor-pointer shadow-2xs"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#5B8267]/10 text-[#5B8267] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] group-hover:bg-[#5B8267] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-[#b5dec0] transition-colors">
                            {service.label}
                          </h2>
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            {normalizedListQuery
                              ? `${matchedCount}/${service.configurations.length} khớp`
                              : `${service.configurations.length} cấu hình`}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {service.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="hidden sm:inline text-[11px] font-semibold text-slate-400 dark:text-slate-500 group-hover:text-[#5B8267] dark:group-hover:text-[#b5dec0] transition-colors">
                        Xem chi tiết
                      </span>
                      <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-[#5B8267] group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
