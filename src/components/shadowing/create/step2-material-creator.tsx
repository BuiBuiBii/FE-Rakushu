"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Check,
  Loader2,
  Clock,
  Film,
  User,
  Layers,
  AlertCircle,
  Pencil,
  X,
  Flag,
} from "lucide-react";
import { LearnerReportModal } from "@/components/watch/learner-report-modal";
import { SpeakerDto } from "@/types/speaker";
import { LearnerVideoItem } from "@/types/video-api";
import { SubtitleItem } from "@/types/watch";
import { ShadowingMaterialDto } from "@/types/shadowing";
import { shadowingApi } from "@/api/shadowing.api";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import { getApiErrorMessage } from "@/lib/api-error";

interface Step2MaterialCreatorProps {
  video: LearnerVideoItem | null;
  videoThumbnailUrl?: string;
  segments: SubtitleItem[];
  isLoadingSegments?: boolean;
  speakers: SpeakerDto[];
  existingMaterialNames?: string[];
  editingMaterial?: ShadowingMaterialDto | null;
  onCancelEdit?: () => void;
  onRefreshMaterials: () => void;
}

export function Step2MaterialCreator({
  video,
  videoThumbnailUrl,
  segments,
  isLoadingSegments = false,
  speakers,
  existingMaterialNames = [],
  editingMaterial = null,
  onCancelEdit,
  onRefreshMaterials,
}: Step2MaterialCreatorProps) {
  const videoId = video?.id || null;

  const [materialName, setMaterialName] = useState(
    () => editingMaterial?.name || ""
  );
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameTouched, setNameTouched] = useState(false);
  const [startSegId, setStartSegId] = useState<string>("");
  const [endSegId, setEndSegId] = useState<string>("");
  const [pickStep, setPickStep] = useState<"start" | "end">("start");
  const [selectedSpeakerIds, setSelectedSpeakerIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [reportingSegment, setReportingSegment] = useState<SubtitleItem | null>(
    null
  );
  const pendingEditSpeakerIdsRef = useRef<string[] | null>(null);
  const wasEditingRef = useRef<boolean>(false);
  const lastSyncedEditIdRef = useRef<string | null>(null);
  const prevVideoIdRef = useRef<string | null>(videoId);

  const validateMaterialName = (rawValue: string): string | null => {
    const trimmed = rawValue.trim();
    if (!trimmed) {
      return "Vui lòng nhập tên phân đoạn.";
    }
    if (trimmed.length < 3) {
      return "Tên phân đoạn cần có ít nhất 3 ký tự.";
    }
    if (trimmed.length > 100) {
      return "Tên phân đoạn không được vượt quá 100 ký tự.";
    }
    if (
      !/[a-zA-Z0-9\u00C0-\u024F\u1E00-\u1EFF\u3040-\u309F\u30A0-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uFF00-\uFFEF]/.test(
        trimmed
      )
    ) {
      return "Tên phân đoạn phải chứa ít nhất một chữ cái hoặc chữ số.";
    }
    const lower = trimmed.toLowerCase();
    const currentEditingOriginalName = (editingMaterial?.name || "")
      .trim()
      .toLowerCase();
    if (
      lower !== currentEditingOriginalName &&
      existingMaterialNames.some(
        (existing) => existing.trim().toLowerCase() === lower
      )
    ) {
      return "Tên phân đoạn này đã tồn tại trong video. Vui lòng chọn tên khác.";
    }
    return null;
  };

  // Sync form fields when entering or exiting edit mode
  // Sync form fields when entering or exiting edit mode
  useEffect(() => {
    if (editingMaterial) {
      const isNewEditTarget = lastSyncedEditIdRef.current !== editingMaterial.id;
      wasEditingRef.current = true;

      if (isNewEditTarget) {
        lastSyncedEditIdRef.current = editingMaterial.id;
        setMaterialName(editingMaterial.name || "");
        setNameError(null);
        setNameTouched(false);
        setFormError(null);
        setPickStep("start");

        const roleSpeakerIds = (editingMaterial.roles || [])
          .map((r) => r.speakerId)
          .filter(Boolean);
        pendingEditSpeakerIdsRef.current = roleSpeakerIds;
        if (roleSpeakerIds.length > 0) {
          setSelectedSpeakerIds(roleSpeakerIds);
        }
      }

      if (
        editingMaterial.startTranscriptSegmentId &&
        segments.some((s) => s.id === editingMaterial.startTranscriptSegmentId)
      ) {
        setStartSegId(editingMaterial.startTranscriptSegmentId);
      }
      if (
        editingMaterial.endTranscriptSegmentId &&
        segments.some((s) => s.id === editingMaterial.endTranscriptSegmentId)
      ) {
        setEndSegId(editingMaterial.endTranscriptSegmentId);
      }
    } else if (wasEditingRef.current) {
      wasEditingRef.current = false;
      lastSyncedEditIdRef.current = null;
      pendingEditSpeakerIdsRef.current = null;
      setMaterialName("");
      setNameError(null);
      setNameTouched(false);
      setFormError(null);
      setPickStep("start");
      if (segments.length > 0) {
        setStartSegId(segments[0].id);
        setEndSegId(segments[segments.length - 1].id);
      }
    }
  }, [editingMaterial, segments]);

  // Reset form fields only when actually switching to a different video
  useEffect(() => {
    if (prevVideoIdRef.current === videoId) return;
    prevVideoIdRef.current = videoId;
    if (editingMaterial && editingMaterial.videoId === videoId) return;
    lastSyncedEditIdRef.current = null;
    setMaterialName("");
    setNameError(null);
    setNameTouched(false);
    setFormError(null);
  }, [videoId, editingMaterial]);

  // Reset & initialize segment range when switching videos or receiving segments
  useEffect(() => {
    if (segments.length > 0) {
      setStartSegId((prev) =>
        prev && segments.some((s) => s.id === prev) ? prev : segments[0].id
      );
      setEndSegId((prev) =>
        prev && segments.some((s) => s.id === prev)
          ? prev
          : segments[segments.length - 1].id
      );
    } else {
      setStartSegId("");
      setEndSegId("");
    }
    setPickStep("start");
  }, [segments]);

  const startIndex = useMemo(
    () => segments.findIndex((s) => s.id === startSegId),
    [segments, startSegId]
  );
  const endIndex = useMemo(
    () => segments.findIndex((s) => s.id === endSegId),
    [segments, endSegId]
  );

  const normalizedRange = useMemo(() => {
    if (startIndex === -1 || endIndex === -1) {
      return { from: 0, to: Math.max(0, segments.length - 1) };
    }
    return {
      from: Math.min(startIndex, endIndex),
      to: Math.max(startIndex, endIndex),
    };
  }, [startIndex, endIndex, segments.length]);

  // Fast speaker metadata lookup by id or name
  const speakerMetaByKey = useMemo(() => {
    const map = new Map<string, SpeakerDto>();
    speakers.forEach((sp) => {
      if (sp.id) map.set(sp.id.toLowerCase(), sp);
      if (sp.name) map.set(sp.name.toLowerCase(), sp);
    });
    return map;
  }, [speakers]);

  // Compute speakers participating in the chosen segment range
  const rangeSpeakers = useMemo(() => {
    if (!segments.length) return speakers;
    const slice = segments.slice(normalizedRange.from, normalizedRange.to + 1);

    const appearingIds = new Set<string>();
    const appearingNames = new Set<string>();
    slice.forEach((s) => {
      if (s.speaker?.id) appearingIds.add(String(s.speaker.id).toLowerCase());
      if (s.speaker?.name && s.speaker.name !== "Chưa gán vai") {
        appearingNames.add(s.speaker.name.toLowerCase());
      }
    });

    const filtered = speakers.filter(
      (sp) =>
        (sp.id && appearingIds.has(sp.id.toLowerCase())) ||
        (sp.name && appearingNames.has(sp.name.toLowerCase()))
    );
    return filtered.length > 0 ? filtered : speakers;
  }, [segments, normalizedRange, speakers]);

  // Default selected speakers to all range speakers (preserving pre-filled speakers when entering edit mode)
  useEffect(() => {
    if (pendingEditSpeakerIdsRef.current) {
      const pending = pendingEditSpeakerIdsRef.current;
      pendingEditSpeakerIdsRef.current = null;
      const validIds = pending.filter((id) =>
        rangeSpeakers.some((sp) => sp.id === id)
      );
      setSelectedSpeakerIds(
        validIds.length > 0 ? validIds : rangeSpeakers.map((s) => s.id)
      );
      return;
    }
    setSelectedSpeakerIds(rangeSpeakers.map((s) => s.id));
  }, [rangeSpeakers]);

  const toggleSpeaker = (id: string) => {
    setSelectedSpeakerIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSegmentCardClick = (segId: string, idx: number) => {
    if (pickStep === "start") {
      setStartSegId(segId);
      if (endIndex !== -1 && idx > endIndex) {
        setEndSegId(segId);
      }
      setPickStep("end");
    } else {
      if (startIndex !== -1 && idx < startIndex) {
        setStartSegId(segId);
        setEndSegId(segments[startIndex].id);
      } else {
        setEndSegId(segId);
      }
      setPickStep("start");
    }
  };

  const handleSelectAllSegments = () => {
    if (segments.length === 0) return;
    setStartSegId(segments[0].id);
    setEndSegId(segments[segments.length - 1].id);
    setPickStep("start");
  };

  const handleCreateMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!videoId) {
      const msg = "Vui lòng chọn một video bài học ở Bước 1.";
      setFormError(msg);
      toast.error(msg);
      return;
    }
    if (segments.length === 0) {
      const msg = "Video này chưa có dữ liệu câu thoại để tạo phân đoạn.";
      setFormError(msg);
      toast.error(msg);
      return;
    }
    if (!startSegId || !endSegId) {
      const msg = "Vui lòng chọn phân đoạn bắt đầu và kết thúc.";
      setFormError(msg);
      toast.error(msg);
      return;
    }

    const si = segments.findIndex((s) => s.id === startSegId);
    const ei = segments.findIndex((s) => s.id === endSegId);
    if (si < 0 || ei < 0) {
      const msg = "Phân đoạn đã chọn không hợp lệ. Vui lòng chọn lại.";
      setFormError(msg);
      toast.error(msg);
      return;
    }
    if (si > ei) {
      const msg = "Phân đoạn bắt đầu phải đứng trước hoặc bằng phân đoạn kết thúc.";
      setFormError(msg);
      toast.error(msg);
      return;
    }

    const trimmedName = materialName.trim();
    const materialNameErr = validateMaterialName(materialName);
    if (materialNameErr) {
      setNameTouched(true);
      setNameError(materialNameErr);
      setFormError(materialNameErr);
      toast.error(materialNameErr);
      return;
    }

    if (selectedSpeakerIds.length < 2) {
      const msg = "Vui lòng chọn ít nhất 2 nhân vật tham gia đối thoại để tạo phân vai.";
      setFormError(msg);
      toast.error(msg);
      return;
    }

    try {
      setIsSubmitting(true);
      if (editingMaterial) {
        await shadowingApi.updateShadowingMaterial(editingMaterial.id, {
          name: trimmedName,
          startTranscriptSegmentId: startSegId,
          endTranscriptSegmentId: endSegId,
          speakerIds: selectedSpeakerIds,
        });

        toast.success("Đã cập nhật phân đoạn. Hệ thống đang xử lý lại...");
        setMaterialName("");
        setNameError(null);
        setNameTouched(false);
        setFormError(null);
        onCancelEdit?.();
        onRefreshMaterials();
      } else {
        await shadowingApi.createShadowingMaterial(videoId, {
          name: trimmedName,
          startTranscriptSegmentId: startSegId,
          endTranscriptSegmentId: endSegId,
          speakerIds: selectedSpeakerIds,
        });

        toast.success("Đã tạo phân đoạn. Hệ thống đang tiến hành bóc tách...");
        setMaterialName("");
        setNameError(null);
        setNameTouched(false);
        setFormError(null);
        onRefreshMaterials();
      }
    } catch (err: unknown) {
      const rawErr = JSON.stringify(
        (err as { response?: { data?: unknown } })?.response?.data || ""
      ).toLowerCase();
      let msg = getApiErrorMessage(
        err,
        editingMaterial
          ? "Không thể cập nhật phân đoạn. Vui lòng thử lại."
          : "Không thể tạo phân đoạn. Vui lòng thử lại."
      );
      if (
        editingMaterial &&
        (rawErr.includes("has_sessions") ||
          rawErr.includes("already has sessions") ||
          rawErr.includes("material.in_use") ||
          rawErr.includes("material is in use") ||
          msg.toLowerCase().includes("không thể xóa"))
      ) {
        msg = "Phân đoạn này đã có phòng được tạo nên không thể cập nhật.";
      }
      setFormError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!videoId || !video) {
    return (
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-10 text-center text-slate-400 flex-1 flex flex-col items-center justify-center min-h-[360px]">
        <Film className="w-10 h-10 mx-auto mb-3 opacity-50" />
        <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
          Chưa chọn video bài học
        </p>
        <p className="text-xs mt-1 max-w-sm mx-auto">
          Vui lòng chọn một video ở Bước 1 bên trái để xem hình thu nhỏ, danh sách câu thoại và tạo phân đoạn luyện tập.
        </p>
      </div>
    );
  }

  const selectedCount =
    segments.length > 0 ? normalizedRange.to - normalizedRange.from + 1 : 0;

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-5 sm:p-6 space-y-5 flex-1">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <span
            className={cn(
              "w-6 h-6 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0",
              editingMaterial ? "bg-amber-500" : "bg-[#5B8267]"
            )}
          >
            {editingMaterial ? <Pencil className="w-3.5 h-3.5" /> : "2"}
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {editingMaterial
                ? `Cập nhật phân đoạn: ${editingMaterial.name || "Phân đoạn"}`
                : "Tạo phân đoạn luyện tập"}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {editingMaterial
                ? "Chỉnh sửa tên, khoảng câu thoại và nhân vật (khoảng/nhân vật chỉ đổi được khi chưa có phòng luyện tập)"
                : "Xem trước video, chọn đoạn hội thoại từ câu bắt đầu đến kết thúc và phân vai nhân vật"}
            </p>
          </div>
        </div>

        {editingMaterial && onCancelEdit && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0 self-start sm:self-auto cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Huỷ chỉnh sửa</span>
          </button>
        )}
      </div>

      {/* Selected Video Thumbnail & Metadata Preview */}
      <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="relative w-full sm:w-44 aspect-video rounded-xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-700 shrink-0 shadow-2xs">
          {videoThumbnailUrl ? (
            <img
              src={videoThumbnailUrl}
              alt={video.title || "Video bài học"}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-gradient-to-br from-slate-800 to-slate-900 gap-1">
              <Film className="w-6 h-6 text-slate-500" />
              <span className="text-[10px] text-slate-400">Chưa có ảnh bìa</span>
            </div>
          )}

          {video.duration && (
            <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-mono font-semibold inline-flex items-center gap-1">
              <Clock className="w-2.5 h-2.5" />
              {video.duration}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {video.contentCategory?.name && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/20">
                {video.contentCategory.name}
              </span>
            )}
            {video.series?.name && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-200/70 dark:bg-slate-700 text-slate-700 dark:text-slate-300 inline-flex items-center gap-1">
                <Layers className="w-2.5 h-2.5" />
                {video.series.name}
              </span>
            )}
          </div>

          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 line-clamp-2">
            {video.title || "Video không có tiêu đề"}
          </h3>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span>{segments.length} câu thoại</span>
            <span>•</span>
            <span>{speakers.length} nhân vật trong video</span>
          </div>
        </div>
      </div>

      {/* Form: Create Material */}
      <form
        onSubmit={handleCreateMaterial}
        noValidate
        className="space-y-4 p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800"
      >
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="material-name-input"
              className="text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Tên phân đoạn <span className="text-rose-500">*</span>
            </label>
            <span
              className={cn(
                "text-[11px] font-medium tabular-nums",
                materialName.trim().length > 100
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-slate-400"
              )}
            >
              {materialName.trim().length}/100
            </span>
          </div>
          <input
            id="material-name-input"
            type="text"
            value={materialName}
            maxLength={120}
            aria-invalid={Boolean(nameError)}
            aria-describedby={nameError ? "material-name-error" : undefined}
            onChange={(e) => {
              const val = e.target.value;
              setMaterialName(val);
              if (nameTouched) {
                setNameError(validateMaterialName(val));
              }
              if (formError) setFormError(null);
            }}
            onBlur={() => {
              setNameTouched(true);
              setNameError(validateMaterialName(materialName));
            }}
            placeholder="Ví dụ: Hội thoại chào hỏi mở đầu..."
            className={cn(
              "w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors",
              nameError
                ? "border-rose-400 dark:border-rose-500/70 focus:ring-rose-400/40"
                : "border-slate-200 dark:border-slate-700 focus:ring-[#5B8267]"
            )}
          />
          {nameError && (
            <p
              id="material-name-error"
              className="text-[11px] font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{nameError}</span>
            </p>
          )}
        </div>

        {/* Visual Watch-Style Transcript Segments Range Picker */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Chọn đoạn hội thoại trực tiếp trên phụ đề
              </label>
              <p className="text-[11px] text-slate-400">
                {pickStep === "start"
                  ? "Nhấp vào câu muốn chọn làm điểm bắt đầu (hoặc dùng nút Đặt đầu / Đặt cuối)."
                  : "Đang chọn tiếp điểm kết thúc cho phân đoạn."}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {segments.length > 0 && (
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#5B8267]/10 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/20">
                  #{normalizedRange.from + 1} ({segments[normalizedRange.from]?.timestamp}) → #{normalizedRange.to + 1} ({segments[normalizedRange.to]?.timestamp}) • {selectedCount} câu
                </span>
              )}
              {segments.length > 0 && (
                <button
                  type="button"
                  onClick={handleSelectAllSegments}
                  className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-[#5B8267] dark:hover:text-emerald-400 underline cursor-pointer"
                >
                  Chọn tất cả
                </button>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900/70 max-h-[340px] overflow-y-auto p-2.5 space-y-2">
            {isLoadingSegments ? (
              <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-[#5B8267]" />
                <span className="text-xs">Đang tải nội dung hội thoại...</span>
              </div>
            ) : segments.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                Video này chưa có câu thoại nào để tạo phân đoạn.
              </div>
            ) : (
              segments.map((sub, idx) => {
                const isStart = sub.id === startSegId;
                const isEnd = sub.id === endSegId;
                const isInRange =
                  idx >= normalizedRange.from && idx <= normalizedRange.to;

                const isUnassigned =
                  !sub.speaker?.name ||
                  sub.speaker.name === "Chưa gán vai" ||
                  sub.speaker.name.toLowerCase().startsWith("spk_");

                const matchedSp =
                  (sub.speaker?.id
                    ? speakerMetaByKey.get(String(sub.speaker.id).toLowerCase())
                    : undefined) ||
                  (sub.speaker?.name
                    ? speakerMetaByKey.get(sub.speaker.name.toLowerCase())
                    : undefined);

                const displayName = isUnassigned
                  ? "Chưa gán vai"
                  : sub.speaker?.name || matchedSp?.name || "Nhân vật";
                const avatarUrl = isUnassigned
                  ? undefined
                  : sub.speaker?.avatarUrl || matchedSp?.avatarUrl || undefined;
                const themeColor = isUnassigned
                  ? "#94a3b8"
                  : sub.speaker?.themeColor || matchedSp?.themeColor || "#5B8267";

                return (
                  <div
                    key={sub.id}
                    onClick={() => handleSegmentCardClick(sub.id, idx)}
                    className={cn(
                      "cursor-pointer rounded-xl p-2.5 sm:p-3 transition-all border",
                      isStart || isEnd
                        ? "bg-[#5B8267]/12 dark:bg-[#5B8267]/20 border-[#5B8267] shadow-xs"
                        : isInRange
                        ? "bg-[#5B8267]/5 dark:bg-[#5B8267]/10 border-[#5B8267]/30"
                        : "bg-slate-50/50 dark:bg-slate-900/30 border-slate-200/70 dark:border-slate-800/70 opacity-55 hover:opacity-95"
                    )}
                    style={
                      !isUnassigned
                        ? {
                            borderLeftColor: themeColor,
                            borderLeftWidth: isInRange ? "4px" : "3px",
                          }
                        : undefined
                    }
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400">
                          #{idx + 1} • {sub.timestamp}
                        </span>

                        {/* Speaker Badge with Avatar & Theme Color (matching Watch) */}
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 text-[10.5px] px-2 py-0.5 rounded-md font-semibold border max-w-[180px] truncate",
                            isUnassigned
                              ? "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                              : ""
                          )}
                          style={
                            isUnassigned
                              ? undefined
                              : {
                                  backgroundColor: `${themeColor}15`,
                                  color: themeColor,
                                  borderColor: `${themeColor}40`,
                                }
                          }
                        >
                          {avatarUrl && !isUnassigned ? (
                            <img
                              src={avatarUrl}
                              alt={displayName}
                              className="w-4 h-4 rounded-full object-cover shrink-0 border border-white/40"
                            />
                          ) : isUnassigned ? (
                            <span className="w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-400 shrink-0">
                              <User className="w-2.5 h-2.5" />
                            </span>
                          ) : (
                            <span
                              className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white shrink-0"
                              style={{ backgroundColor: themeColor }}
                            >
                              {displayName.charAt(0).toUpperCase()}
                            </span>
                          )}
                          <span className="truncate">{displayName}</span>
                        </span>

                        {isStart && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5B8267] text-white">
                            Bắt đầu
                          </span>
                        )}
                        {isEnd && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-700 text-white">
                            Kết thúc
                          </span>
                        )}
                      </div>

                      {/* Quick Set Start / End buttons */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setStartSegId(sub.id);
                            if (endIndex !== -1 && idx > endIndex) {
                              setEndSegId(sub.id);
                            }
                            setPickStep("end");
                          }}
                          className={cn(
                            "px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors",
                            isStart
                              ? "bg-[#5B8267] text-white border-[#5B8267]"
                              : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#5B8267] hover:text-[#5B8267]"
                          )}
                        >
                          Đặt đầu
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (startIndex !== -1 && idx < startIndex) {
                              setStartSegId(sub.id);
                              setEndSegId(segments[startIndex].id);
                            } else {
                              setEndSegId(sub.id);
                            }
                            setPickStep("start");
                          }}
                          className={cn(
                            "px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors",
                            isEnd
                              ? "bg-emerald-700 text-white border-emerald-700"
                              : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#5B8267] hover:text-[#5B8267]"
                          )}
                        >
                          Đặt cuối
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setReportingSegment(sub);
                          }}
                          className="p-1 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 dark:hover:border-rose-900 transition-colors cursor-pointer"
                          title="Báo cáo gắn sai nhân vật / lỗi câu thoại này"
                        >
                          <Flag className="w-3 h-3 text-rose-500" />
                        </button>
                      </div>
                    </div>

                    {/* Japanese Sentence */}
                    <p
                      className={cn(
                        "font-japanese text-sm leading-snug",
                        isInRange
                          ? "font-semibold text-slate-900 dark:text-slate-100"
                          : "font-normal text-slate-600 dark:text-slate-400"
                      )}
                    >
                      {sub.japanese}
                    </p>

                    {/* Vietnamese Translation (matching Watch) */}
                    {sub.vietnamese && (
                      <p
                        className={cn(
                          "text-xs mt-0.5 leading-normal",
                          isInRange
                            ? "text-[#2E90D9] dark:text-sky-400 font-medium"
                            : "text-slate-400 dark:text-slate-500"
                        )}
                      >
                        {sub.vietnamese}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Participating Speakers with Avatar & Theme Color */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Nhân vật phân vai (chọn tối thiểu 2)
            </label>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Đã chọn: {selectedSpeakerIds.length} nhân vật
            </span>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {rangeSpeakers.map((sp) => {
              const checked = selectedSpeakerIds.includes(sp.id);
              const spName = sp.name || sp.code || "Nhân vật";
              const color = sp.themeColor || "#5B8267";

              return (
                <button
                  type="button"
                  key={sp.id}
                  onClick={() => toggleSpeaker(sp.id)}
                  className={cn(
                    "px-3 py-2 rounded-xl text-xs font-medium border transition-all inline-flex items-center gap-2 shadow-2xs",
                    checked
                      ? "font-semibold"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 opacity-70 hover:opacity-100"
                  )}
                  style={
                    checked
                      ? {
                          backgroundColor: `${color}15`,
                          borderColor: color,
                          color: color,
                        }
                      : undefined
                  }
                >
                  {/* Character Avatar */}
                  {sp.avatarUrl ? (
                    <img
                      src={sp.avatarUrl}
                      alt={spName}
                      className="w-6 h-6 rounded-full object-cover shrink-0 border-2"
                      style={{ borderColor: color }}
                    />
                  ) : (
                    <span
                      className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0 shadow-2xs"
                      style={{ backgroundColor: color }}
                    >
                      {spName.charAt(0).toUpperCase()}
                    </span>
                  )}

                  <div className="text-left leading-tight">
                    <div className="flex items-center gap-1.5">
                      <span>{spName}</span>
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: color }}
                        title={`Màu chủ đề: ${color}`}
                      />
                    </div>
                    {sp.japaneseName && (
                      <span className="font-japanese text-[10px] opacity-75 block">
                        {sp.japaneseName}
                      </span>
                    )}
                  </div>

                  <span
                    className={cn(
                      "w-4 h-4 rounded-full border flex items-center justify-center ml-1 shrink-0 transition-all",
                      checked
                        ? "text-white border-transparent"
                        : "border-slate-300 dark:border-slate-600"
                    )}
                    style={checked ? { backgroundColor: color } : undefined}
                  >
                    {checked && <Check className="w-2.5 h-2.5" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Validation Banner */}
        {formError && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        {/* Submit Create / Update Button */}
        <div className="pt-2 flex items-center justify-end gap-2">
          {editingMaterial && onCancelEdit && (
            <button
              type="button"
              onClick={onCancelEdit}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-all cursor-pointer"
            >
              Huỷ
            </button>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#5B8267] hover:bg-[#476952] disabled:opacity-40 disabled:cursor-not-allowed transition-all inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>
                  {editingMaterial
                    ? "Đang cập nhật..."
                    : "Đang tạo phân đoạn..."}
                </span>
              </>
            ) : (
              <>
                {editingMaterial && <Pencil className="w-4 h-4" />}
                <span>
                  {editingMaterial ? "Lưu cập nhật" : "Tạo phân đoạn mới"}
                </span>
              </>
            )}
          </button>
        </div>
      </form>

      {reportingSegment && videoId && (
        <LearnerReportModal
          isOpen={Boolean(reportingSegment)}
          onClose={() => setReportingSegment(null)}
          targetType="video"
          defaultCategory="WrongSpeaker"
          videoId={videoId}
          videoTitle={video?.title}
          segmentId={reportingSegment.id}
          sentenceJp={reportingSegment.japanese}
          subtitleVn={reportingSegment.vietnamese}
          timestampStr={reportingSegment.timestamp}
          speaker={reportingSegment.speaker}
          availableSpeakers={speakers}
        />
      )}
    </div>
  );
}
