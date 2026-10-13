"use client";

import React, { useState, useMemo, useCallback } from "react";
import {
  GraduationCap,
  Award,
  BookOpen,
  Volume2,
  CheckCircle2,
  Edit3,
  Check,
  X,
  AlertCircle,
  HelpCircle,
  Download,
  Upload,
  Sparkles,
  ArrowRight,
  Pin,
  Layers,
  FileJson,
  TrendingUp,
  Clock,
  Users,
  Calculator,
  Database,
} from "lucide-react";
import type { ProficiencyLevelRecord, JlptLevel } from "@/types/curator";

// ─── Color Themes & Linguistic Metadata per Level ─────────────────────────────
// User requirements: N5 = Hồng (Pink/Rose), N4 = Vàng (Yellow/Amber),
// N3 = Xanh lá (Green/Emerald), N2 = Xanh biển (Blue/Sky), N1 = Tím (Purple/Violet)

export interface LevelThemeConfig {
  code: JlptLevel;
  colorName: string;
  hex: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  cardBg: string;
  cardBorder: string;
  activeRing: string;
  activeGlow: string;
  barColor: string;
  milestoneJa: string;
  milestoneLabel: string;
  progressPercent: number;
  stepNumber: number;
  curatorGuide: {
    videoGenres: string[];
    speechRateDesc: string;
    maxSegmentDurationSec: number;
    sampleSentenceJa: string;
    sampleSentenceVi: string;
  };
}

export const LEVEL_THEMES: Record<JlptLevel, LevelThemeConfig> = {
  N5: {
    code: "N5",
    colorName: "Hồng (Rose)",
    hex: "#F43F5E",
    badgeBg: "bg-rose-500/15",
    badgeText: "text-rose-700 dark:text-rose-300",
    badgeBorder: "border-rose-400/40",
    cardBg: "bg-rose-50/70 dark:bg-rose-950/20",
    cardBorder: "border-rose-200 dark:border-rose-900/60",
    activeRing: "ring-2 ring-rose-500 shadow-md shadow-rose-500/20",
    activeGlow: "border-rose-500 dark:border-rose-500",
    barColor: "bg-rose-500",
    milestoneJa: "初級前半",
    milestoneLabel: "Sơ cấp nhập môn",
    progressPercent: 20,
    stepNumber: 1,
    curatorGuide: {
      videoGenres: ["Anime đời sống nhẹ nhàng", "Vlog mua sắm cơ bản", "Hội thoại mẫu lớp học"],
      speechRateDesc: "Phát âm chậm rãi, ngắt nghỉ từng vế rõ ràng, không nuốt âm",
      maxSegmentDurationSec: 3.5,
      sampleSentenceJa: "毎日、日本語を勉強します。",
      sampleSentenceVi: "Mỗi ngày tôi đều học tiếng Nhật.",
    },
  },
  N4: {
    code: "N4",
    colorName: "Vàng (Amber)",
    hex: "#F59E0B",
    badgeBg: "bg-amber-500/15",
    badgeText: "text-amber-700 dark:text-amber-300",
    badgeBorder: "border-amber-400/40",
    cardBg: "bg-amber-50/70 dark:bg-amber-950/20",
    cardBorder: "border-amber-200 dark:border-amber-900/60",
    activeRing: "ring-2 ring-amber-500 shadow-md shadow-amber-500/20",
    activeGlow: "border-amber-500 dark:border-amber-500",
    barColor: "bg-amber-500",
    milestoneJa: "初級後半",
    milestoneLabel: "Sơ cấp nâng cao",
    progressPercent: 40,
    stepNumber: 2,
    curatorGuide: {
      videoGenres: ["Vlog gia đình & ẩm thực", "Phim ngắn thường nhật", "Phỏng vấn đường phố đơn giản"],
      speechRateDesc: "Tốc độ trung bình thấp, câu ghép có từ nối cơ bản (から, ので)",
      maxSegmentDurationSec: 4.5,
      sampleSentenceJa: "雨が降っているから、傘を持っていきます。",
      sampleSentenceVi: "Vì trời đang mưa nên tôi sẽ mang theo ô.",
    },
  },
  N3: {
    code: "N3",
    colorName: "Xanh lá (Emerald)",
    hex: "#10B981",
    badgeBg: "bg-emerald-500/15",
    badgeText: "text-emerald-700 dark:text-emerald-300",
    badgeBorder: "border-emerald-400/40",
    cardBg: "bg-emerald-50/70 dark:bg-emerald-950/20",
    cardBorder: "border-emerald-200 dark:border-emerald-900/60",
    activeRing: "ring-2 ring-emerald-500 shadow-md shadow-emerald-500/20",
    activeGlow: "border-emerald-500 dark:border-emerald-500",
    barColor: "bg-emerald-500",
    milestoneJa: "中級",
    milestoneLabel: "Trung cấp bản lề",
    progressPercent: 60,
    stepNumber: 3,
    curatorGuide: {
      videoGenres: ["Bản tin thời tiết ngắn", "Review du lịch & địa điểm", "Podcast trò chuyện tự nhiên"],
      speechRateDesc: "Tốc độ nói tự nhiên của người bản ngữ, sử dụng liên từ mạch lạc",
      maxSegmentDurationSec: 5.5,
      sampleSentenceJa: "最近はリモートワークが普及しつつあります。",
      sampleSentenceVi: "Gần đây hình thức làm việc từ xa đang dần trở nên phổ biến.",
    },
  },
  N2: {
    code: "N2",
    colorName: "Xanh biển (Sky)",
    hex: "#0EA5E9",
    badgeBg: "bg-sky-500/15",
    badgeText: "text-sky-700 dark:text-sky-300",
    badgeBorder: "border-sky-400/40",
    cardBg: "bg-sky-50/70 dark:bg-sky-950/20",
    cardBorder: "border-sky-200 dark:border-sky-900/60",
    activeRing: "ring-2 ring-sky-500 shadow-md shadow-sky-500/20",
    activeGlow: "border-sky-500 dark:border-sky-500",
    barColor: "bg-sky-500",
    milestoneJa: "上級",
    milestoneLabel: "Trung cao cấp (Thương mại)",
    progressPercent: 80,
    stepNumber: 4,
    curatorGuide: {
      videoGenres: ["Thời sự NHK News", "Talkshow doanh nghiệp", "Phim tài liệu chuyên đề"],
      speechRateDesc: "Nhịp điệu nhanh, văn phong chính luận, kính ngữ Keigo và thành ngữ",
      maxSegmentDurationSec: 6.0,
      sampleSentenceJa: "景気回復に伴い、企業の設備投資が増加傾向にある。",
      sampleSentenceVi: "Cùng với sự phục hồi kinh tế, vốn đầu tư trang thiết bị của doanh nghiệp đang có xu hướng tăng.",
    },
  },
  N1: {
    code: "N1",
    colorName: "Tím (Purple)",
    hex: "#8B5CF6",
    badgeBg: "bg-purple-500/15",
    badgeText: "text-purple-700 dark:text-purple-300",
    badgeBorder: "border-purple-400/40",
    cardBg: "bg-purple-50/70 dark:bg-purple-950/20",
    cardBorder: "border-purple-200 dark:border-purple-900/60",
    activeRing: "ring-2 ring-purple-500 shadow-md shadow-purple-500/20",
    activeGlow: "border-purple-500 dark:border-purple-500",
    barColor: "bg-purple-500",
    milestoneJa: "最上級",
    milestoneLabel: "Cao cấp chuyên sâu (Bản ngữ)",
    progressPercent: 100,
    stepNumber: 5,
    curatorGuide: {
      videoGenres: ["Diễn thuyết học thuật TEDx", "Tranh luận xã hội sâu sắc", "Kịch nói & phóng sự phê bình"],
      speechRateDesc: "Tốc độ nhanh, hàm súc, ẩn dụ tinh tế, ngữ cảnh triết học trừu tượng",
      maxSegmentDurationSec: 7.0,
      sampleSentenceJa: "時代の変遷を顧みるに、技術革新の波は止まることを知らない。",
      sampleSentenceVi: "Nhìn lại sự biến thiên của thời đại, làn sóng đổi mới công nghệ không hề có dấu hiệu dừng lại.",
    },
  },
};

// ─── Initial Mock Data with Learner Metrics (Immersion Hours & Shadowing) ─────

const INITIAL_PROFICIENCY_LEVELS: ProficiencyLevelRecord[] = [
  {
    id: "pl-n5",
    jlptLevel: "N5",
    cefrEquivalent: "A1",
    title: "Sơ cấp nhập môn (Beginner)",
    descriptionVi:
      "Hiểu được các câu đơn giản, bảng chữ cái Hiragana/Katakana và các tình huống giao tiếp đời sống hàng ngày diễn ra chậm rãi, rõ ràng.",
    descriptionJa:
      "基本的な日本語（ひらがな・カタカナ・日常生活で用いられる基本的な漢字）を理解できる。ゆっくり話されれば簡単な挨拶や日常表現を把握できる。",
    targetVocabCount: 800,
    targetKanjiCount: 103,
    grammarPointsCount: 75,
    recommendedAudioSpeedWpm: 100,
    requiredImmersionHours: 150,
    requiredShadowingCount: 15,
    learnerCount: 3420,
    status: "active",
    canDoStatements: [
      "Hiểu lời nói ngắn gọn, phát âm chậm và rõ ràng trong lớp học hoặc sinh hoạt thường nhật.",
      "Đọc hiểu được biển báo, menu đơn giản và câu ngắn viết bằng Hiragana/Katakana kèm Hán tự cơ bản.",
      "Tự giới thiệu bản thân, hỏi đường và mua sắm trong các tình huống cơ bản nhất.",
    ],
  },
  {
    id: "pl-n4",
    jlptLevel: "N4",
    cefrEquivalent: "A2",
    title: "Sơ cấp nâng cao (Elementary)",
    descriptionVi:
      "Hiểu tiếng Nhật trong các chủ đề quen thuộc hàng ngày và đối thoại với tốc độ vừa phải, biết kết nối câu bằng liên từ căn bản.",
    descriptionJa:
      "基本的な日本語を理解することができる。日常的な場面で使われる身近な会話を聞き取り、短い文章の意味を把握できる。",
    targetVocabCount: 1500,
    targetKanjiCount: 300,
    grammarPointsCount: 130,
    recommendedAudioSpeedWpm: 125,
    requiredImmersionHours: 300,
    requiredShadowingCount: 30,
    learnerCount: 2150,
    status: "active",
    canDoStatements: [
      "Hiểu nội dung cuộc hội thoại thường ngày khi người nói dùng từ ngữ quen thuộc và phát âm rõ ràng.",
      "Đọc hiểu các đoạn văn ngắn về sinh hoạt thường nhật, thông báo hướng dẫn tại nhà ga hoặc trường học.",
      "Mô tả thói quen, kế hoạch tương lai và diễn đạt cảm nghĩ đơn giản.",
    ],
  },
  {
    id: "pl-n3",
    jlptLevel: "N3",
    cefrEquivalent: "B1",
    title: "Trung cấp (Intermediate - Cầu nối)",
    descriptionVi:
      "Cầu nối quan trọng giữa sơ cấp và cao cấp. Hiểu được tiếng Nhật sử dụng trong các tình huống thực tế thường nhật ở mức độ tự nhiên.",
    descriptionJa:
      "日常的な場面で使われる日本語をある程度理解することができる。少し難度の高い文章でも、言い換えや要約があれば大意を掴める。",
    targetVocabCount: 3750,
    targetKanjiCount: 650,
    grammarPointsCount: 185,
    recommendedAudioSpeedWpm: 155,
    requiredImmersionHours: 450,
    requiredShadowingCount: 50,
    learnerCount: 1840,
    status: "active",
    canDoStatements: [
      "Bắt kịp mạch hội thoại tự nhiên trong đời sống với tốc độ gần chuẩn bản ngữ.",
      "Nắm bắt được đại ý bài báo ngắn, bản tin thời tiết và thông báo chi tiết trong công việc.",
      "Diễn đạt quan điểm cá nhân, so sánh các giải pháp và trao đổi thông tin linh hoạt.",
    ],
  },
  {
    id: "pl-n2",
    jlptLevel: "N2",
    cefrEquivalent: "B2",
    title: "Trung cao cấp (Upper Intermediate)",
    descriptionVi:
      "Hiểu tiếng Nhật trong nhiều hoàn cảnh thực tế đa dạng, đọc hiểu bài viết có chiều sâu và làm việc thành thạo trong môi trường doanh nghiệp Nhật Bản.",
    descriptionJa:
      "日常的な場面で使われる日本語の理解に加え、より幅広い場面で使われる日本語をある程度理解できる。論理的な構成を持つ文章を読解できる。",
    targetVocabCount: 6000,
    targetKanjiCount: 1000,
    grammarPointsCount: 220,
    recommendedAudioSpeedWpm: 185,
    requiredImmersionHours: 600,
    requiredShadowingCount: 80,
    learnerCount: 920,
    status: "active",
    canDoStatements: [
      "Hiểu các bản tin truyền hình, podcast, bài phỏng vấn với tốc độ nói tự nhiên của người bản ngữ.",
      "Đọc hiểu bài luận, phóng sự, tài liệu nghiệp vụ công ty mà không gặp trở ngại lớn về từ vựng.",
      "Thuyết trình, đàm phán và trao đổi chuyên môn lưu loát trong công việc.",
    ],
  },
  {
    id: "pl-n1",
    jlptLevel: "N1",
    cefrEquivalent: "C1",
    title: "Cao cấp chuyên sâu (Advanced / Fluent)",
    descriptionVi:
      "Hiểu tiếng Nhật trong mọi hoàn cảnh phức tạp, văn phong trừu tượng, sắc thái biểu cảm tinh tế và ứng dụng trọn vẹn trong nghiên cứu khoa học hoặc học thuật.",
    descriptionJa:
      "幅広い場面で使われる日本語を理解することができる。複雑な論理構造や高度に抽象的な文章も正確に把握し、繊細なニュアンスまで汲み取れる。",
    targetVocabCount: 10000,
    targetKanjiCount: 2136,
    grammarPointsCount: 280,
    recommendedAudioSpeedWpm: 210,
    requiredImmersionHours: 900,
    requiredShadowingCount: 120,
    learnerCount: 310,
    status: "active",
    canDoStatements: [
      "Hiểu toàn diện các bài giảng chuyên ngành, kịch bản phim, tin tức phân tích chính trị xã hội.",
      "Thẩm thấu văn phong trừu tượng, tiểu thuyết, thành ngữ cổ điển và sắc thái hoán dụ tinh tế.",
      "Làm chủ đối thoại thương mại cấp cao, đàm phán hợp đồng phức tạp và xử lý tình huống bằng kính ngữ Keigo hoàn hảo.",
    ],
  },
];

// ─── Modal: Edit Level ────────────────────────────────────────────────────────

interface EditModalProps {
  isOpen: boolean;
  record: ProficiencyLevelRecord | null;
  onClose: () => void;
  onSave: (updated: ProficiencyLevelRecord) => void;
}

const EditLevelModal: React.FC<EditModalProps> = ({ isOpen, record, onClose, onSave }) => {
  const [formData, setFormData] = useState<ProficiencyLevelRecord | null>(record);

  React.useEffect(() => {
    setFormData(record);
  }, [record]);

  if (!isOpen || !formData) return null;

  const theme = LEVEL_THEMES[formData.jlptLevel];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData) onSave(formData);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#151f28] rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-md text-xs font-black font-mono border ${theme.badgeBg} ${theme.badgeText} ${theme.badgeBorder}`}
            >
              JLPT {formData.jlptLevel}
            </span>
            <span className="px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono">
              CEFR: {formData.cefrEquivalent}
            </span>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Hiệu chỉnh Tiêu chuẩn Cấp độ
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Tiêu đề định vị (Title)
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Từ vựng mục tiêu (Số lượng)
              </label>
              <input
                type="number"
                value={formData.targetVocabCount}
                onChange={(e) =>
                  setFormData({ ...formData, targetVocabCount: Number(e.target.value) })
                }
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Hán tự Kanji mục tiêu
              </label>
              <input
                type="number"
                value={formData.targetKanjiCount}
                onChange={(e) =>
                  setFormData({ ...formData, targetKanjiCount: Number(e.target.value) })
                }
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Số mẫu ngữ pháp
              </label>
              <input
                type="number"
                value={formData.grammarPointsCount}
                onChange={(e) =>
                  setFormData({ ...formData, grammarPointsCount: Number(e.target.value) })
                }
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Tốc độ âm thanh (WPM)
              </label>
              <input
                type="number"
                value={formData.recommendedAudioSpeedWpm}
                onChange={(e) =>
                  setFormData({ ...formData, recommendedAudioSpeedWpm: Number(e.target.value) })
                }
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                required
              />
            </div>
          </div>

          {/* Learner Progress Benchmarks: Immersion Hours & Shadowing */}
          <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-800">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Giờ học tích lũy (Immersion)
              </label>
              <input
                type="number"
                value={formData.requiredImmersionHours || 150}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    requiredImmersionHours: Number(e.target.value),
                  })
                }
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Lượt luyện nói Shadowing
              </label>
              <input
                type="number"
                value={formData.requiredShadowingCount || 15}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    requiredShadowingCount: Number(e.target.value),
                  })
                }
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Mô tả năng lực (Tiếng Việt)
            </label>
            <textarea
              rows={2}
              value={formData.descriptionVi}
              onChange={(e) => setFormData({ ...formData, descriptionVi: e.target.value })}
              className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Mô tả năng lực (Tiếng Nhật)
            </label>
            <textarea
              rows={2}
              value={formData.descriptionJa}
              onChange={(e) => setFormData({ ...formData, descriptionJa: e.target.value })}
              className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] font-japanese"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Trạng thái áp dụng
            </label>
            <select
              value={formData.status}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  status: e.target.value as "active" | "draft" | "deprecated",
                })
              }
              className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
            >
              <option value="active">Đang áp dụng (Active)</option>
              <option value="draft">Bản nháp (Draft)</option>
              <option value="deprecated">Ngừng áp dụng (Deprecated)</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-sm transition-colors"
            >
              Lưu thay đổi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Modal: Import Master Data for Proficiency Tab ────────────────────────────

interface ImportProficiencyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (importedLevels: ProficiencyLevelRecord[]) => void;
}

const ImportProficiencyModal: React.FC<ImportProficiencyModalProps> = ({
  isOpen,
  onClose,
  onImport,
}) => {
  const [jsonText, setJsonText] = useState("");
  const [parseError, setParseError] = useState<string | null>(null);
  const [previewCount, setPreviewCount] = useState<number | null>(null);

  if (!isOpen) return null;

  const handleValidate = (text: string) => {
    setJsonText(text);
    setParseError(null);
    setPreviewCount(null);
    if (!text.trim()) return;

    try {
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed) ? parsed : parsed.levels || parsed.proficiencyLevels;
      if (!Array.isArray(list)) {
        setParseError("JSON không chứa danh sách cấp độ hợp lệ (mảng hoặc trường 'levels').");
        return;
      }
      setPreviewCount(list.length);
    } catch (err: unknown) {
      setParseError(`Lỗi cú pháp JSON: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleApply = () => {
    if (!jsonText.trim()) return;
    try {
      const parsed = JSON.parse(jsonText);
      const list = Array.isArray(parsed) ? parsed : parsed.levels || parsed.proficiencyLevels;
      if (Array.isArray(list) && list.length > 0) {
        onImport(list as ProficiencyLevelRecord[]);
        onClose();
      }
    } catch (err: unknown) {
      setParseError(`Lỗi cú pháp: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleLoadSample = () => {
    const sample = JSON.stringify(INITIAL_PROFICIENCY_LEVELS, null, 2);
    handleValidate(sample);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#151f28] rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <FileJson className="w-5 h-5 text-[#5B8267]" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Nhập Master Data Cấp độ JLPT
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300">
          Dán nội dung tệp JSON chuẩn hóa cấp độ năng lực JLPT để đồng bộ nhanh vào hệ thống quản trị:
        </p>

        <div className="relative">
          <textarea
            rows={8}
            value={jsonText}
            onChange={(e) => handleValidate(e.target.value)}
            placeholder='[\n  {\n    "id": "pl-n5",\n    "jlptLevel": "N5",\n    "targetVocabCount": 800,\n    ...\n  }\n]'
            className="w-full text-xs font-mono p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
          />
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handleLoadSample}
            className="text-xs font-semibold text-[#5B8267] hover:underline"
          >
            Nạp dữ liệu mẫu 5 cấp độ chuẩn (Load Default Sample)
          </button>
          {previewCount !== null && (
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
              ✓ Hợp lệ ({previewCount} cấp độ)
            </span>
          )}
        </div>

        {parseError && (
          <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{parseError}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={!previewCount}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white disabled:opacity-50 transition-colors shadow-sm"
          >
            Đồng bộ dữ liệu
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

export const LinguisticsProficiencyTab: React.FC = () => {
  const [levels, setLevels] = useState<ProficiencyLevelRecord[]>(INITIAL_PROFICIENCY_LEVELS);
  // User request: static page, no level switcher dropdown/buttons.
  // Inspection is driven by Hover OR Click on the interactive HTML graph.
  const [pinnedLevelId, setPinnedLevelId] = useState<string>("pl-n5");
  const [hoveredLevelId, setHoveredLevelId] = useState<string | null>(null);

  const [editingRecord, setEditingRecord] = useState<ProficiencyLevelRecord | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  // Active level: if hovered, preview hovered; otherwise fallback to pinned
  const activeLevel = useMemo(() => {
    const targetId = hoveredLevelId || pinnedLevelId;
    return levels.find((l) => l.id === targetId) || levels[0];
  }, [levels, hoveredLevelId, pinnedLevelId]);

  const activeTheme = useMemo(() => {
    return LEVEL_THEMES[activeLevel.jlptLevel];
  }, [activeLevel]);

  // Total learners count across all levels
  const totalLearners = useMemo(() => {
    return levels.reduce((acc, l) => acc + (l.learnerCount || 0), 0);
  }, [levels]);

  // Tab-level Export Master Data JSON
  const handleExportJson = useCallback(() => {
    const exportPayload = {
      module: "Rakushu JLPT Proficiency Level Standards & Learner Benchmarks",
      schemaVersion: "2.5.0",
      exportedAt: new Date().toISOString(),
      standard: "JLPT Japanese-Language Proficiency Test & CEFR Equivalence",
      totalLevels: levels.length,
      totalActiveLearners: totalLearners,
      completionFormula: "Round((min(1, totalImmersionHours / requiredHours) * 0.5 + min(1, totalVocabLearned / vocabCount) * 0.5) * 100)",
      levels: levels.map((lvl) => ({
        ...lvl,
        theme: LEVEL_THEMES[lvl.jlptLevel],
      })),
    };

    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rakushu-jlpt-standards-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("Đã xuất tệp Master Data JLPT thành công!");
  }, [levels, totalLearners, showToast]);

  const handleSaveModal = (updated: ProficiencyLevelRecord) => {
    setLevels((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    setEditingRecord(null);
    showToast(`Đã lưu cập nhật tiêu chuẩn JLPT ${updated.jlptLevel}!`);
  };

  const handleImportSuccess = (imported: ProficiencyLevelRecord[]) => {
    setLevels(imported);
    showToast(`Đã nạp thành công ${imported.length} cấp độ chuẩn hóa!`);
  };

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg bg-[#5B8267] text-white text-xs font-semibold animate-in fade-in slide-in-from-bottom-2">
          <Check className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── Sub-header / Tab-level Master Action Bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#151f28] p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-[#5B8267]" />
              Tiêu chuẩn Cấp độ Năng lực JLPT (N5 → N1)
            </h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30 font-medium">
              5 Bậc Chuẩn hóa
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Khung chuẩn mực từ vựng, Hán tự, ngữ pháp, giờ học và nhịp độ âm thanh phục vụ phân loại video &amp; thuật toán học tập SRS
          </p>
        </div>

        {/* Tab-level JSON Import/Export Buttons */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm"
            title="Xuất Master Data JLPT dạng JSON"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Xuất JSON</span>
          </button>
          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white transition-colors shadow-sm"
            title="Nhập cấu hình Master Data JLPT từ JSON"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Nhập Master Data</span>
          </button>
        </div>
      </div>

      {/* ── SECTION 1: Interactive HTML Progression Graph ───────────────────── */}
      {/* Thoroughly designed interactive ladder: N5 (Hồng) -> N4 (Vàng) -> N3 (Xanh lá) -> N2 (Xanh biển) -> N1 (Tím) */}
      <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#5B8267]" />
              Đồ thị Lộ trình Năng lực JLPT (Linguistic Progression Graph)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Rê chuột (Hover) hoặc Bấm (Click) vào từng bậc cấp độ bên dưới để xem hồ sơ năng lực chi tiết
            </p>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono">
            <span>Đang ghim:</span>
            <span
              className={`px-2 py-0.5 rounded font-bold border ${activeTheme.badgeBg} ${activeTheme.badgeText} ${activeTheme.badgeBorder}`}
            >
              JLPT {activeLevel.jlptLevel} • {activeTheme.colorName}
            </span>
            {hoveredLevelId && hoveredLevelId !== pinnedLevelId && (
              <span className="text-[10px] text-slate-400 italic">(Đang xem lướt)</span>
            )}
          </div>
        </div>

        {/* ── Visual Progression Track: 5 Stepped Cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 pt-2">
          {levels.map((lvl) => {
            const theme = LEVEL_THEMES[lvl.jlptLevel];
            const isPinned = pinnedLevelId === lvl.id;
            const isHovered = hoveredLevelId === lvl.id;
            const isActive = activeLevel.id === lvl.id;

            return (
              <div
                key={lvl.id}
                onMouseEnter={() => setHoveredLevelId(lvl.id)}
                onMouseLeave={() => setHoveredLevelId(null)}
                onClick={() => {
                  setPinnedLevelId(lvl.id);
                  showToast(`Đã ghim hiển thị cấp độ JLPT ${lvl.jlptLevel}`);
                }}
                className={`relative rounded-xl border p-4 cursor-pointer transition-all duration-200 select-none flex flex-col justify-between ${
                  theme.cardBg
                } ${
                  isActive
                    ? `${theme.activeGlow} ${theme.activeRing} scale-[1.02] z-10 bg-white dark:bg-[#1a2530]`
                    : `${theme.cardBorder} hover:border-slate-400 dark:hover:border-slate-600 hover:shadow-md opacity-90 hover:opacity-100`
                }`}
              >
                {/* Pin / Inspect indicator badge */}
                <div className="flex items-center justify-between gap-1 mb-3">
                  <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Bậc {theme.stepNumber}/5
                  </span>
                  {isPinned ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                      <Pin className="w-2.5 h-2.5 fill-current" />
                      Đã ghim
                    </span>
                  ) : isHovered ? (
                    <span className="text-[10px] font-medium text-slate-400 italic">
                      Xem lướt
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400">Click ghim</span>
                  )}
                </div>

                {/* Level Title & Japanese Tag */}
                <div className="space-y-1 mb-4">
                  <div className="flex items-center gap-2">
                    <span
                      className="text-2xl font-black font-mono tracking-tight"
                      style={{ color: theme.hex }}
                    >
                      {lvl.jlptLevel}
                    </span>
                    <span className="text-xs font-japanese font-medium px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-slate-700 dark:text-slate-200">
                      {theme.milestoneJa}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 line-clamp-1">
                    {theme.milestoneLabel}
                  </div>
                </div>

                {/* Core Benchmark Chips */}
                <div className="space-y-1.5 text-[11px] font-mono border-t border-black/5 dark:border-white/10 pt-2.5 mb-3 text-slate-600 dark:text-slate-300">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 text-[10px]">Từ vựng:</span>
                    <span className="font-bold">~{lvl.targetVocabCount.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 text-[10px]">Hán tự:</span>
                    <span className="font-bold">~{lvl.targetKanjiCount.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 text-[10px]">Giờ học:</span>
                    <span className="font-bold">{lvl.requiredImmersionHours || 150}h</span>
                  </div>
                </div>

                {/* Progress mastery gauge bar */}
                <div className="space-y-1 pt-1">
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                    <span>Mức độ làm chủ</span>
                    <span>{theme.progressPercent}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${theme.barColor}`}
                      style={{ width: `${theme.progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Progression Bridge Hint */}
        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 px-1">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" /> N5 (Sơ cấp nhập môn)
            <ArrowRight className="w-3 h-3 text-slate-400" />
            <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" /> N4
            <ArrowRight className="w-3 h-3 text-slate-400" />
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> N3
            <ArrowRight className="w-3 h-3 text-slate-400" />
            <span className="w-2 h-2 rounded-full bg-sky-500 inline-block" /> N2
            <ArrowRight className="w-3 h-3 text-slate-400" />
            <span className="w-2 h-2 rounded-full bg-purple-500 inline-block" /> N1 (Bản ngữ chuyên sâu)
          </span>
          <span className="italic hidden md:inline">
            * Màu sắc: N5 Hồng • N4 Vàng • N3 Xanh lá • N2 Xanh biển • N1 Tím
          </span>
        </div>
      </div>

      {/* ── SECTION 2: Dynamic Detail Inspection Panel ───────────────────────── */}
      {/* Live sync with hovered or clicked level */}
      <div
        className={`bg-white dark:bg-[#151f28] rounded-xl border p-5 sm:p-6 space-y-6 shadow-sm transition-all duration-300 relative overflow-hidden ${
          activeTheme.cardBorder
        }`}
      >
        {/* Top colored accent bar matching active level */}
        <div
          className={`absolute top-0 left-0 right-0 h-1.5 ${activeTheme.barColor}`}
        />

        {/* Header of Active Level Card */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span
                className={`px-3 py-1 rounded-md text-base font-black font-mono border ${activeTheme.badgeBg} ${activeTheme.badgeText} ${activeTheme.badgeBorder}`}
              >
                JLPT {activeLevel.jlptLevel}
              </span>
              <span className="px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-mono">
                CEFR: {activeLevel.cefrEquivalent}
              </span>
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                {activeLevel.title}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-japanese font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                {activeTheme.milestoneJa}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                <CheckCircle2 className="w-3 h-3" />
                Chuẩn hóa hoạt động ({activeLevel.status})
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed max-w-4xl">
              {activeLevel.descriptionVi}
            </p>

            <p
              className="text-xs text-slate-500 dark:text-slate-400 font-japanese font-serif"
              style={{ lineHeight: 2.0 }}
            >
              {activeLevel.descriptionJa}
            </p>
          </div>

          <button
            onClick={() => setEditingRecord(activeLevel)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-[#5B8267]/10 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors border border-slate-200 dark:border-slate-700 self-start shrink-0"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Hiệu chỉnh chỉ số</span>
          </button>
        </div>

        {/* Core Numerical Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 space-y-1">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              Từ vựng mục tiêu
            </span>
            <div className="flex items-baseline gap-1">
              <span
                className="text-2xl font-black font-mono"
                style={{ color: activeTheme.hex }}
              >
                {activeLevel.targetVocabCount.toLocaleString()}
              </span>
              <span className="text-xs text-slate-400">từ</span>
            </div>
            <span className="text-[10px] text-slate-400 block">vốn từ tích lũy chuẩn</span>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 space-y-1">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              Hán tự Kanji
            </span>
            <div className="flex items-baseline gap-1">
              <span
                className="text-2xl font-black font-mono"
                style={{ color: activeTheme.hex }}
              >
                {activeLevel.targetKanjiCount.toLocaleString()}
              </span>
              <span className="text-xs text-slate-400">chữ</span>
            </div>
            <span className="text-[10px] text-slate-400 block">Hán tự thường dụng (Joyo)</span>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 space-y-1">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              Giờ học tích lũy (Immersion)
            </span>
            <div className="flex items-baseline gap-1">
              <span
                className="text-2xl font-black font-mono"
                style={{ color: activeTheme.hex }}
              >
                {activeLevel.requiredImmersionHours || 150}
              </span>
              <span className="text-xs text-slate-400">giờ</span>
            </div>
            <span className="text-[10px] text-slate-400 block">tắm ngôn ngữ qua video</span>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 space-y-1">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              Tốc độ Whisper (Audio)
            </span>
            <div className="flex items-baseline gap-1">
              <span
                className="text-2xl font-black font-mono"
                style={{ color: activeTheme.hex }}
              >
                {activeLevel.recommendedAudioSpeedWpm}
              </span>
              <span className="text-xs font-mono text-slate-400">WPM</span>
            </div>
            <span className="text-[10px] text-slate-400 block">từ / phút (chuẩn bóc tách)</span>
          </div>
        </div>

        {/* Can-do Statements Checklist & Curator Guidelines (Two Columns) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Column 1: Can-do Statements */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#5B8267]" />
              Tiêu chuẩn Năng lực Thực hành (Can-do Statements)
            </h4>
            <div className="space-y-2">
              {activeLevel.canDoStatements.map((statement, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/60 dark:border-slate-800"
                >
                  <span
                    className="w-5 h-5 rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5"
                    style={{ backgroundColor: activeTheme.hex }}
                  >
                    {idx + 1}
                  </span>
                  <span className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                    {statement}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Column 2: Video Curator Production Guide */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#5B8267]" />
              Hướng dẫn Tuyển chọn Video cho Curator (Curator Guideline)
            </h4>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200/60 dark:border-slate-800 space-y-3 text-xs">
              <div>
                <span className="text-slate-400 text-[11px] block mb-1">
                  Thể loại video khuyến nghị:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {activeTheme.curatorGuide.videoGenres.map((g, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-slate-400 text-[11px] block mb-0.5">
                  Đặc tính phát âm &amp; phụ đề:
                </span>
                <p className="text-slate-700 dark:text-slate-300">
                  {activeTheme.curatorGuide.speechRateDesc} (Khuyến nghị phân đoạn tối đa{" "}
                  <strong className="font-mono">{activeTheme.curatorGuide.maxSegmentDurationSec}s</strong>/câu).
                </p>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                <span className="text-slate-400 text-[11px] block mb-1">
                  Câu ví dụ tiêu biểu trình độ:
                </span>
                <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                  <p
                    className="font-japanese font-medium text-slate-900 dark:text-white"
                    style={{ lineHeight: 2.0 }}
                  >
                    {activeTheme.curatorGuide.sampleSentenceJa}
                  </p>
                  <p className="text-[11px] text-slate-500 italic">
                    &quot;{activeTheme.curatorGuide.sampleSentenceVi}&quot;
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── SECTION 3: TỔNG QUAN ĐỊNH MỨC LEVEL CHO NGƯỜI DÙNG & TIẾN ĐỘ HỌC VIÊN ── */}
      {/* Master Progression Overview for Learners, Database mapping & Calculation Engine */}
      <div className="space-y-6 pt-2">
        {/* Sub-header của Khối Tổng Level Người Dùng */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white dark:bg-[#151f28] p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#5B8267]" />
              Tổng quan Định mức Level cho Người dùng (Learner Level Benchmarks &amp; Overview)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Bảng đối chiếu định mức 5 cấp độ áp dụng cho toàn bộ học viên, công thức tính toán % hoàn thành và phân bổ người học trên nền tảng
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap text-xs">
            <span className="px-2.5 py-1 rounded-md bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30 font-semibold font-mono">
              {totalLearners.toLocaleString()} Học viên
            </span>
            <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono">
              Trọng số 50-50
            </span>
          </div>
        </div>

        {/* 1. BẢNG ĐỐI CHIẾU LỘ TRÌNH NĂNG LỰC TOÀN DIỆN (N5 → N1) */}
        <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-[#5B8267]" />
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Bảng Đối chiếu Lộ trình Năng lực Toàn diện (N5 → N1)
              </h4>
            </div>
            <span className="text-xs text-slate-400 font-mono">5/5 Cột mốc Chuẩn hóa</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0e161e] text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-3.5">Cấp độ JLPT</th>
                  <th className="py-3 px-3.5">CEFR Tương đương</th>
                  <th className="py-3 px-3.5">Mô tả định hướng năng lực</th>
                  <th className="py-3 px-3 font-mono">Từ vựng cốt lõi</th>
                  <th className="py-3 px-3 font-mono">Hán tự Kanji</th>
                  <th className="py-3 px-3 font-mono">Điểm ngữ pháp</th>
                  <th className="py-3 px-3 font-mono">Tốc độ (WPM)</th>
                  <th className="py-3 px-3 font-mono text-[#5B8267]">Giờ học (Immersion)</th>
                  <th className="py-3 px-3 font-mono text-amber-600">Shadowing</th>
                  <th className="py-3 px-3 font-mono">Học viên</th>
                  <th className="py-3 px-3 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {levels.map((lvl) => {
                  const theme = LEVEL_THEMES[lvl.jlptLevel];
                  const isActive = activeLevel.id === lvl.id;
                  const learnerPercent = totalLearners > 0
                    ? Math.round(((lvl.learnerCount || 0) / totalLearners) * 100)
                    : 0;

                  return (
                    <tr
                      key={lvl.id}
                      onClick={() => {
                        setPinnedLevelId(lvl.id);
                        showToast(`Đã chọn xem cấp độ JLPT ${lvl.jlptLevel}`);
                      }}
                      className={`cursor-pointer transition-colors ${
                        isActive
                          ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/15 font-medium"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-200"
                      }`}
                    >
                      <td className="py-3.5 px-3.5 font-mono">
                        <span
                          className={`px-2.5 py-1 rounded font-black border ${theme.badgeBg} ${theme.badgeText} ${theme.badgeBorder}`}
                        >
                          {lvl.jlptLevel}
                        </span>
                      </td>
                      <td className="py-3.5 px-3.5 font-mono font-bold text-slate-700 dark:text-slate-300">
                        {lvl.cefrEquivalent}
                      </td>
                      <td className="py-3.5 px-3.5 max-w-xs text-slate-700 dark:text-slate-300">
                        <span className="font-semibold">{lvl.title}</span>
                      </td>
                      <td className="py-3.5 px-3 font-mono text-[#5B8267] dark:text-[#7ba989] font-bold">
                        {lvl.targetVocabCount.toLocaleString()} từ
                      </td>
                      <td className="py-3.5 px-3 font-mono font-semibold">
                        {lvl.targetKanjiCount.toLocaleString()} chữ
                      </td>
                      <td className="py-3.5 px-3 font-mono text-slate-500">
                        {lvl.grammarPointsCount} mẫu
                      </td>
                      <td className="py-3.5 px-3 font-mono">
                        {lvl.recommendedAudioSpeedWpm} WPM
                      </td>
                      <td className="py-3.5 px-3 font-mono font-bold text-[#5B8267] dark:text-[#7ba989]">
                        {lvl.requiredImmersionHours || 150} giờ
                      </td>
                      <td className="py-3.5 px-3 font-mono font-semibold text-amber-600 dark:text-amber-400">
                        {lvl.requiredShadowingCount || 15} lần
                      </td>
                      <td className="py-3.5 px-3 font-mono">
                        <span className="font-bold">{(lvl.learnerCount || 0).toLocaleString()}</span>
                        <span className="text-[10px] text-slate-400 ml-1">({learnerPercent}%)</span>
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingRecord(lvl);
                          }}
                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors"
                          title="Hiệu chỉnh chỉ số cấp độ"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* 2. CƠ CHẾ TÍNH TOÁN % TIẾN ĐỘ LEVEL & THỐNG KÊ PHÂN BỔ (2 Columns) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Column A: Thuật toán & Công thức tính toán 50-50 */}
          <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <Calculator className="w-4 h-4 text-[#5B8267]" />
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Công thức Hệ thống Tính % Hoàn thành Level của Học viên
              </h4>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Hệ thống áp dụng <strong>trọng số 50-50</strong> cân bằng giữa thời gian tắm ngôn ngữ thực tế (Immersion Hours) và số từ vựng đã nắm vững trong SRS Flashcard:
            </p>

            {/* Formula Block */}
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-800 space-y-2 font-mono text-xs text-slate-800 dark:text-slate-200">
              <div className="text-[11px] text-slate-500 font-sans font-semibold">
                • Tỷ lệ giờ học = min(1, totalImmersionHours / requiredHours)
              </div>
              <div className="text-[11px] text-slate-500 font-sans font-semibold">
                • Tỷ lệ từ vựng = min(1, totalVocabLearned / vocabCount)
              </div>
              <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800 text-[#5B8267] dark:text-[#7ba989] font-bold text-xs sm:text-sm">
                Độ hoàn thành (%) = Round((Tỷ lệ giờ học × 0.5 + Tỷ lệ từ vựng × 0.5) × 100%)
              </div>
            </div>

            {/* 3 Metrics Breakdown */}
            <div className="space-y-2.5 pt-1 text-xs">
              <div className="flex items-start gap-2">
                <Clock className="w-3.5 h-3.5 text-[#5B8267] mt-0.5 shrink-0" />
                <div>
                  <strong className="text-slate-800 dark:text-slate-200">1. Thời gian học tích lũy (Immersion Hours):</strong>
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px] mt-0.5">
                    N5 (150h) → N4 (300h) → N3 (450h) → N2 (600h) → N1 (900h) qua xem video phụ đề và tương tác câu thoại.
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <BookOpen className="w-3.5 h-3.5 text-[#2E90D9] mt-0.5 shrink-0" />
                <div>
                  <strong className="text-slate-800 dark:text-slate-200">2. Từ vựng đã nắm vững (Vocab Learned):</strong>
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px] mt-0.5">
                    Được tích lũy tự động khi học viên ôn tập Spaced Repetition (SRS Flashcards) đạt trạng thái Mastered.
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Users className="w-3.5 h-3.5 text-amber-500 mt-0.5 shrink-0" />
                <div>
                  <strong className="text-slate-800 dark:text-slate-200">3. Luyện nói Shadowing cùng học viên (Collaborative Imitation):</strong>
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px] mt-0.5">
                    N5 (15 lần) → N4 (30 lần) → N3 (50 lần) → N2 (80 lần) → N1 (120 lần) rèn luyện phản xạ ngữ điệu tự nhiên.
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Column B: Phân bổ học viên theo cấp độ toàn nền tảng */}
          <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#5B8267]" />
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Phân bổ Học viên theo Cột Mốc Năng lực (Platform Learner Distribution)
                  </h4>
                </div>
                <span className="text-xs font-mono font-bold text-[#5B8267]">
                  {totalLearners.toLocaleString()} Users
                </span>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300">
                Thống kê tỷ lệ học viên đang tập trung ở các nấc thang cấp độ trên toàn hệ thống (đồng bộ với biểu đồ bậc thang trên trang hồ sơ học viên <code>/profile</code>):
              </p>

              {/* Combined Progress Bar */}
              <div className="space-y-1.5 pt-1">
                <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex shadow-inner">
                  {levels.map((lvl) => {
                    const theme = LEVEL_THEMES[lvl.jlptLevel];
                    const percent = totalLearners > 0 ? ((lvl.learnerCount || 0) / totalLearners) * 100 : 20;
                    return (
                      <div
                        key={lvl.id}
                        className={`${theme.barColor} transition-all duration-300`}
                        style={{ width: `${percent}%` }}
                        title={`${lvl.jlptLevel}: ${(lvl.learnerCount || 0).toLocaleString()} học viên (${Math.round(percent)}%)`}
                      />
                    );
                  })}
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                  <span>N5 (Sơ cấp)</span>
                  <span>N3 (Trung cấp)</span>
                  <span>N1 (Chuyên sâu)</span>
                </div>
              </div>

              {/* Detailed Breakdown List */}
              <div className="space-y-2 pt-2">
                {levels.map((lvl) => {
                  const theme = LEVEL_THEMES[lvl.jlptLevel];
                  const percent = totalLearners > 0
                    ? Math.round(((lvl.learnerCount || 0) / totalLearners) * 100)
                    : 0;

                  return (
                    <div
                      key={lvl.id}
                      className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/60 dark:border-slate-800"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: theme.hex }}
                        />
                        <span className="font-bold font-mono text-slate-800 dark:text-slate-200">
                          {lvl.jlptLevel} ({lvl.cefrEquivalent})
                        </span>
                        <span className="text-[11px] text-slate-500 font-japanese">
                          {theme.milestoneJa}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 font-mono">
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {(lvl.learnerCount || 0).toLocaleString()}
                        </span>
                        <span className="text-slate-400 text-[11px]">học viên</span>
                        <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-black/5 dark:bg-white/10">
                          {percent}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Database ERD Link note */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Database className="w-3 h-3 text-[#5B8267]" />
                Kết nối: <code>profiles</code> ↔ <code>proficiency_levels</code>
              </span>
              <span className="font-mono">ERD Flow 2 &amp; 4</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Modals ── */}
      <EditLevelModal
        isOpen={!!editingRecord}
        record={editingRecord}
        onClose={() => setEditingRecord(null)}
        onSave={handleSaveModal}
      />

      <ImportProficiencyModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={handleImportSuccess}
      />
    </div>
  );
};
