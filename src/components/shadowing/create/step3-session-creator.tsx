"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Lock,
  Globe,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Film,
  AlertCircle,
  UserPlus,
  X,
  Users,
} from "lucide-react";
import { ShadowingMaterialDto } from "@/types/shadowing";
import { SpeakerDto } from "@/types/speaker";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import {
  InviteCollaboratorModal,
  InviteCollaboratorItem,
  CollaboratorAvatar,
} from "@/components/shadowing/invite-collaborator-modal";

interface Step3SessionCreatorProps {
  selectedMaterial: ShadowingMaterialDto;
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

export function Step3SessionCreator({
  selectedMaterial,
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
    }
  }, [selectedMaterial.id, selectedMaterial.name]);

  const speakerMap = useMemo(() => {
    const map = new Map<string, SpeakerDto>();
    speakers.forEach((sp) => {
      if (sp.id) map.set(sp.id.toLowerCase(), sp);
      if (sp.name) map.set(sp.name.toLowerCase(), sp);
    });
    return map;
  }, [speakers]);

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
          <span>Quay lại tạo trích đoạn</span>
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
              Trích đoạn đã chọn
            </span>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/85 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 shrink-0">
              {(selectedMaterial.roles || []).length} nhân vật
            </span>
          </div>

          <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
            {selectedMaterial.name || "Trích đoạn hội thoại"}
          </p>

          {videoTitle && (
            <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
              Bài học: {videoTitle}
            </p>
          )}

          {/* Character chips */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {(selectedMaterial.roles || []).map((r) => {
              const matchedSp =
                (r.speakerId
                  ? speakerMap.get(r.speakerId.toLowerCase())
                  : undefined) ||
                (r.speaker?.name
                  ? speakerMap.get(r.speaker.name.toLowerCase())
                  : undefined);
              const roleName =
                r.speaker?.name || matchedSp?.name || "Nhân vật";
              const roleAvatar =
                r.speaker?.avatarUrl || matchedSp?.avatarUrl;
              const roleColor =
                r.speaker?.themeColor || matchedSp?.themeColor || "#5B8267";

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
                {[5, 15, 30].map((mins) => (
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
                  <Sparkles className="w-4 h-4" />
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
