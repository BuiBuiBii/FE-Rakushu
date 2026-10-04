"use client";

import React, { useState, useEffect } from "react";
import type { ProcessingPolicy, ContentCategory, AsrModelType } from "@/types/curator";

interface PolicyConfigDrawerProps {
  policy: ProcessingPolicy | null;
  categories: ContentCategory[];
  onClose: () => void;
  onSave: (updated: ProcessingPolicy) => void;
}

const SECTION = "mb-6";
const LABEL = "block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1";
const SELECT =
  "w-full rounded-md border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm focus:ring-1 focus:ring-[#5B8267] outline-none";
const RANGE = "w-full accent-[#5B8267]";

export const PolicyConfigDrawer: React.FC<PolicyConfigDrawerProps> = ({
  policy,
  categories,
  onClose,
  onSave,
}) => {
  // Local draft state – initialised from policy prop
  const [name, setName] = useState("");
  const [modelType, setModelType] = useState<AsrModelType>("whisper-large-v3");
  const [temperature, setTemperature] = useState(0.2);
  const [initialPrompt, setInitialPrompt] = useState("");
  const [noSpeechThreshold, setNoSpeechThreshold] = useState(0.1);
  const [engine, setEngine] = useState<"ginza-electra" | "sudachi-py">("ginza-electra");
  const [splitMode, setSplitMode] = useState<"A" | "B" | "C">("C");
  const [includeFurigana, setIncludeFurigana] = useState(false);
  const [enableRomaji, setEnableRomaji] = useState(false);
  const [slangSensitivity, setSlangSensitivity] = useState<"low" | "medium" | "high">("medium");
  const [targetProficiency, setTargetProficiency] = useState<ProcessingPolicy["targetProficiency"]>("all");
  const [isDefault, setIsDefault] = useState(false);

  // Reset local state when policy changes
  useEffect(() => {
    if (!policy) return;
    setName(policy.name);
    setModelType(policy.asrConfig.modelType);
    setTemperature(policy.asrConfig.temperature);
    setInitialPrompt(policy.asrConfig.initialPrompt);
    setNoSpeechThreshold(policy.asrConfig.noSpeechThreshold);
    setEngine(policy.nlpConfig.engine);
    setSplitMode(policy.nlpConfig.splitMode);
    setIncludeFurigana(policy.nlpConfig.includeFurigana);
    setEnableRomaji(policy.nlpConfig.enableRomaji);
    setSlangSensitivity(policy.slangSensitivity);
    setTargetProficiency(policy.targetProficiency);
    setIsDefault(policy.isDefault);
  }, [policy]);

  if (!policy) return null;

  const cat = categories.find((c) => c.id === policy.categoryId);

  const handleSave = () => {
    const updated: ProcessingPolicy = {
      ...policy,
      name,
      asrConfig: { modelType, temperature, initialPrompt, noSpeechThreshold, language: "ja" },
      nlpConfig: { engine, splitMode, includeFurigana, enableRomaji },
      slangSensitivity,
      targetProficiency,
      isDefault,
    };
    onSave(updated);
    onClose();
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <aside className="fixed top-0 right-0 z-50 h-full w-full max-w-md bg-white dark:bg-[#151f28] shadow-2xl flex flex-col animate-slide-in-right">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-700">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{name}</h2>
            {cat && (
              <span
                className="inline-block mt-1 px-2 py-0.5 text-xs rounded"
                style={{ backgroundColor: cat.badgeColor, color: "white" }}
              >
                {cat.code}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 text-xl leading-none"
            aria-label="Đóng"
          >
            ✕
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6 text-slate-800 dark:text-slate-100">
          {/* Policy name */}
          <div className={SECTION}>
            <label className={LABEL}>Tên chính sách</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={SELECT}
            />
          </div>

          {/* Section 1: Whisper ASR */}
          <div className={SECTION}>
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#5B8267] mb-3">
              🎙 Whisper ASR Pipeline
            </h3>

            <label className={LABEL}>Model</label>
            <select value={modelType} onChange={(e) => setModelType(e.target.value as AsrModelType)} className={`${SELECT} mb-3`}>
              <option value="whisper-large-v3">Whisper-large-v3 (Chất lượng cao)</option>
              <option value="whisper-medium">Whisper-medium (Cân bằng)</option>
              <option value="faster-whisper-japanese">Faster-whisper-japanese (Nhanh)</option>
            </select>

            <label className={LABEL}>
              Temperature: <span className="font-mono text-[#5B8267]">{temperature.toFixed(2)}</span>
            </label>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={temperature}
              onChange={(e) => setTemperature(parseFloat(e.target.value))}
              className={`${RANGE} mb-1`}
            />
            <p className="text-[11px] text-slate-400 mb-3">0.0 = tất định / chính xác → 1.0 = sáng tạo</p>

            <label className={LABEL}>Initial Prompt (Tiêm ngữ cảnh chuyên biệt)</label>
            <textarea
              value={initialPrompt}
              onChange={(e) => setInitialPrompt(e.target.value)}
              rows={3}
              placeholder="VD: アニメ、スラング、日本語..."
              className={`${SELECT} resize-none mb-3`}
            />

            <label className={LABEL}>
              No-Speech Threshold: <span className="font-mono text-[#5B8267]">{noSpeechThreshold.toFixed(2)}</span>
            </label>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={noSpeechThreshold}
              onChange={(e) => setNoSpeechThreshold(parseFloat(e.target.value))}
              className={RANGE}
            />
            <p className="text-[11px] text-slate-400">Ngưỡng lọc tiếng ồn nền (cao hơn = loại bỏ mạnh hơn)</p>
          </div>

          {/* Section 2: Tokenizer */}
          <div className={SECTION}>
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#5B8267] mb-3">
              🔬 GiNZA / Sudachi Tokenizer
            </h3>

            <label className={LABEL}>Engine</label>
            <select value={engine} onChange={(e) => setEngine(e.target.value as "ginza-electra" | "sudachi-py")} className={`${SELECT} mb-3`}>
              <option value="ginza-electra">GiNZA-electra (Neural – độ chính xác cao)</option>
              <option value="sudachi-py">Sudachi-py (Lexicon – nhanh hơn)</option>
            </select>

            <label className={LABEL}>Split Mode</label>
            <select value={splitMode} onChange={(e) => setSplitMode(e.target.value as "A" | "B" | "C")} className={`${SELECT} mb-4`}>
              <option value="A">Mode A – Short morphemes (ngắn nhất)</option>
              <option value="B">Mode B – Standard (chuẩn)</option>
              <option value="C">Mode C – Compound phrases (cụm từ)</option>
            </select>

            <div className="flex flex-col gap-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <span className="relative inline-flex h-5 w-9">
                  <input
                    type="checkbox"
                    checked={includeFurigana}
                    onChange={(e) => setIncludeFurigana(e.target.checked)}
                    className="peer sr-only"
                  />
                  <span className="absolute inset-0 rounded-full bg-slate-300 dark:bg-slate-600 peer-checked:bg-[#5B8267] transition-colors" />
                  <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
                </span>
                <span className="text-sm">Tách Furigana (Ruby tags)</span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <span className="relative inline-flex h-5 w-9">
                  <input
                    type="checkbox"
                    checked={enableRomaji}
                    onChange={(e) => setEnableRomaji(e.target.checked)}
                    className="peer sr-only"
                  />
                  <span className="absolute inset-0 rounded-full bg-slate-300 dark:bg-slate-600 peer-checked:bg-[#5B8267] transition-colors" />
                  <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
                </span>
                <span className="text-sm">Kèm phiên âm Romaji</span>
              </label>
            </div>
          </div>

          {/* Section 3: Sensitivity & Target */}
          <div className={SECTION}>
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#5B8267] mb-3">
              🎯 Sensitivity & Target JLPT
            </h3>

            <label className={LABEL}>Slang Sensitivity</label>
            <div className="flex gap-2 mb-4">
              {(["low", "medium", "high"] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setSlangSensitivity(level)}
                  className={`flex-1 py-1.5 text-xs font-medium rounded border transition-colors ${
                    slangSensitivity === level
                      ? "bg-[#5B8267] text-white border-[#5B8267]"
                      : "bg-transparent text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-600 hover:border-[#5B8267]"
                  }`}
                >
                  {level === "low" ? "Low (Thấp)" : level === "medium" ? "Medium (Trung)" : "High (Cao)"}
                </button>
              ))}
            </div>

            <label className={LABEL}>Target JLPT Level</label>
            <select
              value={targetProficiency}
              onChange={(e) => setTargetProficiency(e.target.value as ProcessingPolicy["targetProficiency"])}
              className={`${SELECT} mb-4`}
            >
              <option value="all">Tất cả trình độ</option>
              <option value="N5">N5 (Sơ cấp)</option>
              <option value="N4">N4</option>
              <option value="N3">N3 (Trung cấp)</option>
              <option value="N2">N2</option>
              <option value="N1">N1 (Nâng cao)</option>
            </select>

            <label className="flex items-center gap-3 cursor-pointer">
              <span className="relative inline-flex h-5 w-9">
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                  className="peer sr-only"
                />
                <span className="absolute inset-0 rounded-full bg-slate-300 dark:bg-slate-600 peer-checked:bg-[#5B8267] transition-colors" />
                <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
              </span>
              <span className="text-sm font-medium">Đặt làm chính sách mặc định</span>
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-slate-200 dark:border-slate-700">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Hủy
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 text-sm rounded-md bg-[#5B8267] hover:bg-[#4a6b54] text-white font-semibold shadow transition-colors"
          >
            Lưu cấu hình
          </button>
        </div>
      </aside>

      {/* Slide-in keyframe (Tailwind doesn't have this by default) */}
      <style>{`
        @keyframes slide-in-right {
          from { transform: translateX(100%); }
          to   { transform: translateX(0); }
        }
        .animate-slide-in-right {
          animation: slide-in-right 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        }
      `}</style>
    </>
  );
};
