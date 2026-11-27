"use client";

import React, { useState, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  Users,
  X,
  Check,
  Trash2,
  Plus,
  Mic,
  ArrowRight,
  Search,
  UserCheck,
  AlertCircle,
  HelpCircle,
  Loader2,
} from "lucide-react";
import { TranscriptSpeakerDto } from "@/types/transcript-speaker";
import { SpeakerDto } from "@/types/speaker";
import { PALETTE_COLORS } from "./types";

interface TranscriptSpeakerModalProps {
  isOpen: boolean;
  onClose: () => void;
  // Danh sách các người nói/giọng nói hiện có trong video transcript (GET /api/videos/{id}/transcript/speakers)
  transcriptSpeakers: TranscriptSpeakerDto[];
  // Danh sách toàn bộ nhân vật hệ thống để curator chọn gán vai (GET /api/speakers)
  systemSpeakers: SpeakerDto[];
  // Thống kê số câu thoại của từng giọng nói / người nói
  cueCountsBySpeakerKey: Record<string, number>;
  // Callbacks
  onAssignSpeakerToTranscriptSpeaker: (
    transcriptSpeakerId: string,
    speakerId: string,
    label?: string
  ) => Promise<void>;
  onCreateTranscriptSpeaker: (
    speakerId: string,
    label?: string
  ) => Promise<void>;
  onDeleteTranscriptSpeaker: (transcriptSpeakerId: string) => Promise<void>;
  isProcessing?: boolean;
}

export function TranscriptSpeakerModal({
  isOpen,
  onClose,
  transcriptSpeakers,
  systemSpeakers,
  cueCountsBySpeakerKey,
  onAssignSpeakerToTranscriptSpeaker,
  onCreateTranscriptSpeaker,
  onDeleteTranscriptSpeaker,
  isProcessing = false,
}: TranscriptSpeakerModalProps) {
  const [selectedTsId, setSelectedTsId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newSpeakerId, setNewSpeakerId] = useState<string>("");
  const [newLabel, setNewLabel] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [deletingSpeaker, setDeletingSpeaker] = useState<{
    id: string;
    label: string;
    speakerName?: string | null;
    cueCount: number;
  } | null>(null);

  // Chọn speaker hiện tại đang được inspect
  const currentTs = useMemo(() => {
    if (!selectedTsId) {
      return transcriptSpeakers[0] || null;
    }
    return transcriptSpeakers.find((ts) => ts.id === selectedTsId) || transcriptSpeakers[0] || null;
  }, [selectedTsId, transcriptSpeakers]);

  // Danh sách nhân vật hệ thống được lọc qua ô tìm kiếm
  const filteredSystemSpeakers = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return systemSpeakers;
    return systemSpeakers.filter(
      (s) =>
        s.name?.toLowerCase().includes(term) ||
        s.japaneseName?.toLowerCase().includes(term) ||
        s.code?.toLowerCase().includes(term)
    );
  }, [systemSpeakers, searchTerm]);

  // Các speaker đã được gán vào transcript rồi (để cảnh báo hoặc ưu tiên)
  const assignedSpeakerIds = useMemo(() => {
    return new Set(
      transcriptSpeakers
        .map((ts) => ts.speakerId || ts.speaker?.id)
        .filter(Boolean) as string[]
    );
  }, [transcriptSpeakers]);

  if (!isOpen) return null;

  const handleSelectCharacterForCurrent = async (speaker: SpeakerDto) => {
    if (!currentTs) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await onAssignSpeakerToTranscriptSpeaker(
        currentTs.id,
        speaker.id,
        currentTs.label || undefined
      );
    } catch (err: any) {
      const msg = err?.response?.data?.detail || err?.response?.data?.message || err?.message || "Không thể gán nhân vật.";
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateNew = async () => {
    if (!newSpeakerId) {
      setErrorMessage("Vui lòng chọn một nhân vật để thêm vào kịch bản.");
      return;
    }
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await onCreateTranscriptSpeaker(newSpeakerId, newLabel.trim() || undefined);
      setIsAddingNew(false);
      setNewSpeakerId("");
      setNewLabel("");
    } catch (err: any) {
      const msg = err?.response?.data?.detail || err?.response?.data?.message || err?.message || "Không thể thêm người nói vào transcript.";
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRequestDelete = (ts: TranscriptSpeakerDto, label: string, cueCount: number) => {
    setDeletingSpeaker({
      id: ts.id,
      label,
      speakerName: ts.speaker?.name || null,
      cueCount,
    });
  };

  const handleConfirmDelete = async () => {
    if (!deletingSpeaker) return;
    const tsId = deletingSpeaker.id;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await onDeleteTranscriptSpeaker(tsId);
      if (selectedTsId === tsId) {
        setSelectedTsId(null);
      }
      setDeletingSpeaker(null);
    } catch (err: any) {
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        err?.message ||
        "Không thể xóa người nói.";
      setErrorMessage(msg);
      setDeletingSpeaker(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/60 dark:bg-[#121a22]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Phân vai &amp; Gán nhân vật cho Giọng nói
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#5B8267]/10 text-[#5B8267] border border-[#5B8267]/20">
                  {transcriptSpeakers.length} giọng nói
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Hệ thống nhận diện các luồng giọng nói. Curator là người quyết định gán nhân vật luyện nói tương ứng cho từng giọng.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
            title="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Thông báo lỗi nếu có */}
        {errorMessage && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Body (2 Cột) */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 min-h-0 divide-y md:divide-y-0 md:divide-x divide-slate-100 dark:divide-slate-800 overflow-hidden">
          {/* ── CỘT TRÁI (5 Cols): Danh sách giọng nói trong Video ── */}
          <div className="md:col-span-5 p-5 flex flex-col space-y-4 overflow-y-auto min-h-0 bg-slate-50/30 dark:bg-[#11171f]/40">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Giọng nói trong video
                </h4>
                <p className="text-[11px] text-slate-400">
                  Tự động nhận diện theo phân đoạn
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsAddingNew(true);
                  setSelectedTsId(null);
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isAddingNew
                    ? "bg-[#5B8267] text-white shadow-xs"
                    : "bg-white dark:bg-[#1c2630] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#5B8267]"
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm người nói</span>
              </button>
            </div>

            {/* List các TranscriptSpeaker */}
            <div className="space-y-2 flex-1">
              {transcriptSpeakers.length === 0 ? (
                <div className="p-8 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                  <Mic className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                  <p className="text-xs text-slate-500 font-medium">Chưa có người nói nào trong transcript</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Bấm &ldquo;Thêm người nói&rdquo; ở góc trên để tạo người nói đầu tiên.
                  </p>
                </div>
              ) : (
                transcriptSpeakers.map((ts, idx) => {
                  const isSelected = !isAddingNew && currentTs?.id === ts.id;
                  const label = ts.label || `Giọng #${idx + 1}`;
                  const hasCharacter = Boolean(ts.speaker && ts.speaker.id);
                  const speaker = ts.speaker;
                  const cueCount =
                    cueCountsBySpeakerKey[ts.id] ||
                    (ts.label ? cueCountsBySpeakerKey[ts.label] : 0) ||
                    (ts.speakerId ? cueCountsBySpeakerKey[ts.speakerId] : 0) ||
                    0;

                  return (
                    <div
                      key={ts.id}
                      onClick={() => {
                        setIsAddingNew(false);
                        setSelectedTsId(ts.id);
                        setErrorMessage(null);
                      }}
                      className={`group p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? "bg-[#5B8267]/10 border-[#5B8267] shadow-sm ring-1 ring-[#5B8267]/30"
                          : "bg-white dark:bg-[#16202a] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Avatar hoặc icon mic */}
                        {hasCharacter && speaker?.avatarUrl ? (
                          <img
                            src={speaker.avatarUrl}
                            alt={speaker.name || label}
                            className="w-10 h-10 rounded-xl object-cover shrink-0 border border-white/20 shadow-xs"
                          />
                        ) : hasCharacter ? (
                          <div
                            className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-xs"
                            style={{
                              backgroundColor: speaker?.themeColor || "#5B8267",
                            }}
                          >
                            {(speaker?.name || label).charAt(0).toUpperCase()}
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 shrink-0">
                            <Mic className="w-5 h-5" />
                          </div>
                        )}

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-xs font-bold text-slate-900 dark:text-white truncate">
                              {label}
                            </span>
                            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500">
                              {cueCount} câu
                            </span>
                          </div>

                          {hasCharacter ? (
                            <div className="flex items-center gap-1.5 text-xs text-[#5B8267] dark:text-[#7ba989] font-medium truncate mt-0.5">
                              <UserCheck className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{speaker?.name}</span>
                              {speaker?.japaneseName && (
                                <span className="text-[10px] text-slate-400 font-japanese truncate">
                                  ({speaker.japaneseName})
                                </span>
                              )}
                            </div>
                          ) : (
                            <p className="text-[11px] text-amber-600 dark:text-amber-400 italic mt-0.5 flex items-center gap-1">
                              <AlertCircle className="w-3 h-3 shrink-0" />
                              <span>Chưa gán nhân vật</span>
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Nút xóa */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRequestDelete(ts, label, cueCount);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all cursor-pointer"
                        title="Xóa người nói khỏi video"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* ── CỘT PHẢI (7 Cols): Gán nhân vật từ Danh mục Hệ thống ── */}
          <div className="md:col-span-7 p-5 flex flex-col space-y-4 overflow-y-auto min-h-0">
            {isAddingNew ? (
              /* MÀN HÌNH: THÊM NGƯỜI NÓI MỚI VÀO TRANSCRIPT */
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      Thêm người nói mới vào kịch bản video
                    </h4>
                    <p className="text-xs text-slate-500">
                      Chọn nhân vật và nhãn đại diện cho giọng nói mới
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsAddingNew(false)}
                    className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    Hủy bỏ
                  </button>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Nhãn giọng nói đại diện
                    </label>
                    <input
                      type="text"
                      value={newLabel}
                      onChange={(e) => setNewLabel(e.target.value)}
                      placeholder="Ví dụ: spk_2, Người dẫn chuyện, Khách mời..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101720] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Chọn nhân vật hệ thống để gắn kết *
                    </label>
                    <div className="relative mb-2">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Tìm nhân vật theo tên, tiếng Nhật..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101720] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto p-1">
                      {filteredSystemSpeakers.map((spk) => {
                        const isChosen = newSpeakerId === spk.id;

                        return (
                          <div
                            key={spk.id}
                            onClick={() => setNewSpeakerId(spk.id)}
                            className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 cursor-pointer transition-all ${
                              isChosen
                                ? "bg-[#5B8267]/15 border-[#5B8267] ring-1 ring-[#5B8267]"
                                : "bg-white dark:bg-[#16202a] border-slate-200 dark:border-slate-700 hover:border-slate-300"
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {spk.avatarUrl ? (
                                <img
                                  src={spk.avatarUrl}
                                  alt={spk.name || "Char"}
                                  className="w-8 h-8 rounded-lg object-cover shrink-0"
                                />
                              ) : (
                                <div
                                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-xs shrink-0"
                                  style={{
                                    backgroundColor: spk.themeColor || "#5B8267",
                                  }}
                                >
                                  {(spk.name || "?").charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                  {spk.name}
                                </p>
                                {spk.japaneseName && (
                                  <p className="text-[10px] font-japanese text-slate-400 truncate">
                                    {spk.japaneseName}
                                  </p>
                                )}
                              </div>
                            </div>

                            {isChosen && <Check className="w-4 h-4 text-[#5B8267] shrink-0" />}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      disabled={!newSpeakerId || isSubmitting}
                      onClick={handleCreateNew}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-[#5B8267] text-white hover:bg-[#4a6b54] disabled:opacity-50 transition-colors shadow-xs cursor-pointer flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{isSubmitting ? "Đang thêm..." : "Thêm vào video"}</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : currentTs ? (
              /* MÀN HÌNH: GÁN / ĐỔI NHÂN VẬT CHO GIỌNG NÓI HIỆN TẠI */
              <div className="space-y-4">
                <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Đang chọn giọng nói:
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <span>{currentTs.label || "Giọng nói không tên"}</span>
                        {currentTs.speaker?.name ? (
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                            Đã gán: {currentTs.speaker.name}
                          </span>
                        ) : (
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300">
                            Chưa gán vai
                          </span>
                        )}
                      </h4>
                    </div>

                    <div className="text-right">
                      <span className="text-[11px] text-slate-400 block font-mono">
                        Số câu thoại:
                      </span>
                      <span className="text-sm font-bold text-[#5B8267]">
                        {cueCountsBySpeakerKey[currentTs.id] ||
                          (currentTs.label ? cueCountsBySpeakerKey[currentTs.label] : 0) ||
                          0}{" "}
                        câu
                      </span>
                    </div>
                  </div>
                </div>

                {/* Tìm kiếm và chọn nhân vật từ danh mục */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Chọn nhân vật luyện nói để gán cho giọng này:
                    </label>
                    <span className="text-[11px] text-slate-400">
                      {filteredSystemSpeakers.length} nhân vật hệ thống
                    </span>
                  </div>

                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Tìm theo tên nhân vật..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#101720] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                    />
                  </div>

                  {/* Grid chọn nhân vật */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto p-1">
                    {filteredSystemSpeakers.map((spk) => {
                      const isCurrentAssigned =
                        currentTs.speakerId === spk.id || currentTs.speaker?.id === spk.id;

                      return (
                        <button
                          key={spk.id}
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handleSelectCharacterForCurrent(spk)}
                          className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${
                            isCurrentAssigned
                              ? "bg-[#5B8267]/15 border-[#5B8267] ring-2 ring-[#5B8267] shadow-xs"
                              : "bg-white dark:bg-[#16202a] border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/60"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {spk.avatarUrl ? (
                              <img
                                src={spk.avatarUrl}
                                alt={spk.name || "Char"}
                                className="w-9 h-9 rounded-xl object-cover shrink-0 border border-white/20 shadow-2xs"
                              />
                            ) : (
                              <div
                                className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-2xs"
                                style={{
                                  backgroundColor: spk.themeColor || "#5B8267",
                                }}
                              >
                                {(spk.name || "?").charAt(0).toUpperCase()}
                              </div>
                            )}

                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {spk.name}
                              </p>
                              {spk.japaneseName && (
                                <p className="text-[10px] font-japanese text-slate-400 truncate">
                                  {spk.japaneseName}
                                </p>
                              )}
                              {spk.description && (
                                <p className="text-[10px] text-slate-400 line-clamp-1 mt-0.5">
                                  {spk.description}
                                </p>
                              )}
                            </div>
                          </div>

                          {isCurrentAssigned ? (
                            <span className="w-5 h-5 rounded-full bg-[#5B8267] text-white flex items-center justify-center shrink-0">
                              <Check className="w-3 h-3" />
                            </span>
                          ) : (
                            <span className="text-[11px] font-bold text-[#5B8267] opacity-0 group-hover:opacity-100 shrink-0">
                              Gán
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-slate-400 text-xs">
                Chọn một giọng nói ở cột bên trái để gán nhân vật.
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs bg-slate-50/40 dark:bg-[#121a22] shrink-0">
          <span className="text-slate-400 hidden sm:inline">
            💡 Mỗi người nói chỉ được thêm một lần vào kịch bản video theo quy định hệ thống.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer ml-auto"
          >
            Đóng cửa sổ
          </button>
        </div>
      </div>

      {/* ── Card xác nhận xóa người nói khỏi video ── */}
      {deletingSpeaker && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-speaker-title"
          onClick={(e) => {
            e.stopPropagation();
            if (!isSubmitting) setDeletingSpeaker(null);
          }}
          className="fixed inset-0 z-[100000] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-[#151f28] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 animate-in zoom-in-95 duration-150"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-950/50 flex items-center justify-center text-red-600 dark:text-red-400 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3
                  id="confirm-delete-speaker-title"
                  className="text-base font-bold text-slate-900 dark:text-white leading-snug"
                >
                  Xác nhận xóa người nói &ldquo;{deletingSpeaker.label}&rdquo;?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Các câu thoại đang gắn với giọng nói này sẽ tự động chuyển về
                  trạng thái &lsquo;Chưa gán vai&rsquo;.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e1720] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0 space-y-0.5">
                <p className="font-mono font-bold text-sm text-slate-900 dark:text-white truncate">
                  {deletingSpeaker.label}
                </p>
                <p className="text-slate-500 dark:text-slate-400 truncate">
                  {deletingSpeaker.speakerName
                    ? `Nhân vật đang gán: ${deletingSpeaker.speakerName}`
                    : "Chưa gán nhân vật hệ thống"}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                {deletingSpeaker.cueCount} câu
              </span>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setDeletingSpeaker(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 transition-colors shadow-2xs cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang xóa...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xác nhận xóa</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}

