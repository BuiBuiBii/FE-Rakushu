"use client";

import React, { useState, useMemo, useCallback, useEffect } from "react";
import Link from "next/link";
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
  Plus,
  Trash2,
  RefreshCw,
  Loader2,
} from "lucide-react";
import type { ProficiencyLevelRecord, JlptLevel } from "@/types/curator";
import { proficiencyLevelApi } from "@/api";
import type { ProficiencyLevelResponse } from "@/types/proficiency-level";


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
    colorName: "Xanh rêu (Moss)",
    hex: "#5B8267",
    badgeBg: "bg-[#5B8267]/12 dark:bg-[#5B8267]/25",
    badgeText: "text-[#3d654a] dark:text-[#b5dec0]",
    badgeBorder: "border-[#5B8267]/30 dark:border-[#7da78c]/45",
    cardBg: "bg-[#5B8267]/8 dark:bg-[#5B8267]/18",
    cardBorder: "border-[#5B8267]/25 dark:border-[#7da78c]/40",
    activeRing: "ring-2 ring-[#5B8267] shadow-md shadow-[#5B8267]/20",
    activeGlow: "border-[#5B8267] dark:border-[#7da78c]",
    barColor: "bg-[#5B8267] dark:bg-[#6b9678]",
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

// ─── Official JLPT vs CEFR Concordance Mapping (The Japan Foundation & JEES) ──
// Exactly matching official research mapping:
// N5 (80 pass mark) -> A1 (Pink #FF7FA7)
// N4 (90 pass mark) -> A2 (Yellow #FFCC00)
// N3 (95 pass mark) -> A2 (95-104 Yellow), B1 (104-180 Green #66CC44)
// N2 (90 pass mark) -> B1 (90-112 Green), B2 (112-180 Blue #66A3E0)
// N1 (100 pass mark) -> B2 (100-142 Blue), C1 (142-180 Purple #B84DFF)

export interface CefrSegmentDef {
  cefr: "A1" | "A2" | "B1" | "B2" | "C1";
  label: string;
  minScore: number;
  maxScore: number;
  bgColor: string;
  textColor: string;
  badgeBg: string;
  badgeText: string;
}

export interface JlptCefrColumnDef {
  level: JlptLevel;
  passMark: number;
  passMarkLabel: string;
  intermediateScoreText?: string;
  intermediateScoreValue?: number;
  segments: CefrSegmentDef[];
}

export const JLPT_CEFR_COLUMNS: Record<JlptLevel, JlptCefrColumnDef> = {
  N5: {
    level: "N5",
    passMark: 80,
    passMarkLabel: "80",
    segments: [
      {
        cefr: "A1",
        label: "A1",
        minScore: 80,
        maxScore: 180,
        bgColor: "bg-[#FF7FA7] dark:bg-[#fb7185]",
        textColor: "text-slate-900 font-extrabold",
        badgeBg: "bg-[#FF7FA7]/20",
        badgeText: "text-rose-700 dark:text-rose-300",
      },
    ],
  },
  N4: {
    level: "N4",
    passMark: 90,
    passMarkLabel: "90",
    segments: [
      {
        cefr: "A2",
        label: "A2",
        minScore: 90,
        maxScore: 180,
        bgColor: "bg-[#FFCC00] dark:bg-[#facc15]",
        textColor: "text-slate-900 font-extrabold",
        badgeBg: "bg-[#FFCC00]/20",
        badgeText: "text-amber-700 dark:text-amber-300",
      },
    ],
  },
  N3: {
    level: "N3",
    passMark: 95,
    passMarkLabel: "95",
    intermediateScoreText: "104 / 103",
    intermediateScoreValue: 104,
    segments: [
      {
        cefr: "A2",
        label: "A2",
        minScore: 95,
        maxScore: 104,
        bgColor: "bg-[#FFCC00] dark:bg-[#facc15]",
        textColor: "text-slate-900 font-bold",
        badgeBg: "bg-[#FFCC00]/20",
        badgeText: "text-amber-700 dark:text-amber-300",
      },
      {
        cefr: "B1",
        label: "B1",
        minScore: 104,
        maxScore: 180,
        bgColor: "bg-[#66CC44] dark:bg-[#4ade80]",
        textColor: "text-slate-900 font-extrabold",
        badgeBg: "bg-[#66CC44]/20",
        badgeText: "text-[#3d654a] dark:text-[#b5dec0]",
      },
    ],
  },
  N2: {
    level: "N2",
    passMark: 90,
    passMarkLabel: "90",
    intermediateScoreText: "112 / 111",
    intermediateScoreValue: 112,
    segments: [
      {
        cefr: "B1",
        label: "B1",
        minScore: 90,
        maxScore: 112,
        bgColor: "bg-[#66CC44] dark:bg-[#4ade80]",
        textColor: "text-slate-900 font-bold",
        badgeBg: "bg-[#66CC44]/20",
        badgeText: "text-[#3d654a] dark:text-[#b5dec0]",
      },
      {
        cefr: "B2",
        label: "B2",
        minScore: 112,
        maxScore: 180,
        bgColor: "bg-[#66A3E0] dark:bg-[#38bdf8]",
        textColor: "text-slate-900 font-extrabold",
        badgeBg: "bg-[#66A3E0]/20",
        badgeText: "text-sky-700 dark:text-sky-300",
      },
    ],
  },
  N1: {
    level: "N1",
    passMark: 100,
    passMarkLabel: "100",
    intermediateScoreText: "142 / 141",
    intermediateScoreValue: 142,
    segments: [
      {
        cefr: "B2",
        label: "B2",
        minScore: 100,
        maxScore: 142,
        bgColor: "bg-[#66A3E0] dark:bg-[#38bdf8]",
        textColor: "text-slate-900 font-bold",
        badgeBg: "bg-[#66A3E0]/20",
        badgeText: "text-sky-700 dark:text-sky-300",
      },
      {
        cefr: "C1",
        label: "C1",
        minScore: 142,
        maxScore: 180,
        bgColor: "bg-[#B84DFF] dark:bg-[#a855f7]",
        textColor: "text-white font-extrabold",
        badgeBg: "bg-[#B84DFF]/20",
        badgeText: "text-purple-700 dark:text-purple-300",
      },
    ],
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

// ─── Helper: Map Backend Proficiency Level to UI Record ───────────────────────

const mapBackendToProficiencyRecord = (item: ProficiencyLevelResponse): ProficiencyLevelRecord => {
  const code = (item.code || "").toUpperCase() as JlptLevel;
  const initial = INITIAL_PROFICIENCY_LEVELS.find(
    (l) => l.jlptLevel.toUpperCase() === code || l.id === item.id
  );

  return {
    id: item.id,
    jlptLevel: (code && ["N5", "N4", "N3", "N2", "N1"].includes(code) ? code : initial?.jlptLevel || "N5") as JlptLevel,
    cefrEquivalent: initial?.cefrEquivalent || "A1",
    title: item.name || initial?.title || `Cấp độ ${code}`,
    descriptionVi: item.description || initial?.descriptionVi || "",
    descriptionJa: item.japaneseName || initial?.descriptionJa || "",
    targetVocabCount: initial?.targetVocabCount || 1000,
    targetKanjiCount: initial?.targetKanjiCount || 100,
    grammarPointsCount: initial?.grammarPointsCount || 80,
    recommendedAudioSpeedWpm: initial?.recommendedAudioSpeedWpm || 100,
    requiredImmersionHours: initial?.requiredImmersionHours || 150,
    requiredShadowingCount: initial?.requiredShadowingCount || 15,
    learnerCount: initial?.learnerCount || 0,
    status: item.isActive === false ? "deprecated" : (initial?.status || "active"),
    canDoStatements: initial?.canDoStatements || [],
  };
};

// ─── Modal: Create New Proficiency Level ──────────────────────────────────────

interface CreateLevelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    code: string;
    name: string;
    japaneseName?: string;
    description?: string;
    sortOrder?: number;
    isActive?: boolean;
  }) => Promise<void>;
  isSubmitting: boolean;
}

const CreateLevelModal: React.FC<CreateLevelModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
}) => {
  const [code, setCode] = useState<JlptLevel>("N5");
  const [name, setName] = useState("");
  const [japaneseName, setJapaneseName] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState<number>(1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setCode("N5");
      setName("");
      setJapaneseName("");
      setDescription("");
      setSortOrder(1);
      setError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Vui lòng nhập tiêu đề cấp độ.");
      return;
    }
    setError(null);
    try {
      await onSubmit({
        code,
        name: name.trim(),
        japaneseName: japaneseName.trim() || undefined,
        description: description.trim() || undefined,
        sortOrder,
        isActive: true,
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Đã có lỗi xảy ra khi tạo cấp độ.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#151f28] rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-[#5B8267]" />
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Thêm Cấp độ Năng lực Mới
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Tiêu chuẩn năng lực JLPT &amp; CEFR
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Bậc cấp độ (Code) <span className="text-rose-500">*</span>
              </label>
              <select
                value={code}
                onChange={(e) => {
                  const val = e.target.value as JlptLevel;
                  setCode(val);
                  const orderMap: Record<JlptLevel, number> = { N5: 1, N4: 2, N3: 3, N2: 4, N1: 5 };
                  setSortOrder(orderMap[val] || 1);
                }}
                disabled={isSubmitting}
                className="w-full text-xs font-mono font-bold px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
              >
                <option value="N5">JLPT N5 (Sơ cấp 1)</option>
                <option value="N4">JLPT N4 (Sơ cấp 2)</option>
                <option value="N3">JLPT N3 (Trung cấp 1)</option>
                <option value="N2">JLPT N2 (Trung cấp 2)</option>
                <option value="N1">JLPT N1 (Cao cấp)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Thứ tự sắp xếp (Sort Order)
              </label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                disabled={isSubmitting}
                className="w-full text-xs font-mono px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Tiêu đề định vị (Tên tiếng Việt) <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isSubmitting}
              placeholder="vd: Sơ cấp nhập môn (Beginner), Trung cấp nâng cao..."
              className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Tiêu chuẩn năng lực (Tiếng Nhật)
            </label>
            <input
              type="text"
              value={japaneseName}
              onChange={(e) => setJapaneseName(e.target.value)}
              disabled={isSubmitting}
              placeholder="vd: 初級前半, 中級後半, 上級..."
              className="w-full text-xs font-japanese px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Mô tả chi tiết năng lực
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isSubmitting}
              placeholder="Mô tả mức độ hiểu ngôn ngữ, tốc độ xử lý, khả năng giao tiếp thực tế..."
              className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white disabled:opacity-50 transition-colors shadow-sm"
            >
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Tạo cấp độ</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Modal: Edit Level ────────────────────────────────────────────────────────

interface EditModalProps {
  isOpen: boolean;
  record: ProficiencyLevelRecord | null;
  onClose: () => void;
  onSave: (updated: ProficiencyLevelRecord) => void;
  isSubmitting?: boolean;
}

const EditLevelModal: React.FC<EditModalProps> = ({ isOpen, record, onClose, onSave, isSubmitting }) => {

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
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-sm transition-colors disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Lưu thay đổi</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Modal: Delete Level Confirmation ─────────────────────────────────────────

interface DeleteLevelConfirmModalProps {
  isOpen: boolean;
  item: ProficiencyLevelRecord | null;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  isSubmitting: boolean;
}

const DeleteLevelConfirmModal: React.FC<DeleteLevelConfirmModalProps> = ({
  isOpen,
  item,
  onClose,
  onConfirm,
  isSubmitting,
}) => {
  if (!isOpen || !item) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#151f28] rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-950/50 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Xóa cấp độ năng lực
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Hành động này sẽ xóa cấp độ khỏi cơ sở dữ liệu.
            </p>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-800 text-xs space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-500">Cấp độ:</span>
            <span className="font-mono font-bold text-[#5B8267]">{item.jlptLevel}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-500">Tiêu đề:</span>
            <span className="text-slate-800 dark:text-slate-200">{item.title}</span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-50 transition-colors shadow-sm"
          >
            {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Xác nhận xóa</span>
          </button>
        </div>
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

  // API State
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [hasBackendData, setHasBackendData] = useState<boolean>(false);

  // Modals State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<ProficiencyLevelRecord | null>(null);
  const [deletingLevel, setDeletingLevel] = useState<ProficiencyLevelRecord | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  // Fetch from API
  const loadLevels = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await proficiencyLevelApi.getAll();
      if (Array.isArray(data) && data.length > 0) {
        const mapped = data.map(mapBackendToProficiencyRecord);
        const orderMap: Record<string, number> = { N5: 1, N4: 2, N3: 3, N2: 4, N1: 5 };
        mapped.sort((a, b) => (orderMap[a.jlptLevel] || 99) - (orderMap[b.jlptLevel] || 99));
        setLevels(mapped);
        setHasBackendData(true);
      } else {
        setLevels(INITIAL_PROFICIENCY_LEVELS);
        setHasBackendData(false);
      }
    } catch (err: unknown) {
      console.warn("Không thể tải cấp độ từ API, dùng dữ liệu mẫu:", err);
      setLevels(INITIAL_PROFICIENCY_LEVELS);
      setHasBackendData(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLevels();
  }, [loadLevels]);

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

  // Handle Edit/Save level
  const handleSaveModal = async (updated: ProficiencyLevelRecord) => {
    setIsSubmitting(true);
    try {
      if (!updated.id.startsWith("pl-")) {
        await proficiencyLevelApi.update(updated.id, {
          name: updated.title,
          japaneseName: updated.descriptionJa,
          description: updated.descriptionVi,
          isActive: updated.status === "active",
        });
      } else {
        await proficiencyLevelApi.create({
          code: updated.jlptLevel,
          name: updated.title,
          japaneseName: updated.descriptionJa,
          description: updated.descriptionVi,
          isActive: updated.status === "active",
        });
      }
      showToast(`Đã lưu cập nhật cấp độ JLPT ${updated.jlptLevel}!`);
      setEditingRecord(null);
      await loadLevels();
    } catch (err: unknown) {
      console.error("Lỗi khi cập nhật cấp độ:", err);
      showToast("Không thể lưu cập nhật cấp độ này.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Create level
  const handleCreateLevel = async (data: {
    code: string;
    name: string;
    japaneseName?: string;
    description?: string;
    sortOrder?: number;
    isActive?: boolean;
  }) => {
    setIsSubmitting(true);
    try {
      await proficiencyLevelApi.create({
        code: data.code,
        name: data.name,
        japaneseName: data.japaneseName,
        description: data.description,
        sortOrder: data.sortOrder,
        isActive: data.isActive,
      });
      showToast(`Đã tạo mới cấp độ JLPT ${data.code} thành công!`);
      setIsCreateModalOpen(false);
      await loadLevels();
    } catch (err: unknown) {
      console.error("Lỗi khi tạo cấp độ:", err);
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Delete level
  const handleDeleteLevel = async () => {
    if (!deletingLevel) return;
    setIsSubmitting(true);
    try {
      if (!deletingLevel.id.startsWith("pl-")) {
        await proficiencyLevelApi.delete(deletingLevel.id);
      }
      showToast(`Đã xóa cấp độ JLPT ${deletingLevel.jlptLevel} thành công!`);
      setDeletingLevel(null);
      await loadLevels();
    } catch (err: unknown) {
      console.error("Lỗi khi xóa cấp độ:", err);
      showToast("Không thể xóa cấp độ này.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Seed standard levels to backend
  const handleSeedMasterData = async () => {
    setIsSubmitting(true);
    try {
      const orderMap: Record<JlptLevel, number> = { N5: 1, N4: 2, N3: 3, N2: 4, N1: 5 };
      let count = 0;
      for (const item of INITIAL_PROFICIENCY_LEVELS) {
        await proficiencyLevelApi.create({
          code: item.jlptLevel,
          name: item.title,
          japaneseName: item.descriptionJa,
          description: item.descriptionVi,
          sortOrder: orderMap[item.jlptLevel] || count + 1,
          isActive: true,
        });
        count++;
      }
      showToast(`Đã đồng bộ ${count} cấp độ JLPT chuẩn lên máy chủ!`);
      await loadLevels();
    } catch (err: unknown) {
      console.error("Lỗi khi đồng bộ cấp độ lên máy chủ:", err);
      showToast("Có lỗi xảy ra trong quá trình đồng bộ lên máy chủ.");
    } finally {
      setIsSubmitting(false);
    }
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

        {/* Tab-level Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white transition-colors shadow-sm"
            title="Thêm cấp độ năng lực mới"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm cấp độ</span>
          </button>
          <button
            type="button"
            onClick={loadLevels}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm disabled:opacity-50"
            title="Làm mới dữ liệu từ API"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${isLoading ? "animate-spin text-[#5B8267]" : ""}`} />
            <span>Làm mới</span>
          </button>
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
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm"
            title="Nhập cấu hình Master Data JLPT từ JSON"
          >
            <Upload className="w-3.5 h-3.5 text-slate-500" />
            <span>Nhập JSON</span>
          </button>
        </div>
      </div>

      {/* ── Banner: If Database is empty, allow 1-click seeding ── */}
      {!hasBackendData && !isLoading && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-bold text-amber-900 dark:text-amber-200">
                Chưa có dữ liệu cấp độ trên máy chủ
              </p>
              <p className="text-amber-700 dark:text-amber-400 mt-0.5">
                Hệ thống đang hiển thị 5 cấp độ chuẩn hóa (N5 - N1) mẫu. Bạn có thể đồng bộ trực tiếp lên máy chủ để kích hoạt lưu trữ API.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSeedMasterData}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white shadow-sm shrink-0 disabled:opacity-50 transition-colors"
          >
            {isSubmitting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            <span>Đồng bộ 5 cấp độ mẫu lên máy chủ</span>
          </button>
        </div>
      )}


      {/* ── SECTION 1: Interactive JLPT & CEFR Progression Graph ─────────────── */}
      {/* Recreated faithfully according to official Japan Foundation & JEES research chart */}
      <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-7 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#5B8267]/10 flex items-center justify-center text-[#5B8267] shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                Đồ thị Lộ trình Năng lực JLPT &amp; Tương đương CEFR (Linguistic Progression Graph)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Mô hình chuẩn hóa đối chiếu giữa thang điểm JLPT (0 - 180) và khung năng lực ngoại ngữ CEFR (A1 - C1). Bấm hoặc rê chuột vào từng cột để xem hồ sơ năng lực chi tiết.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono self-start sm:self-auto shrink-0">
            <span className="text-slate-400">Đang ghim:</span>
            <span
              className={`px-2.5 py-1 rounded-md font-bold border ${activeTheme.badgeBg} ${activeTheme.badgeText} ${activeTheme.badgeBorder}`}
            >
              JLPT {activeLevel.jlptLevel} • {activeTheme.colorName}
            </span>
            {hoveredLevelId && hoveredLevelId !== pinnedLevelId && (
              <span className="text-[10px] text-slate-400 italic">(Đang xem lướt)</span>
            )}
          </div>
        </div>

        {/* ── Visual Vertical Stacked Bar Chart (Official CEFR Concordance Scale) ── */}
        <div className="pt-2 pb-1 overflow-x-auto no-scrollbar">
          <div className="min-w-[680px]">
            {/* Top Score scale label */}
            <div className="flex items-center justify-between text-xs font-mono font-bold text-slate-500 dark:text-slate-400 mb-2 px-1">
              <span className="flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Score (Thang điểm: 0 - 180)</span>
              </span>
              <span className="text-[11px] text-slate-400 font-sans font-normal italic">
                * Thang điểm tối đa mỗi cấp độ là 180 điểm • Điểm đỗ thể hiện bằng thẻ đỏ [Score]
              </span>
            </div>

            {/* 5 Column Grid */}
            <div className="grid grid-cols-5 gap-3.5 sm:gap-5 pt-3 pb-3">
              {levels.map((lvl) => {
                const theme = LEVEL_THEMES[lvl.jlptLevel];
                const colData = JLPT_CEFR_COLUMNS[lvl.jlptLevel];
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
                    className={`group flex flex-col cursor-pointer transition-all duration-200 select-none ${
                      isActive ? "scale-[1.02]" : "opacity-95 hover:opacity-100"
                    }`}
                  >
                    {/* Top 180 indicator */}
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 font-bold mb-1.5 px-0.5">
                      <span className="text-[9px] text-slate-400 uppercase tracking-wider font-sans">
                        Tối đa
                      </span>
                      <span className="text-slate-700 dark:text-slate-200 font-bold">180</span>
                    </div>

                    {/* The Stacked Bar Pillar */}
                    <div
                      className={`relative w-full h-[320px] sm:h-[350px] rounded-xl overflow-hidden flex flex-col-reverse shadow-sm border transition-all duration-200 ${
                        isActive
                          ? "ring-2 ring-[#5B8267] ring-offset-2 dark:ring-offset-[#151f28] shadow-md border-transparent"
                          : "border-slate-300 dark:border-slate-700 hover:border-slate-400 group-hover:shadow"
                      }`}
                    >
                      {/* Gray Bottom: 0 -> passMark (CEFR Not Indicated) */}
                      <div
                        className="w-full bg-[#CBD5E1] dark:bg-slate-700/80 flex flex-col items-center justify-center p-1.5 text-center transition-all duration-200"
                        style={{ height: `${(colData.passMark / 180) * 100}%` }}
                      >
                        <span className="text-[10px] sm:text-[11px] font-bold text-slate-600 dark:text-slate-200 leading-tight">
                          CEFR<br />Not Indicated
                        </span>
                        <span className="text-[9px] text-slate-500 dark:text-slate-400 mt-1 font-mono">
                          (&lt; {colData.passMark}đ)
                        </span>
                      </div>

                      {/* Pass Mark Tag (Red Arrow Badge with white text) */}
                      <div
                        className="absolute left-0 right-0 z-20 pointer-events-none flex items-center justify-between px-1"
                        style={{
                          bottom: `calc(${((colData.passMark) / 180) * 100}% - 11px)`,
                        }}
                      >
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[#EF4444] text-white shadow-sm ring-1 ring-white/30">
                          <span>{colData.passMark}</span>
                          <span className="text-[8px] font-normal opacity-90">đỗ</span>
                        </span>
                        <div className="flex-1 border-t border-dashed border-red-500/80 mx-1" />
                      </div>

                      {/* Upper CEFR Segments */}
                      {colData.segments.map((seg, idx) => {
                        const segHeightPercent = ((seg.maxScore - seg.minScore) / 180) * 100;
                        return (
                          <div
                            key={seg.cefr + idx}
                            className={`w-full ${seg.bgColor} ${seg.textColor} flex flex-col items-center justify-center relative transition-all duration-150 hover:brightness-105 border-b border-black/5 dark:border-white/10`}
                            style={{ height: `${segHeightPercent}%` }}
                            title={`${lvl.jlptLevel}: ${seg.minScore} - ${seg.maxScore} điểm -> CEFR ${seg.cefr}`}
                          >
                            <span className="text-base sm:text-xl font-black font-sans tracking-tight drop-shadow-sm">
                              {seg.label}
                            </span>

                            {segHeightPercent > 18 && (
                              <span className="text-[9px] opacity-75 font-mono font-semibold">
                                {seg.minScore}-{seg.maxScore}đ
                              </span>
                            )}

                            {/* Intermediate score label on right edge if present */}
                            {colData.intermediateScoreText && idx === 0 && colData.segments.length > 1 && (
                              <div className="absolute -top-3.5 right-1 z-20 px-1 py-0.2 rounded text-[9px] font-mono font-bold bg-white/95 dark:bg-slate-900/95 text-slate-800 dark:text-slate-200 shadow-sm border border-slate-300 dark:border-slate-700 pointer-events-none">
                                {colData.intermediateScoreText}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Below Bar: JLPT Level Name, Milestone & Benchmarks */}
                    <div className="pt-3 text-center space-y-1.5">
                      <div className="flex items-center justify-center gap-1.5">
                        <span
                          className="text-xl sm:text-2xl font-black font-mono tracking-tight"
                          style={{ color: theme.hex }}
                        >
                          {lvl.jlptLevel}
                        </span>
                        {isPinned && (
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="Đang ghim" />
                        )}
                      </div>

                      <div className="inline-block px-2 py-0.5 rounded-full text-[11px] font-japanese font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                        {theme.milestoneJa}
                      </div>

                      <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400 line-clamp-1">
                        {theme.milestoneLabel}
                      </div>

                      {/* Quick Meta Stats */}
                      <div className="pt-1 border-t border-slate-100 dark:border-slate-800 text-[10px] font-mono text-slate-500 dark:text-slate-400 flex items-center justify-center gap-2">
                        <span>~{lvl.targetVocabCount}t</span>
                        <span>•</span>
                        <span>{lvl.requiredImmersionHours || 150}h</span>
                      </div>

                      {/* Active Pill */}
                      <div className="pt-0.5">
                        {isPinned ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                            <Pin className="w-2.5 h-2.5 fill-current" />
                            Đã ghim
                          </span>
                        ) : isHovered ? (
                          <span className="text-[10px] text-slate-400 italic">Đang xem lướt</span>
                        ) : (
                          <span className="text-[10px] text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300">
                            Bấm chọn
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── Official Concordance Footer & CEFR Color Legend ── */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            {/* Red Pass Mark explanation matching the reference image */}
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#EF4444] text-white shadow-sm">
                Score
              </span>
              <span className="text-slate-700 dark:text-slate-300 font-medium">
                indicates the overall pass mark for each level of JLPT (Điểm chuẩn tối thiểu để đỗ từng cấp độ JLPT).
              </span>
            </div>

            {/* CEFR Color Badges matching user reference image */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] text-slate-400 font-medium">Khung CEFR:</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-[#FF7FA7]/20 text-[#be123c] dark:text-rose-300 border border-[#FF7FA7]/40">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#FF7FA7]" /> A1 (N5)
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-[#FFCC00]/20 text-[#b45309] dark:text-amber-300 border border-[#FFCC00]/40">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#FFCC00]" /> A2 (N4 &amp; N3)
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-[#66CC44]/20 text-[#15803d] dark:text-emerald-300 border border-[#66CC44]/40">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#66CC44]" /> B1 (N3 &amp; N2)
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-[#66A3E0]/20 text-[#0369a1] dark:text-sky-300 border border-[#66A3E0]/40">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#66A3E0]" /> B2 (N2 &amp; N1)
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-[#B84DFF]/20 text-[#7e22ce] dark:text-purple-300 border border-[#B84DFF]/40">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#B84DFF]" /> C1 (N1)
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                <span className="w-2.5 h-2.5 rounded-sm bg-slate-400" /> CEFR Not Indicated (&lt; Điểm đỗ)
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="italic">
              * Dữ liệu đối chiếu theo nghiên cứu chính thức của The Japan Foundation &amp; Japan Educational Exchanges and Services (JEES).
            </span>
            <span className="font-mono text-[#5B8267] dark:text-[#7ba989] font-medium hidden sm:inline">
              Bấm vào bất kỳ cột nào để đồng bộ hồ sơ năng lực bên dưới ↓
            </span>
          </div>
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
                        <div className="flex items-center justify-center gap-1">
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
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeletingLevel(lvl);
                            }}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                            title="Xóa cấp độ"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Banner dẫn sang Trang Quản trị Level Người Dùng Riêng Biệt */}
        <div className="p-4 sm:p-5 rounded-xl bg-gradient-to-r from-[#5B8267]/10 via-[#5B8267]/5 to-transparent border border-[#5B8267]/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-xs">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#5B8267]" />
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Trang Quản trị &amp; Giám sát Level Người Dùng (Learner Progression Hub)
              </h4>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#5B8267]/20 text-[#5B8267] dark:text-[#7ba989] font-bold">
                Trang riêng biệt
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Xem chi tiết công thức tính % hoàn thành level (50-50), thời gian học tích lũy và danh sách 8.640 học viên trên toàn nền tảng.
            </p>
          </div>

          <Link
            href="/curator/learner-levels"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-[#5B8267] hover:bg-[#4a6b54] text-white shadow-sm transition-all hover:scale-[1.02] self-start sm:self-auto shrink-0"
          >
            <span>Mở Trang Level Người Dùng</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* ── Modals ── */}
      <CreateLevelModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateLevel}
        isSubmitting={isSubmitting}
      />

      <EditLevelModal
        isOpen={!!editingRecord}
        record={editingRecord}
        onClose={() => setEditingRecord(null)}
        onSave={handleSaveModal}
        isSubmitting={isSubmitting}
      />

      <DeleteLevelConfirmModal
        isOpen={Boolean(deletingLevel)}
        item={deletingLevel}
        onClose={() => setDeletingLevel(null)}
        onConfirm={handleDeleteLevel}
        isSubmitting={isSubmitting}
      />

      <ImportProficiencyModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={handleImportSuccess}
      />
    </div>
  );
};
