"use client";

import React, { useState, useMemo } from "react";
import {
  Sparkles,
  Layers,
  Users,
  Check,
  Trash2,
  Loader2,
  Clock,
  AlertCircle,
  Film,
  RotateCcw,
} from "lucide-react";
import { SpeakerDto } from "@/types/speaker";
import { ShadowingMaterialDto } from "@/types/shadowing";
import { shadowingApi } from "@/api/shadowing.api";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

interface SegmentOption {
  id: string;
  sequence?: number;
  text?: string;
  startTime?: string | number;
  endTime?: string | number;
  speaker?: {
    id?: string;
    name?: string;
  } | null;
}

interface Step2MaterialCreatorProps {
  videoId: string | null;
  segments: SegmentOption[];
  speakers: SpeakerDto[];
  materials: ShadowingMaterialDto[];
  selectedMaterialId: string | null;
  onSelectMaterial: (material: ShadowingMaterialDto) => void;
  onRefreshMaterials: () => void;
  isLoadingMaterials: boolean;
}

function parseSeconds(val: string | number | undefined): number {
  if (val === undefined || val === null) return 0;
  if (typeof val === "number") return val;
  const match = String(val).match(/^(?:(\d+)\.)?(\d+):(\d+):(\d+(?:\.\d+)?)$/);
  if (match) {
    const days = parseInt(match[1] || "0", 10);
    const hrs = parseInt(match[2] || "0", 10);
    const mins = parseInt(match[3] || "0", 10);
    const secs = parseFloat(match[4] || "0");
    return days * 86400 + hrs * 3600 + mins * 60 + secs;
  }
  return parseFloat(val) || 0;
}

function formatDurationTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function Step2MaterialCreator({
  videoId,
  segments,
  speakers,
  materials,
  selectedMaterialId,
  onSelectMaterial,
  onRefreshMaterials,
  isLoadingMaterials,
}: Step2MaterialCreatorProps) {
  const [materialName, setMaterialName] = useState("");
  const [startSegId, setStartSegId] = useState<string>("");
  const [endSegId, setEndSegId] = useState<string>("");
  const [selectedSpeakerIds, setSelectedSpeakerIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Initialize start & end segments when segments change
  React.useEffect(() => {
    if (segments.length > 0) {
      if (!startSegId || !segments.some((s) => s.id === startSegId)) {
        setStartSegId(segments[0].id);
      }
      if (!endSegId || !segments.some((s) => s.id === endSegId)) {
        setEndSegId(segments[segments.length - 1].id);
      }
    }
  }, [segments, startSegId, endSegId]);

  // Compute speakers participating in the chosen segment range
  const rangeSpeakers = useMemo(() => {
    if (!segments.length) return speakers;
    const startIndex = segments.findIndex((s) => s.id === startSegId);
    const endIndex = segments.findIndex((s) => s.id === endSegId);
    if (startIndex === -1 || endIndex === -1) return speakers;

    const from = Math.min(startIndex, endIndex);
    const to = Math.max(startIndex, endIndex);
    const slice = segments.slice(from, to + 1);

    const appearingSpeakerIds = new Set(
      slice.map((s) => s.speaker?.id).filter(Boolean) as string[]
    );

    const filtered = speakers.filter((sp) => appearingSpeakerIds.has(sp.id));
    return filtered.length > 0 ? filtered : speakers;
  }, [segments, startSegId, endSegId, speakers]);

  // Default selected speakers to all range speakers
  React.useEffect(() => {
    setSelectedSpeakerIds(rangeSpeakers.map((s) => s.id));
  }, [rangeSpeakers]);

  const toggleSpeaker = (id: string) => {
    setSelectedSpeakerIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleCreateMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoId) {
      toast.error("Vui lòng chọn video trước.");
      return;
    }
    if (!startSegId || !endSegId) {
      toast.error("Vui lòng chọn phân đoạn bắt đầu và kết thúc.");
      return;
    }

    const si = segments.findIndex((s) => s.id === startSegId);
    const ei = segments.findIndex((s) => s.id === endSegId);
    if (si > ei) {
      toast.error("Phân đoạn bắt đầu phải đứng trước phân đoạn kết thúc.");
      return;
    }

    if (selectedSpeakerIds.length < 2) {
      toast.error("Vui lòng chọn ít nhất 2 nhân vật để tạo phân vai luyện nói.");
      return;
    }

    try {
      setIsSubmitting(true);
      const title = materialName.trim() || `Trích đoạn (${segments[si]?.sequence || si + 1} - ${segments[ei]?.sequence || ei + 1})`;
      await shadowingApi.createShadowingMaterial(videoId, {
        name: title,
        startTranscriptSegmentId: startSegId,
        endTranscriptSegmentId: endSegId,
        speakerIds: selectedSpeakerIds,
      });

      toast.success("Đã tạo trích đoạn. Hệ thống đang tiến hành bóc tách...");
      setMaterialName("");
      onRefreshMaterials();
    } catch (err: any) {
      toast.error(err?.message || "Không thể tạo trích đoạn. Vui lòng thử lại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteMaterial = async (matId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Bạn có chắc chắn muốn xóa trích đoạn này không?")) return;

    try {
      setDeletingId(matId);
      await shadowingApi.deleteShadowingMaterial(matId);
      toast.success("Đã xóa trích đoạn");
      onRefreshMaterials();
    } catch (err: any) {
      toast.error(err?.message || "Không thể xóa trích đoạn đang được sử dụng.");
    } finally {
      setDeletingId(null);
    }
  };

  if (!videoId) {
    return (
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-6 text-center text-slate-400">
        <Film className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm font-medium">Chưa chọn video</p>
        <p className="text-xs mt-1">Vui lòng hoàn thành Bước 1 để cấu hình trích đoạn.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-5 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-full bg-[#5B8267] text-white text-xs font-bold flex items-center justify-center shrink-0">
            2
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Tạo trích đoạn luyện tập
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Chọn phạm vi câu thoại và các nhân vật tham gia đối thoại
            </p>
          </div>
        </div>
      </div>

      {/* Form: Create Material */}
      <form onSubmit={handleCreateMaterial} className="space-y-4 p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Tên trích đoạn (Tùy chọn)
          </label>
          <input
            type="text"
            value={materialName}
            onChange={(e) => setMaterialName(e.target.value)}
            placeholder="Ví dụ: Hội thoại chào hỏi mở đầu..."
            className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
          />
        </div>

        {/* Start / End Segment Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Phân đoạn bắt đầu
            </label>
            <select
              value={startSegId}
              onChange={(e) => setStartSegId(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
            >
              {segments.map((s, idx) => (
                <option key={s.id} value={s.id}>
                  #{idx + 1} ({formatDurationTime(parseSeconds(s.startTime))}) - {(s.speaker?.name ? `${s.speaker.name}: ` : "") + (s.text || "").slice(0, 35)}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Phân đoạn kết thúc
            </label>
            <select
              value={endSegId}
              onChange={(e) => setEndSegId(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
            >
              {segments.map((s, idx) => (
                <option key={s.id} value={s.id}>
                  #{idx + 1} ({formatDurationTime(parseSeconds(s.endTime))}) - {(s.speaker?.name ? `${s.speaker.name}: ` : "") + (s.text || "").slice(0, 35)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Participating Speakers */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Nhân vật phân vai (chọn tối thiểu 2)
            </label>
            <span className="text-[11px] text-slate-400">
              Đã chọn: {selectedSpeakerIds.length} nhân vật
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {rangeSpeakers.map((sp) => {
              const checked = selectedSpeakerIds.includes(sp.id);
              return (
                <button
                  type="button"
                  key={sp.id}
                  onClick={() => toggleSpeaker(sp.id)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-medium border transition-all inline-flex items-center gap-1.5",
                    checked
                      ? "border-[#5B8267] bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 font-semibold"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                  )}
                >
                  <span
                    className={cn(
                      "w-3.5 h-3.5 rounded-full border flex items-center justify-center text-[9px]",
                      checked
                        ? "border-[#5B8267] bg-[#5B8267] text-white"
                        : "border-slate-300 dark:border-slate-600"
                    )}
                  >
                    {checked && <Check className="w-2.5 h-2.5" />}
                  </span>
                  <span>{sp.name || sp.code || "Nhân vật"}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Submit Create Button */}
        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting || selectedSpeakerIds.length < 2}
            className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#5B8267] hover:bg-[#476952] disabled:opacity-40 disabled:cursor-not-allowed transition-all inline-flex items-center gap-1.5 shadow-sm"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang tạo trích đoạn...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Tạo trích đoạn mới</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Materials List of this video */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between text-xs">
          <h3 className="font-bold text-slate-800 dark:text-slate-200">
            Các trích đoạn đã có của video này
          </h3>
          <div className="flex items-center gap-2">
            <span className="text-slate-400">{materials.length} trích đoạn</span>
            <button
              type="button"
              onClick={onRefreshMaterials}
              disabled={isLoadingMaterials}
              className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              title="Làm mới danh sách trích đoạn"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {isLoadingMaterials ? (
          <div className="py-8 flex items-center justify-center text-slate-400 gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#5B8267]" />
            <span className="text-xs">Đang tải danh sách trích đoạn...</span>
          </div>
        ) : materials.length === 0 ? (
          <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
            Video này chưa có trích đoạn nào. Hãy tạo trích đoạn đầu tiên ở form phía trên.
          </div>
        ) : (
          <div className="space-y-2">
            {materials.map((mat) => {
              const isSelected = mat.id === selectedMaterialId;
              const isReady = mat.status === "Ready";
              const isProcessing = mat.status === "Processing";
              const isDeleting = deletingId === mat.id;

              return (
                <div
                  key={mat.id}
                  onClick={() => isReady && onSelectMaterial(mat)}
                  className={cn(
                    "p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 text-left",
                    isReady ? "cursor-pointer" : "opacity-80 cursor-not-allowed",
                    isSelected
                      ? "border-[#5B8267] bg-[#5B8267]/5 dark:bg-[#5B8267]/15 ring-2 ring-[#5B8267]/20"
                      : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 hover:border-slate-300 dark:hover:border-slate-700"
                  )}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {mat.name || "Trích đoạn hội thoại"}
                      </p>

                      {isReady ? (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 shrink-0">
                          Sẵn sàng
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 shrink-0 inline-flex items-center gap-1">
                          <Loader2 className="w-2.5 h-2.5 animate-spin" />
                          <span>Đang xử lý</span>
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {(mat.roles || []).length} vai nhân vật:{" "}
                      {(mat.roles || []).map((r) => r.speaker?.name || "Nhân vật").join(", ")}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isReady && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectMaterial(mat);
                        }}
                        className={cn(
                          "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all",
                          isSelected
                            ? "bg-[#5B8267] text-white"
                            : "border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-750"
                        )}
                      >
                        {isSelected ? "Đang chọn" : "Sử dụng"}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={(e) => handleDeleteMaterial(mat.id, e)}
                      disabled={isDeleting}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all"
                      title="Xóa trích đoạn"
                    >
                      {isDeleting ? (
                        <Loader2 className="w-4 h-4 animate-spin text-rose-500" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

