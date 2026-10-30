"use client";

import React, { useState } from "react";
import { Users, Plus, User, ChevronDown, Check } from "lucide-react";
import { CharacterSpeaker } from "./types";

interface CharacterRosterFilterProps {
  characters: CharacterSpeaker[];
  charactersWithCounts: (CharacterSpeaker & { linesCount: number })[];
  selectedSpeakerFilter: string;
  totalCuesCount: number;
  onSelectSpeakerFilter: (filterId: string) => void;
  onOpenCharManagementModal: () => void;
}

export function CharacterRosterFilter({
  characters,
  charactersWithCounts,
  selectedSpeakerFilter,
  totalCuesCount,
  onSelectSpeakerFilter,
  onOpenCharManagementModal,
}: CharacterRosterFilterProps) {
  const [isCharFilterDropdownOpen, setIsCharFilterDropdownOpen] = useState(false);

  const activeFilteredCharacter =
    selectedSpeakerFilter === "all" || selectedSpeakerFilter === "unassigned"
      ? null
      : charactersWithCounts.find((c) => c.id === selectedSpeakerFilter) || null;

  return (
    <div className="p-3 sm:p-3.5 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm space-y-2.5 shrink-0">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center">
            <Users className="w-3.5 h-3.5" />
          </div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <span>Nhân vật Luyện nói (Imitation)</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-mono font-bold text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700">
              {characters.length}
            </span>
          </h3>
        </div>

        <button
          type="button"
          onClick={onOpenCharManagementModal}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#5B8267] dark:text-[#7ba989] bg-[#5B8267]/10 hover:bg-[#5B8267]/20 border border-[#5B8267]/25 transition-all cursor-pointer min-h-[32px] hover:shadow-xs"
          title="Mở bảng quản lý thêm mới và chỉnh sửa nhân vật"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Thêm &amp; Sửa nhân vật</span>
        </button>
      </div>

      {/* Filter Controls embedded directly on the character card */}
      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap pt-0.5">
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
                      Chưa có nhân vật nào. Bấm nút quản lý bên dưới để tạo mới.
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

                <div className="p-1.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                  <button
                    type="button"
                    onClick={() => {
                      setIsCharFilterDropdownOpen(false);
                      onOpenCharManagementModal();
                    }}
                    className="w-full text-center py-1.5 rounded-lg text-xs font-semibold text-[#5B8267] hover:bg-[#5B8267]/10 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Mở bảng Quản lý Nhân vật</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
