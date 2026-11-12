"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  BrainCircuit,
  ArrowRight,
  ArrowLeft,
  Video,
  Sparkles,
  Repeat,
  CheckCircle2,
  Layers,
} from "lucide-react";
import { SavedSrsWord } from "@/types/srs";
import {
  savePendingFlashcardLaunch,
  savePendingQuizLaunch,
} from "@/lib/srs-launch";

interface SrsModeSelectionStepProps {
  selectedWords: SavedSrsWord[];
  onBackToWordSelection: () => void;
}

export const SrsModeSelectionStep: React.FC<SrsModeSelectionStepProps> = ({
  selectedWords,
  onBackToWordSelection,
}) => {
  const router = useRouter();
  const wordIds = selectedWords.map((w) => w.id);
  const dueWordIds = selectedWords
    .filter((w) => w.isDue || w.dueStatus === "due_today" || w.dueStatus === "overdue")
    .map((w) => w.id);

  const handleStartFlashcards = () => {
    savePendingFlashcardLaunch({ itemIds: wordIds, dueWordIds });
    router.push("/srs/flashcards");
  };

  const handleStartQuiz = () => {
    savePendingQuizLaunch({ itemIds: wordIds, dueWordIds, mode: "exam" });
    router.push("/srs/quiz");
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fadeIn py-2">
      {/* Step Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#5B8267]/15 dark:bg-emerald-500/20 text-[#5B8267] dark:text-emerald-400 text-xs font-bold border border-[#5B8267]/20">
          <span>Bước 2 / 2: Chọn phương thức ôn tập</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
          Bạn muốn ôn tập {selectedWords.length} từ vựng này như thế nào?
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-lg mx-auto">
          Chọn Flashcard để đắm chìm vào video ngữ cảnh anime, hoặc chọn Quiz để luyện phản xạ trắc nghiệm nhanh.
        </p>
      </div>

      {/* Selected Words Preview */}
      <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-700 dark:text-slate-300">
            Danh sách từ vựng đã chọn ({selectedWords.length}):
          </span>
          <button
            type="button"
            onClick={onBackToWordSelection}
            className="text-[#5B8267] dark:text-emerald-400 font-semibold hover:underline flex items-center gap-1"
          >
            <ArrowLeft className="w-3 h-3" />
            <span>Đổi danh sách từ</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto no-scrollbar pt-1">
          {selectedWords.map((w) => (
            <span
              key={w.id}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 shadow-2xs"
            >
              <span>{w.word}</span>
              {w.reading && w.reading.trim() !== w.word.trim() && (
                <span className="text-slate-400 text-[10px]">({w.reading})</span>
              )}
            </span>
          ))}
        </div>
      </div>

      {/* 2 Big Option Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Option 1: Flashcard Immersion Studio */}
        <div
          onClick={handleStartFlashcards}
          className="group relative bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 hover:border-[#5B8267] dark:hover:border-[#5B8267] rounded-3xl p-6 sm:p-7 shadow-xs hover:shadow-xl transition-all duration-300 cursor-pointer flex flex-col justify-between space-y-6"
        >
          <div className="space-y-4">
            {/* Icon & Badge */}
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-[#5B8267]/10 dark:bg-emerald-500/20 text-[#5B8267] dark:text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                <BookOpen className="w-6 h-6" />
              </div>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide bg-[#5B8267]/15 text-[#5B8267] dark:bg-emerald-500/20 dark:text-emerald-400">
                Immersion Video
              </span>
            </div>

            {/* Title & Description */}
            <div className="space-y-1.5">
              <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white group-hover:text-[#5B8267] dark:group-hover:text-emerald-400 transition-colors">
                Học bằng Flashcard Studio
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                Học từ vựng qua phân đoạn video Anime ngữ cảnh thực tế, lặp lại 3 giây và đánh giá mức độ nhớ theo SM-2.
              </p>
            </div>

            {/* Feature Bullets */}
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 pt-1">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#5B8267] shrink-0" />
                <span>Xem trích đoạn video thực tế có phụ đề Furigana</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#5B8267] shrink-0" />
                <span>Tua lặp 3s &amp; phát âm mẫu chuẩn người bản xứ</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#5B8267] shrink-0" />
                <span>Đánh giá 3 mức độ nhớ: Chưa nhớ, Khá ổn, Đã thuộc</span>
              </li>
            </ul>
          </div>

          {/* Action Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleStartFlashcards();
            }}
            className="w-full py-3 rounded-2xl bg-[#5B8267] group-hover:bg-[#4d6f57] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md shadow-[#5B8267]/25 transition-all group-hover:translate-y-[-1px]"
          >
            <span>Bắt đầu học Flashcard</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        {/* Option 2: Smart SRS Quiz */}
        <div
          onClick={handleStartQuiz}
          className="group relative bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-500 rounded-3xl p-6 sm:p-7 shadow-xs hover:shadow-xl transition-all duration-300 cursor-pointer flex flex-col justify-between space-y-6"
        >
          <div className="space-y-4">
            {/* Icon & Badge */}
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                <BrainCircuit className="w-6 h-6" />
              </div>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400">
                Trắc nghiệm SM-2
              </span>
            </div>

            {/* Title & Description */}
            <div className="space-y-1.5">
              <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                Luyện Trắc nghiệm SM-2 Quiz
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                Kiểm tra phản xạ nhanh với 4 lựa chọn trắc nghiệm tình huống và nhận phản hồi thích ứng (Adaptive Feedback) từ AI.
              </p>
            </div>

            {/* Feature Bullets */}
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 pt-1">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Câu hỏi trắc nghiệm bám sát câu thoại đã lưu</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Giải thích cặn kẽ ngữ pháp và pro-tip dùng từ</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Cập nhật chỉ số lưu giữ trí nhớ sau mỗi câu hỏi</span>
              </li>
            </ul>
          </div>

          {/* Action Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleStartQuiz();
            }}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-[#5B8267] hover:from-emerald-500 hover:to-[#4a6b54] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md shadow-emerald-600/25 transition-all group-hover:translate-y-[-1px]"
          >
            <span>Bắt đầu làm bài Quiz</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>

      {/* Back link */}
      <div className="text-center pt-2">
        <button
          type="button"
          onClick={onBackToWordSelection}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Quay lại chỉnh sửa danh sách từ vựng</span>
        </button>
      </div>
    </div>
  );
};

