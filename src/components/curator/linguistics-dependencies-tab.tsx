"use client";

import React, { useState, useMemo } from "react";
import {
  Network,
  Share2,
  Search,
  Filter,
  CheckCircle2,
  Edit3,
  BookOpen,
  Sparkles,
  Check,
  X,
  Play,
  ArrowRight,
  Info,
} from "lucide-react";
import type { DependencyRelationRecord } from "@/types/curator";

// ─── Master UD Dependency Records ─────────────────────────────────────────────

const INITIAL_DEPENDENCY_RELATIONS: DependencyRelationRecord[] = [
  {
    id: "dep-root",
    depRel: "root",
    nameVi: "Gốc của câu (Vị ngữ chính)",
    nameJa: "文の主述語 (Root)",
    category: "core_argument",
    descriptionVi: "Đỉnh gốc cao nhất của cây cú pháp, thường là vị ngữ động từ hoặc tính từ kết thúc câu.",
    exampleJa: "彼は本を読んだ。",
    headToken: "[ROOT]",
    dependentToken: "読んだ",
    direction: "left_to_right",
    status: "standard",
  },
  {
    id: "dep-nsubj",
    depRel: "nsubj",
    nameVi: "Chủ ngữ danh từ (Nominal Subject)",
    nameJa: "主語 (が格・は格)",
    category: "core_argument",
    descriptionVi: "Thành phần danh ngữ giữ vai trò chủ ngữ thực hiện hành động hoặc chủ thể trạng thái.",
    exampleJa: "猫が魚を食べた。",
    headToken: "食べた",
    dependentToken: "猫",
    direction: "left_to_right",
    status: "standard",
  },
  {
    id: "dep-obj",
    depRel: "obj",
    nameVi: "Tân ngữ trực tiếp (Direct Object)",
    nameJa: "直接目的語 (を格)",
    category: "core_argument",
    descriptionVi: "Thực thể chịu tác động trực tiếp của ngoại động từ (thường đi kèm trợ từ を).",
    exampleJa: "水を飲む。",
    headToken: "飲む",
    dependentToken: "水",
    direction: "left_to_right",
    status: "standard",
  },
  {
    id: "dep-iobj",
    depRel: "iobj",
    nameVi: "Tân ngữ gián tiếp (Indirect Object)",
    nameJa: "間接目的語 (に格)",
    category: "core_argument",
    descriptionVi: "Người hoặc đối tượng tiếp nhận hành động (thường đi kèm trợ từ に trong câu trao nhận).",
    exampleJa: "友達に手紙を送る。",
    headToken: "送る",
    dependentToken: "友達",
    direction: "left_to_right",
    status: "standard",
  },
  {
    id: "dep-obl",
    depRel: "obl",
    nameVi: "Trạng ngữ danh từ / Bổ ngữ phụ thuộc (Oblique)",
    nameJa: "斜格補語 (場所・時・手段)",
    category: "non_core_dependent",
    descriptionVi: "Bổ ngữ không cốt lõi biểu thị địa điểm (で), thời gian (に), phương tiện hoặc nguyên nhân.",
    exampleJa: "公園で走る。",
    headToken: "走る",
    dependentToken: "公園",
    direction: "left_to_right",
    status: "standard",
  },
  {
    id: "dep-advmod",
    depRel: "advmod",
    nameVi: "Phó từ bổ nghĩa (Adverbial Modifier)",
    nameJa: "副詞修飾語",
    category: "non_core_dependent",
    descriptionVi: "Phó từ bổ nghĩa cho động từ, tính từ hoặc toàn câu về mức độ, cách thức hoặc tần suất.",
    exampleJa: "とても美味しい。",
    headToken: "美味しい",
    dependentToken: "とても",
    direction: "left_to_right",
    status: "standard",
  },
  {
    id: "dep-amod",
    depRel: "amod",
    nameVi: "Tính từ bổ nghĩa cho danh từ (Adjectival Modifier)",
    nameJa: "形容詞連体修飾",
    category: "nominal_dependent",
    descriptionVi: "Tính từ đứng trước bổ nghĩa trực tiếp cho danh từ đứng sau.",
    exampleJa: "新しい車を買った。",
    headToken: "車",
    dependentToken: "新しい",
    direction: "left_to_right",
    status: "standard",
  },
  {
    id: "dep-compound",
    depRel: "compound",
    nameVi: "Từ ghép phức hợp (Compound)",
    nameJa: "複合語 (名詞結合)",
    category: "nominal_dependent",
    descriptionVi: "Hai hoặc nhiều gốc từ kết hợp chặt chẽ tạo thành danh từ ghép hoặc thuật ngữ duy nhất.",
    exampleJa: "日本語教育",
    headToken: "教育",
    dependentToken: "日本語",
    direction: "left_to_right",
    status: "standard",
  },
  {
    id: "dep-case",
    depRel: "case",
    nameVi: "Trợ từ biểu thị cách quan hệ (Case Marker)",
    nameJa: "格助詞要素",
    category: "other",
    descriptionVi: "Trợ từ ngữ pháp phụ thuộc gắn liền với danh từ phía trước để biểu thị quan hệ ngữ nghĩa.",
    exampleJa: "部屋にいる。",
    headToken: "部屋",
    dependentToken: "に",
    direction: "right_to_left",
    status: "standard",
  },
  {
    id: "dep-mark",
    depRel: "mark",
    nameVi: "Dấu hiệu nối mệnh đề phụ (Marker)",
    nameJa: "接続助詞要素",
    category: "clause_dependent",
    descriptionVi: "Trợ từ liên kết mệnh đề phụ với mệnh đề chính (から, ので, たら, けれども...).",
    exampleJa: "雨だから行かない。",
    headToken: "雨だ",
    dependentToken: "から",
    direction: "right_to_left",
    status: "standard",
  },
  {
    id: "dep-acl",
    depRel: "acl",
    nameVi: "Mệnh đề định ngữ (Adnominal Clause)",
    nameJa: "連体修飾節 (関係節)",
    category: "clause_dependent",
    descriptionVi: "Mệnh đề bổ nghĩa cho một danh từ đi sau (tương đương Relative Clause trong tiếng Anh).",
    exampleJa: "昨日買った本",
    headToken: "本",
    dependentToken: "買った",
    direction: "left_to_right",
    status: "standard",
  },
  {
    id: "dep-aux",
    depRel: "aux",
    nameVi: "Trợ động từ bổ trợ (Auxiliary)",
    nameJa: "助動詞接辞",
    category: "other",
    descriptionVi: "Trợ động từ gắn sau động từ hoặc tính từ biểu thị thì, thể, thể bị động, phủ định hoặc lịch sự.",
    exampleJa: "行きました。",
    headToken: "行き",
    dependentToken: "ました",
    direction: "right_to_left",
    status: "standard",
  },
];

// ─── Interactive Syntax Tree Samples ──────────────────────────────────────────

interface TreeToken {
  id: number;
  text: string;
  furigana?: string;
  pos: string;
  headId: number; // -1 if root
  depRel: string;
}

interface TreeSample {
  id: string;
  title: string;
  translationVi: string;
  tokens: TreeToken[];
}

const TREE_SAMPLES: TreeSample[] = [
  {
    id: "sample-1",
    title: "私は昨日、新宿のカフェで美味しいコーヒーを飲みました。",
    translationVi: "Hôm qua, tôi đã uống cà phê ngon tại một quán cà phê ở Shinjuku.",
    tokens: [
      { id: 0, text: "私", furigana: "わたし", pos: "PRON", headId: 7, depRel: "nsubj" },
      { id: 1, text: "は", furigana: "", pos: "ADP", headId: 0, depRel: "case" },
      { id: 2, text: "昨日", furigana: "きのう", pos: "NOUN", headId: 7, depRel: "obl" },
      { id: 3, text: "新宿の", furigana: "しんじゅくの", pos: "NOUN", headId: 4, depRel: "nmod" },
      { id: 4, text: "カフェで", furigana: "カフェで", pos: "NOUN", headId: 7, depRel: "obl" },
      { id: 5, text: "美味しい", furigana: "おいしい", pos: "ADJ", headId: 6, depRel: "amod" },
      { id: 6, text: "コーヒーを", furigana: "コーヒーを", pos: "NOUN", headId: 7, depRel: "obj" },
      { id: 7, text: "飲みました", furigana: "のみました", pos: "VERB", headId: -1, depRel: "root" },
    ],
  },
  {
    id: "sample-2",
    title: "急に大雨が降ったので、試合は中止になった。",
    translationVi: "Bởi vì trời đột ngột đổ mưa to, trận đấu đã bị hủy bỏ.",
    tokens: [
      { id: 0, text: "急に", furigana: "きゅうに", pos: "ADV", headId: 2, depRel: "advmod" },
      { id: 1, text: "大雨が", furigana: "おおあめが", pos: "NOUN", headId: 2, depRel: "nsubj" },
      { id: 2, text: "降ったので", furigana: "ふったので", pos: "VERB", headId: 5, depRel: "advcl" },
      { id: 3, text: "試合は", furigana: "しあいは", pos: "NOUN", headId: 5, depRel: "nsubj" },
      { id: 4, text: "中止に", furigana: "ちゅうしに", pos: "NOUN", headId: 5, depRel: "obl" },
      { id: 5, text: "なった", furigana: "なった", pos: "VERB", headId: -1, depRel: "root" },
    ],
  },
];

// ─── Syntax Tree SVG Visualizer ───────────────────────────────────────────────

const SyntaxTreeDiagram: React.FC<{
  sample: TreeSample;
  highlightedDepRel?: string | null;
  onSelectToken?: (token: TreeToken) => void;
}> = ({ sample, highlightedDepRel, onSelectToken }) => {
  const [hoveredId, setHoveredId] = useState<number | null>(null);

  const tokenWidth = 84;
  const tokenGap = 20;
  const totalWidth = sample.tokens.length * (tokenWidth + tokenGap);
  const height = 220;
  const baselineY = 175;

  return (
    <div className="w-full bg-slate-50 dark:bg-[#0e161e] rounded-xl border border-slate-200/80 dark:border-slate-800 p-4 overflow-x-auto shadow-inner">
      <div className="min-w-fit flex flex-col items-center">
        <svg
          width={Math.max(totalWidth + 40, 720)}
          height={height}
          className="select-none"
        >
          <defs>
            <marker
              id="tree-arrow"
              viewBox="0 0 10 10"
              refX="6"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#5B8267" />
            </marker>
            <marker
              id="tree-arrow-active"
              viewBox="0 0 10 10"
              refX="6"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#3d654a" />
            </marker>
          </defs>

          {/* Dependency Arcs */}
          {sample.tokens.map((tok) => {
            if (tok.headId === -1) {
              // ROOT marker above token
              const x = 30 + tok.id * (tokenWidth + tokenGap) + tokenWidth / 2;
              const isHighlight =
                highlightedDepRel === "root" || hoveredId === tok.id;

              return (
                <g key={`root-${tok.id}`}>
                  <line
                    x1={x}
                    y1={baselineY - 50}
                    x2={x}
                    y2={baselineY - 15}
                    stroke={isHighlight ? "#5B8267" : "#94a3b8"}
                    strokeWidth={isHighlight ? "2.5" : "1.5"}
                    strokeDasharray="4 2"
                    markerEnd="url(#tree-arrow)"
                  />
                  <rect
                    x={x - 22}
                    y={baselineY - 68}
                    width={44}
                    height={18}
                    rx={4}
                    fill={isHighlight ? "#5B8267" : "#64748b"}
                  />
                  <text
                    x={x}
                    y={baselineY - 55}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="10"
                    fontWeight="bold"
                    fontFamily="monospace"
                  >
                    ROOT
                  </text>
                </g>
              );
            }

            // Normal Arc between Dependent (tok.id) and Head (tok.headId)
            const depX = 30 + tok.id * (tokenWidth + tokenGap) + tokenWidth / 2;
            const headX = 30 + tok.headId * (tokenWidth + tokenGap) + tokenWidth / 2;
            const distance = Math.abs(headX - depX);
            const arcHeight = Math.min(25 + distance * 0.28, 110);
            const peakY = baselineY - 20 - arcHeight;
            const midX = (depX + headX) / 2;

            const isRelHighlight =
              highlightedDepRel === tok.depRel ||
              hoveredId === tok.id ||
              hoveredId === tok.headId;

            // Arc path
            const pathD = `M ${depX} ${baselineY - 15} Q ${midX} ${peakY - 10} ${headX} ${baselineY - 15}`;

            return (
              <g key={`arc-${tok.id}`}>
                <path
                  d={pathD}
                  fill="none"
                  stroke={isRelHighlight ? "#5B8267" : "#94a3b8"}
                  strokeWidth={isRelHighlight ? "2.5" : "1.25"}
                  strokeOpacity={isRelHighlight ? 1 : 0.6}
                  markerEnd={
                    isRelHighlight ? "url(#tree-arrow-active)" : "url(#tree-arrow)"
                  }
                />
                {/* Rel label badge */}
                <rect
                  x={midX - 22}
                  y={peakY - 16}
                  width={44}
                  height={16}
                  rx={3}
                  fill={isRelHighlight ? "#5B8267" : "#f1f5f9"}
                  stroke={isRelHighlight ? "#3d654a" : "#cbd5e1"}
                  strokeWidth="1"
                />
                <text
                  x={midX}
                  y={peakY - 4}
                  textAnchor="middle"
                  fill={isRelHighlight ? "#ffffff" : "#475569"}
                  fontSize="9.5"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {tok.depRel}
                </text>
              </g>
            );
          })}

          {/* Tokens row at the baseline */}
          {sample.tokens.map((tok) => {
            const x = 30 + tok.id * (tokenWidth + tokenGap);
            const isHovered = hoveredId === tok.id;
            const isRoot = tok.headId === -1;

            return (
              <g
                key={`tok-${tok.id}`}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredId(tok.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => onSelectToken?.(tok)}
              >
                {/* Token Box */}
                <rect
                  x={x}
                  y={baselineY - 10}
                  width={tokenWidth}
                  height={44}
                  rx={8}
                  fill={
                    isHovered
                      ? "#e2e8f0"
                      : isRoot
                      ? "#5B826715"
                      : "var(--token-bg, #ffffff)"
                  }
                  stroke={
                    isHovered
                      ? "#5B8267"
                      : isRoot
                      ? "#5B8267"
                      : "#cbd5e1"
                  }
                  strokeWidth={isHovered || isRoot ? "2" : "1"}
                  className="transition-colors dark:fill-[#151f28] dark:stroke-slate-700"
                />

                {/* Furigana */}
                {tok.furigana && (
                  <text
                    x={x + tokenWidth / 2}
                    y={baselineY + 4}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="9"
                    fontFamily="sans-serif"
                  >
                    {tok.furigana}
                  </text>
                )}

                {/* Japanese text */}
                <text
                  x={x + tokenWidth / 2}
                  y={baselineY + 18}
                  textAnchor="middle"
                  fill={isRoot ? "#5B8267" : "currentColor"}
                  fontSize="13"
                  fontWeight="bold"
                  fontFamily="sans-serif"
                  className="text-slate-900 dark:text-white"
                >
                  {tok.text}
                </text>

                {/* UPOS tag badge */}
                <text
                  x={x + tokenWidth / 2}
                  y={baselineY + 30}
                  textAnchor="middle"
                  fill="#64748b"
                  fontSize="8.5"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {tok.pos}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Translation caption */}
        <div className="w-full text-center mt-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-600 dark:text-slate-300 italic font-medium">
            &quot;{sample.translationVi}&quot;
          </p>
        </div>
      </div>
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

export const LinguisticsDependenciesTab: React.FC = () => {
  const [relations, setRelations] = useState<DependencyRelationRecord[]>(
    INITIAL_DEPENDENCY_RELATIONS
  );
  const [activeSampleId, setActiveSampleId] = useState<string>("sample-1");
  const [highlightedRel, setHighlightedRel] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const activeSample = useMemo(() => {
    return (
      TREE_SAMPLES.find((s) => s.id === activeSampleId) || TREE_SAMPLES[0]
    );
  }, [activeSampleId]);

  const filteredRelations = useMemo(() => {
    if (!searchQuery.trim()) return relations;
    const q = searchQuery.toLowerCase();
    return relations.filter(
      (r) =>
        r.depRel.toLowerCase().includes(q) ||
        r.nameVi.toLowerCase().includes(q) ||
        r.nameJa.toLowerCase().includes(q) ||
        r.descriptionVi.toLowerCase().includes(q)
    );
  }, [relations, searchQuery]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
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

      {/* ── Syntax Tree Diagram Section ── */}
      <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Network className="w-4 h-4 text-[#5B8267]" />
              Sơ đồ Cây Quan hệ Cú pháp Universal Dependencies (Interactive Syntax Tree)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Mô hình liên kết phụ thuộc giữa các từ tố tiếng Nhật chuẩn hóa GiNZA &amp; UD v2
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Chọn câu mẫu:</span>
            <select
              value={activeSampleId}
              onChange={(e) => setActiveSampleId(e.target.value)}
              className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
            >
              {TREE_SAMPLES.map((s, idx) => (
                <option key={s.id} value={s.id}>
                  Mẫu {idx + 1}: {s.title.slice(0, 24)}...
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Tree Render Canvas */}
        <SyntaxTreeDiagram
          sample={activeSample}
          highlightedDepRel={highlightedRel}
          onSelectToken={(tok) => {
            setHighlightedRel(tok.depRel);
            showToast(`Đang tô nổi quan hệ cú pháp 「${tok.depRel}」`);
          }}
        />

        <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
          <span>* Bấm vào token hoặc chọn nhãn quan hệ bên dưới để làm nổi cung liên kết</span>
          {highlightedRel && (
            <button
              onClick={() => setHighlightedRel(null)}
              className="text-[#5B8267] font-semibold hover:underline"
            >
              Xóa vùng chọn nổi ({highlightedRel})
            </button>
          )}
        </div>
      </div>

      {/* ── Sub-header / Filter bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white dark:bg-[#151f28] p-4 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm nhãn quan hệ (nsubj, obj, obl, chủ ngữ...)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#5B8267]"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Tổng cộng: <strong className="text-slate-800 dark:text-slate-200 font-mono">{filteredRelations.length}</strong> nhãn chuẩn
          </span>
        </div>
      </div>

      {/* ── Dependency Relations Table ── */}
      <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0e161e] text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4 font-mono">Nhãn UD (depRel)</th>
                <th className="py-3 px-4">Tên tiếng Việt</th>
                <th className="py-3 px-4">Tên tiếng Nhật</th>
                <th className="py-3 px-4">Mô tả chức năng ngữ pháp</th>
                <th className="py-3 px-4">Ví dụ thực tế</th>
                <th className="py-3 px-4 text-center">Trực quan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {filteredRelations.map((r) => {
                const isHighlighted = highlightedRel === r.depRel;

                return (
                  <tr
                    key={r.id}
                    onClick={() =>
                      setHighlightedRel(isHighlighted ? null : r.depRel)
                    }
                    className={`cursor-pointer transition-colors ${
                      isHighlighted
                        ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/20 font-medium"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-200"
                    }`}
                  >
                    <td className="py-3.5 px-4 font-mono">
                      <span className="px-2 py-0.5 rounded font-bold font-mono text-xs bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
                        {r.depRel}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                      {r.nameVi}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                      {r.nameJa}
                    </td>
                    <td className="py-3.5 px-4 max-w-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {r.descriptionVi}
                    </td>
                    <td className="py-3.5 px-4 font-japanese text-slate-800 dark:text-slate-100">
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        {r.exampleJa}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setHighlightedRel(r.depRel);
                        }}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
                          isHighlighted
                            ? "bg-[#5B8267] text-white"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#5B8267]"
                        }`}
                      >
                        {isHighlighted ? "Đang chọn" : "Xem cây"}
                      </button>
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
};
