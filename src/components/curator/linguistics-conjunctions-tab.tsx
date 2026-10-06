"use client";

import React, { useState, useMemo } from "react";
import {
  GitFork,
  Search,
  Filter,
  CheckCircle2,
  Edit3,
  Plus,
  BookOpen,
  Check,
  X,
  Volume2,
  ChevronDown,
} from "lucide-react";
import type {
  JapaneseConjunctionRecord,
  ConjunctionDiscourseType,
  JlptLevel,
} from "@/types/curator";

// ─── Discourse Type Metadata ──────────────────────────────────────────────────

const DISCOURSE_TYPE_CONFIG: Record<
  ConjunctionDiscourseType,
  { label: string; labelJa: string; desc: string; badgeColor: string }
> = {
  junsetsu: {
    label: "Nguyên nhân - Hệ quả",
    labelJa: "順接 (じゅんせつ)",
    desc: "Mệnh đề sau là kết quả tất yếu hoặc hợp logic phát sinh từ mệnh đề trước.",
    badgeColor: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  },
  gyakusetsu: {
    label: "Tương phản - Đối lập",
    labelJa: "逆接 (ぎゃくせつ)",
    desc: "Mệnh đề sau có kết quả trái ngược với dự đoán thông thường từ mệnh đề trước.",
    badgeColor: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
  },
  heiretsu: {
    label: "Liệt kê đồng đẳng",
    labelJa: "並列 (へいれつ)",
    desc: "Kết nối hai sự việc có giá trị tương đương, cùng tồn tại độc lập.",
    badgeColor: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30",
  },
  ruika: {
    label: "Bổ sung - Tăng tiến",
    labelJa: "累加 (るいか)",
    desc: "Bổ sung thêm thông tin nhằm gia tăng mức độ, tính thuyết phục hoặc cảm xúc.",
    badgeColor: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
  },
  sentaku: {
    label: "Lựa chọn phương án",
    labelJa: "選択 (せんたく)",
    desc: "Đưa ra hai hoặc nhiều phương án để người nghe hoặc chủ thể chọn lựa.",
    badgeColor: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  },
  setsumei: {
    label: "Giải thích - Bổ nghĩa",
    labelJa: "説明 (せつめい)",
    desc: "Làm sáng tỏ lý do hoặc diễn đạt lại nội dung vừa nói theo cách tường minh hơn.",
    badgeColor: "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30",
  },
  tenkan: {
    label: "Chuyển ý - Đổi chủ đề",
    labelJa: "転換 (てんかん)",
    desc: "Ngắt mạch câu chuyện hiện tại và chuyển hướng sang một chủ đề đàm thoại mới.",
    badgeColor: "bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30",
  },
};

// ─── Initial Mock Data ────────────────────────────────────────────────────────

const INITIAL_CONJUNCTIONS: JapaneseConjunctionRecord[] = [
  {
    id: "conj-1",
    token: "だから",
    reading: "だから",
    romaji: "dakara",
    discourseType: "junsetsu",
    jlptLevel: "N5",
    vietnameseMeaning: "Vì vậy, cho nên",
    usageNuance: "Dùng phổ biến trong văn nói thân mật và hội thoại hàng ngày khi nguyên nhân mang tính chủ quan.",
    exampleSentenceJa: "雨が降っている。だから、傘を持っていこう。",
    exampleSentenceVi: "Trời đang mưa. Vì vậy, hãy mang ô theo nhé.",
    frequencyRank: 1,
    status: "active",
  },
  {
    id: "conj-2",
    token: "したがって",
    reading: "したがって",
    romaji: "shitagatte",
    discourseType: "junsetsu",
    jlptLevel: "N2",
    vietnameseMeaning: "Do đó, theo đó",
    usageNuance: "Văn phong trang trọng, văn viết học thuật hoặc báo cáo kinh doanh chứng minh kết quả tất yếu.",
    exampleSentenceJa: "事故が発生した。したがって、電車の運行を一時見合わせます。",
    exampleSentenceVi: "Đã xảy ra sự cố. Do đó, tạm thời ngừng vận hành tàu điện.",
    frequencyRank: 14,
    status: "active",
  },
  {
    id: "conj-3",
    token: "そのため",
    reading: "そのため",
    romaji: "sonotame",
    discourseType: "junsetsu",
    jlptLevel: "N3",
    vietnameseMeaning: "Chính vì thế, do nguyên nhân đó",
    usageNuance: "Nhấn mạnh vào nguyên nhân khách quan trực tiếp dẫn tới kết quả, dùng nhiều trong tin tức thời sự.",
    exampleSentenceJa: "台風が接近している。そのため、明日の授業は休講となった。",
    exampleSentenceVi: "Bão đang đến gần. Chính vì thế, buổi học ngày mai đã được nghỉ.",
    frequencyRank: 5,
    status: "active",
  },
  {
    id: "conj-4",
    token: "しかし",
    reading: "しかし",
    romaji: "shikashi",
    discourseType: "gyakusetsu",
    jlptLevel: "N4",
    vietnameseMeaning: "Tuy nhiên, nhưng",
    usageNuance: "Liên từ nghịch tiếp tiêu chuẩn, dùng được trong cả văn nói trang trọng và văn viết bài luận.",
    exampleSentenceJa: "一生懸命勉強した。しかし、試験に合格できなかった。",
    exampleSentenceVi: "Tôi đã học hành chăm chỉ. Tuy nhiên, vẫn không thể vượt qua kỳ thi.",
    frequencyRank: 2,
    status: "active",
  },
  {
    id: "conj-5",
    token: "けれども",
    reading: "けれども",
    romaji: "keredomo",
    discourseType: "gyakusetsu",
    jlptLevel: "N4",
    vietnameseMeaning: "Mặc dù vậy, thế nhưng",
    usageNuance: "Văn phong tự nhiên, có sắc thái mềm mỏng hơn しかし, rất phổ biến trong hội thoại lịch sự.",
    exampleSentenceJa: "値段は少し高い。けれども、品質は非常に優れている。",
    exampleSentenceVi: "Giá có hơi đắt một chút. Thế nhưng, chất lượng lại vô cùng tuyệt hảo.",
    frequencyRank: 4,
    status: "active",
  },
  {
    id: "conj-6",
    token: "ところが",
    reading: "ところが",
    romaji: "tokoroga",
    discourseType: "gyakusetsu",
    jlptLevel: "N3",
    vietnameseMeaning: "Thế nhưng bất ngờ thay",
    usageNuance: "Diễn tả kết quả xảy ra ngoài dự kiến hoặc trái ngược hoàn toàn với kỳ vọng ban đầu.",
    exampleSentenceJa: "晴れると思った。ところが、急に大雨が降り始めた。",
    exampleSentenceVi: "Tôi cứ ngỡ trời sẽ nắng. Thế nhưng bất ngờ thay, trời lại đổ mưa lớn.",
    frequencyRank: 9,
    status: "active",
  },
  {
    id: "conj-7",
    token: "また",
    reading: "また",
    romaji: "mata",
    discourseType: "heiretsu",
    jlptLevel: "N4",
    vietnameseMeaning: "Hơn nữa, đồng thời, lại còn",
    usageNuance: "Liên kết hai sự việc hoặc mệnh đề bình đẳng độc lập, thường dùng trong thuyết trình hoặc viết lách.",
    exampleSentenceJa: "彼は英語が話せる。また、フランス語も堪能だ。",
    exampleSentenceVi: "Anh ấy nói được tiếng Anh. Đồng thời, tiếng Pháp cũng rất thành thạo.",
    frequencyRank: 3,
    status: "active",
  },
  {
    id: "conj-8",
    token: "および",
    reading: "および",
    romaji: "oyobi",
    discourseType: "heiretsu",
    jlptLevel: "N2",
    vietnameseMeaning: "Và, cùng với",
    usageNuance: "Dùng trong văn bản pháp luật, thông cáo chính thức hoặc văn phong kinh doanh đối ngoại.",
    exampleSentenceJa: "氏名、住所、および電話番号をご記入ください。",
    exampleSentenceVi: "Xin vui lòng điền họ tên, địa chỉ, cùng với số điện thoại.",
    frequencyRank: 18,
    status: "active",
  },
  {
    id: "conj-9",
    token: "しかも",
    reading: "しかも",
    romaji: "shikamo",
    discourseType: "ruika",
    jlptLevel: "N3",
    vietnameseMeaning: "Hơn nữa, vả lại, lại còn",
    usageNuance: "Bổ sung thêm một sự thật có tính chất nhấn mạnh hoặc tạo ấn tượng mạnh mẽ cho người nghe.",
    exampleSentenceJa: "このレストランの料理は美味しい。しかも、値段が安い。",
    exampleSentenceVi: "Món ăn ở nhà hàng này rất ngon. Hơn nữa, giá cả lại rất rẻ.",
    frequencyRank: 7,
    status: "active",
  },
  {
    id: "conj-10",
    token: "そのうえ",
    reading: "そのうえ",
    romaji: "sonoue",
    discourseType: "ruika",
    jlptLevel: "N3",
    vietnameseMeaning: "Thêm vào đó, bên cạnh đó",
    usageNuance: "Tích lũy các yếu tố cùng chiều hướng (tốt thêm tốt, hoặc xấu thêm xấu).",
    exampleSentenceJa: "彼は頭が良い。そのうえ、スポーツも万能だ。",
    exampleSentenceVi: "Cậu ấy thông minh. Thêm vào đó, thể thao cũng toàn tài.",
    frequencyRank: 11,
    status: "active",
  },
  {
    id: "conj-11",
    token: "または",
    reading: "または",
    romaji: "matawa",
    discourseType: "sentaku",
    jlptLevel: "N3",
    vietnameseMeaning: "Hoặc là, hay là",
    usageNuance: "Đưa ra hai lựa chọn tương đương nhau trong văn bản hành chính hoặc hướng dẫn thủ tục.",
    exampleSentenceJa: "郵送、またはメールで申請書をお送りください。",
    exampleSentenceVi: "Xin vui lòng gửi đơn xin qua đường bưu điện hoặc qua email.",
    frequencyRank: 6,
    status: "active",
  },
  {
    id: "conj-12",
    token: "それとも",
    reading: "それとも",
    romaji: "soretomo",
    discourseType: "sentaku",
    jlptLevel: "N4",
    vietnameseMeaning: "Hay là (trong câu hỏi)",
    usageNuance: "Chuyên dùng trong câu hỏi lựa chọn giữa phương án A hoặc phương án B.",
    exampleSentenceJa: "コーヒーにしますか。それとも、紅茶にしますか。",
    exampleSentenceVi: "Bạn muốn dùng cà phê hay là dùng hồng trà?",
    frequencyRank: 8,
    status: "active",
  },
  {
    id: "conj-13",
    token: "なぜなら",
    reading: "なぜなら",
    romaji: "nazenara",
    discourseType: "setsumei",
    jlptLevel: "N3",
    vietnameseMeaning: "Bởi vì, lý do là",
    usageNuance: "Bắt đầu mệnh đề giải thích lý do cho câu nói liền trước, thường kết thúc câu bằng 〜からだ.",
    exampleSentenceJa: "外出を控えている。なぜなら、感染症が流行しているからだ。",
    exampleSentenceVi: "Tôi hạn chế ra ngoài. Bởi vì dịch bệnh truyền nhiễm đang lan rộng.",
    frequencyRank: 10,
    status: "active",
  },
  {
    id: "conj-14",
    token: "つまり",
    reading: "つまり",
    romaji: "tsumari",
    discourseType: "setsumei",
    jlptLevel: "N3",
    vietnameseMeaning: "Nói cách khác, tóm lại là",
    usageNuance: "Dùng để diễn giải lại nội dung vừa nói theo cách ngắn gọn, súc tích hoặc khái quát hơn.",
    exampleSentenceJa: "彼は来週日本へ帰る。つまり、送別会を開く必要がある。",
    exampleSentenceVi: "Anh ấy tuần sau sẽ về Nhật. Nói cách khác, chúng ta cần tổ chức tiệc chia tay.",
    frequencyRank: 12,
    status: "active",
  },
  {
    id: "conj-15",
    token: "ところで",
    reading: "ところで",
    romaji: "tokorode",
    discourseType: "tenkan",
    jlptLevel: "N4",
    vietnameseMeaning: "Nhân tiện, à mà này",
    usageNuance: "Chuyển hẳn sang một chủ đề đàm thoại hoàn toàn mới không liên quan tới câu chuyện vừa trao đổi.",
    exampleSentenceJa: "今日もいい天気ですね。ところで、昨日の会議はどうでしたか。",
    exampleSentenceVi: "Hôm nay trời đẹp quá nhỉ. À mà này, cuộc họp hôm qua thế nào rồi?",
    frequencyRank: 13,
    status: "active",
  },
  {
    id: "conj-16",
    token: "さて",
    reading: "さて",
    romaji: "sate",
    discourseType: "tenkan",
    jlptLevel: "N2",
    vietnameseMeaning: "Và sau đây, nào bây giờ",
    usageNuance: "Báo hiệu việc kết thúc phần dạo đầu/chủ đề phụ và bắt đầu bước vào phần nội dung trọng tâm.",
    exampleSentenceJa: "挨拶はこれくらいにして。さて、本題に入りましょう。",
    exampleSentenceVi: "Lời chào hỏi xin dừng ở đây. Nào bây giờ, chúng ta hãy bước vào chủ đề chính.",
    frequencyRank: 15,
    status: "active",
  },
];

// ─── Edit / Create Modal ──────────────────────────────────────────────────────

interface EditConjunctionModalProps {
  isOpen: boolean;
  conjunction: JapaneseConjunctionRecord | null;
  onClose: () => void;
  onSave: (updated: JapaneseConjunctionRecord) => void;
}

const EditConjunctionModal: React.FC<EditConjunctionModalProps> = ({
  isOpen,
  conjunction,
  onClose,
  onSave,
}) => {
  const [formData, setFormData] = useState<JapaneseConjunctionRecord | null>(conjunction);

  React.useEffect(() => {
    setFormData(conjunction);
  }, [conjunction]);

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
            <span className="text-xl font-bold font-serif text-slate-900 dark:text-white">
              {formData.token}
            </span>
            <span className="text-xs font-mono text-slate-400">({formData.romaji})</span>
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
                Từ vựng (Token)
              </label>
              <input
                type="text"
                value={formData.token}
                onChange={(e) => setFormData({ ...formData, token: e.target.value })}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Cách đọc (Furigana / Hiragana)
              </label>
              <input
                type="text"
                value={formData.reading}
                onChange={(e) => setFormData({ ...formData, reading: e.target.value })}
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Nhóm quan hệ diễn ngôn
              </label>
              <select
                value={formData.discourseType}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    discourseType: e.target.value as ConjunctionDiscourseType,
                  })
                }
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
              >
                {Object.entries(DISCOURSE_TYPE_CONFIG).map(([typeKey, cfg]) => (
                  <option key={typeKey} value={typeKey}>
                    {cfg.labelJa} - {cfg.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Cấp độ JLPT
              </label>
              <select
                value={formData.jlptLevel}
                onChange={(e) =>
                  setFormData({ ...formData, jlptLevel: e.target.value as JlptLevel })
                }
                className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white font-mono focus:outline-none focus:border-[#5B8267]"
              >
                <option value="N5">JLPT N5</option>
                <option value="N4">JLPT N4</option>
                <option value="N3">JLPT N3</option>
                <option value="N2">JLPT N2</option>
                <option value="N1">JLPT N1</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Ý nghĩa tiếng Việt
            </label>
            <input
              type="text"
              value={formData.vietnameseMeaning}
              onChange={(e) => setFormData({ ...formData, vietnameseMeaning: e.target.value })}
              className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Sắc thái ngữ cảnh sử dụng (Usage Nuance)
            </label>
            <textarea
              rows={2}
              value={formData.usageNuance}
              onChange={(e) => setFormData({ ...formData, usageNuance: e.target.value })}
              className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Câu ví dụ tiếng Nhật
            </label>
            <input
              type="text"
              value={formData.exampleSentenceJa}
              onChange={(e) => setFormData({ ...formData, exampleSentenceJa: e.target.value })}
              className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white font-japanese focus:outline-none focus:border-[#5B8267]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Dịch nghĩa câu ví dụ (Tiếng Việt)
            </label>
            <input
              type="text"
              value={formData.exampleSentenceVi}
              onChange={(e) => setFormData({ ...formData, exampleSentenceVi: e.target.value })}
              className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
              required
            />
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

export const LinguisticsConjunctionsTab: React.FC = () => {
  const [conjunctions, setConjunctions] = useState<JapaneseConjunctionRecord[]>(INITIAL_CONJUNCTIONS);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>("all");
  const [selectedJlptFilter, setSelectedJlptFilter] = useState<string>("all");
  const [editingItem, setEditingItem] = useState<JapaneseConjunctionRecord | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const filteredList = useMemo(() => {
    return conjunctions.filter((c) => {
      if (selectedTypeFilter !== "all" && c.discourseType !== selectedTypeFilter) {
        return false;
      }
      if (selectedJlptFilter !== "all" && c.jlptLevel !== selectedJlptFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hit =
          c.token.toLowerCase().includes(q) ||
          c.reading.toLowerCase().includes(q) ||
          c.romaji.toLowerCase().includes(q) ||
          c.vietnameseMeaning.toLowerCase().includes(q) ||
          c.usageNuance.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [conjunctions, selectedTypeFilter, selectedJlptFilter, searchQuery]);

  const handleSaveModal = (updated: JapaneseConjunctionRecord) => {
    setConjunctions((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    setEditingItem(null);
    showToast(`Đã lưu cập nhật liên từ 「${updated.token}」!`);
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
            placeholder="Tìm liên từ (だから, しかし, vì vậy, tuy nhiên...)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#5B8267]"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap pb-1 sm:pb-0">
          <span className="text-xs text-slate-500 dark:text-slate-400">Nhóm:</span>
          <select
            value={selectedTypeFilter}
            onChange={(e) => setSelectedTypeFilter(e.target.value)}
            className="text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
          >
            <option value="all">Tất cả nhóm quan hệ</option>
            {Object.entries(DISCOURSE_TYPE_CONFIG).map(([k, cfg]) => (
              <option key={k} value={k}>
                {cfg.labelJa} - {cfg.label}
              </option>
            ))}
          </select>

          <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">JLPT:</span>
          <select
            value={selectedJlptFilter}
            onChange={(e) => setSelectedJlptFilter(e.target.value)}
            className="text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 font-mono focus:outline-none focus:border-[#5B8267]"
          >
            <option value="all">Tất cả JLPT</option>
            <option value="N5">JLPT N5</option>
            <option value="N4">JLPT N4</option>
            <option value="N3">JLPT N3</option>
            <option value="N2">JLPT N2</option>
            <option value="N1">JLPT N1</option>
          </select>
        </div>
      </div>

      {/* ── Conjunctions Grid ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredList.map((item) => {
          const typeMeta = DISCOURSE_TYPE_CONFIG[item.discourseType];

          return (
            <div
              key={item.id}
              className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm hover:border-[#5B8267]/50 transition-all flex flex-col justify-between space-y-3.5"
            >
              <div className="space-y-2.5">
                {/* Header row */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-baseline gap-2">
                      <span
                        className="text-2xl font-bold font-serif text-slate-900 dark:text-white"
                        style={{ lineHeight: 2.0 }}
                      >
                        {item.token}
                      </span>
                      <span className="text-xs font-mono text-slate-400">({item.romaji})</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                        JLPT {item.jlptLevel}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-[#5B8267] dark:text-[#7ba989]">
                      {item.vietnameseMeaning}
                    </p>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold border shrink-0 ${typeMeta.badgeColor}`}
                  >
                    {typeMeta.labelJa}
                  </span>
                </div>

                {/* Nuance */}
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  <span className="font-semibold text-slate-500 dark:text-slate-400 mr-1">
                    Sắc thái:
                  </span>
                  {item.usageNuance}
                </p>

                {/* Example sentence box */}
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200/80 dark:border-slate-800 space-y-1">
                  <p
                    className="text-xs font-medium font-japanese text-slate-900 dark:text-slate-100"
                    style={{ lineHeight: 2.0 }}
                  >
                    {item.exampleSentenceJa}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {item.exampleSentenceVi}
                  </p>
                </div>
              </div>

              {/* Footer */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                <span className="text-[11px] text-slate-400 font-mono">
                  Độ phổ biến: #{item.frequencyRank}
                </span>

                <button
                  onClick={() => setEditingItem(item)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#5B8267] dark:hover:text-[#7ba989] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Hiệu chỉnh</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Empty State */}
      {filteredList.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center bg-white dark:bg-[#151f28]/60 space-y-3">
          <GitFork className="w-8 h-8 text-slate-400 mx-auto" />
          <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Không tìm thấy liên từ phù hợp
          </h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Không có kết quả khớp với truy vấn &quot;{searchQuery}&quot;. Hãy thử từ khóa khác hoặc đặt lại bộ lọc.
          </p>
          <button
            onClick={() => {
              setSearchQuery("");
              setSelectedTypeFilter("all");
              setSelectedJlptFilter("all");
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54]"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      )}

      {/* Edit Modal */}
      <EditConjunctionModal
        isOpen={!!editingItem}
        conjunction={editingItem}
        onClose={() => setEditingItem(null)}
        onSave={handleSaveModal}
      />
    </div>
  );
};
