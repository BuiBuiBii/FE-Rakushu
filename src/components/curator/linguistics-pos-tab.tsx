"use client";

import React, { useState, useMemo, useCallback } from "react";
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
  Download,
  Upload,
  Globe2,
  Languages,
  FileJson,
  Sparkles,
} from "lucide-react";
import type { JapanesePosRecord, UniversalPosTag } from "@/types/curator";

// ─── UPOS Master List (17 Universal POS Tags) ─────────────────────────────────

export interface UposCategoryInfo {
  tag: UniversalPosTag;
  label: string;
  nameVi: string;
  descVi: string;
  mappedJapanesePos: string[];
  sampleJapaneseTokens: string[];
}

const UPOS_CATEGORIES: UposCategoryInfo[] = [
  {
    tag: "NOUN",
    label: "Noun (Danh từ chung)",
    nameVi: "Danh từ",
    descVi: "Chỉ người, đồ vật, hiện tượng tự nhiên, khái niệm trừu tượng.",
    mappedJapanesePos: ["名詞 (普通名詞)"],
    sampleJapaneseTokens: ["猫", "学校", "本", "映画", "桜", "仕事", "未来"],
  },
  {
    tag: "PROPN",
    label: "Proper Noun (Danh từ riêng)",
    nameVi: "Danh từ riêng",
    descVi: "Tên riêng của cá nhân, địa danh, thương hiệu, tổ chức.",
    mappedJapanesePos: ["名詞 (固有名詞)"],
    sampleJapaneseTokens: ["東京", "日本", "富士山", "田中", "京都", "ソニー"],
  },
  {
    tag: "VERB",
    label: "Verb (Động từ)",
    nameVi: "Động từ chính",
    descVi: "Biểu thị hành động, sự vận động, chuyển biến trạng thái.",
    mappedJapanesePos: ["動詞 (自立)"],
    sampleJapaneseTokens: ["食べる", "行く", "話す", "見る", "書く", "泳ぐ"],
  },
  {
    tag: "AUX",
    label: "Auxiliary (Trợ động từ)",
    nameVi: "Trợ động từ",
    descVi: "Hậu tố bổ trợ thì thể, lịch sự (ます), phủ định (ない), bị động/sai khiến.",
    mappedJapanesePos: ["助動詞", "動詞 (非自立)"],
    sampleJapaneseTokens: ["ます", "た", "ない", "れる", "られる", "せる", "そうだ"],
  },
  {
    tag: "ADJ",
    label: "Adjective (Tính từ)",
    nameVi: "Tính từ",
    descVi: "Bao gồm cả tính từ đuôi -i (形容詞) và tính từ đuôi -na (形状詞).",
    mappedJapanesePos: ["形容詞 (イ形容詞)", "形状詞 (ナ形容詞)"],
    sampleJapaneseTokens: ["高い", "新しい", "美しい", "静か", "綺麗", "便利"],
  },
  {
    tag: "ADV",
    label: "Adverb (Phó từ)",
    nameVi: "Phó từ",
    descVi: "Bổ nghĩa cho động từ, tính từ hoặc toàn câu về cách thức, mức độ, thời gian.",
    mappedJapanesePos: ["副詞"],
    sampleJapaneseTokens: ["とても", "ゆっくり", "いつも", "きっと", "だんだん"],
  },
  {
    tag: "PRON",
    label: "Pronoun (Đại từ)",
    nameVi: "Đại từ",
    descVi: "Thay thế cho danh từ chỉ người (nhân xưng) hoặc vật/địa điểm (chỉ thị).",
    mappedJapanesePos: ["代名詞"],
    sampleJapaneseTokens: ["私", "あなた", "彼", "彼女", "これ", "それ", "どこ"],
  },
  {
    tag: "DET",
    label: "Determiner (Liên thể từ)",
    nameVi: "Từ hạn định / Liên thể từ",
    descVi: "Đứng trước danh từ để hạn định, không có biến hình chia đuôi.",
    mappedJapanesePos: ["連体詞"],
    sampleJapaneseTokens: ["この", "その", "あの", "どの", "大きな", "小さな", "ある"],
  },
  {
    tag: "ADP",
    label: "Adposition (Trợ từ cách)",
    nameVi: "Trợ từ cách (Hậu giới từ)",
    descVi: "Quy định quan hệ ngữ pháp của danh từ trong câu (chủ ngữ, tân ngữ, vị trí).",
    mappedJapanesePos: ["助詞 (格助詞)", "助詞 (係助詞)"],
    sampleJapaneseTokens: ["が", "を", "に", "へ", "で", "と", "から", "まで", "は"],
  },
  {
    tag: "SCONJ",
    label: "Subord. Conjunction (Trợ từ liên kết)",
    nameVi: "Trợ từ nối phụ thuộc",
    descVi: "Nối mệnh đề phụ với mệnh đề chính (nguyên nhân, điều kiện, nhượng bộ).",
    mappedJapanesePos: ["助詞 (接続助詞)"],
    sampleJapaneseTokens: ["ので", "から", "たら", "ば", "ても", "ながら", "のに"],
  },
  {
    tag: "CCONJ",
    label: "Coord. Conjunction (Liên từ đẳng lập)",
    nameVi: "Liên từ đẳng lập",
    descVi: "Liên từ độc lập nối câu hoặc nối vế câu ngang hàng.",
    mappedJapanesePos: ["接続詞"],
    sampleJapaneseTokens: ["そして", "しかし", "また", "だから", "または", "だが"],
  },
  {
    tag: "PART",
    label: "Particle (Trợ từ ngữ khí / Cuối câu)",
    nameVi: "Trợ từ ngữ khí",
    descVi: "Trợ từ đặt ở cuối câu để biểu thị cảm xúc, xác nhận, nghi vấn.",
    mappedJapanesePos: ["助詞 (終助詞)"],
    sampleJapaneseTokens: ["ね", "よ", "か", "な", "わ", "ぞ", "さ"],
  },
  {
    tag: "NUM",
    label: "Numeral (Số từ)",
    nameVi: "Số từ & Lượng từ",
    descVi: "Số đếm, lượng từ và chỉ số thứ tự.",
    mappedJapanesePos: ["名詞 (数詞)"],
    sampleJapaneseTokens: ["一", "二", "三", "百", "千", "万", "1", "2", "3"],
  },
  {
    tag: "INTJ",
    label: "Interjection (Thán từ / Cảm thán)",
    nameVi: "Thán từ",
    descVi: "Từ cảm thán, tiếng chào hỏi, tiếng đệm trong hội thoại.",
    mappedJapanesePos: ["感動詞"],
    sampleJapaneseTokens: ["はい", "いいえ", "あっ", "ええ", "こんにちは", "もしもし"],
  },
  {
    tag: "PUNCT",
    label: "Punctuation (Dấu câu)",
    nameVi: "Dấu câu tiếng Nhật",
    descVi: "Dấu ngắt câu, ngoặc trích dẫn, dấu chấm hỏi.",
    mappedJapanesePos: ["補助記号 (句点/読点)"],
    sampleJapaneseTokens: ["。", "、", "「", "」", "（", "）", "？", "！"],
  },
  {
    tag: "SYM",
    label: "Symbol (Ký hiệu đặc biệt)",
    nameVi: "Ký hiệu",
    descVi: "Ký hiệu tiền tệ, toán học, ký tự lặp từ.",
    mappedJapanesePos: ["補助記号 (一般)"],
    sampleJapaneseTokens: ["々", "〜", "￥", "％", "＆", "★", "・"],
  },
  {
    tag: "X",
    label: "Other / Foreign (Từ ngoại lai chưa phân loại)",
    nameVi: "Từ ngữ đặc biệt",
    descVi: "Từ ngoại lai viết bằng ký tự Latin hoặc chuỗi token không chuẩn hóa.",
    mappedJapanesePos: ["外国語", "未知語"],
    sampleJapaneseTokens: ["AI", "SNS", "OK", "Wi-Fi", "App"],
  },
];

// ─── Initial Japanese POS Data ────────────────────────────────────────────────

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
    subCategoryJa: "格助詞 / 係助詞",
    romaji: "Kakujoshi / Joshi",
    vietnameseName: "Trợ từ cách & quan hệ",
    description: "Quy định vai trò ngữ pháp của danh từ trong câu như chủ ngữ (が), tân ngữ (を), đích đến (に/へ).",
    uposEquivalent: "ADP",
    ginzaSudachiCode: "ADP-case",
    exampleTokens: ["が", "を", "に", "へ", "で", "と", "から", "まで", "より"],
    status: "active",
  },
  {
    id: "pos-11",
    tagJa: "助詞",
    subCategoryJa: "接続助詞",
    romaji: "Setsuzoku Joshi",
    vietnameseName: "Trợ từ liên kết mệnh đề phụ",
    description: "Nối mệnh đề phụ biểu thị lý do (ので/から), điều kiện (たら/ば/なら), nhượng bộ (ても).",
    uposEquivalent: "SCONJ",
    ginzaSudachiCode: "SCONJ-clause",
    exampleTokens: ["ので", "から", "たら", "ば", "なら", "ても", "ながら", "のに"],
    status: "active",
  },
  {
    id: "pos-12",
    tagJa: "接続詞",
    subCategoryJa: "一般",
    romaji: "Setsuzokushi",
    vietnameseName: "Liên từ đẳng lập",
    description: "Liên từ đứng đầu câu hoặc mệnh đề để liên kết mạch lạc tư duy.",
    uposEquivalent: "CCONJ",
    ginzaSudachiCode: "CCONJ-coord",
    exampleTokens: ["そして", "しかし", "また", "だから", "だが", "それに", "または"],
    status: "active",
  },
  {
    id: "pos-13",
    tagJa: "助詞",
    subCategoryJa: "終助詞",
    romaji: "Shuujoshi",
    vietnameseName: "Trợ từ ngữ khí cuối câu",
    description: "Đứng ở cuối câu để biểu thị cảm thán, đồng tình, xác nhận hoặc nhấn mạnh thông tin.",
    uposEquivalent: "PART",
    ginzaSudachiCode: "PART-final",
    exampleTokens: ["ね", "よ", "か", "な", "わ", "ぞ", "ぜ", "さ"],
    status: "active",
  },
  {
    id: "pos-14",
    tagJa: "名詞",
    subCategoryJa: "数詞",
    romaji: "Suushi",
    vietnameseName: "Số từ & Lượng từ",
    description: "Chỉ số lượng, thứ tự đếm và các đơn vị đo lường.",
    uposEquivalent: "NUM",
    ginzaSudachiCode: "NUM-digit",
    exampleTokens: ["一", "二", "三", "十", "百", "千", "万", "1", "2"],
    status: "active",
  },
  {
    id: "pos-15",
    tagJa: "感動詞",
    subCategoryJa: "一般",
    romaji: "Kandoushi",
    vietnameseName: "Thán từ / Cảm thán",
    description: "Từ biểu thị cảm xúc tức thì, lời chào hỏi hoặc tiếng đáp lời trong đàm thoại.",
    uposEquivalent: "INTJ",
    ginzaSudachiCode: "INTJ-interjection",
    exampleTokens: ["はい", "いいえ", "あっ", "ええ", "おはよう", "もしもし", "まあ"],
    status: "active",
  },
];

// ─── Modal: Edit POS Record ───────────────────────────────────────────────────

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
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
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
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] font-japanese"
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
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] font-japanese"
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
                Ánh xạ UPOS
              </label>
              <select
                value={formData.uposEquivalent}
                onChange={(e) =>
                  setFormData({ ...formData, uposEquivalent: e.target.value as UniversalPosTag })
                }
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] font-mono"
              >
                {UPOS_CATEGORIES.map((u) => (
                  <option key={u.tag} value={u.tag}>
                    {u.tag} - {u.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Mô tả ý nghĩa ngữ pháp
            </label>
            <textarea
              rows={2}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
            />
          </div>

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
                className="flex-1 text-xs px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267] font-japanese"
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

// ─── Modal: Import Master Data for POS Tab ────────────────────────────────────

interface ImportPosModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (imported: JapanesePosRecord[]) => void;
}

const ImportPosModal: React.FC<ImportPosModalProps> = ({ isOpen, onClose, onImport }) => {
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
      const list = Array.isArray(parsed) ? parsed : parsed.posRecords || parsed.posList;
      if (!Array.isArray(list)) {
        setParseError("JSON không chứa mảng thẻ từ loại hợp lệ.");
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
      const list = Array.isArray(parsed) ? parsed : parsed.posRecords || parsed.posList;
      if (Array.isArray(list) && list.length > 0) {
        onImport(list as JapanesePosRecord[]);
        onClose();
      }
    } catch (err: unknown) {
      setParseError(`Lỗi cú pháp: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleLoadSample = () => {
    setJsonText(JSON.stringify(INITIAL_POS_RECORDS, null, 2));
    setPreviewCount(INITIAL_POS_RECORDS.length);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#151f28] rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <FileJson className="w-5 h-5 text-[#5B8267]" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Nhập Master Data Thẻ Từ Loại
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
          Dán nội dung JSON thẻ từ loại Japanese POS &amp; UPOS để cập nhật hệ thống:
        </p>

        <textarea
          rows={8}
          value={jsonText}
          onChange={(e) => handleValidate(e.target.value)}
          placeholder='[\n  {\n    "id": "pos-1",\n    "tagJa": "名詞",\n    "uposEquivalent": "NOUN",\n    ...\n  }\n]'
          className="w-full text-xs font-mono p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
        />

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handleLoadSample}
            className="text-xs font-semibold text-[#5B8267] hover:underline"
          >
            Nạp mẫu 15 thẻ từ loại cơ bản
          </button>
          {previewCount !== null && (
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
              ✓ Hợp lệ ({previewCount} thẻ)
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
            Đồng bộ thẻ từ loại
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

export const LinguisticsPosTab: React.FC = () => {
  const [posList, setPosList] = useState<JapanesePosRecord[]>(INITIAL_POS_RECORDS);
  // User request: "từ loại chia ra 2 univer với japanese"
  const [subView, setSubView] = useState<"japanese" | "universal">("japanese");

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUposFilter, setSelectedUposFilter] = useState<string>("all");
  const [editingPos, setEditingPos] = useState<JapanesePosRecord | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  const handleExportJson = useCallback(() => {
    const exportData = {
      module: "Rakushu Part of Speech Standards",
      schemaVersion: "2.0.0",
      exportedAt: new Date().toISOString(),
      japanesePosCount: posList.length,
      universalPosCount: UPOS_CATEGORIES.length,
      japanesePosList: posList,
      universalPosCategories: UPOS_CATEGORIES,
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rakushu-pos-standards-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("Đã xuất tệp Master Data Từ loại thành công!");
  }, [posList, showToast]);

  const filteredJapanesePos = useMemo(() => {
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
          (item.subCategoryJa && item.subCategoryJa.toLowerCase().includes(q)) ||
          item.exampleTokens.some((tok) => tok.includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [posList, selectedUposFilter, searchQuery]);

  const filteredUposCategories = useMemo(() => {
    if (!searchQuery.trim()) return UPOS_CATEGORIES;
    const q = searchQuery.toLowerCase();
    return UPOS_CATEGORIES.filter(
      (u) =>
        u.tag.toLowerCase().includes(q) ||
        u.label.toLowerCase().includes(q) ||
        u.nameVi.toLowerCase().includes(q) ||
        u.descVi.toLowerCase().includes(q) ||
        u.mappedJapanesePos.some((j) => j.toLowerCase().includes(q)) ||
        u.sampleJapaneseTokens.some((s) => s.includes(q))
    );
  }, [searchQuery]);

  const handleSaveModal = (updated: JapanesePosRecord) => {
    setPosList((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    setEditingPos(null);
    showToast(`Đã lưu cập nhật thẻ từ loại 「${updated.tagJa}」 (${updated.uposEquivalent})!`);
  };

  const handleImportSuccess = (imported: JapanesePosRecord[]) => {
    setPosList(imported);
    showToast(`Đã cập nhật ${imported.length} thẻ từ loại thành công!`);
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

      {/* ── Sub-header / Tab-level Action Bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#151f28] p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Tag className="w-5 h-5 text-[#5B8267]" />
              Chuẩn hóa Danh mục Từ loại (Part of Speech)
            </h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30 font-medium">
              Japanese &amp; UPOS
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Hệ thống phân định từ loại tiếng Nhật (UniDic/Sudachi) tương thích với chuẩn quốc tế Universal POS (UPOS 17 Tags)
          </p>
        </div>

        {/* Tab-level JSON Import/Export Buttons */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm"
            title="Xuất Master Data Từ loại dạng JSON"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Xuất JSON</span>
          </button>
          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white transition-colors shadow-sm"
            title="Nhập cấu hình Master Data Từ loại từ JSON"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Nhập Master Data</span>
          </button>
        </div>
      </div>

      {/* ── Sub-view Switcher: Japanese POS vs Universal POS ── */}
      {/* User requested: "từ loại chia ra 2 univer với japanese" */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white dark:bg-[#151f28] p-3 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setSubView("japanese")}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-bold transition-all ${
              subView === "japanese"
                ? "bg-[#5B8267] text-white shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Languages className="w-3.5 h-3.5" />
            <span>🇯🇵 Japanese POS (品詞分類)</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                subView === "japanese" ? "bg-white/20" : "bg-slate-200 dark:bg-slate-800"
              }`}
            >
              {posList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubView("universal")}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-bold transition-all ${
              subView === "universal"
                ? "bg-[#5B8267] text-white shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Globe2 className="w-3.5 h-3.5" />
            <span>🌐 Universal POS (UPOS chuẩn quốc tế)</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                subView === "universal" ? "bg-white/20" : "bg-slate-200 dark:bg-slate-800"
              }`}
            >
              17
            </span>
          </button>
        </div>

        {/* Filter bar */}
        <div className="flex items-center gap-2 flex-1 sm:max-w-md justify-end">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder={
                subView === "japanese"
                  ? "Tìm thẻ tiếng Nhật (名詞, NOUN, 動詞, ví dụ...)"
                  : "Tìm thẻ UPOS (NOUN, VERB, ADJ...)"
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#5B8267]"
            />
          </div>

          {subView === "japanese" && (
            <select
              value={selectedUposFilter}
              onChange={(e) => setSelectedUposFilter(e.target.value)}
              className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
            >
              <option value="all">Lọc: Tất cả UPOS</option>
              {UPOS_CATEGORIES.map((u) => (
                <option key={u.tag} value={u.tag}>
                  {u.tag}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* ── Sub-view 1: Japanese POS Cards Grid ── */}
      {subView === "japanese" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Hiển thị {filteredJapanesePos.length} thẻ từ loại tiếng Nhật</span>
            <span className="italic">* Phân loại theo UniDic / GiNZA và tự động ánh xạ UPOS</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredJapanesePos.map((item) => (
              <div
                key={item.id}
                className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm hover:border-[#5B8267]/50 transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xl font-bold font-japanese text-slate-900 dark:text-white">
                          {item.tagJa}
                        </span>
                        {item.subCategoryJa && (
                          <span className="text-[11px] font-japanese px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                            {item.subCategoryJa}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-400 font-serif italic">
                        {item.romaji}
                      </span>
                    </div>

                    <span className="px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
                      {item.uposEquivalent}
                    </span>
                  </div>

                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {item.vietnameseName}
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                    {item.description}
                  </p>

                  <div className="space-y-1 pt-1">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                      Ví dụ tiêu biểu ({item.exampleTokens.length})
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {item.exampleTokens.slice(0, 7).map((tok, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded text-xs font-japanese bg-slate-50 dark:bg-[#0e161e] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800"
                        >
                          {tok}
                        </span>
                      ))}
                      {item.exampleTokens.length > 7 && (
                        <span className="px-1.5 py-0.5 text-[10px] text-slate-400 self-center">
                          +{item.exampleTokens.length - 7}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                  <span className="text-[10px] font-mono text-slate-400">
                    Code: {item.ginzaSudachiCode}
                  </span>
                  <button
                    onClick={() => setEditingPos(item)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B8267] hover:text-[#4a6b54] transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Sửa thẻ</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Sub-view 2: Universal POS (UPOS 17 Tags Standard) ── */}
      {subView === "universal" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Hiển thị 17 Thẻ Từ Loại Chuẩn Quốc Tế Universal Dependencies (UPOS)</span>
            <span className="italic">* Chuẩn hóa liên ngôn ngữ cho mô hình phân tích cú pháp NLP</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredUposCategories.map((item) => (
              <div
                key={item.tag}
                className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3.5 hover:border-[#5B8267]/50 transition-all flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-md text-sm font-black font-mono bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
                      {item.tag}
                    </span>
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {item.nameVi}
                    </span>
                  </div>

                  <div className="text-xs font-medium text-slate-900 dark:text-white">
                    {item.label}
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.descVi}
                  </p>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                      Ánh xạ Từ loại tiếng Nhật:
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {item.mappedJapanesePos.map((j, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded text-[11px] font-japanese bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                        >
                          {j}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1 pt-1">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                      Từ ví dụ tiếng Nhật:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {item.sampleJapaneseTokens.map((tok, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded text-xs font-japanese bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800"
                        >
                          {tok}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Modals ── */}
      <EditPosModal
        isOpen={!!editingPos}
        pos={editingPos}
        onClose={() => setEditingPos(null)}
        onSave={handleSaveModal}
      />

      <ImportPosModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={handleImportSuccess}
      />
    </div>
  );
};
