"use client";

import React, { useState, useMemo, useCallback, useEffect } from "react";
import {
  Network,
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
  Download,
  Upload,
  FileJson,
  AlertCircle,
  GitCommit,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  Loader2,
  Database,
} from "lucide-react";
import type { DependencyRelationRecord } from "@/types/curator";
import { dependencyRelationshipApi } from "@/api";
import type { DependencyRelationshipResponse } from "@/types/dependency-relationship";


// ─── Master UD Dependency Records with Japanese Terminology ───────────────────

const INITIAL_DEPENDENCY_RELATIONS: DependencyRelationRecord[] = [
  {
    id: "dep-root",
    depRel: "root",
    nameVi: "Vị ngữ chính của câu",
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
    nameVi: "Chủ ngữ danh từ",
    nameJa: "主語 (が格・は格)",
    category: "core_argument",
    descriptionVi: "Thành phần danh ngữ giữ vai trò chủ thể thực hiện hành động hoặc trạng thái.",
    exampleJa: "猫が魚を食べた。",
    headToken: "食べた",
    dependentToken: "猫",
    direction: "left_to_right",
    status: "standard",
  },
  {
    id: "dep-obj",
    depRel: "obj",
    nameVi: "Tân ngữ trực tiếp",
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
    nameVi: "Tân ngữ gián tiếp",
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
    nameVi: "Bổ ngữ liên dụng / Trạng ngữ",
    nameJa: "斜格補語・連用修飾 (で格・に格)",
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
    nameVi: "Phó từ bổ nghĩa",
    nameJa: "副詞修飾語 (連用修飾)",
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
    nameVi: "Tính từ bổ nghĩa danh từ",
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
    nameVi: "Từ ghép phức hợp",
    nameJa: "複合語 (名詞結合)",
    category: "nominal_dependent",
    descriptionVi: "Hai danh từ ghép nối trực tiếp tạo thành thuật ngữ hoặc danh từ ghép.",
    exampleJa: "東京大学に行く。",
    headToken: "大学",
    dependentToken: "東京",
    direction: "left_to_right",
    status: "standard",
  },
  {
    id: "dep-acl",
    depRel: "acl",
    nameVi: "Mệnh đề định ngữ bổ nghĩa",
    nameJa: "連体修飾節",
    category: "clause_dependent",
    descriptionVi: "Mệnh đề vị ngữ đứng trước bổ nghĩa cho danh từ đi liền sau.",
    exampleJa: "昨日買った本。",
    headToken: "本",
    dependentToken: "買った",
    direction: "left_to_right",
    status: "standard",
  },
  {
    id: "dep-advcl",
    depRel: "advcl",
    nameVi: "Mệnh đề trạng ngữ phụ thuộc",
    nameJa: "接続節・連用修飾節",
    category: "clause_dependent",
    descriptionVi: "Mệnh đề phụ liên kết với mệnh đề chính bằng trợ từ nối (ので, から, たら, て).",
    exampleJa: "雨が降ったので、家にいた。",
    headToken: "いた",
    dependentToken: "降った",
    direction: "left_to_right",
    status: "standard",
  },
  {
    id: "dep-case",
    depRel: "case",
    nameVi: "Trợ từ cách phụ thuộc",
    nameJa: "格助詞修飾 (Case marker)",
    category: "other",
    descriptionVi: "Trợ từ gắn kết với danh từ phía trước để biểu thị vai trò cú pháp.",
    exampleJa: "本を読む。",
    headToken: "本",
    dependentToken: "を",
    direction: "left_to_right",
    status: "standard",
  },
  {
    id: "dep-cop",
    depRel: "cop",
    nameVi: "Trợ động từ phán đoán (Hệ từ)",
    nameJa: "係辞・コピュラ (だ・である)",
    category: "other",
    descriptionVi: "Từ liên kết vị ngữ danh từ biểu thị phán đoán xác quyết (だ, です, である).",
    exampleJa: "彼は学生だ。",
    headToken: "学生",
    dependentToken: "だ",
    direction: "left_to_right",
    status: "standard",
  },
];

// ─── Interactive Tree Samples ─────────────────────────────────────────────────

interface TreeToken {
  id: number;
  form: string;
  reading: string;
  lemma: string;
  pos: string;
  depRel: string;
  headId: number; // -1 = ROOT
}

interface TreeSample {
  id: string;
  title: string;
  sentenceJa: string;
  translationVi: string;
  tokens: TreeToken[];
}

const TREE_SAMPLES: TreeSample[] = [
  {
    id: "sample-1",
    title: "Câu đơn cơ bản: 主語 + 目的語 + 述語",
    sentenceJa: "猫が魚を食べた。",
    translationVi: "Con mèo đã ăn con cá.",
    tokens: [
      { id: 0, form: "猫", reading: "ねこ", lemma: "猫", pos: "NOUN", depRel: "nsubj", headId: 3 },
      { id: 1, form: "が", reading: "が", lemma: "が", pos: "ADP", depRel: "case", headId: 0 },
      { id: 2, form: "魚", reading: "さかな", lemma: "魚", pos: "NOUN", depRel: "obj", headId: 3 },
      { id: 3, form: "を", reading: "を", lemma: "を", pos: "ADP", depRel: "case", headId: 2 },
      { id: 4, form: "食べた", reading: "たべた", lemma: "食べる", pos: "VERB", depRel: "root", headId: -1 },
      { id: 5, form: "。", reading: "。", lemma: "。", pos: "PUNCT", depRel: "punct", headId: 4 },
    ],
  },
  {
    id: "sample-2",
    title: "Câu ghép liên dụng: 連用修飾 + 連体修飾 + 述語",
    sentenceJa: "昨日買った新しい本を読んだ。",
    translationVi: "Tôi đã đọc cuốn sách mới mua hôm qua.",
    tokens: [
      { id: 0, form: "昨日", reading: "きのう", lemma: "昨日", pos: "NOUN", depRel: "obl", headId: 1 },
      { id: 1, form: "買った", reading: "かった", lemma: "買う", pos: "VERB", depRel: "acl", headId: 3 },
      { id: 2, form: "新しい", reading: "あたらしい", lemma: "新しい", pos: "ADJ", depRel: "amod", headId: 3 },
      { id: 3, form: "本", reading: "ほん", lemma: "本", pos: "NOUN", depRel: "obj", headId: 5 },
      { id: 4, form: "を", reading: "を", lemma: "を", pos: "ADP", depRel: "case", headId: 3 },
      { id: 5, form: "読んだ", reading: "よんだ", lemma: "読む", pos: "VERB", depRel: "root", headId: -1 },
      { id: 6, form: "。", reading: "。", lemma: "。", pos: "PUNCT", depRel: "punct", headId: 5 },
    ],
  },
  {
    id: "sample-3",
    title: "Câu nguyên nhân kết quả: 接続節 (advcl)",
    sentenceJa: "雨が降ったので傘を持っていきます。",
    translationVi: "Vì trời đã mưa nên tôi mang theo ô đi.",
    tokens: [
      { id: 0, form: "雨", reading: "あめ", lemma: "雨", pos: "NOUN", depRel: "nsubj", headId: 2 },
      { id: 1, form: "が", reading: "が", lemma: "が", pos: "ADP", depRel: "case", headId: 0 },
      { id: 2, form: "降った", reading: "ふった", lemma: "降る", pos: "VERB", depRel: "advcl", headId: 6 },
      { id: 3, form: "ので", reading: "ので", lemma: "ので", pos: "SCONJ", depRel: "mark", headId: 2 },
      { id: 4, form: "傘", reading: "かさ", lemma: "傘", pos: "NOUN", depRel: "obj", headId: 6 },
      { id: 5, form: "を", reading: "を", lemma: "を", pos: "ADP", depRel: "case", headId: 4 },
      { id: 6, form: "持っていきます", reading: "もっていきます", lemma: "持っていく", pos: "VERB", depRel: "root", headId: -1 },
      { id: 7, form: "。", reading: "。", lemma: "。", pos: "PUNCT", depRel: "punct", headId: 6 },
    ],
  },
];

// ─── SVG Interactive Syntax Tree Component ────────────────────────────────────

interface SyntaxTreeProps {
  sample: TreeSample;
  highlightedDepRel: string | null;
  onSelectToken: (tok: TreeToken) => void;
}

const SyntaxTreeDiagram: React.FC<SyntaxTreeProps> = ({
  sample,
  highlightedDepRel,
  onSelectToken,
}) => {
  const [hoveredId, setHoveredId] = useState<number | null>(null);

  const tokenWidth = 90;
  const tokenGap = 24;
  const totalWidth = sample.tokens.length * (tokenWidth + tokenGap);
  const height = 240;
  const baselineY = 190;

  return (
    <div className="w-full overflow-x-auto p-4 bg-slate-50 dark:bg-[#0e161e] rounded-xl border border-slate-200 dark:border-slate-800">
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
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#2E90D9" />
            </marker>
          </defs>

          {/* Dependency Arcs */}
          {sample.tokens.map((tok) => {
            if (tok.headId === -1) {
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
                    x={x - 24}
                    y={baselineY - 68}
                    width={48}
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

            const pathD = `M ${depX} ${baselineY - 15} Q ${midX} ${peakY - 10} ${headX} ${baselineY - 15}`;

            return (
              <g key={`arc-${tok.id}`}>
                <path
                  d={pathD}
                  fill="none"
                  stroke={isRelHighlight ? "#2E90D9" : "#94a3b8"}
                  strokeWidth={isRelHighlight ? "2.5" : "1.25"}
                  strokeOpacity={isRelHighlight ? 1 : 0.6}
                  markerEnd={
                    isRelHighlight ? "url(#tree-arrow-active)" : "url(#tree-arrow)"
                  }
                />
                <rect
                  x={midX - 22}
                  y={peakY - 16}
                  width={44}
                  height={16}
                  rx={3}
                  fill={isRelHighlight ? "#2E90D9" : "#f1f5f9"}
                  stroke={isRelHighlight ? "#1c6fa8" : "#cbd5e1"}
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

          {/* Tokens row */}
          {sample.tokens.map((tok) => {
            const x = 30 + tok.id * (tokenWidth + tokenGap);
            const isHovered = hoveredId === tok.id;
            const isRoot = tok.headId === -1;

            return (
              <g
                key={`tok-${tok.id}`}
                transform={`translate(${x}, ${baselineY})`}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredId(tok.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => onSelectToken(tok)}
              >
                <rect
                  x={0}
                  y={0}
                  width={tokenWidth}
                  height={42}
                  rx={8}
                  fill={isHovered ? "#5B8267" : isRoot ? "#f0fdf4" : "#ffffff"}
                  stroke={isHovered ? "#4a6b54" : isRoot ? "#86efac" : "#cbd5e1"}
                  strokeWidth={isHovered || isRoot ? 2 : 1}
                />
                <text
                  x={tokenWidth / 2}
                  y={18}
                  textAnchor="middle"
                  fill={isHovered ? "#ffffff" : "#0f172a"}
                  fontSize="13"
                  fontWeight="bold"
                  fontFamily="sans-serif"
                >
                  {tok.form}
                </text>
                <text
                  x={tokenWidth / 2}
                  y={33}
                  textAnchor="middle"
                  fill={isHovered ? "#e2e8f0" : "#64748b"}
                  fontSize="10"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {tok.pos}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="w-full text-center mt-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-600 dark:text-slate-300 italic font-medium">
            &quot;{sample.translationVi}&quot;
          </p>
        </div>
      </div>
    </div>
  );
};

// ─── Modal: Import Dependencies Master Data ───────────────────────────────────

interface ImportDependenciesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (imported: DependencyRelationRecord[]) => void;
}

const ImportDependenciesModal: React.FC<ImportDependenciesModalProps> = ({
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
      const list = Array.isArray(parsed) ? parsed : parsed.dependencyRelations || parsed.relations;
      if (!Array.isArray(list)) {
        setParseError("JSON không chứa danh sách quan hệ cú pháp hợp lệ.");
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
      const list = Array.isArray(parsed) ? parsed : parsed.dependencyRelations || parsed.relations;
      if (Array.isArray(list) && list.length > 0) {
        onImport(list as DependencyRelationRecord[]);
        onClose();
      }
    } catch (err: unknown) {
      setParseError(`Lỗi cú pháp: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleLoadSample = () => {
    setJsonText(JSON.stringify(INITIAL_DEPENDENCY_RELATIONS, null, 2));
    setPreviewCount(INITIAL_DEPENDENCY_RELATIONS.length);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#151f28] rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <FileJson className="w-5 h-5 text-[#5B8267]" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Nhập Master Data 係り受け (Cú pháp phụ thuộc)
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
          Dán nội dung JSON nhãn quan hệ cú pháp Universal Dependencies (UD v2):
        </p>

        <textarea
          rows={8}
          value={jsonText}
          onChange={(e) => handleValidate(e.target.value)}
          placeholder='[\n  {\n    "id": "dep-root",\n    "depRel": "root",\n    "nameJa": "文の主述語",\n    ...\n  }\n]'
          className="w-full text-xs font-mono p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
        />

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handleLoadSample}
            className="text-xs font-semibold text-[#5B8267] hover:underline"
          >
            Nạp mẫu 12 nhãn quan hệ cú pháp chuẩn
          </button>
          {previewCount !== null && (
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
              ✓ Hợp lệ ({previewCount} nhãn)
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
            Đồng bộ cú pháp
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Helper: Map Backend Response to UI Record ───────────────────────────────

const mapBackendToRecord = (item: DependencyRelationshipResponse): DependencyRelationRecord => {
  const code = item.code || item.id;
  const initial = INITIAL_DEPENDENCY_RELATIONS.find(
    (r) => r.depRel.toLowerCase() === code.toLowerCase() || r.id === item.id
  );
  return {
    id: item.id,
    depRel: code,
    nameVi: item.name || initial?.nameVi || "",
    nameJa: item.japaneseName || initial?.nameJa || "",
    descriptionVi: item.description || initial?.descriptionVi || "",
    category: initial?.category || "other",
    exampleJa: initial?.exampleJa || "―",
    headToken: initial?.headToken || "",
    dependentToken: initial?.dependentToken || "",
    direction: initial?.direction || "left_to_right",
    status: initial?.status || "standard",
  };
};

// ─── Modal: Create / Edit Dependency Relation ─────────────────────────────────

interface DependencyRelationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: {
    code: string;
    name: string;
    japaneseName: string;
    description: string;
  }) => Promise<void>;
  initialData?: DependencyRelationRecord | null;
  isSubmitting: boolean;
}

const DependencyRelationModal: React.FC<DependencyRelationModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  isSubmitting,
}) => {
  const isEdit = Boolean(initialData);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [japaneseName, setJapaneseName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setCode(initialData.depRel || "");
      setName(initialData.nameVi || "");
      setJapaneseName(initialData.nameJa || "");
      setDescription(initialData.descriptionVi || "");
    } else {
      setCode("");
      setName("");
      setJapaneseName("");
      setDescription("");
    }
    setError(null);
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setError("Vui lòng nhập mã nhãn quan hệ cú pháp (depRel).");
      return;
    }
    if (!name.trim()) {
      setError("Vui lòng nhập tên tiếng Việt của quan hệ cú pháp.");
      return;
    }
    setError(null);
    try {
      await onSubmit({
        code: code.trim(),
        name: name.trim(),
        japaneseName: japaneseName.trim(),
        description: description.trim(),
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Đã có lỗi xảy ra khi lưu quan hệ cú pháp.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#151f28] rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Network className="w-5 h-5 text-[#5B8267]" />
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {isEdit ? "Chỉnh sửa quan hệ cú pháp" : "Thêm quan hệ cú pháp mới"}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                係り受け関係 (Universal Dependencies v2)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg transition-colors"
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
          {/* Code */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Nhãn UD (code / depRel) <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              disabled={isEdit || isSubmitting}
              placeholder="ví dụ: nsubj, obj, obl, compound, acl..."
              className="w-full text-xs font-mono px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white disabled:opacity-60 focus:outline-none focus:border-[#5B8267]"
            />
            {isEdit && (
              <p className="text-[10px] text-slate-400 mt-1">
                * Nhãn UD là mã định danh không thể thay đổi sau khi tạo.
              </p>
            )}
          </div>

          {/* Name Vi */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Tên tiếng Việt <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isSubmitting}
              placeholder="ví dụ: Chủ ngữ danh từ, Tân ngữ trực tiếp..."
              className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
            />
          </div>

          {/* Name Ja */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Tên tiếng Nhật (係り受け名称)
            </label>
            <input
              type="text"
              value={japaneseName}
              onChange={(e) => setJapaneseName(e.target.value)}
              disabled={isSubmitting}
              placeholder="ví dụ: 主語 (が格・は格), 直接目的語 (を格)..."
              className="w-full text-xs font-japanese px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Mô tả chức năng ngữ pháp
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isSubmitting}
              placeholder="Mô tả vai trò cú pháp trong câu, trợ từ thường đi kèm, cách phân tích..."
              className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
            />
          </div>

          {/* Footer buttons */}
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
              <span>{isEdit ? "Cập nhật" : "Tạo mới"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Modal: Delete Confirmation ───────────────────────────────────────────────

interface DeleteConfirmModalProps {
  isOpen: boolean;
  item: DependencyRelationRecord | null;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  isSubmitting: boolean;
}

const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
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
              Xóa quan hệ cú pháp
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Hành động này sẽ xóa quan hệ cú pháp khỏi cơ sở dữ liệu.
            </p>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-800 text-xs space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-500">Mã nhãn:</span>
            <span className="font-mono font-bold text-[#5B8267]">{item.depRel}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-500">Tiếng Việt:</span>
            <span className="text-slate-800 dark:text-slate-200">{item.nameVi}</span>
          </div>
          {item.nameJa && (
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-500">Tiếng Nhật:</span>
              <span className="font-japanese text-slate-800 dark:text-slate-200">{item.nameJa}</span>
            </div>
          )}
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

// ─── Main Component ───────────────────────────────────────────────────────────

export const LinguisticsDependenciesTab: React.FC = () => {
  const [relations, setRelations] = useState<DependencyRelationRecord[]>(
    INITIAL_DEPENDENCY_RELATIONS
  );
  const [activeSampleId, setActiveSampleId] = useState<string>("sample-1");
  const [highlightedRel, setHighlightedRel] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // API State
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [hasBackendData, setHasBackendData] = useState<boolean>(false);

  // CRUD Modals State
  const [isRelationModalOpen, setIsRelationModalOpen] = useState<boolean>(false);
  const [editingRelation, setEditingRelation] = useState<DependencyRelationRecord | null>(null);
  const [deletingRelation, setDeletingRelation] = useState<DependencyRelationRecord | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  // Fetch relations from backend
  const loadRelations = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await dependencyRelationshipApi.getAll();
      if (Array.isArray(data) && data.length > 0) {
        const mapped = data.map(mapBackendToRecord);
        setRelations(mapped);
        setHasBackendData(true);
      } else {
        setRelations(INITIAL_DEPENDENCY_RELATIONS);
        setHasBackendData(false);
      }
    } catch (err: unknown) {
      console.warn("Không thể tải quan hệ cú pháp từ API, sử dụng dữ liệu cục bộ:", err);
      setRelations(INITIAL_DEPENDENCY_RELATIONS);
      setHasBackendData(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRelations();
  }, [loadRelations]);

  const activeSample = useMemo(() => {
    return TREE_SAMPLES.find((s) => s.id === activeSampleId) || TREE_SAMPLES[0];
  }, [activeSampleId]);

  const filteredRelations = useMemo(() => {
    if (!searchQuery.trim()) return relations;
    const q = searchQuery.toLowerCase();
    return relations.filter(
      (r) =>
        r.depRel.toLowerCase().includes(q) ||
        r.nameVi.toLowerCase().includes(q) ||
        r.nameJa.toLowerCase().includes(q) ||
        r.descriptionVi.toLowerCase().includes(q) ||
        r.exampleJa.includes(q)
    );
  }, [relations, searchQuery]);

  // Handle Create or Update
  const handleSaveRelation = async (formData: {
    code: string;
    name: string;
    japaneseName: string;
    description: string;
  }) => {
    setIsSubmitting(true);
    try {
      if (editingRelation) {
        // If the item exists in backend, update it
        if (!editingRelation.id.startsWith("dep-")) {
          await dependencyRelationshipApi.update(editingRelation.id, {
            name: formData.name,
            japaneseName: formData.japaneseName,
            description: formData.description,
          });
        } else {
          // If editing a local mock item, create it in backend
          await dependencyRelationshipApi.create({
            code: formData.code,
            name: formData.name,
            japaneseName: formData.japaneseName,
            description: formData.description,
          });
        }
        showToast(`Đã lưu quan hệ cú pháp 「${formData.code}」 thành công!`);
      } else {
        // Create new
        await dependencyRelationshipApi.create({
          code: formData.code,
          name: formData.name,
          japaneseName: formData.japaneseName,
          description: formData.description,
        });
        showToast(`Đã tạo mới quan hệ cú pháp 「${formData.code}」 thành công!`);
      }
      await loadRelations();
    } catch (err: unknown) {
      console.error("Lỗi khi lưu quan hệ cú pháp:", err);
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Delete
  const handleDeleteRelation = async () => {
    if (!deletingRelation) return;
    setIsSubmitting(true);
    try {
      if (!deletingRelation.id.startsWith("dep-")) {
        await dependencyRelationshipApi.delete(deletingRelation.id);
      }
      showToast(`Đã xóa quan hệ cú pháp 「${deletingRelation.depRel}」 thành công!`);
      setDeletingRelation(null);
      await loadRelations();
    } catch (err: unknown) {
      console.error("Lỗi khi xóa quan hệ cú pháp:", err);
      showToast("Không thể xóa quan hệ cú pháp.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Seed standard relations to backend
  const handleSeedMasterData = async () => {
    setIsSubmitting(true);
    try {
      let created = 0;
      for (const item of INITIAL_DEPENDENCY_RELATIONS) {
        await dependencyRelationshipApi.create({
          code: item.depRel,
          name: item.nameVi,
          japaneseName: item.nameJa,
          description: item.descriptionVi,
        });
        created++;
      }
      showToast(`Đã đồng bộ ${created} quan hệ cú pháp chuẩn lên máy chủ!`);
      await loadRelations();
    } catch (err: unknown) {
      console.error("Lỗi khi đồng bộ dữ liệu chuẩn:", err);
      showToast("Có lỗi xảy ra trong quá trình đồng bộ lên máy chủ.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExportJson = useCallback(() => {
    const exportData = {
      module: "Rakushu Dependency Syntax Standards (係り受け)",
      schemaVersion: "2.0.0",
      exportedAt: new Date().toISOString(),
      standard: "Universal Dependencies v2 & GiNZA Bunsetsu",
      totalRelations: relations.length,
      relations,
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rakushu-dependencies-standards-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("Đã xuất tệp Master Data 係り受け thành công!");
  }, [relations, showToast]);

  const handleImportSuccess = (imported: DependencyRelationRecord[]) => {
    setRelations(imported);
    showToast(`Đã nạp thành công ${imported.length} nhãn quan hệ cú pháp!`);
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
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 font-japanese">
              <Network className="w-5 h-5 text-[#5B8267]" />
              係り受け (Cú pháp phụ thuộc &amp; Cụm Bunsetsu)
            </h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30 font-medium">
              Universal Dependencies
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Mô hình hóa cấu trúc quan hệ phụ thuộc cú pháp giữa các vế câu (係り受け関係) phục vụ phân tích ngữ nghĩa và bóc tách câu thoại
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              setEditingRelation(null);
              setIsRelationModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#5B8267] hover:bg-[#4a6b54] text-white transition-colors shadow-sm"
            title="Thêm quan hệ cú pháp mới"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm quan hệ</span>
          </button>
          <button
            type="button"
            onClick={loadRelations}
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
            title="Xuất Master Data 係り受け dạng JSON"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Xuất JSON</span>
          </button>
          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm"
            title="Nhập Master Data 係り受け từ JSON"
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
                Chưa có dữ liệu quan hệ cú pháp trên máy chủ
              </p>
              <p className="text-amber-700 dark:text-amber-400 mt-0.5">
                Hệ thống đang hiển thị 12 nhãn chuẩn Universal Dependencies mẫu. Bạn có thể đồng bộ trực tiếp lên máy chủ để kích hoạt lưu trữ.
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
            <span>Đồng bộ 12 nhãn mẫu lên máy chủ</span>
          </button>
        </div>
      )}

      {/* ── Syntax Tree Diagram Section ── */}
      <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Network className="w-4 h-4 text-[#5B8267]" />
              Sơ đồ Cây Quan hệ Cú pháp 係り受け (Interactive Syntax Tree)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Mô hình hóa cung liên kết phụ thuộc giữa các cụm từ tiếng Nhật (GiNZA NLP &amp; Universal Dependencies)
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
                  Mẫu {idx + 1}: {s.title.slice(0, 26)}...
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
            placeholder="Tìm nhãn quan hệ (nsubj, 主語, obj, obl...)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#5B8267]"
          />
        </div>

        <div className="flex items-center gap-2">
          {isLoading ? (
            <div className="flex items-center gap-1.5 text-xs text-[#5B8267]">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Đang tải...</span>
            </div>
          ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Tổng cộng: <strong className="text-slate-800 dark:text-slate-200 font-mono">{filteredRelations.length}</strong> nhãn chuẩn 係り受け
            </span>
          )}
        </div>
      </div>

      {/* ── Dependency Relations Table ── */}
      <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0e161e] text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4 font-mono">Nhãn UD (depRel)</th>
                <th className="py-3 px-4">Tên tiếng Nhật (係り受け)</th>
                <th className="py-3 px-4">Tên tiếng Việt</th>
                <th className="py-3 px-4">Mô tả chức năng ngữ pháp</th>
                <th className="py-3 px-4">Ví dụ thực tế</th>
                <th className="py-3 px-4 text-center">Trực quan</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {isLoading && relations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    <div className="flex items-center justify-center gap-2 text-xs">
                      <Loader2 className="w-4 h-4 animate-spin text-[#5B8267]" />
                      <span>Đang nạp dữ liệu quan hệ cú pháp...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredRelations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Không tìm thấy quan hệ cú pháp phù hợp với từ khóa &quot;{searchQuery}&quot;
                  </td>
                </tr>
              ) : (
                filteredRelations.map((r) => {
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
                        <span className="px-2 py-0.5 rounded font-bold font-mono text-xs bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/30 dark:border-[#7da78c]/45">
                          {r.depRel}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-japanese font-semibold text-slate-900 dark:text-white">
                        {r.nameJa}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">
                        {r.nameVi}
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
                          type="button"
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
                      <td className="py-3.5 px-4 text-right">
                        <div
                          className="flex items-center justify-end gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRelation(r);
                              setIsRelationModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#5B8267] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            title="Chỉnh sửa quan hệ cú pháp"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingRelation(r)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                            title="Xóa quan hệ cú pháp"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Create / Edit Modal ── */}
      <DependencyRelationModal
        isOpen={isRelationModalOpen}
        onClose={() => {
          setIsRelationModalOpen(false);
          setEditingRelation(null);
        }}
        onSubmit={handleSaveRelation}
        initialData={editingRelation}
        isSubmitting={isSubmitting}
      />

      {/* ── Delete Confirm Modal ── */}
      <DeleteConfirmModal
        isOpen={Boolean(deletingRelation)}
        item={deletingRelation}
        onClose={() => setDeletingRelation(null)}
        onConfirm={handleDeleteRelation}
        isSubmitting={isSubmitting}
      />

      {/* ── Import Modal ── */}
      <ImportDependenciesModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={handleImportSuccess}
      />
    </div>
  );
};

