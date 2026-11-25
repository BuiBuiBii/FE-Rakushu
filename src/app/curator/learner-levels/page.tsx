"use client";

import React, { useState, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  Home,
  ChevronRight,
  TrendingUp,
  GraduationCap,
  Users,
  Clock,
  BookOpen,
  Award,
  Sparkles,
  Search,
  Filter,
  CheckCircle2,
  ArrowRight,
  Download,
  Settings,
  Database,
  Calculator,
  Flame,
  Check,
  ExternalLink,
} from "lucide-react";
import { LEVEL_THEMES } from "@/components/curator/linguistics-proficiency-tab";
import type { JlptLevel } from "@/types/curator";

// ─── Interface Definitions ────────────────────────────────────────────────────

interface LearnerLevelBenchmark {
  level: JlptLevel;
  cefr: string;
  title: string;
  milestoneJa: string;
  targetVocab: number;
  targetKanji: number;
  grammarPoints: number;
  audioWpm: number;
  requiredHours: number;
  requiredShadowing: number;
  activeLearners: number;
  percent: number;
}

interface MockLearnerRecord {
  id: string;
  name: string;
  email: string;
  avatarLetter: string;
  currentLevel: JlptLevel;
  targetLevel: JlptLevel;
  immersionHours: number;
  vocabLearned: number;
  shadowingCount: number;
  streakDays: number;
  lastActive: string;
}

// ─── Master Benchmarks Data ───────────────────────────────────────────────────

const LEVEL_BENCHMARKS: LearnerLevelBenchmark[] = [
  {
    level: "N5",
    cefr: "A1",
    title: "Sơ cấp nhập môn (Beginner)",
    milestoneJa: "初級前半",
    targetVocab: 800,
    targetKanji: 103,
    grammarPoints: 75,
    audioWpm: 100,
    requiredHours: 150,
    requiredShadowing: 15,
    activeLearners: 3420,
    percent: 39.5,
  },
  {
    level: "N4",
    cefr: "A2",
    title: "Sơ cấp nâng cao (Elementary)",
    milestoneJa: "初級後半",
    targetVocab: 1500,
    targetKanji: 300,
    grammarPoints: 130,
    audioWpm: 125,
    requiredHours: 300,
    requiredShadowing: 30,
    activeLearners: 2150,
    percent: 24.9,
  },
  {
    level: "N3",
    cefr: "B1",
    title: "Trung cấp (Intermediate - Cầu nối)",
    milestoneJa: "中級",
    targetVocab: 3750,
    targetKanji: 650,
    grammarPoints: 185,
    audioWpm: 155,
    requiredHours: 450,
    requiredShadowing: 50,
    activeLearners: 1840,
    percent: 21.3,
  },
  {
    level: "N2",
    cefr: "B2",
    title: "Trung cao cấp (Upper Intermediate)",
    milestoneJa: "上級",
    targetVocab: 6000,
    targetKanji: 1000,
    grammarPoints: 220,
    audioWpm: 185,
    requiredHours: 600,
    requiredShadowing: 80,
    activeLearners: 920,
    percent: 10.6,
  },
  {
    level: "N1",
    cefr: "C1",
    title: "Cao cấp chuyên sâu (Advanced / Fluent)",
    milestoneJa: "最上級",
    targetVocab: 10000,
    targetKanji: 2136,
    grammarPoints: 280,
    audioWpm: 210,
    requiredHours: 900,
    requiredShadowing: 120,
    activeLearners: 310,
    percent: 3.7,
  },
];

// ─── Mock Learner Progress Sample Records ─────────────────────────────────────

const MOCK_LEARNERS: MockLearnerRecord[] = [
  {
    id: "user-101",
    name: "Nguyễn Văn Hùng",
    email: "hung.nguyen@rakushu.io",
    avatarLetter: "H",
    currentLevel: "N3",
    targetLevel: "N2",
    immersionHours: 348,
    vocabLearned: 3420,
    shadowingCount: 48,
    streakDays: 45,
    lastActive: "10 phút trước",
  },
  {
    id: "user-102",
    name: "Trần Mai Linh",
    email: "linh.tran@gmail.com",
    avatarLetter: "L",
    currentLevel: "N4",
    targetLevel: "N3",
    immersionHours: 260,
    vocabLearned: 1350,
    shadowingCount: 28,
    streakDays: 19,
    lastActive: "1 giờ trước",
  },
  {
    id: "user-103",
    name: "Lê Quốc Bảo",
    email: "bao.le@tech.vn",
    avatarLetter: "B",
    currentLevel: "N5",
    targetLevel: "N4",
    immersionHours: 110,
    vocabLearned: 640,
    shadowingCount: 12,
    streakDays: 8,
    lastActive: "Hôm nay",
  },
  {
    id: "user-104",
    name: "Phạm Thùy Dương",
    email: "duong.pt@fpt.com",
    avatarLetter: "D",
    currentLevel: "N2",
    targetLevel: "N1",
    immersionHours: 520,
    vocabLearned: 5400,
    shadowingCount: 75,
    streakDays: 112,
    lastActive: "Hôm qua",
  },
  {
    id: "user-105",
    name: "Hoàng Minh Tuấn",
    email: "tuan.hm@gmail.com",
    avatarLetter: "T",
    currentLevel: "N3",
    targetLevel: "N2",
    immersionHours: 410,
    vocabLearned: 3600,
    shadowingCount: 52,
    streakDays: 64,
    lastActive: "3 giờ trước",
  },
  {
    id: "user-106",
    name: "Vũ Phương Thảo",
    email: "thao.vu@rakushu.io",
    avatarLetter: "V",
    currentLevel: "N1",
    targetLevel: "N1",
    immersionHours: 920,
    vocabLearned: 9800,
    shadowingCount: 130,
    streakDays: 240,
    lastActive: "Hôm nay",
  },
  {
    id: "user-107",
    name: "Đỗ Gia Huy",
    email: "huy.do@stu.edu.vn",
    avatarLetter: "H",
    currentLevel: "N5",
    targetLevel: "N3",
    immersionHours: 85,
    vocabLearned: 520,
    shadowingCount: 9,
    streakDays: 4,
    lastActive: "2 ngày trước",
  },
];

export default function CuratorLearnerLevelsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLevelFilter, setSelectedLevelFilter] = useState<string>("all");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  const totalLearners = useMemo(() => {
    return LEVEL_BENCHMARKS.reduce((acc, b) => acc + b.activeLearners, 0);
  }, []);

  // Filtered learners list
  const filteredLearners = useMemo(() => {
    return MOCK_LEARNERS.filter((learner) => {
      if (selectedLevelFilter !== "all" && learner.currentLevel !== selectedLevelFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          learner.name.toLowerCase().includes(q) ||
          learner.email.toLowerCase().includes(q) ||
          learner.currentLevel.toLowerCase().includes(q) ||
          learner.targetLevel.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [searchQuery, selectedLevelFilter]);

  // Export JSON Report
  const handleExportReport = () => {
    const reportData = {
      report: "Rakushu Platform Learner Level Progress Report",
      exportedAt: new Date().toISOString(),
      totalLearners,
      benchmarks: LEVEL_BENCHMARKS,
      sampleLearners: MOCK_LEARNERS,
    };
    const blob = new Blob([JSON.stringify(reportData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rakushu-learner-levels-report-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("Đã xuất báo cáo tổng quan Level người dùng thành công!");
  };

  return (
    <div className="w-full space-y-6 text-slate-800 dark:text-slate-100">
      {/* Toast feedback */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg bg-[#5B8267] text-white text-xs font-semibold animate-in fade-in slide-in-from-bottom-2">
          <Check className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── Breadcrumb Navigation ── */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap pb-1"
      >
        <Link
          href="/curator/videos"
          className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#b5dec0] transition-colors"
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>Curator</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          Quản trị Level Người dùng
        </span>
      </nav>

      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
            Giám sát &amp; Định mức Level Người dùng
            <span className="text-xs px-2.5 py-0.5 rounded-full font-mono font-medium bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/30 dark:border-[#7da78c]/45">
              Learner Progression Hub
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Theo dõi tiến độ học tập, định mức hoàn thành 5 cấp độ (N5 → N1) và phân bổ người học trên toàn nền tảng
          </p>
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Link
            href="/curator/linguistics?tab=proficiency"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm"
          >
            <Settings className="w-3.5 h-3.5 text-slate-500" />
            <span>Cấu hình Master Data</span>
          </Link>

          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white transition-colors shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất Báo cáo JSON</span>
          </button>
        </div>
      </div>

      {/* ── KPI Summary Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#5B8267]" />
            Tổng học viên hoạt động
          </span>
          <div className="text-2xl font-black font-mono text-[#5B8267] dark:text-[#b5dec0]">
            {totalLearners.toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-400 block">+12.4% so với tháng trước</span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <GraduationCap className="w-3.5 h-3.5 text-amber-500" />
            Cấp độ đông nhất
          </span>
          <div className="text-2xl font-black font-mono text-slate-900 dark:text-white flex items-baseline gap-1">
            N5 <span className="text-xs font-normal text-slate-400">(39.5%)</span>
          </div>
          <span className="text-[11px] text-slate-400 block">3.420 học viên sơ cấp 1</span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#2E90D9]" />
            Giờ học trung bình
          </span>
          <div className="text-2xl font-black font-mono text-slate-900 dark:text-white">
            186 <span className="text-xs font-normal text-slate-400">giờ</span>
          </div>
          <span className="text-[11px] text-slate-400 block">Tắm ngôn ngữ qua video</span>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-purple-500" />
            Tổng phiên Shadowing
          </span>
          <div className="text-2xl font-black font-mono text-purple-600 dark:text-purple-400">
            42.850
          </div>
          <span className="text-[11px] text-slate-400 block">Luyện phản xạ giao tiếp</span>
        </div>
      </div>

      {/* ── KHỐI 1: BẢNG ĐỐI CHIẾU LỘ TRÌNH NĂNG LỰC TOÀN DIỆN (N5 → N1) ── */}
      <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-[#5B8267]" />
              Bảng Đối chiếu Lộ trình Năng lực Toàn diện (N5 → N1)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Định mức chuẩn hóa 5 cấp độ áp dụng cho toàn bộ học viên và hệ thống đánh giá tự động
            </p>
          </div>
          <span className="text-xs text-slate-400 font-mono">5 Cột mốc Chuẩn</span>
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
                <th className="py-3 px-3 font-mono">Học viên hiện tại</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {LEVEL_BENCHMARKS.map((item) => {
                const theme = LEVEL_THEMES[item.level];

                return (
                  <tr
                    key={item.level}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-200 transition-colors"
                  >
                    <td className="py-3.5 px-3.5 font-mono">
                      <span
                        className={`px-2.5 py-1 rounded font-black border ${theme.badgeBg} ${theme.badgeText} ${theme.badgeBorder}`}
                      >
                        {item.level}
                      </span>
                    </td>
                    <td className="py-3.5 px-3.5 font-mono font-bold text-slate-800 dark:text-slate-200">
                      {item.cefr}
                    </td>
                    <td className="py-3.5 px-3.5 text-slate-700 dark:text-slate-300">
                      <span className="font-semibold">{item.title}</span>
                      <span className="text-[11px] text-slate-400 block font-japanese">
                        {item.milestoneJa}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 font-mono text-[#5B8267] dark:text-[#b5dec0] font-bold">
                      {item.targetVocab.toLocaleString()} từ
                    </td>
                    <td className="py-3.5 px-3 font-mono font-semibold">
                      {item.targetKanji.toLocaleString()} chữ
                    </td>
                    <td className="py-3.5 px-3 font-mono text-slate-500">
                      {item.grammarPoints} mẫu
                    </td>
                    <td className="py-3.5 px-3 font-mono">
                      {item.audioWpm} WPM
                    </td>
                    <td className="py-3.5 px-3 font-mono font-bold text-[#5B8267] dark:text-[#b5dec0]">
                      {item.requiredHours} giờ
                    </td>
                    <td className="py-3.5 px-3 font-mono font-semibold text-amber-600 dark:text-amber-400">
                      {item.requiredShadowing} lần
                    </td>
                    <td className="py-3.5 px-3 font-mono">
                      <span className="font-bold">{item.activeLearners.toLocaleString()}</span>
                      <span className="text-[11px] text-slate-400 ml-1">({item.percent}%)</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── KHỐI 2: CƠ CHẾ TÍNH TOÁN & PHÂN BỔ HỌC VIÊN ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Column A: Công thức tính toán 50-50 */}
        <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <Calculator className="w-4 h-4 text-[#5B8267]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Công thức Hệ thống Tính % Hoàn thành Level của Học viên
            </h3>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Hệ thống áp dụng <strong>trọng số 50-50</strong> giữa thời gian tắm ngôn ngữ thực tế (Immersion Hours) và số từ vựng đã nắm vững trong SRS Flashcard:
          </p>

          {/* Formula Callout */}
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-800 space-y-2 font-mono text-xs text-slate-800 dark:text-slate-200">
            <div className="text-[11px] text-slate-500 font-sans font-semibold">
              • Tỷ lệ giờ học = min(1, totalImmersionHours / requiredHours)
            </div>
            <div className="text-[11px] text-slate-500 font-sans font-semibold">
              • Tỷ lệ từ vựng = min(1, totalVocabLearned / vocabCount)
            </div>
            <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800 text-[#5B8267] dark:text-[#b5dec0] font-bold text-xs sm:text-sm">
              Độ hoàn thành (%) = Round((Tỷ lệ giờ học × 0.5 + Tỷ lệ từ vựng × 0.5) × 100%)
            </div>
          </div>

          {/* 3 Metrics explanation */}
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
                  Được tích lũy tự động khi học viên ôn tập Flashcard Spaced Repetition (SRS) đạt trạng thái Mastered.
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Users className="w-3.5 h-3.5 text-amber-500 mt-0.5 shrink-0" />
              <div>
                <strong className="text-slate-800 dark:text-slate-200">3. Luyện nói Shadowing cùng học viên (Collaborative Imitation):</strong>
                <span className="text-slate-500 dark:text-slate-400 block text-[11px] mt-0.5">
                  N5 (15 lần) → N4 (30 lần) → N3 (50 lần) → N2 (80 lần) → N1 (120 lần) rèn luyện phản xạ phát âm chuẩn.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Column B: Biểu đồ phân bổ học viên */}
        <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#5B8267]" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Phân bổ Học viên theo Cột Mốc Năng lực (Platform Level Distribution)
                </h3>
              </div>
              <span className="text-xs font-mono font-bold text-[#5B8267]">
                {totalLearners.toLocaleString()} Users
              </span>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300">
              Biểu đồ tương thích với biểu đồ cột mốc bậc thang trên trang hồ sơ học viên (<code>/profile</code>):
            </p>

            {/* Visual Distribution Bar */}
            <div className="space-y-1.5 pt-1">
              <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex shadow-inner">
                {LEVEL_BENCHMARKS.map((item) => {
                  const theme = LEVEL_THEMES[item.level];
                  return (
                    <div
                      key={item.level}
                      className={`${theme.barColor} transition-all duration-300`}
                      style={{ width: `${item.percent}%` }}
                      title={`${item.level}: ${item.activeLearners.toLocaleString()} học viên (${item.percent}%)`}
                    />
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                <span>N5 (Sơ cấp 1)</span>
                <span>N3 (Trung cấp)</span>
                <span>N1 (Chuyên sâu)</span>
              </div>
            </div>

            {/* List breakdown */}
            <div className="space-y-2 pt-2">
              {LEVEL_BENCHMARKS.map((item) => {
                const theme = LEVEL_THEMES[item.level];
                return (
                  <div
                    key={item.level}
                    className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/60 dark:border-slate-800"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: theme.hex }}
                      />
                      <span className="font-bold font-mono text-slate-800 dark:text-slate-200">
                        {item.level} ({item.cefr})
                      </span>
                      <span className="text-[11px] text-slate-500 font-japanese">
                        {item.milestoneJa}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 font-mono">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {item.activeLearners.toLocaleString()}
                      </span>
                      <span className="text-slate-400 text-[11px]">học viên</span>
                      <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-black/5 dark:bg-white/10">
                        {item.percent}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Database link note */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Database className="w-3 h-3 text-[#5B8267]" />
              Database: <code>profiles</code> ↔ <code>proficiency_levels</code>
            </span>
            <span className="font-mono">ERD Flow 2 &amp; Flow 4</span>
          </div>
        </div>
      </div>

      {/* ── KHỐI 3: DANH SÁCH HỌC VIÊN MẪU & TRA CỨU TIẾN ĐỘ LEVEL ── */}
      <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-[#5B8267]" />
              Tra cứu Tiến độ Cấp độ Học viên (Learner Level Inspection)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Theo dõi trực tiếp tỷ lệ hoàn thành mục tiêu học tập theo hồ sơ thực tế của từng học viên
            </p>
          </div>

          {/* Filter Bar */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm theo tên hoặc email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#5B8267] w-52"
              />
            </div>

            <select
              value={selectedLevelFilter}
              onChange={(e) => setSelectedLevelFilter(e.target.value)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
            >
              <option value="all">Tất cả Level</option>
              <option value="N5">Level N5</option>
              <option value="N4">Level N4</option>
              <option value="N3">Level N3</option>
              <option value="N2">Level N2</option>
              <option value="N1">Level N1</option>
            </select>
          </div>
        </div>

        {/* Table of Learners */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0e161e] text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-3.5">Học viên</th>
                <th className="py-3 px-3">Level hiện tại</th>
                <th className="py-3 px-3">Mục tiêu</th>
                <th className="py-3 px-3 font-mono">Giờ học (Immersion)</th>
                <th className="py-3 px-3 font-mono">Từ vựng (SRS)</th>
                <th className="py-3 px-3 font-mono">Shadowing</th>
                <th className="py-3 px-3">Độ hoàn thành</th>
                <th className="py-3 px-3">Chuỗi Streak</th>
                <th className="py-3 px-3">Hoạt động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {filteredLearners.map((learner) => {
                const targetBench = LEVEL_BENCHMARKS.find((b) => b.level === learner.targetLevel)!;
                const hoursRatio = Math.min(1, learner.immersionHours / targetBench.requiredHours);
                const vocabRatio = Math.min(1, learner.vocabLearned / targetBench.targetVocab);
                const progressPercent = Math.round((hoursRatio * 0.5 + vocabRatio * 0.5) * 100);

                const currentTheme = LEVEL_THEMES[learner.currentLevel];
                const targetTheme = LEVEL_THEMES[learner.targetLevel];

                return (
                  <tr
                    key={learner.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-200 transition-colors"
                  >
                    <td className="py-3 px-3.5">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs text-white shrink-0"
                          style={{ backgroundColor: currentTheme.hex }}
                        >
                          {learner.avatarLetter}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {learner.name}
                          </div>
                          <div className="text-[11px] text-slate-400">{learner.email}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3 font-mono">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold border ${currentTheme.badgeBg} ${currentTheme.badgeText} ${currentTheme.badgeBorder}`}
                      >
                        {learner.currentLevel}
                      </span>
                    </td>

                    <td className="py-3 px-3 font-mono">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold border ${targetTheme.badgeBg} ${targetTheme.badgeText} ${targetTheme.badgeBorder}`}
                      >
                        {learner.targetLevel}
                      </span>
                    </td>

                    <td className="py-3 px-3 font-mono">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {learner.immersionHours}
                      </span>
                      <span className="text-[11px] text-slate-400">/{targetBench.requiredHours}h</span>
                    </td>

                    <td className="py-3 px-3 font-mono">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {learner.vocabLearned.toLocaleString()}
                      </span>
                      <span className="text-[11px] text-slate-400">/{targetBench.targetVocab.toLocaleString()}</span>
                    </td>

                    <td className="py-3 px-3 font-mono">
                      <span className="font-semibold">{learner.shadowingCount}</span>
                      <span className="text-[11px] text-slate-400">/{targetBench.requiredShadowing}</span>
                    </td>

                    <td className="py-3 px-3">
                      <div className="space-y-1 w-28">
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className="font-bold text-[#5B8267] dark:text-[#b5dec0]">
                            {progressPercent}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#5B8267] transition-all duration-300"
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3 font-mono">
                      <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold text-[11px]">
                        <Flame className="w-3.5 h-3.5 fill-current" />
                        {learner.streakDays} ngày
                      </span>
                    </td>

                    <td className="py-3 px-3 text-[11px] text-slate-400">
                      {learner.lastActive}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
