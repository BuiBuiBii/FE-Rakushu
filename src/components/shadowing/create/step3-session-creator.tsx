"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Lock,
  Globe,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Film,
  AlertCircle,
  UserPlus,
  X,
  Users,
  ChevronDown,
  ChevronUp,
  MessageSquareText,
  Volume2,
  Square,
} from "lucide-react";
import { shadowingApi } from "@/api/shadowing.api";
import {
  ShadowingMaterialDto,
  ShadowingRoleDto,
  ShadowingRoleLineDto,
} from "@/types/shadowing";
import { SpeakerDto } from "@/types/speaker";
import { SubtitleItem } from "@/types/watch";
import {
  parseSeconds,
  formatDuration,
} from "@/components/shadowing/room/room-utils";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import {
  InviteCollaboratorModal,
  InviteCollaboratorItem,
  CollaboratorAvatar,
} from "@/components/shadowing/invite-collaborator-modal";

interface Step3SessionCreatorProps {
  selectedMaterial: ShadowingMaterialDto;
  segments?: SubtitleItem[];
  videoTitle?: string;
  videoThumbnailUrl?: string;
  speakers?: SpeakerDto[];
  isCreating: boolean;
  submitError?: string | null;
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    visibility: "Public" | "Private";
    scheduledStartAt: string;
    inviteEmails: string[];
  }) => void;
}

const AVATAR_TONES = [
  "bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#476952] dark:text-[#b5dec0] border-[#5B8267]/30 dark:border-[#7da78c]/50",
  "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
  "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
  "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30",
];

function getDefaultScheduledTime(minutesFromNow = 10): string {
  const d = new Date(Date.now() + minutesFromNow * 60 * 1000);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

/** Chuẩn hóa thông tin hiển thị của nhân vật/người nói từ vai hoặc danh sách speakers. */
function resolveSpeakerVisual(
  speakerMap: Map<string, SpeakerDto>,
  speakerId?: string | null,
  inlineSpeaker?: {
    name?: string | null;
    japaneseName?: string | null;
    avatarUrl?: string | null;
    themeColor?: string | null;
    description?: string | null;
  } | null
) {
  const matched =
    (speakerId ? speakerMap.get(String(speakerId).toLowerCase()) : undefined) ||
    (inlineSpeaker?.name
      ? speakerMap.get(inlineSpeaker.name.toLowerCase())
      : undefined);

  return {
    name: inlineSpeaker?.name || matched?.name || "Nhân vật",
    japaneseName: inlineSpeaker?.japaneseName || matched?.japaneseName,
    avatarUrl: inlineSpeaker?.avatarUrl || matched?.avatarUrl || undefined,
    themeColor: inlineSpeaker?.themeColor || matched?.themeColor || "#5B8267",
    description: inlineSpeaker?.description || matched?.description,
  };
}

function SpeakerChip({
  name,
  avatarUrl,
  themeColor,
  isUnassigned = false,
}: {
  name: string;
  avatarUrl?: string;
  themeColor: string;
  isUnassigned?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-[10.5px] px-2 py-0.5 rounded-md font-semibold border max-w-[180px] truncate",
        isUnassigned
          ? "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"
          : ""
      )}
      style={
        isUnassigned
          ? undefined
          : {
            backgroundColor: `${themeColor}14`,
            borderColor: `${themeColor}40`,
            color: themeColor,
          }
      }
    >
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name}
          className="w-3.5 h-3.5 rounded-full object-cover shrink-0"
        />
      ) : (
        <span
          className="w-3.5 h-3.5 rounded-full flex items-center justify-center text-[8px] font-bold text-white shrink-0"
          style={{ backgroundColor: themeColor }}
        >
          {name.charAt(0).toUpperCase()}
        </span>
      )}
      <span className="truncate">{name}</span>
    </span>
  );
}

export function Step3SessionCreator({
  selectedMaterial,
  segments = [],
  videoTitle,
  videoThumbnailUrl,
  speakers = [],
  isCreating,
  submitError,
  onClose,
  onSubmit,
}: Step3SessionCreatorProps) {
  const [title, setTitle] = useState("");
  const [visibility, setVisibility] = useState<"Public" | "Private">("Public");
  const [scheduledTime, setScheduledTime] = useState(getDefaultScheduledTime(10));
  const [invitedMembers, setInvitedMembers] = useState<InviteCollaboratorItem[]>([]);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [isPreviewExpanded, setIsPreviewExpanded] = useState(true);
  const [previewTab, setPreviewTab] = useState<"merged" | "raw">("merged");
  const [detailedRoles, setDetailedRoles] = useState<ShadowingRoleDto[]>(
    selectedMaterial.roles || []
  );
  const [roleLines, setRoleLines] = useState<ShadowingRoleLineDto[]>([]);
  const [isLoadingRoleLines, setIsLoadingRoleLines] = useState(false);
  const [playingLineId, setPlayingLineId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    title?: string;
    scheduledTime?: string;
  }>({});

  const inviteEmails = useMemo(
    () => invitedMembers.map((m) => m.email),
    [invitedMembers]
  );

  useEffect(() => {
    if (selectedMaterial) {
      setTitle(`Luyện nói: ${selectedMaterial.name || "Hội thoại"}`);
      setScheduledTime(getDefaultScheduledTime(10));
      setFieldErrors({});
      setPreviewTab("merged");
    }
  }, [selectedMaterial.id, selectedMaterial.name]);

  // Tải đầy đủ danh sách line đã gộp (roleLines) và roles của material đang chọn
  useEffect(() => {
    if (!selectedMaterial?.id || !selectedMaterial?.videoId) return;
    let isCancelled = false;

    const stopAudio = () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setPlayingLineId(null);
    };
    stopAudio();

    const loadMaterialDetails = async () => {
      setIsLoadingRoleLines(true);
      setDetailedRoles(selectedMaterial.roles || []);
      setRoleLines([]);
      try {
        let page = 1;
        let collectedLines: ShadowingRoleLineDto[] = [];
        let fetchedRoles: ShadowingRoleDto[] = selectedMaterial.roles || [];

        while (page <= 50) {
          const res = await shadowingApi.getShadowingMaterialById(
            selectedMaterial.videoId,
            selectedMaterial.id,
            { linePageNumber: page, linePageSize: 100 }
          );
          if (isCancelled) return;
          if (page === 1 && Array.isArray(res?.roles) && res.roles.length > 0) {
            fetchedRoles = res.roles;
          }
          if (Array.isArray(res?.roleLines?.items)) {
            collectedLines = collectedLines.concat(res.roleLines.items);
          }
          if (!res?.roleLines?.hasNextPage) break;
          page++;
        }

        if (isCancelled) return;
        collectedLines.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
        setDetailedRoles(fetchedRoles);
        setRoleLines(collectedLines);
      } catch {
        if (!isCancelled) {
          setDetailedRoles(selectedMaterial.roles || []);
          setRoleLines([]);
        }
      } finally {
        if (!isCancelled) setIsLoadingRoleLines(false);
      }
    };

    loadMaterialDetails();
    return () => {
      isCancelled = true;
      stopAudio();
    };
  }, [selectedMaterial]);

  const handleToggleLineAudio = (line: ShadowingRoleLineDto) => {
    if (!line.audioUrl) return;
    if (playingLineId === line.id && audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
      setPlayingLineId(null);
      return;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    const audio = new Audio(line.audioUrl);
    audioRef.current = audio;
    setPlayingLineId(line.id);
    audio.onended = () => {
      setPlayingLineId(null);
      audioRef.current = null;
    };
    audio.onerror = () => {
      setPlayingLineId(null);
      audioRef.current = null;
      toast.error("Không thể phát tệp âm thanh mẫu của line này.");
    };
    audio.play().catch(() => {
      setPlayingLineId(null);
      audioRef.current = null;
    });
  };

  const speakerMap = useMemo(() => {
    const map = new Map<string, SpeakerDto>();
    speakers.forEach((sp) => {
      if (sp.id) map.set(sp.id.toLowerCase(), sp);
      if (sp.name) map.set(sp.name.toLowerCase(), sp);
    });
    return map;
  }, [speakers]);

  const materialSegmentRange = useMemo(() => {
    if (!segments || segments.length === 0) {
      return { startIndex: -1, endIndex: -1, items: [] as SubtitleItem[] };
    }
    const startIdx = segments.findIndex(
      (s) => s.id === selectedMaterial.startTranscriptSegmentId
    );
    const endIdx = segments.findIndex(
      (s) => s.id === selectedMaterial.endTranscriptSegmentId
    );
    if (startIdx === -1 || endIdx === -1) {
      return { startIndex: -1, endIndex: -1, items: [] as SubtitleItem[] };
    }
    const from = Math.min(startIdx, endIdx);
    const to = Math.max(startIdx, endIdx);
    return {
      startIndex: from,
      endIndex: to,
      items: segments.slice(from, to + 1),
    };
  }, [
    segments,
    selectedMaterial.startTranscriptSegmentId,
    selectedMaterial.endTranscriptSegmentId,
  ]);

  const sortedRoles = useMemo(() => {
    const sourceRoles =
      detailedRoles.length > 0 ? detailedRoles : selectedMaterial.roles || [];
    return [...sourceRoles].sort(
      (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
    );
  }, [detailedRoles, selectedMaterial.roles]);

  const roleByIdMap = useMemo(() => {
    const map = new Map<string, ShadowingRoleDto>();
    sortedRoles.forEach((role) => {
      if (role.id) map.set(role.id.toLowerCase(), role);
    });
    return map;
  }, [sortedRoles]);

  const mergedLineCountByRoleId = useMemo(() => {
    const counts = new Map<string, number>();
    roleLines.forEach((line) => {
      if (line.shadowingRoleId) {
        const key = line.shadowingRoleId.toLowerCase();
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    });
    return counts;
  }, [roleLines]);

  const lineCountBySpeakerKey = useMemo(() => {
    const counts = new Map<string, number>();
    materialSegmentRange.items.forEach((seg) => {
      const idKey = seg.speaker?.id ? String(seg.speaker.id).toLowerCase() : "";
      const nameKey = seg.speaker?.name ? seg.speaker.name.toLowerCase() : "";
      if (idKey) counts.set(idKey, (counts.get(idKey) || 0) + 1);
      if (nameKey && nameKey !== idKey) {
        counts.set(nameKey, (counts.get(nameKey) || 0) + 1);
      }
    });
    return counts;
  }, [materialSegmentRange.items]);

  const handleQuickTime = (mins: number) => {
    setScheduledTime(getDefaultScheduledTime(mins));
    setFieldErrors((prev) => ({ ...prev, scheduledTime: undefined }));
  };

  const handleConfirmCollaborators = (items: InviteCollaboratorItem[]) => {
    setInvitedMembers((prev) => {
      const existingLower = new Set(prev.map((m) => m.email.toLowerCase()));
      const next = items.filter(
        (item) => !existingLower.has(item.email.toLowerCase())
      );
      return [...prev, ...next];
    });
    setIsInviteModalOpen(false);
  };

  const handleRemoveEmail = (targetEmail: string) => {
    setInvitedMembers((prev) =>
      prev.filter(
        (item) => item.email.toLowerCase() !== targetEmail.toLowerCase()
      )
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMaterial) return;

    const nextErrors: { title?: string; scheduledTime?: string } = {};
    const cleanTitle = title.trim();

    if (!cleanTitle) {
      nextErrors.title = "Vui lòng nhập tiêu đề cho phòng luyện nói.";
    } else if (cleanTitle.length < 3) {
      nextErrors.title = "Tiêu đề phòng cần có ít nhất 3 ký tự.";
    } else if (cleanTitle.length > 100) {
      nextErrors.title = "Tiêu đề phòng không được vượt quá 100 ký tự.";
    }

    if (!scheduledTime) {
      nextErrors.scheduledTime = "Vui lòng chọn thời gian bắt đầu dự kiến.";
    } else {
      const parsedDate = new Date(scheduledTime);
      if (Number.isNaN(parsedDate.getTime())) {
        nextErrors.scheduledTime = "Thời gian bắt đầu không hợp lệ.";
      } else if (parsedDate.getTime() <= Date.now() + 30 * 1000) {
        nextErrors.scheduledTime =
          "Thời gian bắt đầu dự kiến phải lớn hơn thời điểm hiện tại.";
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      toast.error(
        nextErrors.title ||
        nextErrors.scheduledTime ||
        "Vui lòng kiểm tra lại thông tin."
      );
      return;
    }

    setFieldErrors({});
    const isoDate = new Date(scheduledTime).toISOString();
    onSubmit({
      title: cleanTitle,
      visibility,
      scheduledStartAt: isoDate,
      inviteEmails,
    });
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-start gap-3">
          <span className="w-7 h-7 rounded-full bg-[#5B8267] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
            3
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Thiết lập phòng luyện tập
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cài đặt thông tin phòng, thời gian bắt đầu và mời thành viên tham gia qua email
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={isCreating}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors self-start sm:self-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Quay lại tạo phân đoạn</span>
        </button>
      </div>

      {/* Selected Material Summary Banner */}
      <div className="p-4 rounded-xl bg-[#5B8267]/10 dark:bg-[#5B8267]/15 border border-[#5B8267]/20 flex flex-col sm:flex-row gap-4 items-start sm:items-center">
        <div className="w-full sm:w-36 aspect-video rounded-lg overflow-hidden bg-slate-900 border border-slate-200/70 dark:border-slate-700 shrink-0">
          {videoThumbnailUrl ? (
            <img
              src={videoThumbnailUrl}
              alt={videoTitle || "Video bài học"}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-500">
              <Film className="w-5 h-5" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold text-[#5B8267] dark:text-emerald-400 uppercase tracking-wider">
              Phân đoạn đã chọn
            </span>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/85 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 shrink-0">
              {(selectedMaterial.roles || []).length} nhân vật
            </span>
          </div>

          <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
            {selectedMaterial.name || "Phân đoạn hội thoại"}
          </p>

          {videoTitle && (
            <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
              Bài học: {videoTitle}
            </p>
          )}

          {/* Character chips */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {(selectedMaterial.roles || []).map((r) => {
              const { name: roleName, avatarUrl: roleAvatar, themeColor: roleColor } =
                resolveSpeakerVisual(speakerMap, r.speakerId, r.speaker);

              return (
                <span
                  key={r.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border bg-white/90 dark:bg-slate-900/80"
                  style={{
                    borderColor: `${roleColor}50`,
                    color: roleColor,
                  }}
                >
                  {roleAvatar ? (
                    <img
                      src={roleAvatar}
                      alt={roleName}
                      className="w-4 h-4 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <span
                      className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white shrink-0"
                      style={{ backgroundColor: roleColor }}
                    >
                      {roleName.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span>{roleName}</span>
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Material Detail Preview: Phân đoạn đã thêm & Nhân vật */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/50 overflow-hidden">
        <button
          type="button"
          onClick={() => setIsPreviewExpanded((prev) => !prev)}
          className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-100/70 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 flex-wrap">
            <MessageSquareText className="w-4 h-4 text-[#5B8267] shrink-0" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Xem phân đoạn đã thêm &amp; nhân vật
            </span>
            {roleLines.length > 0 && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20">
                {roleLines.length} line đã gộp
              </span>
            )}
            {materialSegmentRange.items.length > 0 && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#5B8267]/12 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/20">
                #{materialSegmentRange.startIndex + 1} (
                {materialSegmentRange.items[0]?.timestamp}) → #
                {materialSegmentRange.endIndex + 1} (
                {
                  materialSegmentRange.items[
                    materialSegmentRange.items.length - 1
                  ]?.timestamp
                }
                ) • {materialSegmentRange.items.length} câu gốc
              </span>
            )}
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              {sortedRoles.length} nhân vật
            </span>
          </div>

          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
            <span>{isPreviewExpanded ? "Thu gọn" : "Mở rộng"}</span>
            {isPreviewExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </span>
        </button>

        {isPreviewExpanded && (
          <div className="p-4 pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-4">
            {/* 1. Danh sách nhân vật của material */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Nhân vật của phân đoạn ({sortedRoles.length})
                </span>
              </div>

              {sortedRoles.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Chưa có thông tin nhân vật cho phân đoạn này.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {sortedRoles.map((role, roleIdx) => {
                    const {
                      name: roleName,
                      japaneseName: roleJaName,
                      avatarUrl: roleAvatar,
                      themeColor: roleColor,
                      description: roleDesc,
                    } = resolveSpeakerVisual(speakerMap, role.speakerId, role.speaker);
                    const mergedCount =
                      role.id
                        ? mergedLineCountByRoleId.get(role.id.toLowerCase()) ?? 0
                        : 0;
                    const rawCount =
                      (role.speakerId
                        ? lineCountBySpeakerKey.get(role.speakerId.toLowerCase())
                        : undefined) ??
                      lineCountBySpeakerKey.get(roleName.toLowerCase()) ??
                      0;

                    return (
                      <div
                        key={role.id}
                        className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
                        style={{
                          borderLeftColor: roleColor,
                          borderLeftWidth: "3px",
                        }}
                      >
                        {roleAvatar ? (
                          <img
                            src={roleAvatar}
                            alt={roleName}
                            className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                          />
                        ) : (
                          <span
                            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                            style={{ backgroundColor: roleColor }}
                          >
                            {roleName.charAt(0).toUpperCase()}
                          </span>
                        )}

                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center justify-between gap-1.5 flex-wrap">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                                {roleName}
                              </span>
                              {roleJaName && (
                                <span className="text-[11px] font-japanese text-slate-500 dark:text-slate-400 truncate">
                                  ({roleJaName})
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                              Vai #{roleIdx + 1}
                              {roleLines.length > 0
                                ? ` · ${mergedCount} line`
                                : materialSegmentRange.items.length > 0
                                  ? ` · ${rawCount} câu`
                                  : ""}
                            </span>
                          </div>

                          {roleDesc && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                              {roleDesc}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. Danh sách các line đã gộp & câu thoại gốc trong phân đoạn */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Nội dung phân đoạn đã thêm
                </span>

                <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setPreviewTab("merged")}
                    className={cn(
                      "px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer",
                      previewTab === "merged"
                        ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-[#b5dec0] shadow-2xs"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    )}
                  >
                    Các line đã gộp ({roleLines.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab("raw")}
                    className={cn(
                      "px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer",
                      previewTab === "raw"
                        ? "bg-white dark:bg-slate-900 text-[#5B8267] dark:text-[#b5dec0] shadow-2xs"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    )}
                  >
                    Câu thoại gốc ({materialSegmentRange.items.length})
                  </button>
                </div>
              </div>

              {previewTab === "merged" ? (
                isLoadingRoleLines ? (
                  <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center gap-2 text-xs text-slate-500">
                    <Loader2 className="w-4 h-4 animate-spin text-[#5B8267]" />
                    <span>Đang tải chi tiết các line đã gộp...</span>
                  </div>
                ) : roleLines.length === 0 ? (
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-400 text-center">
                    Chưa có dữ liệu line đã gộp cho phân đoạn này.
                  </div>
                ) : (
                  <div className="max-h-[240px] overflow-y-auto space-y-2 pr-1">
                    {roleLines.map((line, idx) => {
                      const matchedRole = line.shadowingRoleId
                        ? roleByIdMap.get(line.shadowingRoleId.toLowerCase())
                        : undefined;
                      const resolved = resolveSpeakerVisual(
                        speakerMap,
                        matchedRole?.speakerId,
                        matchedRole?.speaker
                      );
                      const startSec = parseSeconds(line.startTime);
                      const endSec = parseSeconds(line.endTime);
                      const durSec = Math.max(0, endSec - startSec);
                      const isPlaying = playingLineId === line.id;

                      return (
                        <div
                          key={line.id}
                          className="rounded-xl p-2.5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1.5"
                          style={{
                            borderLeftColor: resolved.themeColor,
                            borderLeftWidth: "3px",
                          }}
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[11px] font-mono font-bold text-slate-700 dark:text-slate-200">
                                Line #{line.sortOrder ?? idx + 1}
                              </span>
                              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                                {formatDuration(startSec)} →{" "}
                                {formatDuration(endSec)}
                                {durSec > 0 ? ` (${durSec.toFixed(1)}s)` : ""}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <SpeakerChip
                                name={resolved.name}
                                avatarUrl={resolved.avatarUrl}
                                themeColor={resolved.themeColor}
                              />
                              {line.audioUrl && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleLineAudio(line)}
                                  className={cn(
                                    "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold border transition-colors cursor-pointer",
                                    isPlaying
                                      ? "bg-[#5B8267] text-white border-[#5B8267]"
                                      : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/50 hover:text-[#5B8267]"
                                  )}
                                  title={
                                    isPlaying ? "Dừng phát" : "Nghe thử line này"
                                  }
                                >
                                  {isPlaying ? (
                                    <>
                                      <Square className="w-2.5 h-2.5 fill-current" />
                                      <span>Dừng</span>
                                    </>
                                  ) : (
                                    <>
                                      <Volume2 className="w-3 h-3" />
                                      <span>Nghe</span>
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                          </div>

                          <p className="text-xs font-japanese font-medium text-slate-900 dark:text-slate-100 leading-relaxed whitespace-pre-line">
                            {line.text || "—"}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )
              ) : materialSegmentRange.items.length === 0 ? (
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-400 text-center">
                  Không tìm thấy dữ liệu câu thoại trong phạm vi phân đoạn này.
                </div>
              ) : (
                <div className="max-h-[240px] overflow-y-auto space-y-2 pr-1">
                  {materialSegmentRange.items.map((sub, idx) => {
                    const segOrder = materialSegmentRange.startIndex + idx + 1;
                    const isUnassigned =
                      !sub.speaker?.name ||
                      sub.speaker.name === "Chưa gán vai" ||
                      sub.speaker.name.toLowerCase().startsWith("spk_");

                    const resolved = resolveSpeakerVisual(
                      speakerMap,
                      sub.speaker?.id,
                      sub.speaker
                    );
                    const displayName = isUnassigned
                      ? "Chưa gán vai"
                      : resolved.name;
                    const avatarUrl = isUnassigned
                      ? undefined
                      : resolved.avatarUrl;
                    const themeColor = isUnassigned
                      ? "#94a3b8"
                      : resolved.themeColor;

                    return (
                      <div
                        key={sub.id}
                        className="rounded-xl p-2.5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1"
                        style={
                          !isUnassigned
                            ? {
                              borderLeftColor: themeColor,
                              borderLeftWidth: "3px",
                            }
                            : undefined
                        }
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400">
                            #{segOrder} • {sub.timestamp}
                          </span>

                          <SpeakerChip
                            name={displayName}
                            avatarUrl={avatarUrl}
                            themeColor={themeColor}
                            isUnassigned={isUnassigned}
                          />
                        </div>

                        <p className="text-xs font-japanese font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                          {sub.japanese}
                        </p>
                        {sub.vietnamese && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                            {sub.vietnamese}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Setup Form */}
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {/* Title & Scheduled Time Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Title */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Tiêu đề phòng luyện nói <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (fieldErrors.title) {
                  setFieldErrors((prev) => ({ ...prev, title: undefined }));
                }
              }}
              placeholder="Nhập tên phòng..."
              maxLength={120}
              className={cn(
                "w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2",
                fieldErrors.title
                  ? "border-rose-400 focus:ring-rose-400/50"
                  : "border-slate-200 dark:border-slate-700 focus:ring-[#5B8267]"
              )}
            />
            {fieldErrors.title && (
              <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                {fieldErrors.title}
              </p>
            )}
          </div>

          {/* Scheduled Start Time */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Thời gian bắt đầu dự kiến
              </label>
              <div className="flex items-center gap-1">
                {[15, 30].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => handleQuickTime(mins)}
                    className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                  >
                    +{mins} phút
                  </button>
                ))}
              </div>
            </div>

            <input
              type="datetime-local"
              value={scheduledTime}
              onChange={(e) => {
                setScheduledTime(e.target.value);
                if (fieldErrors.scheduledTime) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    scheduledTime: undefined,
                  }));
                }
              }}
              className={cn(
                "w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2",
                fieldErrors.scheduledTime
                  ? "border-rose-400 focus:ring-rose-400/50"
                  : "border-slate-200 dark:border-slate-700 focus:ring-[#5B8267]"
              )}
            />
            {fieldErrors.scheduledTime && (
              <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                {fieldErrors.scheduledTime}
              </p>
            )}
          </div>
        </div>

        {/* Visibility: Public vs Private */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Chế độ hiển thị
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setVisibility("Public")}
              className={cn(
                "p-3.5 rounded-xl border text-left transition-all flex items-start gap-3",
                visibility === "Public"
                  ? "border-[#5B8267] bg-[#5B8267]/5 dark:bg-[#5B8267]/10 ring-1 ring-[#5B8267]/30"
                  : "border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-slate-50 dark:hover:bg-slate-800/70"
              )}
            >
              <Globe
                className={cn(
                  "w-4 h-4 mt-0.5 shrink-0",
                  visibility === "Public" ? "text-[#5B8267]" : "text-slate-400"
                )}
              />
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Công khai
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  Mọi học viên ở sảnh chờ đều có thể thấy và tham gia.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setVisibility("Private")}
              className={cn(
                "p-3.5 rounded-xl border text-left transition-all flex items-start gap-3",
                visibility === "Private"
                  ? "border-[#5B8267] bg-[#5B8267]/5 dark:bg-[#5B8267]/10 ring-1 ring-[#5B8267]/30"
                  : "border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-slate-50 dark:hover:bg-slate-800/70"
              )}
            >
              <Lock
                className={cn(
                  "w-4 h-4 mt-0.5 shrink-0",
                  visibility === "Private" ? "text-[#5B8267]" : "text-slate-400"
                )}
              />
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Riêng tư
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  Chỉ những người nhận được lời mời mới có thể vào phòng.
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* GitHub-style Collaborator / Member Invite Card */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50/40 dark:bg-slate-950/30">
          {/* Card Header Bar (GitHub Collaborators style) */}
          <div className="px-4 py-3 bg-slate-100/70 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#5B8267]" />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                Mời thành viên qua email
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                {invitedMembers.length}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsInviteModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#5B8267] hover:bg-[#476952] text-white transition-colors shadow-2xs cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Thêm thành viên</span>
            </button>
          </div>

          <div className="p-4 space-y-3">
            {/* GitHub-style Member List Rows */}
            {invitedMembers.length > 0 ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                {invitedMembers.map((member, index) => {
                  const tone = AVATAR_TONES[index % AVATAR_TONES.length];

                  return (
                    <div
                      key={member.email}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CollaboratorAvatar
                          avatarUrl={member.avatarUrl}
                          fullName={member.fullName}
                          email={member.email}
                          sizeClass="w-8 h-8 text-xs"
                          fallbackClass={tone}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                              {member.fullName || member.email}
                            </p>
                            {member.jlptLevel && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#5B8267]/12 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/25 dark:border-[#7da78c]/50">
                                {member.jlptLevel}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 truncate">
                            {member.fullName
                              ? `${member.email} • Sẽ nhận lời mời khi tạo phòng`
                              : "Sẽ nhận lời mời tham gia phòng ngay khi tạo"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                          Lời mời
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveEmail(member.email)}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                          title={`Gỡ ${member.fullName || member.email}`}
                          aria-label={`Gỡ ${member.fullName || member.email}`}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 px-4 py-5 text-center space-y-2">
                <Users className="w-5 h-5 mx-auto text-slate-400" />
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Chưa có thành viên nào trong danh sách mời
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {visibility === "Private"
                      ? "Phòng riêng tư: thêm người học được phép tham gia."
                      : "Nhấn Thêm thành viên để tìm tên người dùng và gửi lời mời."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsInviteModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-[#5B8267]/50 hover:text-[#5B8267] transition-colors cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Mời thành viên</span>
                </button>
              </div>
            )}

            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Lời mời có hiệu lực đến 1 giờ sau giờ bắt đầu dự kiến.
            </p>
          </div>
        </div>

        <InviteCollaboratorModal
          isOpen={isInviteModalOpen}
          onClose={() => setIsInviteModalOpen(false)}
          roomTitle={title.trim() || selectedMaterial.name}
          confirmLabel="Thêm vào danh sách mời"
          existingEmails={inviteEmails}
          onConfirm={handleConfirmCollaborators}
        />

        {submitError && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Sau khi tạo, bạn là Chủ phòng và được đưa thẳng vào phòng để phân vai.
          </p>

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isCreating}
              className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-all"
            >
              Huỷ chọn
            </button>

            <button
              type="submit"
              disabled={isCreating}
              className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#5B8267] hover:bg-[#476952] disabled:opacity-50 disabled:cursor-not-allowed transition-all inline-flex items-center justify-center gap-2 shadow-sm"
            >
              {isCreating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang tạo phòng...</span>
                </>
              ) : (
                <>
                  <span>
                    {inviteEmails.length > 0
                      ? `Tạo phòng & mời ${inviteEmails.length} người`
                      : "Tạo phòng và vào ngay"}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
