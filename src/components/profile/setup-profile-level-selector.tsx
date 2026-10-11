"use client";

import React, { useState } from "react";
import {
  TrendingUp,
  Sparkles,
  CheckCircle2,
  Clock,
  BookOpen,
  Users,
  Check,
  ChevronRight,
  ArrowRight,
  RotateCcw,
  Headphones,
  Mic2,
  FileText,
  Target,
  Award,
} from "lucide-react";
import { JLPTLevel } from "@/types/profile";
import { LEVEL_COLORS } from "./target-level-bar-chart";
import { cn } from "@/lib/utils";

interface LevelDetailInfo {
  level: JLPTLevel;
  title: string;
  subTitle: string;
  cefrEquivalent: string;
  heightPercent: number; // For ascending bar chart
  summary: string;
  targetAudience: string;
  skills: {
    listening: string;
    shadowing: string;
    reading: string;
  };
  benchmarks: {
    minHours: number;
    minVocab: number;
    minKanji: number;
    minShadowing: number;
    cefr: string;
  };
}

export const SETUP_LEVEL_DETAILS: Record<JLPTLevel, LevelDetailInfo> = {
  N5: {
    level: "N5",
    title: "Sơ cấp 1 (Nhập môn)",
    subTitle: "Làm quen Hiragana/Katakana & Giao tiếp cơ bản",
    cefrEquivalent: "CEFR A1",
    heightPercent: 20,
    summary:
      "Hiểu và sử dụng được các câu chào hỏi quen thuộc hàng ngày, nắm vững cách phát âm các từ đơn giản và cấu trúc câu ngắn.",
    targetAudience:
      "Người mới bắt đầu học tiếng Nhật, muốn xây dựng nền tảng ngữ âm và phát âm chuẩn ngay từ đầu.",
    skills: {
      listening: "Hiểu được lời nói chậm rãi, rõ ràng trong các ngữ cảnh đời sống thường nhật (chào hỏi, giới thiệu bản thân).",
      shadowing: "Luyện phát âm các mẫu câu ngắn từ 3-5 từ, làm quen với nhịp điệu và ngữ điệu câu cơ bản.",
      reading: "Nhận biết trôi chảy bảng chữ cái Hiragana, Katakana và các chữ Hán căn bản thường gặp trong sinh hoạt.",
    },
    benchmarks: {
      minHours: 150,
      minVocab: 800,
      minKanji: 100,
      minShadowing: 15,
      cefr: "A1 (Căn bản)",
    },
  },
  N4: {
    level: "N4",
    title: "Sơ cấp 2 (Giao tiếp)",
    subTitle: "Hội thoại đời sống thường nhật & Ngữ pháp căn bản",
    cefrEquivalent: "CEFR A2",
    heightPercent: 36,
    summary:
      "Có thể hiểu tiếng Nhật cơ bản và hội thoại trong các chủ đề sinh hoạt quen thuộc: mua sắm, gọi món, đi tàu xe, hỏi đường.",
    targetAudience:
      "Đã nắm bảng chữ cái và ngữ pháp N5, muốn mở rộng phản xạ giao tiếp trong các tình huống thực tế.",
    skills: {
      listening: "Hiểu nội dung cuộc trò chuyện ngắn với tốc độ nói chậm rãi về các chủ đề sinh hoạt quen thuộc.",
      shadowing: "Luyện nói câu thoại ghép, bắt chước ngữ điệu tự nhiên của người Nhật khi giao tiếp hàng ngày.",
      reading: "Đọc hiểu các thông báo đơn giản, biển báo công cộng và đoạn văn ngắn sử dụng từ vựng cơ bản.",
    },
    benchmarks: {
      minHours: 300,
      minVocab: 1500,
      minKanji: 300,
      minShadowing: 30,
      cefr: "A2 (Sơ cấp nâng cao)",
    },
  },
  N3: {
    level: "N3",
    title: "Trung cấp 1 (Cầu nối)",
    subTitle: "Hiểu tin tức ngắn, đàm thoại tự nhiên & Đời sống thực tế",
    cefrEquivalent: "CEFR B1",
    heightPercent: 52,
    summary:
      "Hiểu được tiếng Nhật sử dụng trong các tình huống hàng ngày ở mức độ nhất định, xem được các video ngắn có phụ đề furigana.",
    targetAudience:
      "Người học muốn vượt qua giai đoạn sơ cấp để bước vào giai đoạn thụ đắc ngôn ngữ thực tế (Immersion).",
    skills: {
      listening: "Hiểu cuộc trò chuyện đời thường ở tốc độ gần như tự nhiên, nắm bắt được mạch câu chuyện của video ngắn.",
      shadowing: "Nói trôi chảy các câu phức tạp, biểu đạt suy nghĩ và cảm xúc cá nhân một cách tự tin.",
      reading: "Đọc hiểu các bài báo tóm tắt, hướng dẫn công việc đơn giản và bài viết về các chủ đề cụ thể.",
    },
    benchmarks: {
      minHours: 450,
      minVocab: 3750,
      minKanji: 650,
      minShadowing: 50,
      cefr: "B1 (Độc lập)",
    },
  },
  N2: {
    level: "N2",
    title: "Trung cấp 2 (Thành thạo)",
    subTitle: "Xem Anime/Drama không phụ đề & Làm việc tại Nhật",
    cefrEquivalent: "CEFR B2",
    heightPercent: 70,
    summary:
      "Hiểu tiếng Nhật trong các tình huống đa dạng, giao tiếp tự tin trong môi trường công sở và thưởng thức trọn vẹn văn hóa Nhật Bản.",
    targetAudience:
      "Muốn đi du học, làm việc tại doanh nghiệp Nhật Bản hoặc tiêu thụ nội dung bản ngữ không cần dịch thuật.",
    skills: {
      listening: "Nghe hiểu các bản tin thời sự, phim ảnh, bài giảng và thuyết trình công việc ở tốc độ tự nhiên.",
      shadowing: "Khẩu ngữ lưu loát, phản xạ nhanh, làm chủ ngữ điệu đa dạng và kính ngữ công sở (Keigo).",
      reading: "Đọc hiểu báo chí, tạp chí, bài bình luận xã hội và các văn bản công việc chuyên môn thông dụng.",
    },
    benchmarks: {
      minHours: 600,
      minVocab: 6000,
      minKanji: 1000,
      minShadowing: 80,
      cefr: "B2 (Thông thạo)",
    },
  },
  N1: {
    level: "N1",
    title: "Cao cấp (Bản xứ)",
    subTitle: "Thông thạo toàn diện & Đọc hiểu báo chí chuyên sâu",
    cefrEquivalent: "CEFR C1",
    heightPercent: 100,
    summary:
      "Hiểu và sử dụng tiếng Nhật một cách toàn diện trong mọi tình huống phức tạp, tư duy và biểu đạt sâu sắc như người bản xứ.",
    targetAudience:
      "Chuyên gia ngôn ngữ, dịch thuật, đàm phán cấp cao hoặc sinh sống làm việc lâu năm tại Nhật Bản.",
    skills: {
      listening: "Hiểu sâu sắc các buổi hội thảo khoa học, tranh luận nhanh và các sắc thái hàm ý tinh tế trong ngôn ngữ.",
      shadowing: "Phát âm chuẩn người bản xứ, biến hóa giọng điệu và thanh điệu uyển chuyển theo ngữ cảnh.",
      reading: "Đọc hiểu tài liệu chuyên ngành trừu tượng, bài luận triết học, văn học cổ điển và văn bản pháp lý.",
    },
    benchmarks: {
      minHours: 900,
      minVocab: 10000,
      minKanji: 2000,
      minShadowing: 120,
      cefr: "C1 (Chuyên gia)",
    },
  },
};

const ALL_LEVELS: JLPTLevel[] = ["N5", "N4", "N3", "N2", "N1"];

interface SetupProfileLevelSelectorProps {
  currentLevel: JLPTLevel;
  onSelectLevel: (level: JLPTLevel) => void;
}

export function SetupProfileLevelSelector({
  currentLevel,
  onSelectLevel,
}: SetupProfileLevelSelectorProps) {
  // Level được chọn xem chi tiết:
  // Khi null -> hiển thị Biểu đồ Bar Chart 5 cột sạch sẽ (không hiện chỉ số % tiến độ giả lập).
  // Khi !== null -> mở giao diện: Bên trái là mô tả thông tin trình độ, bên phải là thông số tối thiểu cần đạt.
  // Khi người dùng bấm "Xác nhận chọn & Quay về biểu đồ" -> set lại currentLevel và đóng detail view để quay lại Bar Chart!
  const [detailLevel, setDetailLevel] = useState<JLPTLevel | null>(null);

  // Level đang được hover trên bar chart
  const [hoverLevel, setHoverLevel] = useState<JLPTLevel | null>(null);

  // Khi click vào một cột trên bar chart: mở ngay chế độ xem mô tả & thông số tối thiểu
  const handleBarClick = (lvl: JLPTLevel) => {
    setDetailLevel(lvl);
  };

  // Xác nhận chọn trình độ và quay lại bar chart
  const handleConfirmLevelSelection = (lvl: JLPTLevel) => {
    onSelectLevel(lvl);
    setDetailLevel(null); // Quay về bar chart như hiện tại
  };

  const activeLevelConfig = LEVEL_COLORS[currentLevel];
  const activeDetailInfo = detailLevel ? SETUP_LEVEL_DETAILS[detailLevel] : null;
  const activeDetailColor = detailLevel ? LEVEL_COLORS[detailLevel] : activeLevelConfig;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-300 dark:border-slate-800 p-6 md:p-7 shadow-sm transition-all hover:shadow-md space-y-6">
      {/* 1. Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center font-bold shadow-sm"
              style={{
                backgroundColor: activeLevelConfig.lightHex,
                color: activeLevelConfig.darkHex,
              }}
            >
              <TrendingUp className="w-4 h-4" />
            </div>
            <h3 className="text-base md:text-lg font-black tracking-tight text-slate-900 dark:text-white uppercase">
              1. Chọn trình độ tiếng Nhật khởi điểm (N5 → N1)
            </h3>
            <span
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black border"
              style={{
                backgroundColor: activeLevelConfig.lightHex,
                borderColor: activeLevelConfig.hex,
                color: activeLevelConfig.darkHex,
              }}
            >
              <Sparkles className="w-3 h-3" /> Đang chọn: {currentLevel}
            </span>
            {detailLevel && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-[#5B8267]/15 text-[#5B8267] dark:text-emerald-400 border border-[#5B8267]/30">
                Đang xem chi tiết tiêu chuẩn: {detailLevel}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 pl-10.5">
            {detailLevel
              ? `Xem mô tả chi tiết và các thông số tối thiểu cần đạt của trình độ ${detailLevel}. Bấm "Xác nhận chọn" để lưu và quay lại biểu đồ.`
              : "Bấm vào bất kỳ cột nào trên biểu đồ để xem mô tả chi tiết về trình độ đó và các thông số tối thiểu cần đạt."}
          </p>
        </div>

        {/* Legend N5 -> N1 & Quick Switcher */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold self-start sm:self-auto">
          {ALL_LEVELS.map((lvl) => {
            const cfg = LEVEL_COLORS[lvl];
            const isCurr = lvl === currentLevel;
            const isViewing = lvl === detailLevel;

            return (
              <button
                key={lvl}
                type="button"
                onClick={() => handleBarClick(lvl)}
                className={cn(
                  "flex items-center gap-1.5 px-2.5 py-1 rounded-xl transition-all cursor-pointer border",
                  isViewing
                    ? "ring-2 ring-slate-900 dark:ring-white border-transparent shadow-xs font-black scale-105"
                    : isCurr
                    ? "bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 shadow-2xs font-extrabold"
                    : "border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60 opacity-80 hover:opacity-100"
                )}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs"
                  style={{ backgroundColor: cfg.hex }}
                />
                <span className="text-[11px]" style={{ color: cfg.darkHex }}>
                  {lvl}
                </span>
                {isCurr && !isViewing && (
                  <Check className="w-3 h-3 text-[#5B8267] stroke-[3]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. NỘI DUNG CHÍNH: HOẶC LÀ BIỂU ĐỒ BAR CHART SẠCH SẼ, HOẶC LÀ VIEW CHI TIẾT MÔ TẢ & THÔNG SỐ TỐI THIỂU */}
      {detailLevel ? (
        /* CHẾ ĐỘ 2: ĐANG XEM CHI TIẾT TRÌNH ĐỘ
           - Bên trái: Mô tả về thông tin của trình độ đó
           - Bên phải: Thông số tối thiểu để đạt được
           - Nút: Sau khi ấn chọn xong sẽ quay về bar chart như hiện tại
        */
        <div className="space-y-6 animate-in zoom-in-95 duration-200">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* CỘT TRÁI (7 Cột): MÔ TẢ VỀ THÔNG TIN TRÌNH ĐỘ ĐÓ */}
            <div className="lg:col-span-7 space-y-4">
              <div
                className="p-5 sm:p-6 rounded-3xl border-2 transition-all space-y-4 shadow-sm"
                style={{
                  borderColor: activeDetailColor.hex,
                  backgroundColor: `${activeDetailColor.lightHex}`,
                }}
              >
                {/* Header chi tiết trình độ */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center font-black text-xl text-white shadow-md"
                      style={{ backgroundColor: activeDetailColor.hex }}
                    >
                      {activeDetailInfo?.level}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-lg font-black text-slate-900 dark:text-white">
                          {activeDetailInfo?.title}
                        </h4>
                        <span
                          className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold text-white shadow-2xs"
                          style={{ backgroundColor: activeDetailColor.hex }}
                        >
                          {activeDetailInfo?.cefrEquivalent}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                        {activeDetailInfo?.subTitle}
                      </p>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 rounded-full bg-white/90 dark:bg-slate-900/90 text-xs font-bold border border-slate-200 dark:border-slate-700 shadow-2xs">
                    Mô tả trình độ
                  </span>
                </div>

                {/* Tóm tắt ý nghĩa năng lực */}
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed font-medium bg-white/70 dark:bg-slate-900/70 p-3.5 rounded-2xl border border-white/60 dark:border-slate-800">
                  "{activeDetailInfo?.summary}"
                </p>

                {/* Chi tiết 3 kỹ năng then chốt */}
                <div className="space-y-2.5 pt-1">
                  <h5 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span>Năng lực thực tế đạt được ở cấp độ này:</span>
                  </h5>

                  <div className="grid grid-cols-1 gap-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/60 dark:border-slate-800 flex items-start gap-2.5">
                      <div className="p-1.5 rounded-lg bg-[#2E90D9]/15 text-[#2E90D9] shrink-0 mt-0.5">
                        <Headphones className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <strong className="text-slate-900 dark:text-white block font-bold mb-0.5">
                          Nghe hiểu Immersion:
                        </strong>
                        <span className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
                          {activeDetailInfo?.skills.listening}
                        </span>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/60 dark:border-slate-800 flex items-start gap-2.5">
                      <div className="p-1.5 rounded-lg bg-[#E8A33D]/15 text-[#E8A33D] shrink-0 mt-0.5">
                        <Mic2 className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <strong className="text-slate-900 dark:text-white block font-bold mb-0.5">
                          Phát âm &amp; Shadowing:
                        </strong>
                        <span className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
                          {activeDetailInfo?.skills.shadowing}
                        </span>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/60 dark:border-slate-800 flex items-start gap-2.5">
                      <div className="p-1.5 rounded-lg bg-[#5B8267]/15 text-[#5B8267] shrink-0 mt-0.5">
                        <FileText className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <strong className="text-slate-900 dark:text-white block font-bold mb-0.5">
                          Đọc hiểu &amp; Vốn từ:
                        </strong>
                        <span className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
                          {activeDetailInfo?.skills.reading}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Đối tượng phù hợp */}
                <div className="text-[11px] text-slate-600 dark:text-slate-300 bg-white/60 dark:bg-slate-900/60 p-2.5 rounded-xl border border-white/40 dark:border-slate-800 flex items-center gap-2">
                  <Target className="w-4 h-4 text-[#5B8267] shrink-0" />
                  <span>
                    <strong>Đối tượng phù hợp:</strong> {activeDetailInfo?.targetAudience}
                  </span>
                </div>
              </div>
            </div>

            {/* CỘT PHẢI (5 Cột): THÔNG SỐ TỐI THIỂU ĐỂ ĐẠT ĐƯỢC + NÚT CHỌN XONG QUAY VỀ BAR CHART */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-5 sm:p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/80 border-2 border-slate-200 dark:border-slate-700 space-y-4 shadow-sm">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-700">
                  <h4 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-800 dark:text-white flex items-center gap-2">
                    <Target className="w-4 h-4 text-[#5B8267]" />
                    <span>Thông số tối thiểu để đạt được</span>
                  </h4>
                  <span
                    className="px-2 py-0.5 rounded-full text-[10px] font-black text-white"
                    style={{ backgroundColor: activeDetailColor.hex }}
                  >
                    Mục tiêu {activeDetailInfo?.level}
                  </span>
                </div>

                {/* 5 Card thông số tối thiểu */}
                <div className="space-y-2.5">
                  <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center">
                        <Clock className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                          Thời gian đắm chìm tối thiểu
                        </span>
                        <span className="text-[10px] text-slate-400">Nghe &amp; xem video tương tác</span>
                      </div>
                    </div>
                    <span className="font-mono font-black text-sm text-[#5B8267] dark:text-emerald-400">
                      {activeDetailInfo?.benchmarks.minHours} giờ
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-[#2E90D9]/15 text-[#2E90D9] flex items-center justify-center">
                        <BookOpen className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                          Vốn từ vựng tối thiểu
                        </span>
                        <span className="text-[10px] text-slate-400">Từ vựng giao tiếp cốt lõi</span>
                      </div>
                    </div>
                    <span className="font-mono font-black text-sm text-[#2E90D9] dark:text-sky-400">
                      {activeDetailInfo?.benchmarks.minVocab.toLocaleString()} từ
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-[#E8A33D]/15 text-[#E8A33D] flex items-center justify-center">
                        <span className="font-japanese font-black text-xs">漢</span>
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                          Số lượng Kanji tối thiểu
                        </span>
                        <span className="text-[10px] text-slate-400">Hán tự thông dụng</span>
                      </div>
                    </div>
                    <span className="font-mono font-black text-sm text-[#E8A33D] dark:text-amber-400">
                      {activeDetailInfo?.benchmarks.minKanji.toLocaleString()} chữ
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-[#7C3AED]/15 text-[#7C3AED] flex items-center justify-center">
                        <Users className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                          Luyện Shadowing tối thiểu
                        </span>
                        <span className="text-[10px] text-slate-400">Bài hội thoại đa vai</span>
                      </div>
                    </div>
                    <span className="font-mono font-black text-sm text-[#7C3AED] dark:text-purple-400">
                      {activeDetailInfo?.benchmarks.minShadowing} bài
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center">
                        <Award className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                          Khung tham chiếu quốc tế
                        </span>
                        <span className="text-[10px] text-slate-400">Tiêu chuẩn châu Âu CEFR</span>
                      </div>
                    </div>
                    <span className="font-bold text-xs text-slate-800 dark:text-slate-200">
                      {activeDetailInfo?.benchmarks.cefr}
                    </span>
                  </div>
                </div>

                {/* Nút hành động: Xác nhận chọn xong sẽ quay về bar chart */}
                <div className="pt-2 space-y-2">
                  <button
                    type="button"
                    onClick={() => handleConfirmLevelSelection(detailLevel)}
                    className="w-full py-3.5 px-4 rounded-2xl font-black text-xs text-white shadow-md active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    style={{
                      backgroundColor: activeDetailColor.hex,
                    }}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Xác nhận chọn {activeDetailInfo?.level} &amp; Quay về biểu đồ</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDetailLevel(null)}
                    className="w-full py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Quay về biểu đồ (Giữ nguyên {currentLevel})</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* CHẾ ĐỘ 1: BAR CHART NHƯ HIỆN TẠI (NHƯNG KHÔNG CÓ BẤT KỲ CHỈ SỐ HAY THÔNG SỐ TIẾN ĐỘ NÀO CẢ) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end pt-2 animate-in fade-in duration-200">
          {/* CỘT TRÁI (8 Cột): 5 Cột Bar Chart bậc thang sạch sẽ (N5 -> N1) */}
          <div className="lg:col-span-8 flex flex-col justify-end pt-4 pb-2">
            <div className="relative pt-12 pb-0">
              {/* Background Reference Grid Lines (subtle dashed guidelines) */}
              <div className="absolute inset-x-3 md:inset-x-6 top-12 bottom-6 flex flex-col justify-between pointer-events-none opacity-25 dark:opacity-15">
                <div className="border-b border-dashed border-slate-300 dark:border-slate-600 w-full" />
                <div className="border-b border-dashed border-slate-300 dark:border-slate-600 w-full" />
                <div className="border-b border-dashed border-slate-300 dark:border-slate-600 w-full" />
              </div>

              {/* 5 Cột Bar Chart nằm trên đường đáy - Chuẩn style từ hình ảnh hồ sơ */}
              <div className="relative h-64 md:h-72 w-full flex items-end justify-between gap-3 md:gap-5 px-3 md:px-6 border-b-2 border-slate-300 dark:border-slate-700">
                {ALL_LEVELS.map((lvl, index) => {
                  const info = SETUP_LEVEL_DETAILS[lvl];
                  const cfg = LEVEL_COLORS[lvl];
                  const currentIdx = ALL_LEVELS.indexOf(currentLevel);
                  const thisIdx = ALL_LEVELS.indexOf(lvl);

                  const isCurrent = lvl === currentLevel;
                  const isCompleted = thisIdx < currentIdx;
                  const isUpcoming = thisIdx > currentIdx;
                  const isHovered = hoverLevel === lvl;

                  return (
                    <div
                      key={lvl}
                      className="flex-1 flex flex-col items-center justify-end h-full relative group cursor-pointer"
                      onMouseEnter={() => setHoverLevel(lvl)}
                      onMouseLeave={() => setHoverLevel(null)}
                      onClick={() => handleBarClick(lvl)}
                    >
                      {/* Floating Badge 'Hiện tại': Chỉ hiện ngay trên đỉnh cột hiện tại, không hiện % */}
                      {isCurrent && (
                        <div className="absolute bottom-[calc(100%+6px)] inset-x-0 flex flex-col items-center pointer-events-none z-20">
                          <div className="flex flex-col items-center animate-bounce duration-1000">
                            <div
                              className="text-white font-black text-[10px] md:text-xs px-2.5 py-0.5 rounded-full shadow-md whitespace-nowrap flex items-center gap-1 border"
                              style={{
                                backgroundColor: cfg.hex,
                                borderColor: cfg.darkHex,
                                color: lvl === "N4" ? "#1e293b" : "#ffffff",
                              }}
                            >
                              <Sparkles className="w-3 h-3" />
                              <span>Hiện tại</span>
                            </div>
                            <div
                              className="w-2 h-2 rotate-45 -mt-1"
                              style={{ backgroundColor: cfg.hex }}
                            />
                          </div>
                        </div>
                      )}

                      {/* Thân Cột (Physical Bar) theo đúng chuẩn phong cách của bức ảnh */}
                      <div
                        style={{
                          height: `${info.heightPercent}%`,
                          backgroundColor: isCompleted || isCurrent ? cfg.hex : cfg.lightHex,
                          borderColor: isUpcoming ? cfg.hex : cfg.darkHex,
                          boxShadow: isCurrent
                            ? `0 10px 25px -5px ${cfg.hex}70`
                            : undefined,
                          transition: "height 0.6s cubic-bezier(0.16, 1, 0.3, 1), transform 0.25s ease, box-shadow 0.25s ease",
                        }}
                        className={cn(
                          "w-full max-w-[56px] rounded-t-xl relative flex flex-col justify-end transition-all",
                          isHovered && "scale-105 -translate-y-1 ring-4 ring-slate-900/10 dark:ring-white/10",
                          isCurrent && "border-2",
                          isCompleted && "border shadow-sm",
                          isUpcoming && "border-2 border-dashed"
                        )}
                      >
                        {/* Pattern sọc chéo màu sáng cho cột trình độ hiện tại (như trong ảnh) */}
                        {isCurrent && (
                          <div
                            className="absolute inset-0 w-full h-full rounded-t-[10px] overflow-hidden pointer-events-none"
                            style={{
                              backgroundImage:
                                "repeating-linear-gradient(45deg, rgba(255,255,255,0.28), rgba(255,255,255,0.28) 4px, transparent 4px, transparent 11px)",
                            }}
                          />
                        )}

                        {/* Checkmark icon tròn bên trong các cột đã hoàn thành (như trong ảnh) */}
                        {isCompleted && (
                          <div className="absolute top-2 inset-x-0 flex justify-center opacity-95 pointer-events-none">
                            <CheckCircle2
                              className={cn(
                                "w-3.5 h-3.5",
                                lvl === "N4" ? "text-slate-900" : "text-white"
                              )}
                            />
                          </div>
                        )}
                      </div>

                      {/* Nhãn dưới chân cột */}
                      <div className="mt-3 text-center space-y-0.5">
                        <span
                          className={cn(
                            "block text-xs md:text-sm font-black transition-colors",
                            isCurrent && "underline underline-offset-4 decoration-2"
                          )}
                          style={{ color: cfg.darkHex }}
                        >
                          {lvl}
                        </span>
                        <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {lvl === "N5"
                            ? "Sơ cấp 1"
                            : lvl === "N4"
                            ? "Sơ cấp 2"
                            : lvl === "N3"
                            ? "Trung cấp 1"
                            : lvl === "N2"
                            ? "Trung cấp 2"
                            : "Cao cấp"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-3 text-center italic">
              💡 Nhấp vào bất kỳ cột cấp độ nào ở trên để xem mô tả năng lực &amp; các thông số tối thiểu cần đạt.
            </p>
          </div>

          {/* CỘT PHẢI (4 Cột): Tóm tắt cấp độ đang chọn & Nút bấm xem chi tiết (SẠCH SẼ, KHÔNG CÓ THÔNG SỐ TIẾN ĐỘ GIẢ LẬP) */}
          <div className="lg:col-span-4 space-y-4">
            <div
              className="p-5 rounded-3xl border-2 transition-all space-y-4 shadow-sm"
              style={{
                borderColor: activeLevelConfig.hex,
                backgroundColor: `${activeLevelConfig.lightHex}`,
              }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center font-black text-lg text-white shadow-md"
                  style={{ backgroundColor: activeLevelConfig.hex }}
                >
                  {currentLevel}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-black text-slate-900 dark:text-white">
                      {SETUP_LEVEL_DETAILS[currentLevel].title}
                    </h4>
                  </div>
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    {SETUP_LEVEL_DETAILS[currentLevel].cefrEquivalent}
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium bg-white/70 dark:bg-slate-900/70 p-3 rounded-2xl border border-white/60 dark:border-slate-800">
                "{SETUP_LEVEL_DETAILS[currentLevel].summary}"
              </p>

              {/* Nút bấm xem chi tiết mô tả và thông số tối thiểu */}
              <button
                type="button"
                onClick={() => setDetailLevel(currentLevel)}
                className="w-full py-3 px-4 rounded-2xl text-white font-black text-xs shadow-md active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
                style={{ backgroundColor: activeLevelConfig.hex }}
              >
                <span>Xem mô tả chi tiết &amp; Thông số tối thiểu</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
