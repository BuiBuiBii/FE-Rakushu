"use client";

import React from "react";
import { Layers, X, GitCommit, Pin } from "lucide-react";
import { SubtitleCue, Token, formatSecondsToTimestamp } from "./types";

interface BunsetsuInspectorModalProps {
  inspectorCue: SubtitleCue | null;
  onClose: () => void;
  onOpenPinOov: (cue: SubtitleCue, token: Token) => void;
}

export function BunsetsuInspectorModal({
  inspectorCue,
  onClose,
  onOpenPinOov,
}: BunsetsuInspectorModalProps) {
  if (!inspectorCue) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-3xl max-h-[85vh] flex flex-col rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#121920]">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Layers className="w-5 h-5 text-[#5B8267]" />
                Phân tích Bunsetsu &amp; Cấu trúc Phụ thuộc (GiNZA NLP)
              </h3>
              <span className="px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-[#5B8267]/15 text-[#5B8267]">
                UDependency
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Phân tách câu thành các đoản ngữ cơ sở (文節) và quan hệ cú pháp giữa các Token
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
            title="Đóng modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content Scrollable Area */}
        <div className="p-5 space-y-6 overflow-y-auto flex-1">
          {/* Cue Summary Banner */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-800/80 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-mono font-semibold text-[#5B8267]">
                Mốc thời gian: {formatSecondsToTimestamp(inspectorCue.startTime)} →{" "}
                {formatSecondsToTimestamp(inspectorCue.endTime)}
              </span>
              <span>Độ tin cậy Whisper: {inspectorCue.asrConfidence}%</span>
            </div>
            <div
              className="font-japanese text-lg sm:text-xl font-bold text-slate-900 dark:text-white furigana-line"
              style={{ lineHeight: 2.2 }}
              dangerouslySetInnerHTML={{ __html: inspectorCue.furiganaHtml }}
            />
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Ý nghĩa: <strong>{inspectorCue.vietnameseMeaning}</strong>
            </p>
          </div>

          {/* Dependency Relation Graph Visualizer */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Biểu đồ phụ thuộc cú pháp (Dependency Graph)
            </h4>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-800 flex items-center gap-3 overflow-x-auto pb-3">
              {inspectorCue.bunsetsuList.map((bun, i) => (
                <div key={bun.id} className="flex items-center gap-2 shrink-0">
                  <div className="p-3 rounded-xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 shadow-sm text-center min-w-[120px]">
                    <span className="font-japanese font-bold text-sm text-slate-900 dark:text-white block">
                      {bun.surface}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-[#5B8267] block mt-0.5">
                      {bun.relation}
                    </span>
                    <span className="text-[10px] text-slate-400 block">
                      {bun.relationLabelVi}
                    </span>
                  </div>

                  {i < inspectorCue.bunsetsuList.length - 1 && (
                    <div className="flex flex-col items-center text-slate-400 px-1">
                      <GitCommit className="w-4 h-4 text-[#5B8267]" />
                      <span className="text-[9px] font-mono">phụ thuộc</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Detailed Bunsetsu & Token Tables */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Chi tiết danh sách Bunsetsu &amp; Token
            </h4>

            {inspectorCue.bunsetsuList.map((bun, idx) => (
              <div
                key={bun.id}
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
                        {bun.head}
                      </strong>
                    </span>
                    <span>•</span>
                    <span className="text-[#5B8267] font-semibold">{bun.relationLabelVi}</span>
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
                        <th className="px-3 py-2 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {bun.tokens.map((tok, ti) => (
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
                              {tok.upos}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-slate-700 dark:text-slate-300">
                            {tok.pos}
                          </td>
                          <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                            {tok.meaningVi || "—"}
                          </td>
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
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#121920] flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#5B8267] text-white text-xs font-semibold hover:bg-[#4a6b54] shadow-sm transition-colors min-h-[44px]"
          >
            Đã hiểu &amp; Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
