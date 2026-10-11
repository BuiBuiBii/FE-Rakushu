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
  Mic2,
  Target,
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
  // Level đang được hover trên bar chart
  const [hoverLevel, setHoverLevel] = useState<JLPTLevel | null>(null);

  const activeLevelConfig = LEVEL_COLORS[currentLevel];
  const currentDetail = SETUP_LEVEL_DETAILS[currentLevel];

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
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 pl-10.5">
            Bấm trực tiếp vào cột trình độ trên biểu đồ để chọn cấp độ khởi điểm. Thông số tối thiểu và chi tiết sẽ hiển thị ngay ở thẻ bên cạnh.
          </p>
        </div>

        {/* Legend N5 -> N1 & Quick Switcher */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold self-start sm:self-auto">
          {ALL_LEVELS.map((lvl) => {
            const cfg = LEVEL_COLORS[lvl];
            const isCurr = lvl === currentLevel;

            return (
              <button
                key={lvl}
                type="button"
                onClick={() => onSelectLevel(lvl)}
                className={cn(
                  "flex items-center gap-1.5 px-2.5 py-1 rounded-xl transition-all cursor-pointer border",
                  isCurr
                    ? "bg-slate-100 dark:bg-slate-800 border-slate-400 dark:border-slate-600 shadow-2xs font-extrabold ring-1 ring-slate-400"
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
                {isCurr && (
                  <Check className="w-3 h-3 text-[#5B8267] stroke-[3]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. NỘI DUNG CHÍNH: BIỂU ĐỒ BAR CHART & THẺ CHI TIẾT KẾ BÊN */}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch pt-2 animate-in fade-in duration-200">
          {/* CỘT TRÁI (7 Cột): 5 Cột Bar Chart bậc thang sạch sẽ (N5 -> N1) */}
          <div className="lg:col-span-7 flex flex-col justify-end pt-4 pb-2">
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
                      onClick={() => onSelectLevel(lvl)}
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
              💡 Nhấp vào bất kỳ cột cấp độ nào ở trên để chọn trình độ. Thẻ bên cạnh sẽ hiển thị ngay thông tin chi tiết.
            </p>
          </div>

          {/* CỘT PHẢI (5 Cột): Thẻ hiển thị toàn bộ mô tả chi tiết và thông số tối thiểu của cấp độ đang chọn */}
          <div className="lg:col-span-5 space-y-4">
            <div
              className="p-5 sm:p-6 rounded-3xl border-2 transition-all space-y-4 shadow-sm"
              style={{
                borderColor: activeLevelConfig.hex,
                backgroundColor: `${activeLevelConfig.lightHex}`,
              }}
            >
              {/* Header card */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-11 h-11 rounded-2xl flex items-center justify-center font-black text-lg text-white shadow-md shrink-0"
                    style={{ backgroundColor: activeLevelConfig.hex }}
                  >
                    {currentLevel}
                  </div>
                  <div>
                    <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                      {currentDetail.title}
                    </h4>
                    <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      {currentDetail.cefrEquivalent} • {currentDetail.subTitle}
                    </p>
                  </div>
                </div>
                <span
                  className="px-2.5 py-1 rounded-full text-[10px] font-black border shadow-2xs whitespace-nowrap bg-white/90 dark:bg-slate-900/90"
                  style={{
                    borderColor: activeLevelConfig.hex,
                    color: activeLevelConfig.darkHex,
                  }}
                >
                  <Sparkles className="w-3 h-3 inline mr-1" />
                  Đang chọn
                </span>
              </div>

              {/* Tóm tắt năng lực */}
              <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed font-medium bg-white/70 dark:bg-slate-900/70 p-3 rounded-2xl border border-white/60 dark:border-slate-800">
                "{currentDetail.summary}"
              </p>

              {/* Thông số tối thiểu cần đạt */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-[#5B8267]" />
                    Thông số tối thiểu cần đạt
                  </span>
                  <span className="text-[10px] text-slate-500 font-semibold">
                    Chuẩn {currentDetail.cefrEquivalent}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 sm:gap-2.5 text-xs">
                  <div className="p-2.5 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/60 dark:border-slate-800 flex flex-col justify-between gap-1 shadow-2xs">
                    <div className="flex items-center gap-1.5 text-slate-500">
                      <Clock className="w-3.5 h-3.5 text-[#2E90D9] shrink-0" />
                      <span className="text-[10px] sm:text-[11px] font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        Tổng thời gian
                      </span>
                    </div>
                    <strong className="text-slate-900 dark:text-white font-black text-xs sm:text-sm pl-0.5">
                      {currentDetail.benchmarks.minHours}h
                    </strong>
                  </div>

                  <div className="p-2.5 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/60 dark:border-slate-800 flex flex-col justify-between gap-1 shadow-2xs">
                    <div className="flex items-center gap-1.5 text-slate-500">
                      <BookOpen className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
                      <span className="text-[10px] sm:text-[11px] font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        Từ vựng
                      </span>
                    </div>
                    <strong className="text-slate-900 dark:text-white font-black text-xs sm:text-sm pl-0.5">
                      {currentDetail.benchmarks.minVocab.toLocaleString()} từ
                    </strong>
                  </div>

                  <div className="p-2.5 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/60 dark:border-slate-800 flex flex-col justify-between gap-1 shadow-2xs">
                    <div className="flex items-center gap-1.5 text-slate-500">
                      <Mic2 className="w-3.5 h-3.5 text-[#F4A261] shrink-0" />
                      <span className="text-[10px] sm:text-[11px] font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        Shadowing
                      </span>
                    </div>
                    <strong className="text-slate-900 dark:text-white font-black text-xs sm:text-sm pl-0.5">
                      {currentDetail.benchmarks.minShadowing} lần
                    </strong>
                  </div>
                </div>
              </div>

              {/* Đối tượng phù hợp */}
              <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/60 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-2">
                <Users className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-800 dark:text-slate-100 font-bold">Phù hợp: </strong>
                  {currentDetail.targetAudience}
                </span>
              </div>
            </div>
          </div>
        </div>
    </div>
  );
}
