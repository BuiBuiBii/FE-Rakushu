"use client";

import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Trash2,
  Pencil,
  Loader2,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Scissors,
} from "lucide-react";
import { SpeakerDto } from "@/types/speaker";
import { ShadowingMaterialDto } from "@/types/shadowing";
import { shadowingApi } from "@/api/shadowing.api";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import { getApiErrorMessage } from "@/lib/api-error";

const ITEMS_PER_PAGE = 4;

interface ExistingMaterialsCardProps {
  videoId: string | null;
  speakers: SpeakerDto[];
  materials: ShadowingMaterialDto[];
  materialIdsWithSessions?: Set<string>;
  selectedMaterialId: string | null;
  editingMaterialId?: string | null;
  onSelectMaterial: (material: ShadowingMaterialDto) => void;
  onEditMaterial?: (material: ShadowingMaterialDto) => void;
  onRefreshMaterials: () => void;
  isLoadingMaterials: boolean;
}

export function ExistingMaterialsCard({
  videoId,
  speakers,
  materials,
  materialIdsWithSessions,
  selectedMaterialId,
  editingMaterialId = null,
  onSelectMaterial,
  onEditMaterial,
  onRefreshMaterials,
  isLoadingMaterials,
}: ExistingMaterialsCardProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteMaterial, setConfirmDeleteMaterial] =
    useState<ShadowingMaterialDto | null>(null);

  const totalPages = Math.max(1, Math.ceil(materials.length / ITEMS_PER_PAGE));

  // Reset to page 1 when changing video
  useEffect(() => {
    setCurrentPage(1);
    setConfirmDeleteMaterial(null);
  }, [videoId]);

  // Clamp page if materials shrink after deletion
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const speakerMetaByKey = useMemo(() => {
    const map = new Map<string, SpeakerDto>();
    speakers.forEach((sp) => {
      if (sp.id) map.set(sp.id.toLowerCase(), sp);
      if (sp.name) map.set(sp.name.toLowerCase(), sp);
    });
    return map;
  }, [speakers]);

  const pagedMaterials = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return materials.slice(start, start + ITEMS_PER_PAGE);
  }, [materials, currentPage]);

  const executeDeleteMaterial = async () => {
    if (!confirmDeleteMaterial) return;
    const matId = confirmDeleteMaterial.id;
    try {
      setDeletingId(matId);
      await shadowingApi.deleteShadowingMaterial(matId);
      toast.success("Đã xóa phân đoạn");
      setConfirmDeleteMaterial(null);
      onRefreshMaterials();
    } catch (err: unknown) {
      toast.error(
        getApiErrorMessage(
          err,
          "Không thể xóa phân đoạn lúc này. Có thể phân đoạn đang được sử dụng trong một phòng luyện tập."
        )
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteMaterial = (
    mat: ShadowingMaterialDto,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    setConfirmDeleteMaterial(mat);
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-5 sm:p-6 flex flex-col gap-4 flex-1">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#5B8267]/10 dark:bg-[#5B8267]/20 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Scissors className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              Các phân đoạn đã có của video này
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Chọn phân đoạn Sẵn sàng để thiết lập phòng
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {videoId && (
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {materials.length}
            </span>
          )}
        </div>
      </div>

      {/* Content */}
      {!videoId ? (
        <div className="flex-1 min-h-[140px] p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 flex items-center justify-center text-center text-xs text-slate-400">
          Vui lòng chọn video ở Bước 1 để xem các phân đoạn đã tạo.
        </div>
      ) : isLoadingMaterials ? (
        <div className="flex-1 min-h-[140px] py-8 flex items-center justify-center text-slate-400 gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-[#5B8267]" />
          <span className="text-xs">Đang tải danh sách phân đoạn...</span>
        </div>
      ) : materials.length === 0 ? (
        <div className="flex-1 min-h-[140px] p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 flex items-center justify-center text-center text-xs text-slate-400">
          Video này chưa có phân đoạn nào. Hãy tạo phân đoạn đầu tiên ở Bước 2 bên phải.
        </div>
      ) : (
        <>
          <div className="space-y-2.5">
            {pagedMaterials.map((mat) => {
              const isSelected = mat.id === selectedMaterialId;
              const isEditing = mat.id === editingMaterialId;
              const isReady = mat.status === "Ready";
              const isDeleting = deletingId === mat.id;
              const matAny = mat as ShadowingMaterialDto & {
                hasSessions?: boolean;
                sessionCount?: number;
                sessionsCount?: number;
                sessions?: unknown[];
              };
              const hasCreatedSession = Boolean(
                (mat.id &&
                  materialIdsWithSessions?.has(mat.id.toLowerCase())) ||
                  matAny.hasSessions ||
                  Number(matAny.sessionCount || matAny.sessionsCount || 0) > 0 ||
                  (Array.isArray(matAny.sessions) && matAny.sessions.length > 0)
              );

              return (
                <div
                  key={mat.id}
                  onClick={() => isReady && onSelectMaterial(mat)}
                  className={cn(
                    "p-3 rounded-xl border transition-all space-y-2.5 text-left",
                    isReady
                      ? "cursor-pointer hover:border-[#5B8267] hover:bg-[#5B8267]/5 dark:hover:bg-[#5B8267]/10"
                      : "opacity-80 cursor-not-allowed",
                    isEditing
                      ? "border-amber-500 bg-amber-500/5 dark:bg-amber-500/10 ring-2 ring-amber-500/20"
                      : isSelected
                        ? "border-[#5B8267] bg-[#5B8267]/5 dark:bg-[#5B8267]/15 ring-2 ring-[#5B8267]/20"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/50"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {mat.name || "Phân đoạn hội thoại"}
                        </p>

                        {isReady ? (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
                            Sẵn sàng
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 shrink-0 inline-flex items-center gap-1">
                            <Loader2 className="w-2.5 h-2.5 animate-spin" />
                            <span>Đang xử lý</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {isReady && !hasCreatedSession && (
                      <div className="flex items-center gap-1 shrink-0">
                        {onEditMaterial && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditMaterial(mat);
                            }}
                            className={cn(
                              "p-1 rounded-lg transition-all cursor-pointer",
                              isEditing
                                ? "text-amber-600 bg-amber-100 dark:bg-amber-950/40"
                                : "text-slate-400 hover:text-[#5B8267] hover:bg-[#5B8267]/10"
                            )}
                            title="Cập nhật phân đoạn"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={(e) => handleDeleteMaterial(mat, e)}
                          disabled={isDeleting}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all cursor-pointer"
                          title="Xóa phân đoạn"
                        >
                          {isDeleting ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-500" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Role Chips with Avatar & Theme Color */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      {(mat.roles || []).map((r) => {
                        const matchedSp =
                          (r.speakerId
                            ? speakerMetaByKey.get(r.speakerId.toLowerCase())
                            : undefined) ||
                          (r.speaker?.name
                            ? speakerMetaByKey.get(r.speaker.name.toLowerCase())
                            : undefined);
                        const roleName =
                          r.speaker?.name || matchedSp?.name || "Nhân vật";
                        const roleAvatar =
                          r.speaker?.avatarUrl || matchedSp?.avatarUrl;
                        const roleColor =
                          r.speaker?.themeColor ||
                          matchedSp?.themeColor ||
                          "#5B8267";

                        return (
                          <span
                            key={r.id}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-medium border"
                            style={{
                              backgroundColor: `${roleColor}12`,
                              borderColor: `${roleColor}35`,
                              color: roleColor,
                            }}
                          >
                            {roleAvatar ? (
                              <img
                                src={roleAvatar}
                                alt={roleName}
                                className="w-3.5 h-3.5 rounded-full object-cover shrink-0"
                              />
                            ) : (
                              <span
                                className="w-3.5 h-3.5 rounded-full flex items-center justify-center text-[8px] font-bold text-white shrink-0"
                                style={{ backgroundColor: roleColor }}
                              >
                                {roleName.charAt(0).toUpperCase()}
                              </span>
                            )}
                            <span className="truncate max-w-[90px]">
                              {roleName}
                            </span>
                          </span>
                        );
                      })}
                    </div>

                    {isReady && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectMaterial(mat);
                        }}
                        className={cn(
                          "px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all inline-flex items-center gap-1 shadow-2xs shrink-0",
                          isSelected
                            ? "bg-[#5B8267] text-white ring-1 ring-[#a3c4ad]/45"
                            : "bg-[#5B8267] hover:bg-[#476952] text-white"
                        )}
                      >
                        <span>{isSelected ? "Đang thiết lập" : "Thiết lập"}</span>
                        {!isSelected && <ArrowRight className="w-3 h-3" />}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination Footer (4 trích đoạn / 1 trang) */}
          {totalPages > 1 && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-xs">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Trang {currentPage}/{totalPages}
              </span>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  title="Trang trước"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (page) => (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      className={cn(
                        "min-w-[26px] h-[26px] px-1.5 rounded-lg text-[11px] font-semibold transition-all",
                        page === currentPage
                          ? "bg-[#5B8267] text-white shadow-2xs"
                          : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      )}
                    >
                      {page}
                    </button>
                  )
                )}

                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  disabled={currentPage === totalPages}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  title="Trang sau"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal xác nhận xóa trích đoạn */}
      {confirmDeleteMaterial &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => !deletingId && setConfirmDeleteMaterial(null)}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 animate-in zoom-in-95 duration-200"
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>

              <div className="text-center space-y-1">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Xác nhận xóa phân đoạn này?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {confirmDeleteMaterial.name ? (
                    <>
                      Hành động này sẽ xóa phân đoạn{" "}
                      <strong className="text-slate-700 dark:text-slate-200">
                        &ldquo;{confirmDeleteMaterial.name}&rdquo;
                      </strong>
                      .{" "}
                    </>
                  ) : (
                    "Hành động này sẽ xóa phân đoạn đã chọn. "
                  )}
                  Bạn sẽ không thể khôi phục sau khi xóa.
                </p>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={Boolean(deletingId)}
                  onClick={() => setConfirmDeleteMaterial(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer transition-colors"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  disabled={Boolean(deletingId)}
                  onClick={executeDeleteMaterial}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  {deletingId === confirmDeleteMaterial.id && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  <span>
                    {deletingId === confirmDeleteMaterial.id
                      ? "Đang xóa..."
                      : "Xác nhận xóa"}
                  </span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
