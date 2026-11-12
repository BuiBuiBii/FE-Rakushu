"use client";

import React, { useState } from "react";
import { Users, Plus, User, ChevronDown, Check, Loader2, CheckCircle2, Archive } from "lucide-react";
import { CharacterSpeaker } from "./types";

interface CharacterRosterFilterProps {
  characters: CharacterSpeaker[];
  charactersWithCounts: (CharacterSpeaker & { linesCount: number })[];
  selectedSpeakerFilter: string;
  totalCuesCount: number;
  onSelectSpeakerFilter: (filterId: string) => void;
  onOpenCharManagementModal?: () => void;
  videoStatus?: string;
  isTranscriptReviewed?: boolean;
  onMarkTranscriptReviewed?: () => void;
  isMarkingReviewed?: boolean;
  onPublishApprove?: () => void;
  onToggleArchiveVideo?: () => void;
  isArchiving?: boolean;
  isLearnerVideo?: boolean;
}

export function CharacterRosterFilter({
  characters,
  charactersWithCounts,
  selectedSpeakerFilter,
  totalCuesCount,
  onSelectSpeakerFilter,
  onOpenCharManagementModal,
  videoStatus,
  isTranscriptReviewed,
  onMarkTranscriptReviewed,
  isMarkingReviewed,
  onPublishApprove,
  onToggleArchiveVideo,
  isArchiving,
  isLearnerVideo,
}: CharacterRosterFilterProps) {
  const [isCharFilterDropdownOpen, setIsCharFilterDropdownOpen] = useState(false);

  const activeFilteredCharacter =
    selectedSpeakerFilter === "all" || selectedSpeakerFilter === "unassigned"
      ? null
      : charactersWithCounts.find((c) => c.id === selectedSpeakerFilter) || null;

  return (
    <div className="p-3 sm:p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm shrink-0">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        {/* Filter Controls embedded directly on the character card */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          {/* Tab Tất cả */}
        <button
          type="button"
          onClick={() => {
            onSelectSpeakerFilter("all");
            setIsCharFilterDropdownOpen(false);
          }}
          className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 border ${selectedSpeakerFilter === "all"
            ? "bg-[#5B8267] text-white border-[#5B8267] shadow-xs font-bold"
            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-700/80"
            }`}
          title="Hiển thị toàn bộ câu thoại"
        >
          <span>Tất cả</span>
          <span
            className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${selectedSpeakerFilter === "all"
              ? "bg-white/20 text-white font-bold"
              : "bg-slate-200 dark:bg-slate-700 text-slate-500"
              }`}
          >
            {totalCuesCount}
          </span>
        </button>

        {/* Character Dropdown Selector */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsCharFilterDropdownOpen((prev) => !prev)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 border ${activeFilteredCharacter
              ? "text-white shadow-xs font-bold border-transparent"
              : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-700/80"
              }`}
            style={{
              backgroundColor: activeFilteredCharacter ? activeFilteredCharacter.badgeColor : undefined,
            }}
            title="Nhấp để chọn nhân vật lọc câu thoại"
          >
            {activeFilteredCharacter ? (
              <>
                {activeFilteredCharacter.avatarUrl ? (
                  <img
                    src={activeFilteredCharacter.avatarUrl}
                    alt={activeFilteredCharacter.name}
                    className="w-4 h-4 rounded-full object-cover shrink-0 border border-white/40 shadow-2xs"
                  />
                ) : activeFilteredCharacter.name === "Chưa gán vai" ? (
                  <span className="w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-400 dark:text-slate-500 shrink-0">
                    <User className="w-2.5 h-2.5" />
                  </span>
                ) : (
                  <span
                    className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white shrink-0 shadow-2xs"
                    style={{ backgroundColor: "rgba(255,255,255,0.3)" }}
                  >
                    {activeFilteredCharacter.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="truncate max-w-[120px]">{activeFilteredCharacter.name}</span>
                {activeFilteredCharacter.japaneseName && (
                  <span className="font-japanese text-[10px] hidden sm:inline truncate max-w-[80px] text-white/85">
                    ({activeFilteredCharacter.japaneseName})
                  </span>
                )}
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-white/25 text-white font-bold">
                  {activeFilteredCharacter.linesCount}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-white/80 shrink-0" />
              </>
            ) : (
              <>
                <User className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                <span>Lọc theo nhân vật</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                  {characters.length}
                </span>
                <ChevronDown className="w-3.5 h-3.5 opacity-60 shrink-0" />
              </>
            )}
          </button>

          {/* Nút mở Modal Quản lý & Phân vai nhân vật (Transcript Speakers) */}
          {onOpenCharManagementModal && (
            <button
              type="button"
              onClick={onOpenCharManagementModal}
              className="ml-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#5B8267]/10 hover:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30 transition-colors shadow-2xs cursor-pointer inline-flex items-center gap-1.5"
              title="Quản lý giọng nói AWS &amp; gán nhân vật luyện nói"
            >
              <Users className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Phân vai</span>
            </button>
          )}

          {isCharFilterDropdownOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setIsCharFilterDropdownOpen(false)}
              />
              <div className="absolute left-0 top-full mt-1.5 z-40 w-72 sm:w-80 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden py-1.5 text-xs animate-in fade-in zoom-in-95">
                <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                  <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#5B8267]" />
                    Danh sách nhân vật ({characters.length})
                  </span>
                  {activeFilteredCharacter && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSpeakerFilter("all");
                        setIsCharFilterDropdownOpen(false);
                      }}
                      className="text-[11px] text-[#5B8267] font-semibold hover:underline cursor-pointer"
                    >
                      Bỏ lọc
                    </button>
                  )}
                </div>

                <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
                  {charactersWithCounts.length === 0 ? (
                    <div className="p-4 text-center text-slate-400 text-xs">
                      Chưa có nhân vật nào trong video.
                    </div>
                  ) : (
                    charactersWithCounts.map((char) => {
                      const isSelected = selectedSpeakerFilter === char.id;
                      return (
                        <button
                          key={char.id}
                          type="button"
                          onClick={() => {
                            onSelectSpeakerFilter(char.id);
                            setIsCharFilterDropdownOpen(false);
                          }}
                          className={`w-full px-3.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer ${isSelected ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/15 font-semibold" : ""
                            }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {char.avatarUrl ? (
                              <img
                                src={char.avatarUrl}
                                alt={char.name}
                                className="w-5 h-5 rounded-full object-cover shrink-0 border border-white/20 shadow-2xs"
                              />
                            ) : char.name === "Chưa gán vai" ? (
                              <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-400 dark:text-slate-500 shrink-0">
                                <User className="w-3 h-3" />
                              </span>
                            ) : (
                              <span
                                className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0 shadow-2xs"
                                style={{ backgroundColor: char.badgeColor }}
                              >
                                {char.name.charAt(0).toUpperCase()}
                              </span>
                            )}
                            <div className="min-w-0 flex flex-col">
                              <span className="text-slate-800 dark:text-slate-200 truncate font-medium">
                                {char.name}
                              </span>
                              {char.japaneseName && (
                                <span className="font-japanese text-[10px] text-slate-400 truncate">
                                  {char.japaneseName}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/60 dark:border-slate-700">
                              {char.linesCount} câu
                            </span>
                            {isSelected && (
                              <Check className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
                            )}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Action Buttons: Kiểm duyệt nội dung hội thoại, Duyệt xuất bản, Xóa mềm */}
      <div className="flex items-center gap-2">
        {/* 1. Nút Kiểm duyệt nội dung hội thoại (Khi đang xử lý - Processing) */}
        {onMarkTranscriptReviewed &&
          videoStatus !== "draft" &&
          videoStatus !== "pending" &&
          videoStatus !== "reviewing" &&
          videoStatus !== "approved" &&
          videoStatus !== "archived" &&
          videoStatus !== "rejected" && (
            <button
              type="button"
              onClick={isTranscriptReviewed ? undefined : onMarkTranscriptReviewed}
              disabled={isMarkingReviewed || isTranscriptReviewed}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                isTranscriptReviewed
                  ? "bg-teal-500/15 border-teal-500/40 text-teal-700 dark:text-teal-300 cursor-not-allowed opacity-90 select-none shadow-none pointer-events-none"
                  : "bg-teal-600 hover:bg-teal-700 text-white border-transparent shadow-xs active:scale-[0.98] cursor-pointer"
              }`}
              title={
                isTranscriptReviewed
                  ? "Đã xác nhận kiểm duyệt toàn bộ thông tin phụ đề và học liệu"
                  : "Xác nhận kiểm duyệt toàn bộ nội dung hội thoại"
              }
            >
              {isMarkingReviewed && (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              )}
              <span>{isTranscriptReviewed ? "Đã kiểm duyệt nội dung hội thoại" : "Kiểm duyệt nội dung hội thoại"}</span>
            </button>
          )}

        {/* 2. Nút Duyệt xuất bản (Khi video ở trạng thái Reviewing) */}
        {onPublishApprove && videoStatus === "reviewing" && (
          <button
            type="button"
            onClick={onPublishApprove}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] shadow-xs transition-colors cursor-pointer"
            title="Phê duyệt xuất bản video sang trạng thái Sẵn sàng"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Duyệt xuất bản</span>
          </button>
        )}

        {/* 3. Nút Xóa mềm (Chỉ hiển thị với video Tuyển chọn - Curated khi đã duyệt, KHÔNG hiển thị cho video của Learner) */}
        {onToggleArchiveVideo && videoStatus === "approved" && !isLearnerVideo && (
          <button
            type="button"
            onClick={onToggleArchiveVideo}
            disabled={isArchiving}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-rose-400/40 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition-all cursor-pointer"
            title="Xóa mềm (Chuyển video sang trạng thái Archived = 7)"
          >
            <Archive className="w-3.5 h-3.5" />
            <span>Xóa mềm (Lưu trữ)</span>
          </button>
        )}
      </div>
    </div>
  </div>
);
}
