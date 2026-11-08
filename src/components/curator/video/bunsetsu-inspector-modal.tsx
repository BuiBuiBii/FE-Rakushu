"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Network, X, Pin, Sparkles, Layers, Info, Check } from "lucide-react";
import { SubtitleCue, Bunsetsu, Token, formatSecondsToTimestamp } from "./types";

export interface BunsetsuInspectorModalProps {
  inspectorCue?: SubtitleCue | null;
  bunsetsuList?: Bunsetsu[];
  japaneseText?: string;
  furiganaHtml?: string;
  vietnameseMeaning?: string;
  startTime?: number;
  endTime?: number;
  confidence?: number;
  isOpen?: boolean;
  onClose: () => void;
  onOpenPinOov?: (cue: SubtitleCue, token: Token) => void;
}

// ─── Universal Dependencies Master Knowledge Dictionary ───────────────────────
const UD_RELATIONS_INFO: Record<string, { nameJa: string; nameVi: string; desc: string }> = {
  root: {
    nameJa: "主述語 (Root)",
    nameVi: "Vị ngữ chính của câu",
    desc: "Đỉnh gốc cao nhất của cây cú pháp, thường là động từ hoặc tính từ kết thúc câu.",
  },
  nsubj: {
    nameJa: "主語 (が格・は格)",
    nameVi: "Chủ ngữ danh từ",
    desc: "Thành phần chủ thể thực hiện hành động hoặc ở trạng thái được miêu tả.",
  },
  obj: {
    nameJa: "直接目的語 (を格)",
    nameVi: "Tân ngữ trực tiếp",
    desc: "Thực thể chịu tác động trực tiếp của ngoại động từ (thường đi kèm trợ từ を).",
  },
  iobj: {
    nameJa: "間接目的語 (に格)",
    nameVi: "Tân ngữ gián tiếp",
    desc: "Đối tượng tiếp nhận hành động (cho/tặng/gửi/nói với).",
  },
  obl: {
    nameJa: "斜格補語 (に/で/から/と)",
    nameVi: "Bổ ngữ trạng từ / Địa điểm",
    desc: "Bổ ngữ chỉ thời gian, địa điểm, phương tiện hoặc đối tượng đồng hành.",
  },
  nmod: {
    nameJa: "名詞修飾語 (の格)",
    nameVi: "Bổ nghĩa danh từ",
    desc: "Thành phần bổ nghĩa cho danh từ đứng sau, thường kết nối bằng trợ từ の.",
  },
  advmod: {
    nameJa: "副詞的修飾語",
    nameVi: "Trạng từ bổ nghĩa",
    desc: "Bổ nghĩa cho động từ hoặc tính từ (mức độ, cách thức thực hiện).",
  },
  advcl: {
    nameJa: "副詞節 (接続助詞)",
    nameVi: "Mệnh đề phụ trạng ngữ",
    desc: "Mệnh đề phụ chỉ nguyên nhân, điều kiện, nhượng bộ (ので, から, たら, ても).",
  },
  compound: {
    nameJa: "複合語 (名詞結合)",
    nameVi: "Từ ghép / Danh từ ghép",
    desc: "Hai hoặc nhiều từ tố kết hợp tạo thành một khái niệm đơn nhất.",
  },
  case: {
    nameJa: "格助詞 / 係助詞",
    nameVi: "Trợ từ chỉ cách",
    desc: "Đánh dấu vai trò ngữ pháp của danh từ đứng trước trong cấu trúc câu.",
  },
  mark: {
    nameJa: "接続標識 (接続助詞)",
    nameVi: "Liên từ / Đánh dấu phụ thuộc",
    desc: "Từ tố đánh dấu mối liên kết logic giữa các vế câu.",
  },
  punct: {
    nameJa: "句読点",
    nameVi: "Dấu câu",
    desc: "Dấu chấm câu, dấu phẩy hoặc dấu trích dẫn kết thúc đơn vị ngữ nghĩa.",
  },
  acl: {
    nameJa: "連体修飾節",
    nameVi: "Mệnh đề định ngữ",
    desc: "Mệnh đề phụ đứng trước bổ nghĩa trực tiếp cho danh từ trung tâm.",
  },
  aux: {
    nameJa: "助動詞",
    nameVi: "Trợ động từ",
    desc: "Bổ sung ý nghĩa về thì, thể, thể bị động, sai khiến hoặc khả năng.",
  },
};

export function BunsetsuInspectorModal({
  inspectorCue,
  bunsetsuList: explicitBunsetsuList,
  japaneseText: explicitJapaneseText,
  furiganaHtml: explicitFuriganaHtml,
  vietnameseMeaning: explicitVietnameseMeaning,
  startTime: explicitStartTime,
  endTime: explicitEndTime,
  confidence: explicitConfidence,
  isOpen = true,
  onClose,
  onOpenPinOov,
}: BunsetsuInspectorModalProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [selectedRel, setSelectedRel] = useState<string | null>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Quyết định dữ liệu hiển thị (từ cue hoặc từ stepper props)
  const activeBunsetsus = explicitBunsetsuList || inspectorCue?.bunsetsuList || [];
  const activeJapaneseText = explicitJapaneseText || inspectorCue?.japaneseText || "";
  const activeFuriganaHtml = explicitFuriganaHtml || inspectorCue?.furiganaHtml || activeJapaneseText;
  const activeVietnamese = explicitVietnameseMeaning || inspectorCue?.vietnameseMeaning || "";
  const activeStartTime = explicitStartTime ?? inspectorCue?.startTime ?? 0;
  const activeEndTime = explicitEndTime ?? inspectorCue?.endTime ?? 0;
  const activeConfidence = explicitConfidence ?? inspectorCue?.asrConfidence ?? 98.6;

  if (!isOpen && !inspectorCue) return null;
  if (!inspectorCue && activeBunsetsus.length === 0) return null;
  if (!isMounted) return null;

  // ─── Chuẩn bị danh sách Token & Tính toán Head ID cho cây cú pháp ───
  const treeNodes = activeBunsetsus.map((bun, idx) => {
    let headId = -1;
    const relLower = (bun.relation || "").toLowerCase();

    if (relLower === "root") {
      headId = -1;
    } else if (bun.head) {
      headId = activeBunsetsus.findIndex(
        (b, bIdx) =>
          bIdx !== idx &&
          (b.surface.includes(bun.head) || bun.head.includes(b.surface))
      );
    }

    // Nếu không tìm thấy head cụ thể, theo ngữ pháp tiếng Nhật (head-final), mặc định trỏ về ROOT
    if (headId === -1 && relLower !== "root") {
      const rootIdx = activeBunsetsus.findIndex(
        (b) => (b.relation || "").toLowerCase() === "root"
      );
      headId = rootIdx !== -1 && rootIdx !== idx ? rootIdx : activeBunsetsus.length - 1;
    }

    return {
      id: idx,
      surface: bun.surface,
      relation: bun.relation || "dep",
      relationLabelVi: bun.relationLabelVi || "Quan hệ phụ thuộc",
      headId,
      head: bun.head,
      tokens: bun.tokens || [],
    };
  });

  // Tọa độ SVG cho Interactive Syntax Tree
  const cardWidth = 135;
  const cardGap = 24;
  const totalWidth = treeNodes.length * (cardWidth + cardGap);
  const svgWidth = Math.max(totalWidth + 60, 760);
  const svgHeight = 260;
  const baselineY = 195;

  // Danh sách các quan hệ UD duy nhất có mặt trong câu này
  const activeRelationsInSentence = Array.from(
    new Set(treeNodes.map((n) => n.relation.toLowerCase()))
  );

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[99999] w-screen h-screen flex items-center justify-center p-3 sm:p-5 overflow-hidden"
    >
      {/* Full-screen backdrop tràn viền 100% viewport */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity duration-150 animate-in fade-in"
      />

      <div
        className="relative z-10 w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#121920]">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 font-japanese">
                <Network className="w-5 h-5 text-[#5B8267]" />
                係り受け (Sơ đồ Cây Quan hệ Cú pháp Phụ thuộc &amp; Bunsetsu)
              </h3>
              <span className="px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
                Universal Dependencies
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Mô hình hóa cung liên kết phụ thuộc cú pháp giữa các đoản ngữ Bunsetsu (GiNZA NLP &amp; SudachiPy)
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Đóng modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content Scrollable Area */}
        <div className="p-5 space-y-6 overflow-y-auto flex-1">
          {/* Sentence Summary Banner */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-800/80 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400 flex-wrap gap-2">
              <span className="font-mono font-semibold text-[#5B8267]">
                Mốc thời gian: {formatSecondsToTimestamp(activeStartTime)} →{" "}
                {formatSecondsToTimestamp(activeEndTime)}
              </span>
              <span className="text-slate-500 font-mono text-[11px]">
                Tổng cộng {treeNodes.length} đoản ngữ Bunsetsu · Độ tin cậy: {activeConfidence}%
              </span>
            </div>
            <div
              className="font-japanese text-lg sm:text-xl font-bold text-slate-900 dark:text-white furigana-line"
              style={{ lineHeight: 2.2 }}
              dangerouslySetInnerHTML={{ __html: activeFuriganaHtml }}
            />
            {activeVietnamese && (
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Ý nghĩa tiếng Việt: <strong>{activeVietnamese}</strong>
              </p>
            )}
          </div>

          {/* ── Interactive Syntax Tree Diagram (SVG Canvas) ── */}
          <div className="bg-white dark:bg-[#121920] rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Network className="w-4 h-4 text-[#5B8267]" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Sơ đồ Cây Phụ thuộc Cú pháp (Interactive Syntax Tree)
                </h4>
              </div>
              <span className="text-[11px] text-slate-400">
                * Rê chuột hoặc nhấp vào khối Bunsetsu / nhãn quan hệ để làm nổi cung liên kết
              </span>
            </div>

            <div className="w-full overflow-x-auto p-2 bg-slate-50/70 dark:bg-[#0b1016] rounded-xl border border-slate-200/80 dark:border-slate-800/80">
              <svg
                width={svgWidth}
                height={svgHeight}
                className="select-none mx-auto block"
              >
                <defs>
                  <marker
                    id="bunsetsu-tree-arrow"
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
                    id="bunsetsu-tree-arrow-active"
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

                {/* ── Dependency Arcs & ROOT Line ── */}
                {treeNodes.map((node) => {
                  const nodeX = 30 + node.id * (cardWidth + cardGap) + cardWidth / 2;

                  if (node.headId === -1) {
                    // ROOT Predicate Indicator
                    const isRootHighlighted =
                      selectedRel === "root" ||
                      hoveredId === node.id ||
                      selectedRel === node.relation.toLowerCase();

                    return (
                      <g key={`root-indicator-${node.id}`}>
                        <line
                          x1={nodeX}
                          y1={baselineY - 55}
                          x2={nodeX}
                          y2={baselineY - 14}
                          stroke={isRootHighlighted ? "#5B8267" : "#94a3b8"}
                          strokeWidth={isRootHighlighted ? "2.5" : "1.5"}
                          strokeDasharray="4 2"
                          markerEnd="url(#bunsetsu-tree-arrow)"
                        />
                        <rect
                          x={nodeX - 26}
                          y={baselineY - 74}
                          width={52}
                          height={20}
                          rx={5}
                          fill={isRootHighlighted ? "#5B8267" : "#64748b"}
                          className="transition-colors"
                        />
                        <text
                          x={nodeX}
                          y={baselineY - 60}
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

                  // Non-root Arc connecting dependent node to head
                  const depX = nodeX;
                  const headX = 30 + node.headId * (cardWidth + cardGap) + cardWidth / 2;
                  const distance = Math.abs(headX - depX);
                  const arcHeight = Math.min(30 + distance * 0.32, 120);
                  const peakY = baselineY - 18 - arcHeight;
                  const midX = (depX + headX) / 2;

                  const isRelHighlighted =
                    selectedRel === node.relation.toLowerCase() ||
                    hoveredId === node.id ||
                    hoveredId === node.headId;

                  const arcPath = `M ${depX} ${baselineY - 14} Q ${midX} ${peakY - 10} ${headX} ${baselineY - 14}`;

                  return (
                    <g key={`arc-${node.id}`} className="transition-all">
                      <path
                        d={arcPath}
                        fill="none"
                        stroke={isRelHighlighted ? "#2E90D9" : "#94a3b8"}
                        strokeWidth={isRelHighlighted ? "2.5" : "1.3"}
                        strokeOpacity={isRelHighlighted ? 1 : 0.65}
                        markerEnd={
                          isRelHighlighted
                            ? "url(#bunsetsu-tree-arrow-active)"
                            : "url(#bunsetsu-tree-arrow)"
                        }
                      />
                      {/* Relation Label Pill */}
                      <rect
                        x={midX - 26}
                        y={peakY - 18}
                        width={52}
                        height={18}
                        rx={4}
                        fill={isRelHighlighted ? "#2E90D9" : "#f1f5f9"}
                        stroke={isRelHighlighted ? "#1c6fa8" : "#cbd5e1"}
                        strokeWidth="1"
                        className="cursor-pointer"
                        onClick={() =>
                          setSelectedRel(
                            selectedRel === node.relation.toLowerCase()
                              ? null
                              : node.relation.toLowerCase()
                          )
                        }
                      />
                      <text
                        x={midX}
                        y={peakY - 5}
                        textAnchor="middle"
                        fill={isRelHighlighted ? "#ffffff" : "#475569"}
                        fontSize="9.5"
                        fontWeight="bold"
                        fontFamily="monospace"
                        className="cursor-pointer"
                        onClick={() =>
                          setSelectedRel(
                            selectedRel === node.relation.toLowerCase()
                              ? null
                              : node.relation.toLowerCase()
                          )
                        }
                      >
                        {node.relation}
                      </text>
                    </g>
                  );
                })}

                {/* ── Bunsetsu Cards Row at Baseline ── */}
                {treeNodes.map((node) => {
                  const x = 30 + node.id * (cardWidth + cardGap);
                  const isHovered = hoveredId === node.id;
                  const isRoot = node.headId === -1;
                  const isSelected = selectedRel === node.relation.toLowerCase();

                  return (
                    <g
                      key={`card-${node.id}`}
                      transform={`translate(${x}, ${baselineY})`}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredId(node.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      onClick={() =>
                        setSelectedRel(
                          selectedRel === node.relation.toLowerCase()
                            ? null
                            : node.relation.toLowerCase()
                        )
                      }
                    >
                      <rect
                        x={0}
                        y={0}
                        width={cardWidth}
                        height={52}
                        rx={10}
                        fill={
                          isHovered || isSelected
                            ? "#5B8267"
                            : isRoot
                            ? "#f0fdf4"
                            : "#ffffff"
                        }
                        stroke={
                          isHovered || isSelected
                            ? "#4a6b54"
                            : isRoot
                            ? "#86efac"
                            : "#cbd5e1"
                        }
                        strokeWidth={isHovered || isSelected || isRoot ? 2 : 1}
                      />

                      {/* Bunsetsu Sequence Badge */}
                      <text
                        x={10}
                        y={15}
                        fill={isHovered || isSelected ? "#dcfce7" : "#94a3b8"}
                        fontSize="9.5"
                        fontWeight="bold"
                        fontFamily="monospace"
                      >
                        #{node.id + 1}
                      </text>

                      {/* Bunsetsu Surface */}
                      <text
                        x={cardWidth / 2}
                        y={26}
                        textAnchor="middle"
                        fill={isHovered || isSelected ? "#ffffff" : "#0f172a"}
                        fontSize="13.5"
                        fontWeight="bold"
                        fontFamily="sans-serif"
                      >
                        {node.surface}
                      </text>

                      {/* Relation Label / Head Subtitle */}
                      <text
                        x={cardWidth / 2}
                        y={43}
                        textAnchor="middle"
                        fill={isHovered || isSelected ? "#e2e8f0" : "#64748b"}
                        fontSize="9.5"
                        fontFamily="sans-serif"
                      >
                        {isRoot ? "Vị ngữ chính (Root)" : `→ ${node.relation}`}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Diagram Controls & Active Relations Chips */}
            <div className="flex items-center justify-between flex-wrap gap-2 pt-1 text-xs">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-slate-400 text-[11px] font-medium">Nhãn quan hệ trong câu:</span>
                {activeRelationsInSentence.map((rel) => {
                  const isCurSelected = selectedRel === rel;
                  const relInfo = UD_RELATIONS_INFO[rel];
                  return (
                    <button
                      key={rel}
                      type="button"
                      onClick={() => setSelectedRel(isCurSelected ? null : rel)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-mono font-semibold border transition-all cursor-pointer ${
                        isCurSelected
                          ? "bg-[#5B8267] text-white border-[#5B8267] shadow-xs"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400"
                      }`}
                      title={relInfo ? `${relInfo.nameVi} - ${relInfo.desc}` : undefined}
                    >
                      <span>{rel}</span>
                      {relInfo && (
                        <span className="text-[9.5px] opacity-80 font-sans">({relInfo.nameJa})</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedRel && (
                <button
                  type="button"
                  onClick={() => setSelectedRel(null)}
                  className="text-xs font-semibold text-[#5B8267] hover:underline cursor-pointer"
                >
                  Xóa vùng chọn nổi ({selectedRel})
                </button>
              )}
            </div>
          </div>

          {/* ── Active Selected Relation Details Card ── */}
          {selectedRel && UD_RELATIONS_INFO[selectedRel] && (
            <div className="p-3.5 rounded-xl bg-[#5B8267]/10 border border-[#5B8267]/30 text-xs space-y-1 animate-in fade-in">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold px-2 py-0.5 rounded bg-[#5B8267] text-white text-[11px]">
                  {selectedRel}
                </span>
                <strong className="text-slate-900 dark:text-white font-japanese">
                  {UD_RELATIONS_INFO[selectedRel].nameJa}
                </strong>
                <span className="text-slate-500">—</span>
                <span className="text-[#2d5638] dark:text-[#88be96] font-semibold">
                  {UD_RELATIONS_INFO[selectedRel].nameVi}
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 text-[11.5px]">
                {UD_RELATIONS_INFO[selectedRel].desc}
              </p>
            </div>
          )}

          {/* ── Detailed Bunsetsu & Token Tables ── */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#5B8267]" />
              Chi tiết danh sách Bunsetsu &amp; Token
            </h4>

            {activeBunsetsus.map((bun, idx) => (
              <div
                key={bun.id || idx}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151f28] overflow-hidden"
              >
                {/* Bunsetsu Subheader */}
                <div className="p-3 bg-slate-50 dark:bg-[#121920] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-[#5B8267]/15 text-[#5B8267]">
                      Bunsetsu #{idx + 1}
                    </span>
                    <span className="font-japanese font-bold text-sm text-slate-900 dark:text-white">
                      {bun.surface}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                    <span>
                      Head:{" "}
                      <strong className="font-japanese text-slate-700 dark:text-slate-200">
                        {bun.head || "ROOT"}
                      </strong>
                    </span>
                    <span>•</span>
                    <span className="text-[#5B8267] font-semibold">{bun.relationLabelVi || bun.relation}</span>
                  </div>
                </div>

                {/* Tokens Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-100/60 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-3 py-2">Token (Từ tố)</th>
                        <th className="px-3 py-2">Furigana</th>
                        <th className="px-3 py-2">Romaji</th>
                        <th className="px-3 py-2">Universal POS</th>
                        <th className="px-3 py-2">Từ loại tiếng Nhật</th>
                        <th className="px-3 py-2">Nghĩa tiếng Việt</th>
                        {onOpenPinOov && inspectorCue && (
                          <th className="px-3 py-2 text-right">Thao tác</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {(bun.tokens || []).map((tok, ti) => (
                        <tr key={ti} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                          <td className="px-3 py-2 font-japanese font-bold text-slate-900 dark:text-white">
                            {tok.surface}
                          </td>
                          <td className="px-3 py-2 font-japanese text-slate-600 dark:text-slate-300">
                            {tok.furigana || "—"}
                          </td>
                          <td className="px-3 py-2 font-mono text-slate-500 dark:text-slate-400">
                            {tok.romaji || "—"}
                          </td>
                          <td className="px-3 py-2">
                            <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30">
                              {tok.upos || "NOUN"}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-slate-700 dark:text-slate-300">
                            {tok.pos || "名詞"}
                          </td>
                          <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                            {tok.meaningVi || "—"}
                          </td>
                          {onOpenPinOov && inspectorCue && (
                            <td className="px-3 py-2 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenPinOov(inspectorCue, tok);
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 transition-colors cursor-pointer"
                                title="Ghim từ này vào hàng đợi OOV"
                              >
                                <Pin className="w-3 h-3" />
                                <span>Ghim OOV</span>
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#121920] flex items-center justify-between">
          <span className="text-xs text-slate-400">
            Chuẩn hóa theo mô hình Universal Dependencies và phân tích cú pháp GiNZA
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#5B8267] text-white text-xs font-semibold hover:bg-[#4a6b54] shadow-sm transition-colors min-h-[40px] cursor-pointer"
          >
            Đã hiểu &amp; Đóng
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
