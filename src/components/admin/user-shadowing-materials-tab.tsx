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
  Calendar,
  Crown,
  UserCheck,
  Globe,
  Lock,
  Award,
} from "lucide-react";
import { videoApi } from "@/api";
import { shadowingApi } from "@/api/shadowing.api";
import {
  ShadowingMaterialDto,
  ShadowingRoleDto,
  ShadowingRoleLineDto,
} from "@/types/shadowing";
import { LearnerVideoItem } from "@/types/video-api";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  UserRelatedSession,
  fetchUserShadowingSessions,
  formatAdminDateTime,
  getHttpStatusCode,
  getJoinTypeLabel,
  getSessionStatusDisplay,
} from "./user-shadowing-helpers";
import { UserShadowingSessionDetail } from "./user-shadowing-session-detail";
import type { AdminBreadcrumbItem } from "./admin-breadcrumb";

interface UserShadowingMaterialsTabProps {
  userId: string;
  userName?: string;
  onBreadcrumbChange?: (items: AdminBreadcrumbItem[]) => void;
  resetNavigationSignal?: number;
}

type MaterialRelationFilter = "all" | "created" | "joined";

interface MergedMaterialItem {
  id: string;
  materialId: string | null;
  name: string;
  status: string;
  version: number;
  videoId?: string | null;
  videoTitle?: string | null;
  createdAt?: string | null;
  lastActivityAt?: string | null;
  roles: ShadowingRoleDto[];
  roleLines: ShadowingRoleLineDto[];
  roleLinesTotalCount: number;
  sessions: UserRelatedSession[];
  isFromUserVideo: boolean;
  hasHostedSession: boolean;
  hasJoinedSession: boolean;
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
        "bg-[#5B8267]/12 text-[#3d654a] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] border-[#5B8267]/25 dark:border-[#7da78c]/50",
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

function getRoleDisplayName(
  role?: ShadowingRoleDto | null,
  fallbackIdx?: number
): string {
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
  onBreadcrumbChange,
  resetNavigationSignal,
}: UserShadowingMaterialsTabProps) {
  const [materials, setMaterials] = useState<MergedMaterialItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [relationFilter, setRelationFilter] =
    useState<MaterialRelationFilter>("all");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedMaterialId, setSelectedMaterialId] = useState<string | null>(
    null
  );
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null
  );

  // Chi tiết cấu trúc Material (roles & role lines gốc)
  const [detailRoles, setDetailRoles] = useState<ShadowingRoleDto[]>([]);
  const [detailLines, setDetailLines] = useState<ShadowingRoleLineDto[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<string>("ALL");
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const loadMergedData = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    setPermissionDenied(false);
    setErrorMsg(null);

    try {
      const userVideos: LearnerVideoItem[] = [];
      let deniedVideosOrMaterials = false;

      // 1. Tải song song danh sách video của user + toàn bộ phiên Shadowing liên quan (host hoặc tham gia)
      const [videosResult, sessionsResult] = await Promise.all([
        (async () => {
          try {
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
            return { ok: true as const };
          } catch (err) {
            const code = getHttpStatusCode(err);
            if (code === 401 || code === 403) deniedVideosOrMaterials = true;
            return { ok: false as const, err };
          }
        })(),
        fetchUserShadowingSessions(userId),
      ]);

      const materialMap = new Map<string, MergedMaterialItem>();

      // 2. Lấy Shadowing Materials trên các video của learner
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
                  materialId: mat.id,
                  name: mat.name || "Học liệu Shadowing",
                  status: mat.status || "Unknown",
                  version: mat.version || 1,
                  videoId: mat.videoId || video.id,
                  videoTitle: video.title,
                  createdAt: mat.createdAt,
                  lastActivityAt: mat.createdAt,
                  roles: Array.isArray(mat.roles) ? mat.roles : [],
                  roleLines: lines,
                  roleLinesTotalCount:
                    mat.roleLines?.totalCount ?? lines.length,
                  sessions: [],
                  isFromUserVideo: true,
                  hasHostedSession: false,
                  hasJoinedSession: false,
                });
              });
              if (!res?.hasNextPage || items.length === 0) break;
              page += 1;
            }
          } catch (err) {
            const code = getHttpStatusCode(err);
            if (code === 401 || code === 403) {
              deniedVideosOrMaterials = true;
            }
          }
        })
      );

      // 3. Gộp tất cả phiên Shadowing (cả đã tạo & đã tham gia) vào từng Material tương ứng
      sessionsResult.sessions.forEach((sessItem) => {
        const { session, isHost, isJoined } = sessItem;
        const sm = session?.material;
        const mapKey = sm?.id || `session-${session.id}`;
        const sessionTime =
          session.startedAt || session.scheduledStartAt || null;

        const existing = materialMap.get(mapKey);
        if (existing) {
          const updatedSessions = [...existing.sessions, sessItem];
          const prevTime = new Date(existing.lastActivityAt || 0).getTime();
          const curTime = new Date(sessionTime || 0).getTime();

          materialMap.set(mapKey, {
            ...existing,
            videoId: existing.videoId || sm?.video?.id || null,
            videoTitle: existing.videoTitle || sm?.video?.title || null,
            lastActivityAt:
              curTime > prevTime ? sessionTime : existing.lastActivityAt,
            sessions: updatedSessions,
            hasHostedSession: existing.hasHostedSession || isHost,
            hasJoinedSession: existing.hasJoinedSession || isJoined,
          });
        } else {
          materialMap.set(mapKey, {
            id: mapKey,
            materialId: sm?.id || null,
            name: sm?.name || session.title || "Học liệu Shadowing",
            status: sm?.status || "Ready",
            version: sm?.version || 1,
            videoId: sm?.video?.id || null,
            videoTitle: sm?.video?.title || null,
            createdAt: sessionTime,
            lastActivityAt: sessionTime,
            roles: [],
            roleLines: [],
            roleLinesTotalCount: 0,
            sessions: [sessItem],
            isFromUserVideo: false,
            hasHostedSession: isHost,
            hasJoinedSession: isJoined,
          });
        }
      });

      // Sắp xếp các session trong mỗi material từ mới nhất -> cũ nhất
      const list = Array.from(materialMap.values()).map((item) => ({
        ...item,
        sessions: [...item.sessions].sort((a, b) => {
          const ta = new Date(
            a.session.startedAt || a.session.scheduledStartAt || 0
          ).getTime();
          const tb = new Date(
            b.session.startedAt || b.session.scheduledStartAt || 0
          ).getTime();
          return tb - ta;
        }),
      }));

      list.sort((a, b) => {
        const ta = new Date(a.lastActivityAt || a.createdAt || 0).getTime();
        const tb = new Date(b.lastActivityAt || b.createdAt || 0).getTime();
        return tb - ta;
      });

      if (
        list.length === 0 &&
        (deniedVideosOrMaterials || sessionsResult.permissionDenied)
      ) {
        setPermissionDenied(true);
        setErrorMsg(
          sessionsResult.errorMessage ||
            "API học liệu & phiên Shadowing hiện chưa cấp quyền đọc cho vai trò Admin."
        );
      } else if (
        list.length === 0 &&
        !videosResult.ok &&
        sessionsResult.errorMessage
      ) {
        setErrorMsg(sessionsResult.errorMessage);
      }

      setMaterials(list);
    } catch (err) {
      setErrorMsg(
        getApiErrorMessage(
          err,
          "Không thể tải dữ liệu Material & Phiên Shadowing của người dùng."
        )
      );
      setMaterials([]);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    setSelectedMaterialId(null);
    setSelectedSessionId(null);
    loadMergedData();
  }, [loadMergedData]);

  const selectedMaterial = useMemo(
    () => materials.find((m) => m.id === selectedMaterialId) || null,
    [materials, selectedMaterialId]
  );

  // Phiên đang được chọn để xem trang chi tiết riêng (ẩn phần Material & các học liệu còn lại)
  const selectedSessionItem = useMemo(() => {
    if (!selectedMaterial || !selectedSessionId) return null;
    return (
      selectedMaterial.sessions.find(
        (s) => s.session.id === selectedSessionId
      ) || null
    );
  }, [selectedMaterial, selectedSessionId]);

  useEffect(() => {
    if (!resetNavigationSignal) return;
    setSelectedMaterialId(null);
    setSelectedSessionId(null);
  }, [resetNavigationSignal]);

  useEffect(() => {
    if (!onBreadcrumbChange) return;
    if (selectedMaterial && selectedSessionItem) {
      const sessionTitle =
        selectedSessionItem.session.title ||
        selectedMaterial.name ||
        "Phiên luyện nói Shadowing";
      onBreadcrumbChange([
        {
          label: selectedMaterial.name,
          onClick: () => setSelectedSessionId(null),
        },
        {
          label: sessionTitle,
        },
      ]);
    } else if (selectedMaterial) {
      onBreadcrumbChange([
        {
          label: selectedMaterial.name,
        },
      ]);
    } else {
      onBreadcrumbChange([]);
    }
  }, [selectedMaterial, selectedSessionItem, onBreadcrumbChange]);

  useEffect(() => {
    return () => {
      onBreadcrumbChange?.([]);
    };
  }, [onBreadcrumbChange]);

  // Tải cấu trúc roles & roleLines của Material khi cần xem
  const loadMaterialStructure = useCallback(async (mat: MergedMaterialItem) => {
    if (!mat.materialId) {
      setDetailRoles([]);
      setDetailLines([]);
      return;
    }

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
            mat.materialId,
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
          const rolesRes = await shadowingApi.getShadowingRoles(mat.materialId);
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
                mat.materialId!,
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
  }, []);

  useEffect(() => {
    if (!selectedMaterial) {
      setDetailRoles([]);
      setDetailLines([]);
      setDetailError(null);
      return;
    }
    loadMaterialStructure(selectedMaterial);
  }, [selectedMaterial, loadMaterialStructure]);

  const handleSelectMaterial = (mat: MergedMaterialItem) => {
    setSelectedMaterialId(mat.id);
    setSelectedSessionId(null);
  };

  const roleById = useMemo(() => {
    const map = new Map<string, { role: ShadowingRoleDto; index: number }>();
    detailRoles.forEach((r, idx) => map.set(r.id, { role: r, index: idx }));
    return map;
  }, [detailRoles]);

  const filteredDetailLines = useMemo(() => {
    if (selectedRoleId === "ALL") return detailLines;
    return detailLines.filter((l) => l.shadowingRoleId === selectedRoleId);
  }, [detailLines, selectedRoleId]);

  const counts = useMemo(() => {
    const created = materials.filter(
      (m) => m.isFromUserVideo || m.hasHostedSession
    ).length;
    const joined = materials.filter((m) => m.hasJoinedSession).length;
    const totalSessions = materials.reduce(
      (sum, m) => sum + m.sessions.length,
      0
    );
    return { total: materials.length, created, joined, totalSessions };
  }, [materials]);

  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return materials.filter((m) => {
      if (
        relationFilter === "created" &&
        !m.isFromUserVideo &&
        !m.hasHostedSession
      ) {
        return false;
      }
      if (relationFilter === "joined" && !m.hasJoinedSession) {
        return false;
      }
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
        m.id.toLowerCase().includes(q) ||
        m.sessions.some(
          (s) =>
            (s.session.title && s.session.title.toLowerCase().includes(q)) ||
            s.session.id.toLowerCase().includes(q)
        )
      );
    });
  }, [materials, relationFilter, statusFilter, searchQuery]);

  // Detail View khi đã ấn vào 1 phiên Shadowing thuộc Material: chỉ hiện trang chi tiết của Shadowing Session và ẩn phần Material còn lại
  if (selectedMaterial && selectedSessionItem) {
    return (
      <UserShadowingSessionDetail
        key={selectedSessionItem.session.id}
        sessionItem={selectedSessionItem}
        targetUserId={userId}
        onBack={() => setSelectedSessionId(null)}
        backLabel="Quay lại Material"
      />
    );
  }

  // Detail View khi nhấn vào 1 Material
  if (selectedMaterial) {
    const statusInfo = getMaterialStatusDisplay(selectedMaterial.status);

    return (
      <div className="space-y-5">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setSelectedMaterialId(null);
              setSelectedSessionId(null);
            }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-[#151f2b] border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại danh sách Material</span>
          </button>
        </div>

        {/* Material Overview Card */}
        <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] text-[10px] font-bold uppercase tracking-wider">
                  Material
                </span>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  {selectedMaterial.name}
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusInfo.className}`}
                >
                  {statusInfo.label}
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
            </div>

            <div className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0">
              Số phiên:{" "}
              <span className="font-mono font-bold text-[#5B8267] dark:text-[#b5dec0]">
                {selectedMaterial.sessions.length}
              </span>
            </div>
          </div>
        </div>

        {/* Danh sách các phiên Shadowing sử dụng Material này */}
        {selectedMaterial.sessions.length > 0 ? (
          <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Mic className="w-4 h-4 text-[#5B8267]" />
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Các phiên Shadowing sử dụng Material này (
                  {selectedMaterial.sessions.length})
                </h4>
              </div>
              <span className="text-[11px] text-slate-400">
                Ấn vào phiên để mở trang chi tiết thành viên & đánh giá phát âm
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {selectedMaterial.sessions.map((item) => {
                const { session, isHost, isJoined, memberRecord } = item;
                const sessStatus = getSessionStatusDisplay(session.status);
                const isPublic =
                  String(session.visibility || "").toLowerCase() === "public";

                return (
                  <button
                    key={session.id}
                    type="button"
                    onClick={() => setSelectedSessionId(session.id)}
                    className="text-left p-3.5 rounded-xl border bg-slate-50/70 dark:bg-[#111923]/70 border-slate-200/80 dark:border-slate-800 hover:border-[#5B8267]/60 dark:hover:border-[#5B8267]/60 transition-all cursor-pointer space-y-2 group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-[#b5dec0] transition-colors line-clamp-1">
                        {session.title ||
                          selectedMaterial.name ||
                          "Phiên luyện nói Shadowing"}
                      </p>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${sessStatus.className}`}
                      >
                        {sessStatus.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      {isHost && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-700 dark:text-purple-300 font-semibold">
                          <Crown className="w-3 h-3" />
                          Host
                        </span>
                      )}
                      {isJoined && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] font-semibold">
                          <UserCheck className="w-3 h-3" />
                          {getJoinTypeLabel(memberRecord?.joinType)}
                        </span>
                      )}
                      {memberRecord?.role?.speakerName && (
                        <span className="px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-700 dark:text-sky-300 font-medium">
                          Vai: {memberRecord.role.speakerName}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {isPublic ? (
                          <Globe className="w-3 h-3 text-[#5B8267] dark:text-[#b5dec0]" />
                        ) : (
                          <Lock className="w-3 h-3 text-amber-500" />
                        )}
                        {session.currentMemberNumbers}/{session.maxMemberNumbers}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <p className="text-[11px] font-mono text-slate-400">
                        {formatAdminDateTime(
                          session.startedAt || session.scheduledStartAt
                        )}
                      </p>
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#5B8267] dark:text-[#b5dec0]">
                        <span>Chi tiết</span>
                        <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2">
            <Award className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              Material này chưa có phiên Shadowing & đánh giá nào
            </p>
            <p className="text-xs text-slate-400">
              Khi người dùng tạo hoặc tham gia phiên luyện nói bằng học liệu này, chi tiết phiên và điểm đánh giá phát âm sẽ hiển thị tại đây.
            </p>
          </div>
        )}

        {/* Cấu trúc Material gốc (Roles & Role Lines) */}
        <div className="space-y-4">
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
                Danh sách câu thoại gốc & Audio ({filteredDetailLines.length})
              </h4>
            </div>

            {isLoadingDetail && detailLines.length === 0 ? (
              <div className="py-10 flex flex-col items-center justify-center gap-2 text-xs text-slate-400">
                <Loader2 className="w-5 h-5 animate-spin text-[#5B8267]" />
                <span>Đang tải các câu thoại của Material...</span>
              </div>
            ) : filteredDetailLines.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">
                Chưa có dữ liệu câu thoại chi tiết cho học liệu này.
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
      </div>
    );
  }

  // List View
  return (
    <div className="space-y-4">
      {/* Filter Controls */}
      <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Sub-tabs: All / Created or Host / Joined */}
          <div className="flex items-center bg-slate-100 dark:bg-[#111923] p-1 rounded-xl border border-slate-200/80 dark:border-slate-800 w-fit overflow-x-auto">
            {[
              { id: "all" as const, label: `Tất cả (${counts.total})` },
              {
                id: "created" as const,
                label: `Tự tạo / Host (${counts.created})`,
              },
              {
                id: "joined" as const,
                label: `Đã tham gia (${counts.joined})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRelationFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  relationFilter === tab.id
                    ? "bg-white dark:bg-[#24322b] text-[#5B8267] dark:text-[#c7dccd] dark:border dark:border-[#7da78c]/45 font-bold shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 flex-1 lg:justify-end">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên material, phiên hoặc video..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-700/80 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30"
              />
            </div>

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

            <span className="px-2.5 py-1 rounded-lg bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] dark:border dark:border-[#7da78c]/45 text-xs font-bold font-mono">
              {materials.length} material • {counts.totalSessions} phiên
            </span>
          </div>
        </div>
      </div>

      {/* Body */}
      {isLoading ? (
        <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 py-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-[#5B8267]" />
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Đang tải Material, phiên Shadowing & đánh giá của{" "}
            {userName || "người dùng"}...
          </p>
        </div>
      ) : permissionDenied ? (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-2xl p-5 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">
              Không đủ quyền truy cập dữ liệu Material & Shadowing
            </p>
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
            onClick={loadMergedData}
            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer shrink-0"
          >
            Thử lại
          </button>
        </div>
      ) : filteredMaterials.length === 0 ? (
        <div className="bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 py-16 text-center space-y-2">
          <Layers className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            Chưa có Material hoặc phiên Shadowing nào
          </p>
          <p className="text-xs text-slate-400">
            {materials.length === 0
              ? "Người dùng này chưa tạo học liệu hay tham gia phiên luyện nói nào."
              : "Không có mục nào khớp với bộ lọc hiện tại."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredMaterials.map((mat) => {
            const statusInfo = getMaterialStatusDisplay(mat.status);
            const latestSessItem = mat.sessions[0] || null;
            const latestSessStatus = latestSessItem
              ? getSessionStatusDisplay(latestSessItem.session.status)
              : null;

            return (
              <button
                key={mat.id}
                type="button"
                onClick={() => handleSelectMaterial(mat)}
                className="w-full text-left bg-white dark:bg-[#151f2b] rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-[#5B8267]/60 dark:hover:border-[#5B8267]/60 p-4 shadow-sm space-y-3 transition-all cursor-pointer group"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-[#b5dec0] transition-colors">
                        {mat.name}
                      </h4>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusInfo.className}`}
                      >
                        {statusInfo.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      {mat.videoTitle && (
                        <span className="inline-flex items-center gap-1">
                          <Film className="w-3.5 h-3.5 text-[#5B8267]" />
                          <span className="truncate max-w-[300px]">
                            {mat.videoTitle}
                          </span>
                        </span>
                      )}
                      {mat.hasHostedSession && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20 font-semibold">
                          <Crown className="w-3 h-3" />
                          Chủ phòng
                        </span>
                      )}
                      {mat.hasJoinedSession && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#5B8267]/10 dark:bg-[#5B8267]/25 text-[#5B8267] dark:text-[#b5dec0] border border-[#5B8267]/20 dark:border-[#7da78c]/45 font-semibold">
                          <UserCheck className="w-3 h-3" />
                          Đã tham gia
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
                      {mat.sessions.length > 0 ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 font-semibold">
                          <Mic className="w-3 h-3" />
                          {mat.sessions.length} phòng
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-400">
                          Chưa có phòng
                        </span>
                      )}
                      {(mat.lastActivityAt || mat.createdAt) && (
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Clock className="w-3 h-3" />
                          {formatAdminDateTime(
                            mat.lastActivityAt || mat.createdAt
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#111923] border border-slate-200 dark:border-slate-700/80 group-hover:border-[#5B8267]/50 text-xs font-semibold text-[#5B8267] dark:text-[#b5dec0] shrink-0 self-start transition-colors">
                    <span>
                      {mat.sessions.length > 0
                        ? "Xem phiên & Đánh giá"
                        : "Chi tiết Material"}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>

                {/* Tóm tắt nhanh phiên gần nhất thuộc Material này */}
                {latestSessItem && latestSessStatus && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs bg-slate-50/70 dark:bg-[#111923]/70 rounded-xl p-3 border border-slate-100 dark:border-slate-800/80">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <Mic className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
                      <span className="text-slate-500 dark:text-slate-400">
                        Phiên gần nhất:
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {latestSessItem.session.title || mat.name}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${latestSessStatus.className}`}
                      >
                        {latestSessStatus.label}
                      </span>
                      {latestSessItem.memberRecord?.role?.speakerName && (
                        <span className="px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-700 dark:text-sky-300 text-[10px] font-medium">
                          Vai: {latestSessItem.memberRecord.role.speakerName}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3 h-3 text-[#5B8267]" />
                        {latestSessItem.session.currentMemberNumbers}/
                        {latestSessItem.session.maxMemberNumbers}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Calendar className="w-3 h-3 text-sky-500" />
                        {formatAdminDateTime(
                          latestSessItem.session.startedAt ||
                            latestSessItem.session.scheduledStartAt
                        )}
                      </span>
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
