"use client";

import React, { useState, useMemo } from "react";
import {
  GraduationCap,
  Award,
  BookOpen,
  Volume2,
  CheckCircle2,
  Edit3,
  Search,
  Filter,
  Check,
  X,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import type { ProficiencyLevelRecord, JlptLevel } from "@/types/curator";

// ─── Initial Mock Data ────────────────────────────────────────────────────────

const INITIAL_PROFICIENCY_LEVELS: ProficiencyLevelRecord[] = [
  {
    id: "pl-n5",
    jlptLevel: "N5",
    cefrEquivalent: "A1",
    title: "Sơ cấp nhập môn (Beginner)",
    descriptionVi:
      "Hiểu được các câu đơn giản, bảng chữ cái Hiragana/Katakana và các tình huống giao tiếp đời sống hàng ngày diễn ra chậm rãi.",
    descriptionJa:
      "基本的な日本語（ひらがな・カタカナ・日常生活で用いられる基本的な漢字）を理解できる。",
    targetVocabCount: 800,
    targetKanjiCount: 103,
    grammarPointsCount: 75,
    recommendedAudioSpeedWpm: 100,
    status: "active",
    canDoStatements: [
      "Hiểu lời nói ngắn gọn, phát âm chậm và rõ ràng trong lớp học hoặc sinh hoạt thường nhật.",
      "Đọc hiểu được biển báo, menu đơn giản và văn bản ngắn viết bằng Hiragana/Katakana kèm Hán tự cơ bản.",
      "Tự giới thiệu bản thân, hỏi đường và mua sắm trong các tình huống cơ bản nhất.",
    ],
  },
  {
    id: "pl-n4",
    jlptLevel: "N4",
    cefrEquivalent: "A2",
    title: "Sơ cấp nâng cao (Elementary)",
    descriptionVi:
      "Hiểu tiếng Nhật trong các chủ đề quen thuộc hàng ngày và đối thoại với tốc độ vừa phải.",
    descriptionJa:
      "基本的な日本語を理解することができる。日常的な場面で使われる会話を聞き取ることができる。",
    targetVocabCount: 1500,
    targetKanjiCount: 300,
    grammarPointsCount: 130,
    recommendedAudioSpeedWpm: 125,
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
    title: "Trung cấp (Intermediate)",
    descriptionVi:
      "Cầu nối giữa sơ cấp và cao cấp. Hiểu được tiếng Nhật sử dụng trong các tình huống hàng ngày ở một mức độ nhất định và tóm tắt tin tức cơ bản.",
    descriptionJa:
      "日常的な場面で使われる日本語をある程度理解することができる。",
    targetVocabCount: 3750,
    targetKanjiCount: 650,
    grammarPointsCount: 185,
    recommendedAudioSpeedWpm: 155,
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
      "Hiểu tiếng Nhật trong nhiều hoàn cảnh thực tế đa dạng, đọc báo có chiều sâu và làm việc trong môi trường doanh nghiệp Nhật Bản.",
    descriptionJa:
      "日常的な場面で使われる日本語の理解に加え、より幅広い場面で使われる日本語をある程度理解できる。",
    targetVocabCount: 6000,
    targetKanjiCount: 1000,
    grammarPointsCount: 220,
    recommendedAudioSpeedWpm: 185,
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
      "Hiểu tiếng Nhật trong mọi hoàn cảnh phức tạp, văn phong trừu tượng, sắc thái biểu cảm tinh tế và tiếng lóng/keigo thương mại.",
    descriptionJa:
      "幅広い場面で使われる日本語を理解することができる。複雑な論理構造を持つ文章も正確に把握できる。",
    targetVocabCount: 10000,
    targetKanjiCount: 2136,
    grammarPointsCount: 280,
    recommendedAudioSpeedWpm: 210,
    status: "active",
    canDoStatements: [
      "Hiểu toàn diện các bài giảng chuyên ngành, kịch bản phim, tin tức phân tích chính trị xã hội.",
      "Thẩm thấu văn phong trừu tượng, tiểu thuyết, thành ngữ cổ điển và sắc thái hoán dụ tinh tế.",
      "Làm chủ đối thoại thương mại cấp cao, đàm phán hợp đồng phức tạp và xử lý tình huống bằng kính ngữ Keigo hoàn hảo.",
    ],
  },
];

// Color mapping for JLPT badges
const LEVEL_BADGE_STYLE: Record<JlptLevel, { bg: string; text: string; border: string }> = {
  N5: { bg: "bg-emerald-500/15", text: "text-emerald-700 dark:text-emerald-300", border: "border-emerald-500/30" },
  N4: { bg: "bg-teal-500/15",    text: "text-teal-700 dark:text-teal-300",       border: "border-teal-500/30" },
  N3: { bg: "bg-sky-500/15",     text: "text-sky-700 dark:text-sky-300",         border: "border-sky-500/30" },
  N2: { bg: "bg-indigo-500/15",  text: "text-indigo-700 dark:text-indigo-300",   border: "border-indigo-500/30" },
  N1: { bg: "bg-purple-500/15",  text: "text-purple-700 dark:text-purple-300",   border: "border-purple-500/30" },
};

// ─── Edit Level Modal ─────────────────────────────────────────────────────────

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
              className={`px-2 py-0.5 rounded font-mono font-bold text-xs border ${
                LEVEL_BADGE_STYLE[formData.jlptLevel].bg
              } ${LEVEL_BADGE_STYLE[formData.jlptLevel].text} ${
                LEVEL_BADGE_STYLE[formData.jlptLevel].border
              }`}
            >
              JLPT {formData.jlptLevel}
            </span>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Hiệu chỉnh Tiêu chuẩn Năng lực
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Tiêu đề cấp độ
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
                Từ vựng mục tiêu (Từ)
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
                Số Hán tự Kanji (Chữ)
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
                Điểm ngữ pháp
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

// ─── Main Component ───────────────────────────────────────────────────────────

export const LinguisticsProficiencyTab: React.FC = () => {
  const [levels, setLevels] = useState<ProficiencyLevelRecord[]>(INITIAL_PROFICIENCY_LEVELS);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLevelId, setSelectedLevelId] = useState<string>("pl-n5");
  const [editingRecord, setEditingRecord] = useState<ProficiencyLevelRecord | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const filteredLevels = useMemo(() => {
    if (!searchQuery.trim()) return levels;
    const q = searchQuery.toLowerCase();
    return levels.filter(
      (l) =>
        l.jlptLevel.toLowerCase().includes(q) ||
        l.cefrEquivalent.toLowerCase().includes(q) ||
        l.title.toLowerCase().includes(q) ||
        l.descriptionVi.toLowerCase().includes(q)
    );
  }, [levels, searchQuery]);

  const activeLevel = useMemo(() => {
    return levels.find((l) => l.id === selectedLevelId) || levels[0];
  }, [levels, selectedLevelId]);

  const handleSaveModal = (updated: ProficiencyLevelRecord) => {
    setLevels((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    setEditingRecord(null);
    showToast(`Đã lưu cập nhật tiêu chuẩn JLPT ${updated.jlptLevel}!`);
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

      {/* ── Sub-header / Filter bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white dark:bg-[#151f28] p-4 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm cấp độ (N5, N4, A1, B2, Sơ cấp...)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#5B8267]"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-slate-500 dark:text-slate-400">Chọn cấp độ:</span>
          {levels.map((lvl) => {
            const isSelected = lvl.id === activeLevel.id;
            return (
              <button
                key={lvl.id}
                onClick={() => setSelectedLevelId(lvl.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-all border ${
                  isSelected
                    ? "bg-[#5B8267] text-white border-[#5B8267] shadow-sm"
                    : "bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/40"
                }`}
              >
                {lvl.jlptLevel}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Master Active Level Detail Card ── */}
      {activeLevel && (
        <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-6">
          {/* Card Header */}
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800/80 pb-5">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span
                  className={`px-2.5 py-1 rounded-md text-sm font-black font-mono border ${
                    LEVEL_BADGE_STYLE[activeLevel.jlptLevel].bg
                  } ${LEVEL_BADGE_STYLE[activeLevel.jlptLevel].text} ${
                    LEVEL_BADGE_STYLE[activeLevel.jlptLevel].border
                  }`}
                >
                  JLPT {activeLevel.jlptLevel}
                </span>
                <span className="px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-mono">
                  CEFR: {activeLevel.cefrEquivalent}
                </span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  {activeLevel.title}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  <CheckCircle2 className="w-3 h-3" />
                  Chuẩn hóa quốc tế
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                {activeLevel.descriptionVi}
              </p>
              <p
                className="text-xs text-slate-500 dark:text-slate-400 font-serif italic"
                style={{ lineHeight: 2.0 }}
              >
                {activeLevel.descriptionJa}
              </p>
            </div>

            <button
              onClick={() => setEditingRecord(activeLevel)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-[#5B8267]/10 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors border border-slate-200 dark:border-slate-700 self-start"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Hiệu chỉnh chỉ số</span>
            </button>
          </div>

          {/* Core Numerical Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                Từ vựng mục tiêu
              </span>
              <span className="text-xl font-bold font-mono text-[#5B8267] dark:text-[#7ba989]">
                {activeLevel.targetVocabCount.toLocaleString()}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">từ vựng cốt lõi</span>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                Hán tự Kanji
              </span>
              <span className="text-xl font-bold font-mono text-[#5B8267] dark:text-[#7ba989]">
                {activeLevel.targetKanjiCount.toLocaleString()}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">chữ Hán thường dụng</span>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                Điểm ngữ pháp
              </span>
              <span className="text-xl font-bold font-mono text-[#5B8267] dark:text-[#7ba989]">
                {activeLevel.grammarPointsCount}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">mẫu ngữ pháp</span>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                Tốc độ âm thanh
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-bold font-mono text-[#5B8267] dark:text-[#7ba989]">
                  {activeLevel.recommendedAudioSpeedWpm}
                </span>
                <span className="text-xs font-mono text-slate-400">WPM</span>
              </div>
              <span className="text-[10px] text-slate-400 block mt-0.5">từ mỗi phút (Whisper)</span>
            </div>
          </div>

          {/* Can-do Statements Checklist */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#5B8267]" />
              Tiêu chuẩn Năng lực Thực hành (Can-do Statements)
            </h4>
            <div className="space-y-2">
              {activeLevel.canDoStatements.map((statement, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/60 dark:border-slate-800"
                >
                  <span className="w-5 h-5 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                    {statement}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── All 5 Levels Progression Overview Table ── */}
      <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-[#5B8267]" />
            Bảng Đối chiếu Lộ trình Năng lực Toàn diện (N5 → N1)
          </h3>
          <span className="text-xs text-slate-400">5/5 Cấp độ Chuẩn</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0e161e] text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4">JLPT</th>
                <th className="py-3 px-4">CEFR</th>
                <th className="py-3 px-4">Mô tả định hướng</th>
                <th className="py-3 px-4 font-mono">Từ vựng</th>
                <th className="py-3 px-4 font-mono">Kanji</th>
                <th className="py-3 px-4 font-mono">Ngữ pháp</th>
                <th className="py-3 px-4 font-mono">Tốc độ</th>
                <th className="py-3 px-4 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {filteredLevels.map((lvl) => {
                const isSelected = lvl.id === activeLevel.id;
                return (
                  <tr
                    key={lvl.id}
                    onClick={() => setSelectedLevelId(lvl.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/15 font-medium"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-200"
                    }`}
                  >
                    <td className="py-3.5 px-4 font-mono">
                      <span
                        className={`px-2 py-0.5 rounded font-bold border ${
                          LEVEL_BADGE_STYLE[lvl.jlptLevel].bg
                        } ${LEVEL_BADGE_STYLE[lvl.jlptLevel].text} ${
                          LEVEL_BADGE_STYLE[lvl.jlptLevel].border
                        }`}
                      >
                        {lvl.jlptLevel}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-600 dark:text-slate-300">
                      {lvl.cefrEquivalent}
                    </td>
                    <td className="py-3.5 px-4 max-w-xs truncate text-slate-600 dark:text-slate-300">
                      {lvl.title}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#5B8267] dark:text-[#7ba989] font-bold">
                      {lvl.targetVocabCount.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold">
                      {lvl.targetKanjiCount.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-500">
                      {lvl.grammarPointsCount}
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      {lvl.recommendedAudioSpeedWpm} WPM
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingRecord(lvl);
                        }}
                        className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors"
                        title="Hiệu chỉnh chỉ số"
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

      {/* Edit Modal */}
      <EditLevelModal
        isOpen={!!editingRecord}
        record={editingRecord}
        onClose={() => setEditingRecord(null)}
        onSave={handleSaveModal}
      />
    </div>
  );
};
