"use client";

import React, { useState } from "react";
import { Users, Plus, User, ChevronDown, Check, Loader2, CheckCircle2 } from "lucide-react";
import { CharacterSpeaker, LOW_CONFIDENCE_THRESHOLD } from "./types";

interface CharacterRosterFilterProps {
  characters: CharacterSpeaker[];
  charactersWithCounts: (CharacterSpeaker & { linesCount: number })[];
  selectedSpeakerFilter: string;
  totalCuesCount: number;
  onSelectSpeakerFilter: (filterId: string) => void;
  filterOnlyLowConfidence?: boolean;
  lowConfidenceCuesCount?: number;
  lowConfidenceThreshold?: number;
  onToggleLowConfidenceFilter?: () => void;
  onOpenCharManagementModal?: () => void;
  videoStatus?: string;
  isTranscriptReviewed?: boolean;
  onMarkTranscriptReviewed?: () => void;
  isMarkingReviewed?: boolean;
  isGeneratingTranscript?: boolean;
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
  filterOnlyLowConfidence = false,
  lowConfidenceCuesCount = 0,
  lowConfidenceThreshold = LOW_CONFIDENCE_THRESHOLD,
  onToggleLowConfidenceFilter,
  onOpenCharManagementModal,
  videoStatus,
  isTranscriptReviewed,
  onMarkTranscriptReviewed,
  isMarkingReviewed,
  isGeneratingTranscript,
  onPublishApprove,
  onToggleArchiveVideo,
  isArchiving,
  isLearnerVideo,
}: CharacterRosterFilterProps) {
  const [isTranscriptFilterDropdownOpen, setIsTranscriptFilterDropdownOpen] = useState(false);
  const [isCharFilterDropdownOpen, setIsCharFilterDropdownOpen] = useState(false);

  const isCreatingTranscript =
    Boolean(isGeneratingTranscript) ||
    (videoStatus === "processing" && totalCuesCount === 0);
  const isDraftOrPendingWithoutTranscript =
    videoStatus === "draft" ||
    (videoStatus === "pending" && totalCuesCount === 0);
  const isAssignSpeakerDisabled =
    isCreatingTranscript || isDraftOrPendingWithoutTranscript;

  const thresholdPercent = Math.round(lowConfidenceThreshold * 100);
  const isAllFilterActive = selectedSpeakerFilter === "all" && !filterOnlyLowConfidence;
  const activeFilteredCharacter =
    selectedSpeakerFilter === "all" || selectedSpeakerFilter === "unassigned"
      ? null
      : charactersWithCounts.find((c) => c.id === selectedSpeakerFilter) || null;

  return (
    <div className="p-2.5 sm:p-3 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm shrink-0">
      <div className="flex items-center justify-between gap-1.5 flex-wrap xl:flex-nowrap">
        {/* Filter Controls embedded directly on the character card */}
        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
          {/* Dropdown gộp: Tất cả & Dưới ngưỡng confidence */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsTranscriptFilterDropdownOpen((prev) => !prev);
                setIsCharFilterDropdownOpen(false);
              }}
              className={`px-2 py-1.5 rounded-xl text-[11px] font-medium transition-all cursor-pointer flex items-center gap-1 border whitespace-nowrap shrink-0 ${
                filterOnlyLowConfidence
                  ? "bg-red-500 text-white border-red-500 shadow-xs font-bold"
                  : isAllFilterActive
                    ? "bg-[#5B8267] text-white border-[#5B8267] shadow-xs font-bold"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-700/80"
              }`}
              title={
                filterOnlyLowConfidence
                  ? `Đang lọc các câu có từ độ tin cậy dưới ${thresholdPercent}%`
                  : `Hiển thị toàn bộ hoặc lọc câu có độ tin cậy dưới ${thresholdPercent}%`
              }
            >
              <span>{filterOnlyLowConfidence ? `Dưới ${thresholdPercent}%` : "Tất cả"}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                  filterOnlyLowConfidence || isAllFilterActive
                    ? "bg-white/20 text-white font-bold"
                    : "bg-slate-200 dark:bg-slate-700 text-slate-500"
                }`}
              >
                {filterOnlyLowConfidence ? lowConfidenceCuesCount : totalCuesCount}
              </span>
              <ChevronDown
                className={`w-3 h-3 shrink-0 ${
                  filterOnlyLowConfidence || isAllFilterActive ? "text-white/85" : "opacity-60"
                }`}
              />
            </button>

            {isTranscriptFilterDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setIsTranscriptFilterDropdownOpen(false)}
                />
                <div className="absolute left-0 top-full mt-1.5 z-40 w-52 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden py-1.5 text-xs animate-in fade-in zoom-in-95">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSpeakerFilter("all");
                      setIsTranscriptFilterDropdownOpen(false);
                    }}
                    className={`w-full px-3.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer ${
                      !filterOnlyLowConfidence
                        ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/15 font-semibold"
                        : ""
                    }`}
                  >
                    <span className="text-slate-800 dark:text-slate-200">Tất cả</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/60 dark:border-slate-700">
                        {totalCuesCount} câu
                      </span>
                      {!filterOnlyLowConfidence && (
                        <Check className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
                      )}
                    </div>
                  </button>

                  {onToggleLowConfidenceFilter && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!filterOnlyLowConfidence) {
                          onToggleLowConfidenceFilter();
                        }
                        setIsTranscriptFilterDropdownOpen(false);
                      }}
                      className={`w-full px-3.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer ${
                        filterOnlyLowConfidence
                          ? "bg-red-500/10 dark:bg-red-500/15 font-semibold"
                          : ""
                      }`}
                    >
                      <span
                        className={
                          filterOnlyLowConfidence
                            ? "text-red-600 dark:text-red-300"
                            : "text-slate-800 dark:text-slate-200"
                        }
                      >
                        Dưới {thresholdPercent}%
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono border ${
                            lowConfidenceCuesCount > 0
                              ? "bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-300 border-red-200 dark:border-red-900/70"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200/60 dark:border-slate-700"
                          }`}
                        >
                          {lowConfidenceCuesCount} câu
                        </span>
                        {filterOnlyLowConfidence && (
                          <Check className="w-3.5 h-3.5 text-red-500 shrink-0" />
                        )}
                      </div>
                    </button>
                  )}
                </div>
              </>
            )}
          </div>

        {/* Character Dropdown Selector */}
        <div className="relative min-w-0">
          <button
            type="button"
            onClick={() => {
              setIsCharFilterDropdownOpen((prev) => !prev);
              setIsTranscriptFilterDropdownOpen(false);
            }}
            className={`px-2 py-1.5 rounded-xl text-[11px] font-medium transition-all cursor-pointer flex items-center gap-1 border whitespace-nowrap max-w-full ${activeFilteredCharacter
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
                <span className="truncate max-w-[75px]">{activeFilteredCharacter.name}</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-white/25 text-white font-bold">
                  {activeFilteredCharacter.linesCount}
                </span>
                <ChevronDown className="w-3 h-3 text-white/80 shrink-0" />
              </>
            ) : (
              <>
                <User className="w-3 h-3 text-slate-500 dark:text-slate-400 shrink-0" />
                <span className="truncate">Lọc theo nhân vật</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 shrink-0">
                  {characters.length}
                </span>
                <ChevronDown className="w-3 h-3 opacity-60 shrink-0" />
              </>
            )}
          </button>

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
                      Chưa có nhân vật nào được phân vai trong transcript.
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

      {/* Action Buttons: Kiểm duyệt nội dung hội thoại, Duyệt xuất bản, Phân vai */}
      <div className="flex items-center gap-1.5 shrink-0 ml-auto">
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
              onClick={
                isTranscriptReviewed || isCreatingTranscript
                  ? undefined
                  : onMarkTranscriptReviewed
              }
              disabled={isMarkingReviewed || isTranscriptReviewed || isCreatingTranscript}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap transition-all ${
                isTranscriptReviewed
                  ? "bg-[#5B8267]/15 dark:bg-[#5B8267]/25 border-[#5B8267]/40 dark:border-[#7da78c]/50 text-[#3d654a] dark:text-[#b5dec0] cursor-not-allowed opacity-90 select-none shadow-none pointer-events-none"
                  : isCreatingTranscript
                  ? "bg-[#5B8267]/40 text-white/70 border-transparent cursor-not-allowed opacity-50 shadow-none"
                  : "bg-[#5B8267] hover:bg-[#4a6b54] dark:hover:bg-[#6b9678] text-white border-transparent shadow-xs active:scale-[0.98] cursor-pointer"
              }`}
              title={
                isCreatingTranscript
                  ? "Đang tạo văn bản phân đoạn, vui lòng đợi hoàn tất trước khi kiểm duyệt"
                  : isTranscriptReviewed
                  ? "Đã xác nhận kiểm duyệt toàn bộ thông tin phụ đề và học liệu"
                  : "Xác nhận kiểm duyệt toàn bộ nội dung hội thoại"
              }
            >
              {isMarkingReviewed && (
                <Loader2 className="w-3 h-3 animate-spin" />
              )}
              <span>{isTranscriptReviewed ? "Đã kiểm duyệt nội dung hội thoại" : "Kiểm duyệt nội dung hội thoại"}</span>
            </button>
          )}

        {/* 2. Nút Duyệt xuất bản (Khi video ở trạng thái Reviewing) */}
        {onPublishApprove && videoStatus === "reviewing" && (
          <button
            type="button"
            onClick={onPublishApprove}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] shadow-xs whitespace-nowrap transition-colors cursor-pointer"
            title="Phê duyệt xuất bản video sang trạng thái Sẵn sàng"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Duyệt xuất bản</span>
          </button>
        )}

        {/* 3. Nút Phân vai nhân vật */}
        {onOpenCharManagementModal && (
          <button
            type="button"
            onClick={isAssignSpeakerDisabled ? undefined : onOpenCharManagementModal}
            disabled={isAssignSpeakerDisabled}
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap transition-colors shadow-2xs ${
              isAssignSpeakerDisabled
                ? "bg-slate-100 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700/60 opacity-50 cursor-not-allowed shadow-none"
                : "bg-[#5B8267]/10 hover:bg-[#5B8267]/20 text-[#5B8267] dark:text-[#7ba989] border-[#5B8267]/30 cursor-pointer"
            }`}
            title={
              isCreatingTranscript
                ? "Đang tạo văn bản phân đoạn, vui lòng đợi hoàn tất trước khi phân vai"
                : isDraftOrPendingWithoutTranscript
                  ? "Vui lòng tạo văn bản phân đoạn trước khi phân vai nhân vật"
                  : "Quản lý giọng nói & gán nhân vật luyện nói"
            }
          >
            <Users className="w-3 h-3" />
            <span>Phân vai</span>
          </button>
        )}
      </div>
    </div>
  </div>
);
}
