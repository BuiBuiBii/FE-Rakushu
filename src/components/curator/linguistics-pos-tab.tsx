"use client";

import React, { useState, useMemo } from "react";
import {
  Tag,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Edit3,
  ExternalLink,
  Code2,
  BookOpen,
  Check,
  X,
  Layers,
} from "lucide-react";
import type { JapanesePosRecord, UniversalPosTag } from "@/types/curator";

// ─── UPOS Master List ─────────────────────────────────────────────────────────

const UPOS_CATEGORIES: { tag: UniversalPosTag; label: string; desc: string }[] = [
  { tag: "NOUN",  label: "Noun (Danh từ)", desc: "Danh từ chung chỉ sự vật, người, hiện tượng" },
  { tag: "PROPN", label: "Proper Noun (Tên riêng)", desc: "Địa danh, nhân danh, thương hiệu" },
  { tag: "VERB",  label: "Verb (Động từ)", desc: "Động từ chính biểu thị hành động, trạng thái" },
  { tag: "AUX",   label: "Auxiliary (Trợ động từ)", desc: "Trợ động từ, dạng bổ trợ (ます, た, ない...)" },
  { tag: "ADJ",   label: "Adjective (Tính từ)", desc: "Tính từ đuôi -i và tính từ đuôi -na" },
  { tag: "ADV",   label: "Adverb (Phó từ)", desc: "Phó từ bổ nghĩa cho động từ, tính từ" },
  { tag: "PRON",  label: "Pronoun (Đại từ)", desc: "Đại từ nhân xưng và đại từ chỉ thị" },
  { tag: "DET",   label: "Determiner (Liên thể từ)", desc: "Từ hạn định đứng trước danh từ (この, その...)" },
  { tag: "ADP",   label: "Adposition (Trợ từ cách)", desc: "Trợ từ cách biểu thị vị ngữ (が, を, に, で...)" },
  { tag: "SCONJ", label: "Subord. Conj (Trợ từ liên kết)", desc: "Trợ từ nối mệnh đề phụ (ので, から, たら...)" },
  { tag: "CCONJ", label: "Coord. Conj (Liên từ)", desc: "Liên từ kết hợp câu và mệnh đề (そして, しかし...)" },
  { tag: "PART",  label: "Particle (Trợ từ cuối câu)", desc: "Trợ từ ngữ khí (ね, よ, か, な...)" },
  { tag: "NUM",   label: "Numeral (Số từ)", desc: "Số đếm, lượng từ và thứ tự" },
  { tag: "INTJ",  label: "Interjection (Thán từ)", desc: "Cảm thán từ, tiếng đệm (はい, あっ, ええ...)" },
  { tag: "PUNCT", label: "Punctuation (Dấu câu)", desc: "Dấu câu tiếng Nhật (。 、 「 」 ...)" },
  { tag: "SYM",   label: "Symbol (Ký hiệu)", desc: "Ký hiệu đặc biệt và lặp từ (々, 〜, ￥ ...)" },
];

// ─── Initial Mock Data ────────────────────────────────────────────────────────

const INITIAL_POS_RECORDS: JapanesePosRecord[] = [
  {
    id: "pos-1",
    tagJa: "名詞",
    subCategoryJa: "普通名詞",
    romaji: "Meishi",
    vietnameseName: "Danh từ chung",
    description: "Từ chỉ sự vật, hiện tượng, sinh vật, khái niệm trừu tượng trong tự nhiên và xã hội.",
    uposEquivalent: "NOUN",
    ginzaSudachiCode: "NOUN-common",
    exampleTokens: ["猫", "学校", "本", "映画", "桜", "電車", "仕事", "未来"],
    status: "active",
  },
  {
    id: "pos-2",
    tagJa: "名詞",
    subCategoryJa: "固有名詞",
    romaji: "Koyuu Meishi",
    vietnameseName: "Danh từ riêng",
    description: "Tên riêng của người, địa danh, tổ chức, nhãn hiệu hoặc tác phẩm nghệ thuật.",
    uposEquivalent: "PROPN",
    ginzaSudachiCode: "PROPN-proper",
    exampleTokens: ["東京", "日本", "富士山", "田中", "京都", "ソニー", "トヨタ"],
    status: "active",
  },
  {
    id: "pos-3",
    tagJa: "動詞",
    subCategoryJa: "自立",
    romaji: "Doushi",
    vietnameseName: "Động từ chính",
    description: "Từ biểu thị hành động, biến đổi trạng thái hoặc tồn tại, có khả năng chia đuôi thì thể.",
    uposEquivalent: "VERB",
    ginzaSudachiCode: "VERB-main",
    exampleTokens: ["食べる", "行く", "話す", "見る", "書く", "泳ぐ", "働く", "走る"],
    status: "active",
  },
  {
    id: "pos-4",
    tagJa: "助動詞",
    subCategoryJa: "非自立",
    romaji: "Jodoushi",
    vietnameseName: "Trợ động từ / Dạng phụ",
    description: "Gắn sau động từ hoặc tính từ để thêm ý nghĩa lịch sự (ます), quá khứ (た), phủ định (ない), bị động/sai khiến.",
    uposEquivalent: "AUX",
    ginzaSudachiCode: "AUX-verb-bound",
    exampleTokens: ["ます", "た", "ない", "れる", "られる", "せる", "そうだ", "らしい"],
    status: "active",
  },
  {
    id: "pos-5",
    tagJa: "形容詞",
    subCategoryJa: "一般 (イ形容詞)",
    romaji: "I-Keiyoushi",
    vietnameseName: "Tính từ đuôi -i",
    description: "Biểu thị tính chất, cảm xúc, màu sắc hoặc trạng thái kết thúc bằng nguyên âm い.",
    uposEquivalent: "ADJ",
    ginzaSudachiCode: "ADJ-i",
    exampleTokens: ["高い", "美しい", "新しい", "楽しい", "美味しい", "優しい", "青い"],
    status: "active",
  },
  {
    id: "pos-6",
    tagJa: "形状詞",
    subCategoryJa: "一般 (ナ形容詞)",
    romaji: "Keijoushi / Na-Keiyoushi",
    vietnameseName: "Hình trạng từ / Tính từ đuôi -na",
    description: "Tính từ đuôi -na trong ngữ pháp truyền thống, khi bổ nghĩa cho danh từ cần kèm trợ từ な.",
    uposEquivalent: "ADJ",
    ginzaSudachiCode: "ADJ-na",
    exampleTokens: ["静か", "綺麗", "便利", "親切", "有名", "簡単", "大切"],
    status: "active",
  },
  {
    id: "pos-7",
    tagJa: "副詞",
    subCategoryJa: "一般",
    romaji: "Fukushi",
    vietnameseName: "Phó từ",
    description: "Bổ nghĩa cho động từ, tính từ hoặc toàn câu nhằm diễn tả mức độ, trạng thái, thời gian.",
    uposEquivalent: "ADV",
    ginzaSudachiCode: "ADV-general",
    exampleTokens: ["とても", "ゆっくり", "いつも", "きっと", "ますます", "だんだん", "やはり"],
    status: "active",
  },
  {
    id: "pos-8",
    tagJa: "代名詞",
    subCategoryJa: "人称 / 指示",
    romaji: "Daimeishi",
    vietnameseName: "Đại từ",
    description: "Thay thế cho danh từ để chỉ người (nhân xưng) hoặc vật/địa điểm (chỉ thị Ko-So-A-Do).",
    uposEquivalent: "PRON",
    ginzaSudachiCode: "PRON-deictic",
    exampleTokens: ["私", "あなた", "彼", "彼女", "これ", "それ", "あれ", "どこ"],
    status: "active",
  },
  {
    id: "pos-9",
    tagJa: "連体詞",
    subCategoryJa: "一般",
    romaji: "Rentaishi",
    vietnameseName: "Liên thể từ (Từ hạn định)",
    description: "Từ chỉ đứng trước danh từ để bổ nghĩa, không có khả năng biến hình chia đuôi.",
    uposEquivalent: "DET",
    ginzaSudachiCode: "DET-prenominal",
    exampleTokens: ["この", "その", "あの", "どの", "大きな", "小さな", "ある", "あらゆる"],
    status: "active",
  },
  {
    id: "pos-10",
    tagJa: "助詞",
    subCategoryJa: "格助詞 / 係助詞 / 副助詞",
    romaji: "Kakujoshi / Joshi",
    vietnameseName: "Trợ từ cách & trợ từ quan hệ",
    description: "Quy định vai trò ngữ pháp của danh từ trong câu như chủ ngữ (が), tân ngữ (を), đích đến (に/へ).",
    uposEquivalent: "ADP",
    ginzaSudachiCode: "ADP-case",
    exampleTokens: ["が", "を", "に", "へ", "で", "と", "から", "まで", "は", "も"],
    status: "active",
  },
  {
    id: "pos-11",
    tagJa: "助詞",
    subCategoryJa: "接続助詞",
    romaji: "Setsuzoku Joshi",
    vietnameseName: "Trợ từ liên kết mệnh đề",
    description: "Nối hai mệnh đề với quan hệ nguyên nhân, điều kiện, nhượng bộ hoặc hành động đồng thời.",
    uposEquivalent: "SCONJ",
    ginzaSudachiCode: "SCONJ-clause",
    exampleTokens: ["ので", "から", "たら", "ば", "ても", "ながら", "けれど", "のに"],
    status: "active",
  },
  {
    id: "pos-12",
    tagJa: "接続詞",
    subCategoryJa: "一般",
    romaji: "Setsuzokushi",
    vietnameseName: "Liên từ kết hợp",
    description: "Đứng đầu câu hoặc mệnh đề độc lập để liên kết logic diễn ngôn (kết quả, đối lập, chuyển ý).",
    uposEquivalent: "CCONJ",
    ginzaSudachiCode: "CCONJ-discourse",
    exampleTokens: ["そして", "しかし", "また", "あるいは", "だが", "それに", "ところで"],
    status: "active",
  },
  {
    id: "pos-13",
    tagJa: "助詞",
    subCategoryJa: "終助詞",
    romaji: "Shuujoshi",
    vietnameseName: "Trợ từ cuối câu (Ngữ khí)",
    description: "Đứng cuối câu để biểu thị cảm xúc, xác nhận, nhấn mạnh hoặc yêu cầu người nghe phản hồi.",
    uposEquivalent: "PART",
    ginzaSudachiCode: "PART-sentence-final",
    exampleTokens: ["ね", "よ", "わ", "な", "ぞ", "ぜ", "か", "かしら"],
    status: "active",
  },
  {
    id: "pos-14",
    tagJa: "名詞",
    subCategoryJa: "数詞",
    romaji: "Suushi",
    vietnameseName: "Số từ & Lượng từ",
    description: "Biểu thị số lượng, thứ tự hoặc đi kèm đơn vị trợ số từ (đếm cái, con, người).",
    uposEquivalent: "NUM",
    ginzaSudachiCode: "NUM-cardinal",
    exampleTokens: ["一", "二", "三", "十", "百", "千", "万", "一人", "二つ", "三冊"],
    status: "active",
  },
  {
    id: "pos-15",
    tagJa: "感動詞",
    subCategoryJa: "一般",
    romaji: "Kandoushi",
    vietnameseName: "Cảm thán từ / Thán từ",
    description: "Từ độc lập dùng để gọi đáp, chào hỏi hoặc biểu thị cảm xúc bất ngờ, do dự.",
    uposEquivalent: "INTJ",
    ginzaSudachiCode: "INTJ-exclamation",
    exampleTokens: ["はい", "いいえ", "あっ", "ええ", "もしもし", "まあ", "おはよう"],
    status: "active",
  },
  {
    id: "pos-16",
    tagJa: "補助記号",
    subCategoryJa: "句点 / 読点 / 括弧",
    romaji: "Kuten / Touten",
    vietnameseName: "Dấu câu tiếng Nhật",
    description: "Dấu ngắt nhịp và kết thúc câu văn bản tiếng Nhật theo chuẩn Unicode.",
    uposEquivalent: "PUNCT",
    ginzaSudachiCode: "PUNCT-japanese",
    exampleTokens: ["。", "、", "「", "」", "『", "』", "・", "…"],
    status: "active",
  },
  {
    id: "pos-17",
    tagJa: "補助記号",
    subCategoryJa: "一般記号",
    romaji: "Kigou",
    vietnameseName: "Ký hiệu & Lặp từ",
    description: "Ký hiệu tiền tệ, phần trăm, dấu sóng và ký hiệu lặp Hán tự Odoriji (々).",
    uposEquivalent: "SYM",
    ginzaSudachiCode: "SYM-general",
    exampleTokens: ["々", "〜", "￥", "％", "★", "♪", "〒"],
    status: "active",
  },
];

// ─── Edit Modal ───────────────────────────────────────────────────────────────

interface EditPosModalProps {
  isOpen: boolean;
  pos: JapanesePosRecord | null;
  onClose: () => void;
  onSave: (updated: JapanesePosRecord) => void;
}

const EditPosModal: React.FC<EditPosModalProps> = ({ isOpen, pos, onClose, onSave }) => {
  const [formData, setFormData] = useState<JapanesePosRecord | null>(pos);
  const [newExample, setNewExample] = useState("");

  React.useEffect(() => {
    setFormData(pos);
    setNewExample("");
  }, [pos]);

  if (!isOpen || !formData) return null;

  const handleAddExample = () => {
    if (newExample.trim()) {
      setFormData({
        ...formData,
        exampleTokens: [...formData.exampleTokens, newExample.trim()],
      });
      setNewExample("");
    }
  };

  const handleRemoveExample = (idx: number) => {
    setFormData({
      ...formData,
      exampleTokens: formData.exampleTokens.filter((_, i) => i !== idx),
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData) onSave(formData);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#151f28] rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded font-mono font-bold text-xs bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
              UPOS: {formData.uposEquivalent}
            </span>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Cập nhật Thẻ Từ Loại 「{formData.tagJa}」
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Tên tiếng Nhật
              </label>
              <input
                type="text"
                value={formData.tagJa}
                onChange={(e) => setFormData({ ...formData, tagJa: e.target.value })}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Phân nhóm (Sub-category)
              </label>
              <input
                type="text"
                value={formData.subCategoryJa || ""}
                onChange={(e) => setFormData({ ...formData, subCategoryJa: e.target.value })}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Tên tiếng Việt
              </label>
              <input
                type="text"
                value={formData.vietnameseName}
                onChange={(e) => setFormData({ ...formData, vietnameseName: e.target.value })}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Mã GiNZA / Sudachi
              </label>
              <input
                type="text"
                value={formData.ginzaSudachiCode}
                onChange={(e) => setFormData({ ...formData, ginzaSudachiCode: e.target.value })}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white font-mono focus:outline-none focus:border-[#5B8267]"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Giải thích ngôn ngữ học
            </label>
            <textarea
              rows={2}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
            />
          </div>

          {/* Examples management */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Từ vựng mẫu ví dụ ({formData.exampleTokens.length})
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                placeholder="Nhập từ ví dụ mới (VD: 歩く)"
                value={newExample}
                onChange={(e) => setNewExample(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddExample();
                  }
                }}
                className="flex-1 text-xs px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
              />
              <button
                type="button"
                onClick={handleAddExample}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200"
              >
                Thêm
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-2 bg-slate-50 dark:bg-[#0e161e] rounded-lg border border-slate-200 dark:border-slate-800">
              {formData.exampleTokens.map((tok, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-japanese bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                >
                  <span>{tok}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveExample(idx)}
                    className="text-slate-400 hover:text-rose-500"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Trạng thái
            </label>
            <select
              value={formData.status}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  status: e.target.value as "active" | "review",
                })
              }
              className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
            >
              <option value="active">Chuẩn hóa đang áp dụng (Active)</option>
              <option value="review">Cần chuyên viên thẩm duyệt (Review)</option>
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

export const LinguisticsPosTab: React.FC = () => {
  const [posList, setPosList] = useState<JapanesePosRecord[]>(INITIAL_POS_RECORDS);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUposFilter, setSelectedUposFilter] = useState<string>("all");
  const [editingPos, setEditingPos] = useState<JapanesePosRecord | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const filteredPosList = useMemo(() => {
    return posList.filter((item) => {
      if (selectedUposFilter !== "all" && item.uposEquivalent !== selectedUposFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hit =
          item.tagJa.toLowerCase().includes(q) ||
          item.vietnameseName.toLowerCase().includes(q) ||
          item.uposEquivalent.toLowerCase().includes(q) ||
          item.ginzaSudachiCode.toLowerCase().includes(q) ||
          item.exampleTokens.some((tok) => tok.includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [posList, selectedUposFilter, searchQuery]);

  const handleSaveModal = (updated: JapanesePosRecord) => {
    setPosList((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    setEditingPos(null);
    showToast(`Đã lưu cập nhật thẻ từ loại 「${updated.tagJa}」 (${updated.uposEquivalent})!`);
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
            placeholder="Tìm theo thẻ (名詞, NOUN, 動詞, VERB, ví dụ...)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#5B8267]"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap pb-1 sm:pb-0">
          <span className="text-xs text-slate-500 dark:text-slate-400">Lọc theo UPOS:</span>
          <select
            value={selectedUposFilter}
            onChange={(e) => setSelectedUposFilter(e.target.value)}
            className="text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
          >
            <option value="all">Tất cả UPOS ({posList.length})</option>
            {UPOS_CATEGORIES.map((u) => (
              <option key={u.tag} value={u.tag}>
                {u.tag} - {u.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ── POS Cards Grid ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredPosList.map((item) => (
          <div
            key={item.id}
            className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm hover:border-[#5B8267]/50 transition-all flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2.5">
              {/* Header row */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="text-xl font-bold font-serif text-slate-900 dark:text-white"
                      style={{ lineHeight: 2.0 }}
                    >
                      {item.tagJa}
                    </span>
                    {item.subCategoryJa && (
                      <span className="text-[11px] px-2 py-0.5 rounded font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                        {item.subCategoryJa}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold text-[#5B8267] dark:text-[#7ba989] mt-0.5">
                    {item.vietnameseName}
                    <span className="text-slate-400 font-normal font-mono ml-1.5">
                      ({item.romaji})
                    </span>
                  </p>
                </div>

                <span className="px-2 py-1 rounded text-xs font-mono font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30 shrink-0">
                  {item.uposEquivalent}
                </span>
              </div>

              {/* Description */}
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {item.description}
              </p>

              {/* GiNZA Sudachi Code */}
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#0e161e] px-2.5 py-1.5 rounded-lg border border-slate-200/60 dark:border-slate-800">
                <Code2 className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>GiNZA: {item.ginzaSudachiCode}</span>
              </div>

              {/* Example tokens */}
              <div className="space-y-1 pt-1">
                <span className="text-[11px] font-semibold text-slate-400 block">
                  Ví dụ thường gặp:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {item.exampleTokens.map((tok, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded text-xs font-japanese bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700"
                    >
                      {tok}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer action */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                  item.status === "active"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-amber-600 dark:text-amber-400"
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {item.status === "active" ? "Đã chuẩn hóa UPOS" : "Chờ thẩm duyệt"}
              </span>

              <button
                onClick={() => setEditingPos(item)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#5B8267] dark:hover:text-[#7ba989] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Hiệu chỉnh</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {filteredPosList.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center bg-white dark:bg-[#151f28]/60 space-y-3">
          <Tag className="w-8 h-8 text-slate-400 mx-auto" />
          <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Không tìm thấy thẻ từ loại phù hợp
          </h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Không có kết quả khớp với truy vấn &quot;{searchQuery}&quot;. Hãy thử từ khóa khác hoặc đặt lại bộ lọc.
          </p>
          <button
            onClick={() => {
              setSearchQuery("");
              setSelectedUposFilter("all");
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54]"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      )}

      {/* Edit Modal */}
      <EditPosModal
        isOpen={!!editingPos}
        pos={editingPos}
        onClose={() => setEditingPos(null)}
        onSave={handleSaveModal}
      />
    </div>
  );
};
