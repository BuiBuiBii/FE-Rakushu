"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Layers,
  Search,
  Loader2,
  AlertCircle,
  ShieldAlert,
  Film,
  Users,
  Clock,
  ChevronRight,
  ArrowLeft,
  Volume2,
  MessageSquareText,
  Mic,
} from "lucide-react";
import { videoApi } from "@/api";
import { shadowingApi } from "@/api/shadowing.api";
import { shadowingSessionApi } from "@/api/shadowing-session.api";
import {
  ShadowingMaterialDto,
  ShadowingRoleDto,
  ShadowingRoleLineDto,
} from "@/types/shadowing";
import { ShadowingSessionDto } from "@/types/shadowing-session";
import { LearnerVideoItem } from "@/types/video-api";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  formatAdminDateTime,
  getHttpStatusCode,
} from "./user-shadowing-helpers";

interface UserShadowingMaterialsTabProps {
  userId: string;
  userName?: string;
}

interface UserCreatedMaterialItem {
  id: string;
  name: string;
  status: string;
  version: number;
  videoId?: string | null;
  videoTitle?: string | null;
  createdAt?: string | null;
  roles: ShadowingRoleDto[];
  roleLines: ShadowingRoleLineDto[];
  roleLinesTotalCount: number;
  linkedSessionsCount: number;
  sourceHint: "video" | "session";
}

function getMaterialStatusDisplay(status?: string | null): {
  label: string;
  className: string;
} {
  const s = String(status || "").toLowerCase().trim();
  if (s === "ready") {
    return {
      label: "Sẵn sàng",
      className:
        "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    };
  }
  if (s === "processing") {
    return {
      label: "Đang xử lý",
      className:
        "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25",
    };
  }
  if (s === "failed") {
    return {
      label: "Thất bại",
      className:
        "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25",
    };
  }
  return {
    label: status || "Không rõ",
    className:
      "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700",
  };
}

function getRoleDisplayName(role?: ShadowingRoleDto | null, fallbackIdx?: number): string {
  if (role?.speaker?.name) {
    return role.speaker.japaneseName
      ? `${role.speaker.name} (${role.speaker.japaneseName})`
      : role.speaker.name;
  }
  if (role?.speaker?.japaneseName) return role.speaker.japaneseName;
  if (role?.speaker?.code) return role.speaker.code;
  return `Nhân vật #${(fallbackIdx ?? 0) + 1}`;
}

function formatLineTimeSpan(val?: string | null): string {
  if (!val) return "00:00";
  const m = String(val).match(/^(?:(\d+)\.)?(\d+):(\d+):(\d+(?:\.\d+)?)$/);
  if (!m) return val;
  const mins = Number(m[2]) * 60 + Number(m[3]);
  const secs = Math.floor(Number(m[4]));
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function UserShadowingMaterialsTab({
  userId,
  userName,
}: UserShadowingMaterialsTabProps) {
  const [materials, setMaterials] = useState<UserCreatedMaterialItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMaterialId, setSelectedMaterialId] = useState<string | null>(
    null
  );

  // Detail state when inspecting a specific material
  const [detailRoles, setDetailRoles] = useState<ShadowingRoleDto[]>([]);
  const [detailLines, setDetailLines] = useState<ShadowingRoleLineDto[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<string>("ALL");
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const loadMaterials = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    setPermissionDenied(false);
    setErrorMsg(null);

    try {
      // 1. Tải video của learner + các phiên do learner tạo song song
      const userVideos: LearnerVideoItem[] = [];
      const hostedSessions: ShadowingSessionDto[] = [];
      let deniedMaterialsApi = false;

      const [videosResult, sessionsResult] = await Promise.allSettled([
        (async () => {
          let page = 1;
          while (page <= 4) {
            const res = await videoApi.getAllVideos({
              userId,
              pageNumber: page,
              pageSize: 50,
            });
            const items = Array.isArray(res?.items) ? res.items : [];
            userVideos.push(...items);
            if (!res?.hasNextPage || items.length === 0) break;
            page += 1;
          }
        })(),
        (async () => {
          let page = 1;
          while (page <= 4) {
            const res = await shadowingSessionApi.getAllShadowingSessions({
              hostId: userId,
              pageNumber: page,
              pageSize: 50,
            });
            const items = Array.isArray(res?.items) ? res.items : [];
            hostedSessions.push(...items);
            if (!res?.hasNextPage || items.length === 0) break;
            page += 1;
          }
        })(),
      ]);

      const materialMap = new Map<string, UserCreatedMaterialItem>();
      const sessionCountByMaterialId = new Map<string, number>();

      hostedSessions.forEach((sess) => {
        const mid = sess?.material?.id;
        if (mid) {
          sessionCountByMaterialId.set(
            mid,
            (sessionCountByMaterialId.get(mid) || 0) + 1
          );
        }
      });

      // 2. Lấy toàn bộ Shadowing Materials trên từng video do learner sở hữu
      await Promise.all(
        userVideos.map(async (video) => {
          try {
            let page = 1;
            while (page <= 3) {
              const res = await shadowingApi.getShadowingMaterials(video.id, {
                pageNumber: page,
                pageSize: 50,
                linePageNumber: 1,
                linePageSize: 20,
              });
              const items: ShadowingMaterialDto[] = Array.isArray(res?.items)
                ? res.items
                : [];
              items.forEach((mat) => {
                if (!mat?.id) return;
                const lines = Array.isArray(mat.roleLines?.items)
                  ? mat.roleLines.items
                  : [];
                materialMap.set(mat.id, {
                  id: mat.id,
                  name: mat.name || "Học liệu Shadowing",
                  status: mat.status || "Unknown",
                  version: mat.version || 1,
                  videoId: mat.videoId || video.id,
                  videoTitle: video.title,
                  createdAt: mat.createdAt,
                  roles: Array.isArray(mat.roles) ? mat.roles : [],
                  roleLines: lines,
                  roleLinesTotalCount:
                    mat.roleLines?.totalCount ?? lines.length,
                  linkedSessionsCount:
                    sessionCountByMaterialId.get(mat.id) || 0,
                  sourceHint: "video",
                });
              });
              if (!res?.hasNextPage || items.length === 0) break;
              page += 1;
            }
          } catch (err) {
            const code = getHttpStatusCode(err);
            if (code === 401 || code === 403) {
              deniedMaterialsApi = true;
            }
          }
        })
      );

      // 3. Bổ sung thêm các Material dùng trong phiên mà learner đã tạo (bao gồm cả video curated)
      hostedSessions.forEach((sess) => {
        const sm = sess?.material;
        if (!sm?.id) return;
        const existing = materialMap.get(sm.id);
        if (existing) {
          materialMap.set(sm.id, {
            ...existing,
            linkedSessionsCount: sessionCountByMaterialId.get(sm.id) || 0,
            videoTitle: existing.videoTitle || sm.video?.title || null,
            videoId: existing.videoId || sm.video?.id || null,
          });
        } else {
          materialMap.set(sm.id, {
            id: sm.id,
            name: sm.name || "Học liệu Shadowing",
            status: sm.status || "Ready",
            version: sm.version || 1,
            videoId: sm.video?.id || null,
            videoTitle: sm.video?.title || null,
            createdAt: sess.scheduledStartAt || null,
            roles: [],
            roleLines: [],
            roleLinesTotalCount: 0,
            linkedSessionsCount: sessionCountByMaterialId.get(sm.id) || 1,
            sourceHint: "session",
          });
        }
      });

      const list = Array.from(materialMap.values()).sort((a, b) => {
        const ta = new Date(a.createdAt || 0).getTime();
        const tb = new Date(b.createdAt || 0).getTime();
        return tb - ta;
      });

      if (list.length === 0 && deniedMaterialsApi) {
        setPermissionDenied(true);
        setErrorMsg(
          "API danh sách học liệu (/api/videos/{videoId}/shadowing-materials) hiện chưa cấp quyền đọc cho vai trò Admin."
        );
      } else if (
        list.length === 0 &&
        videosResult.status === "rejected" &&
        sessionsResult.status === "rejected"
      ) {
        setErrorMsg("Không thể tải dữ liệu Material của người dùng.");
      }

      setMaterials(list);
    } catch (err) {
      setErrorMsg(
        getApiErrorMessage(
          err,
          "Không thể tải danh sách Material của người dùng."
        )
      );
      setMaterials([]);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    setSelectedMaterialId(null);
    loadMaterials();
  }, [loadMaterials]);

  const selectedMaterial = useMemo(
    () => materials.find((m) => m.id === selectedMaterialId) || null,
    [materials, selectedMaterialId]
  );

  // Load chi tiết roles & role lines khi ấn vào 1 Material
  const loadMaterialDetail = useCallback(
    async (mat: UserCreatedMaterialItem) => {
      setIsLoadingDetail(true);
      setDetailError(null);
      setSelectedRoleId("ALL");

      let resolvedRoles: ShadowingRoleDto[] = mat.roles;
      let resolvedLines: ShadowingRoleLineDto[] = mat.roleLines;

      try {
        if (mat.videoId) {
          try {
            const fullMat = await shadowingApi.getShadowingMaterialById(
              mat.videoId,
              mat.id,
              { linePageNumber: 1, linePageSize: 100 }
            );
            if (Array.isArray(fullMat?.roles) && fullMat.roles.length > 0) {
              resolvedRoles = fullMat.roles;
            }
            if (
              Array.isArray(fullMat?.roleLines?.items) &&
              fullMat.roleLines.items.length > 0
            ) {
              resolvedLines = fullMat.roleLines.items;
            }
          } catch {
            // Tiếp tục fallback qua roles/lines endpoints
          }
        }

        if (resolvedRoles.length === 0) {
          try {
            const rolesRes = await shadowingApi.getShadowingRoles(mat.id);
            if (Array.isArray(rolesRes)) resolvedRoles = rolesRes;
          } catch {
            // Bỏ qua nếu bị giới hạn quyền
          }
        }

        if (resolvedLines.length === 0 && resolvedRoles.length > 0) {
          const lineMap = new Map<string, ShadowingRoleLineDto>();
          await Promise.all(
            resolvedRoles.map(async (role) => {
              try {
                const res = await shadowingApi.getShadowingRoleLines(
                  mat.id,
                  role.id,
                  { pageNumber: 1, pageSize: 100 }
                );
                const items = Array.isArray(res?.items) ? res.items : [];
                items.forEach((line) => {
                  if (line?.id) lineMap.set(line.id, line);
                });
              } catch {
                // Ignore individual role fetch errors
              }
            })
          );
          if (lineMap.size > 0) {
            resolvedLines = Array.from(lineMap.values());
          }
        }

        resolvedLines = [...resolvedLines].sort(
          (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
        );
        setDetailRoles(resolvedRoles);
        setDetailLines(resolvedLines);
      } catch (err) {
        setDetailError(
          getApiErrorMessage(err, "Không thể tải chi tiết câu thoại của học liệu.")
        );
      } finally {
        setIsLoadingDetail(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!selectedMaterial) {
      setDetailRoles([]);
      setDetailLines([]);
      setDetailError(null);
      return;
    }
    loadMaterialDetail(selectedMaterial);
  }, [selectedMaterial, loadMaterialDetail]);

  const roleById = useMemo(() => {
    const map = new Map<string, { role: ShadowingRoleDto; index: number }>();
    detailRoles.forEach((r, idx) => map.set(r.id, { role: r, index: idx }));
    return map;
  }, [detailRoles]);

  const filteredDetailLines = useMemo(() => {
    if (selectedRoleId === "ALL") return detailLines;
    return detailLines.filter((l) => l.shadowingRoleId === selectedRoleId);
  }, [detailLines, selectedRoleId]);

  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return materials.filter((m) => {
      if (
        statusFilter !== "ALL" &&
        String(m.status || "").toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        (m.videoTitle && m.videoTitle.toLowerCase().includes(q)) ||
        m.id.toLowerCase().includes(q)
      );
    });
  }, [materials, statusFilter, searchQuery]);

  // Detail View
  if (selectedMaterial) {
    const statusInfo = getMaterialStatusDisplay(selectedMaterial.status);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedMaterialId(null)}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-[#151f2b] border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại danh sách Material</span>
          </button>
        </div>

        {/* Material Header Card */}
        <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  {selectedMaterial.name}
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusInfo.className}`}
                >
                  {statusInfo.label}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-mono font-bold">
                  v{selectedMaterial.version}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                {selectedMaterial.videoTitle && (
                  <span className="inline-flex items-center gap-1">
                    <Film className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span>Video: {selectedMaterial.videoTitle}</span>
                  </span>
                )}
                {selectedMaterial.createdAt && (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                    <Clock className="w-3 h-3" />
                    {formatAdminDateTime(selectedMaterial.createdAt)}
                  </span>
                )}
              </div>
              <p className="text-[11px] font-mono text-slate-400">
                Material ID: {selectedMaterial.id}
              </p>
            </div>
          </div>
        </div>

        {detailError && (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 p-4 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{detailError}</span>
          </div>
        )}

        {/* Roles Card */}
        <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#5B8267]" />
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Vai nhân vật trong Material ({detailRoles.length})
              </h4>
            </div>
            {detailRoles.length > 1 && (
              <button
                type="button"
                onClick={() => setSelectedRoleId("ALL")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer border ${
                  selectedRoleId === "ALL"
                    ? "bg-[#5B8267] text-white border-[#5B8267]"
                    : "bg-slate-50 dark:bg-[#111923] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                }`}
              >
                Tất cả vai
              </button>
            )}
          </div>

          {isLoadingDetail && detailRoles.length === 0 ? (
            <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-[#5B8267]" />
              <span>Đang tải vai nhân vật...</span>
            </div>
          ) : detailRoles.length === 0 ? (
            <p className="text-xs text-slate-400">
              Chưa có dữ liệu vai nhân vật chi tiết cho học liệu này.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {detailRoles.map((role, idx) => {
                const isSelected = selectedRoleId === role.id;
                const lineCount = detailLines.filter(
                  (l) => l.shadowingRoleId === role.id
                ).length;

                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() =>
                      setSelectedRoleId((prev) =>
                        prev === role.id ? "ALL" : role.id
                      )
                    }
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer space-y-1 ${
                      isSelected
                        ? "bg-[#5B8267]/10 border-[#5B8267] ring-2 ring-[#5B8267]/25"
                        : "bg-slate-50/70 dark:bg-[#111923]/70 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white truncate">
                        <Mic className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
                        <span className="truncate">
                          {getRoleDisplayName(role, idx)}
                        </span>
                      </span>
                      <span className="text-[10px] font-mono text-slate-400 shrink-0">
                        #{role.sortOrder ?? idx + 1}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {lineCount} câu thoại
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Role Lines & Audio */}
        <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800/80">
            <MessageSquareText className="w-4 h-4 text-[#5B8267]" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Danh sách câu thoại & Audio ({filteredDetailLines.length})
            </h4>
          </div>

          {isLoadingDetail && detailLines.length === 0 ? (
            <div className="py-10 flex flex-col items-center justify-center gap-2 text-xs text-slate-400">
              <Loader2 className="w-5 h-5 animate-spin text-[#5B8267]" />
              <span>Đang tải các câu thoại của Material...</span>
            </div>
          ) : filteredDetailLines.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">
              Chưa có dữ liệu câu thoại chi tiết hoặc API không cho phép truy cập câu thoại ở trạng thái hiện tại.
            </p>
          ) : (
            <div className="space-y-2.5">
              {filteredDetailLines.map((line, idx) => {
                const matched = roleById.get(line.shadowingRoleId);
                return (
                  <div
                    key={line.id}
                    className="rounded-xl bg-slate-50/70 dark:bg-[#111923]/70 border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-white dark:bg-[#151f2b] border border-slate-200 dark:border-slate-700 font-mono font-bold text-slate-700 dark:text-slate-200">
                          Câu #{line.sortOrder ?? idx + 1}
                        </span>
                        {matched && (
                          <span className="px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-700 dark:text-sky-300 font-semibold">
                            {getRoleDisplayName(matched.role, matched.index)}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">
                        {formatLineTimeSpan(line.startTime)} →{" "}
                        {formatLineTimeSpan(line.endTime)}
                      </span>
                    </div>

                    {line.text && (
                      <p className="font-japanese text-sm font-medium text-slate-900 dark:text-white leading-relaxed">
                        {line.text}
                      </p>
                    )}

                    {line.audioUrl && (
                      <div className="flex items-center gap-2 pt-1">
                        <Volume2 className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
                        <audio
                          controls
                          preload="none"
                          src={line.audioUrl}
                          className="h-8 w-full max-w-md"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // List View
  return (
    <div className="space-y-4">
      {/* Filter Controls */}
      <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên học liệu hoặc tên video..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-700/80 text-xs sm:text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
          />
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-700/80 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="Ready">Sẵn sàng (Ready)</option>
            <option value="Processing">Đang xử lý (Processing)</option>
            <option value="Failed">Thất bại (Failed)</option>
          </select>

          <span className="px-2.5 py-1 rounded-lg bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 text-xs font-bold font-mono">
            {materials.length} material
          </span>
        </div>
      </div>

      {/* Body */}
      {isLoading ? (
        <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 py-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-[#5B8267]" />
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Đang tải danh sách Material đã tạo của {userName || "người dùng"}...
          </p>
        </div>
      ) : permissionDenied ? (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-2xl p-5 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">Không đủ quyền truy cập dữ liệu Material</p>
            <p>{errorMsg}</p>
          </div>
        </div>
      ) : errorMsg ? (
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-2xl p-5 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={loadMaterials}
            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer shrink-0"
          >
            Thử lại
          </button>
        </div>
      ) : filteredMaterials.length === 0 ? (
        <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 py-16 text-center space-y-2">
          <Layers className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            Chưa có Material Shadowing nào
          </p>
          <p className="text-xs text-slate-400">
            {materials.length === 0
              ? "Người dùng này chưa tạo học liệu Shadowing nào từ video của họ hoặc phiên đã mở."
              : "Không có học liệu nào khớp với bộ lọc hiện tại."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredMaterials.map((mat) => {
            const statusInfo = getMaterialStatusDisplay(mat.status);
            return (
              <button
                key={mat.id}
                type="button"
                onClick={() => setSelectedMaterialId(mat.id)}
                className="w-full text-left bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-[#5B8267]/60 dark:hover:border-[#5B8267]/60 p-4 shadow-sm space-y-2.5 transition-all cursor-pointer group"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors">
                        {mat.name}
                      </h4>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusInfo.className}`}
                      >
                        {statusInfo.label}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-mono font-bold">
                        v{mat.version}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {mat.videoTitle && (
                        <span className="inline-flex items-center gap-1">
                          <Film className="w-3.5 h-3.5 text-[#5B8267]" />
                          <span className="truncate max-w-[320px]">
                            {mat.videoTitle}
                          </span>
                        </span>
                      )}
                      {mat.roles.length > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-700 dark:text-sky-300 font-medium">
                          <Users className="w-3 h-3" />
                          {mat.roles.length} vai nhân vật
                        </span>
                      )}
                      {mat.roleLinesTotalCount > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                          <MessageSquareText className="w-3 h-3" />
                          {mat.roleLinesTotalCount} câu thoại
                        </span>
                      )}
                      {mat.linkedSessionsCount > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-700 dark:text-purple-300 font-medium">
                          Đã dùng trong {mat.linkedSessionsCount} phiên
                        </span>
                      )}
                      {mat.createdAt && (
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Clock className="w-3 h-3" />
                          {formatAdminDateTime(mat.createdAt)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-700/80 group-hover:border-[#5B8267]/50 text-xs font-semibold text-[#5B8267] dark:text-emerald-400 shrink-0 self-start transition-colors">
                    <span>Chi tiết</span>
                    <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
