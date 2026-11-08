"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Users, X, Edit3, Check, Trash2, UserPlus, Plus } from "lucide-react";
import { CharacterSpeaker, PALETTE_COLORS } from "./types";

interface CharacterManagementModalProps {
  isOpen: boolean;
  characters: CharacterSpeaker[];
  editingCharId: string | null;
  editCharName: string;
  editCharJaName: string;
  editCharColor: string;
  editCharAvatarUrl?: string;
  addCharName: string;
  addCharJaName: string;
  addCharColor: string;
  addCharAvatarUrl?: string;
  onClose: () => void;
  onSelectCharToEdit: (char: CharacterSpeaker) => void;
  onChangeEditName: (name: string) => void;
  onChangeEditJaName: (jaName: string) => void;
  onChangeEditColor: (color: string) => void;
  onChangeEditAvatarUrl?: (url: string) => void;
  onSaveEditCharacter: () => void;
  onDeleteCharacter: (charId: string) => void;
  onChangeAddName: (name: string) => void;
  onChangeAddJaName: (jaName: string) => void;
  onChangeAddColor: (color: string) => void;
  onChangeAddAvatarUrl?: (url: string) => void;
  onAddNewCharacter: () => void;
}

export function CharacterManagementModal({
  isOpen,
  characters,
  editingCharId,
  editCharName,
  editCharJaName,
  editCharColor,
  editCharAvatarUrl = "",
  addCharName,
  addCharJaName,
  addCharColor,
  addCharAvatarUrl = "",
  onClose,
  onSelectCharToEdit,
  onChangeEditName,
  onChangeEditJaName,
  onChangeEditColor,
  onChangeEditAvatarUrl,
  onSaveEditCharacter,
  onDeleteCharacter,
  onChangeAddName,
  onChangeAddJaName,
  onChangeAddColor,
  onChangeAddAvatarUrl,
  onAddNewCharacter,
}: CharacterManagementModalProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isOpen || !isMounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in" onClick={onClose}>
      <div 
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Quản lý &amp; Thiết lập Nhân vật Luyện nói
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Kịch bản phân vai đối thoại phục vụ người học luyện phát âm và phản xạ hội thoại
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
            title="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal 2-Column Body */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          {/* ── CỘT TRÁI: CHỈNH SỬA NHÂN VẬT HIỆN CÓ ── */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0e161e]/50 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <Edit3 className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    Chỉnh sửa nhân vật hiện có
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    {characters.length} nhân vật trong kịch bản
                  </p>
                </div>
              </div>
            </div>

            {characters.length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-xs italic">
                Chưa có nhân vật nào trong video. Hãy tạo nhân vật đầu tiên ở cột bên phải.
              </div>
            ) : (
              <>
                {/* Character Selector Chips */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Chọn nhân vật cần sửa:
                  </label>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {characters.map((ch) => {
                      const isCurrent = editingCharId === ch.id;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => onSelectCharToEdit(ch)}
                          className={`px-2.5 py-1 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 border ${
                            isCurrent
                              ? "border-blue-500 bg-blue-500/15 text-blue-700 dark:text-blue-300 font-bold shadow-xs"
                              : "border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-700 dark:text-slate-300 hover:border-slate-300"
                          }`}
                        >
                          {ch.avatarUrl ? (
                            <img
                              src={ch.avatarUrl}
                              alt={ch.name}
                              className="w-4 h-4 rounded-full object-cover shrink-0 border border-white/20"
                            />
                          ) : (
                            <span
                              className="w-4 h-4 rounded-full flex items-center justify-center text-[8.5px] font-bold text-white shrink-0"
                              style={{ backgroundColor: ch.badgeColor }}
                            >
                              {ch.name.charAt(0).toUpperCase()}
                            </span>
                          )}
                          <span className="truncate max-w-[100px]">{ch.name}</span>
                          {isCurrent && <Check className="w-3 h-3 text-blue-600 dark:text-blue-400 ml-0.5" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Edit Form */}
                <div className="space-y-3 pt-2 text-xs">
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                      Tên nhân vật (Latin / Romaji) *
                    </label>
                    <input
                      type="text"
                      value={editCharName}
                      onChange={(e) => onChangeEditName(e.target.value)}
                      placeholder="Ví dụ: Uzumaki Naruto"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                      Tên tiếng Nhật (Kanji / Kana)
                    </label>
                    <input
                      type="text"
                      value={editCharJaName}
                      onChange={(e) => onChangeEditJaName(e.target.value)}
                      placeholder="Ví dụ: うずまきナルト"
                      className="w-full px-3 py-2 font-japanese rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                      Màu sắc nhận diện (Theme Palette)
                    </label>
                    <div className="flex items-center gap-2 pt-1 flex-wrap">
                      {PALETTE_COLORS.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => onChangeEditColor(c.hex)}
                          className={`w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                            editCharColor === c.hex
                              ? "ring-2 ring-offset-2 ring-blue-500 scale-110"
                              : "opacity-80 hover:opacity-100"
                          }`}
                          style={{ backgroundColor: c.hex }}
                          title={c.label}
                        >
                          {editCharColor === c.hex && <Check className="w-3.5 h-3.5 text-white" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                      Ảnh đại diện (Avatar URL)
                    </label>
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 flex items-center justify-center shadow-xs">
                        {editCharAvatarUrl ? (
                          <img src={editCharAvatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                        ) : (
                          <span
                            className="text-xs font-bold text-white w-full h-full flex items-center justify-center"
                            style={{ backgroundColor: editCharColor }}
                          >
                            {editCharName ? editCharName.charAt(0).toUpperCase() : "?"}
                          </span>
                        )}
                      </div>
                      <input
                        type="url"
                        value={editCharAvatarUrl}
                        onChange={(e) => onChangeEditAvatarUrl?.(e.target.value)}
                        placeholder="https://... (URL ảnh đại diện)"
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  {/* Edit Actions */}
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-200/80 dark:border-slate-800">
                    {editingCharId && (
                      <button
                        type="button"
                        onClick={() => onDeleteCharacter(editingCharId)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 border border-rose-500/25 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa nhân vật</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={onSaveEditCharacter}
                      disabled={!editCharName.trim() || !editingCharId}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#2E90D9] text-white hover:bg-[#1d7bc0] disabled:opacity-50 transition-colors shadow-xs cursor-pointer ml-auto"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Lưu thay đổi</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* ── CỘT PHẢI: THÊM NHÂN VẬT MỚI ── */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0e161e]/50 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center">
                  <UserPlus className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    Thêm nhân vật mới
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Tạo nhân vật mới để gán vào các câu thoại
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-1 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                  Tên nhân vật (Latin / Romaji) *
                </label>
                <input
                  type="text"
                  value={addCharName}
                  onChange={(e) => onChangeAddName(e.target.value)}
                  placeholder="Ví dụ: Haruno Sakura"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                  Tên tiếng Nhật (Kanji / Kana)
                </label>
                <input
                  type="text"
                  value={addCharJaName}
                  onChange={(e) => onChangeAddJaName(e.target.value)}
                  placeholder="Ví dụ: 春野サクラ"
                  className="w-full px-3 py-2 font-japanese rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                />
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                  Màu sắc nhận diện (Theme Palette)
                </label>
                <div className="flex items-center gap-2 pt-1 flex-wrap">
                  {PALETTE_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => onChangeAddColor(c.hex)}
                      className={`w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                        addCharColor === c.hex
                          ? "ring-2 ring-offset-2 ring-[#5B8267] scale-110"
                          : "opacity-80 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={c.label}
                    >
                      {addCharColor === c.hex && <Check className="w-3.5 h-3.5 text-white" />}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                  Ảnh đại diện (Avatar URL)
                </label>
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 flex items-center justify-center shadow-xs">
                    {addCharAvatarUrl ? (
                      <img src={addCharAvatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <span
                        className="text-xs font-bold text-white w-full h-full flex items-center justify-center"
                        style={{ backgroundColor: addCharColor }}
                      >
                        {addCharName ? addCharName.charAt(0).toUpperCase() : "+"}
                      </span>
                    )}
                  </div>
                  <input
                    type="url"
                    value={addCharAvatarUrl}
                    onChange={(e) => onChangeAddAvatarUrl?.(e.target.value)}
                    placeholder="https://... (URL ảnh đại diện)"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 flex justify-end">
                <button
                  type="button"
                  onClick={onAddNewCharacter}
                  disabled={!addCharName.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#5B8267] text-white hover:bg-[#4a6b54] disabled:opacity-50 transition-colors shadow-xs cursor-pointer w-full sm:w-auto justify-center"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm nhân vật vào kịch bản</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Bottom Close Button */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          <span className="text-slate-400 hidden sm:inline">
            💡 Thay đổi về nhân vật sẽ được áp dụng ngay vào bộ lọc và kịch bản phân vai.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer ml-auto"
          >
            Hoàn tất &amp; Đóng
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
