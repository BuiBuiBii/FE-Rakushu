"use client";

import React, { useState, useEffect } from "react";
import type { ProcessingPolicy, ContentCategory, AsrModelType, PolicyKnowledgeMapping } from "@/types/curator";
import { showTopToast } from "@/lib/toast-helper";

interface PolicyConfigDrawerProps {
  policy: ProcessingPolicy | null;
  categories: ContentCategory[];
  onClose: () => void;
  onSave: (updated: ProcessingPolicy, mappings: PolicyKnowledgeMapping[]) => void;
}

const SECTION = "mb-6";
const LABEL = "block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1";
const SELECT =
  "w-full rounded-md border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm focus:ring-1 focus:ring-[#5B8267] outline-none";
const RANGE = "w-full accent-[#5B8267]";

/** Static catalogue of available Knowledge Bases */
interface KbCatalogEntry {
  id: string; // unique mapping id seed
  knowledgeType: PolicyKnowledgeMapping["knowledgeType"];
  label: string;
  description: string;
  wordCount: number;
}

const KB_CATALOGUE: KbCatalogEntry[] = [
  {
    id: "kb-vocabulary",
    knowledgeType: "vocabulary",
    label: "Từ vựng chuyên ngành / Chuẩn",
    description: "Standard Vocabulary",
    wordCount: 15200,
  },
  {
    id: "kb-slang",
    knowledgeType: "slang",
    label: "Tiếng lóng Gen Z & Giới trẻ",
    description: "Slang & Colloquialisms",
    wordCount: 1840,
  },
  {
    id: "kb-business",
    knowledgeType: "vocabulary", // reuses "vocabulary" type – business keigo subset
    label: "Kính ngữ & Giao tiếp thương mại",
    description: "Business Keigo & Formal Expressions",
    wordCount: 3120,
  },
  {
    id: "kb-idiom",
    knowledgeType: "idiom",
    label: "Thành ngữ & Quán dụng ngữ Anime",
    description: "Idioms & Anime Phrasing",
    wordCount: 2450,
  },
  {
    id: "kb-grammar",
    knowledgeType: "grammar_pattern",
    label: "Cấu trúc ngữ pháp đặc biệt",
    description: "Grammar Patterns & Collocations",
    wordCount: 980,
  },
];

/** Build default mappings for a new policy */
function buildDefaultMappings(policyId: string): PolicyKnowledgeMapping[] {
  return KB_CATALOGUE.map((kb, idx) => ({
    id: `${policyId}-${kb.id}`,
    policyId,
    knowledgeType: kb.knowledgeType,
    priorityOrder: idx + 1,
    isEnabled: kb.id === "kb-vocabulary", // only vocabulary enabled by default
  }));
}

/** Toggle component */
const Toggle: React.FC<{ checked: boolean; onChange: (v: boolean) => void }> = ({ checked, onChange }) => (
  <label className="relative inline-flex h-5 w-9 cursor-pointer flex-shrink-0">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="peer sr-only"
    />
    <span className="absolute inset-0 rounded-full bg-slate-300 dark:bg-slate-600 peer-checked:bg-[#5B8267] transition-colors" />
    <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
  </label>
);

// ─── Simulation Engine ────────────────────────────────────────────────────────

interface SimToken {
  surface: string;       // original text
  furigana?: string;     // reading if kanji present
  romaji?: string;       // romaji reading
  kbTag?: string;        // matched KB label
  kbColor?: string;      // badge color for the KB
}

interface SimResult {
  confidence: number;     // 0–1
  noiseFiltered: boolean;
  tokens: SimToken[];
  kbMatchCount: number;
}

/** Tiny deterministic mock tokenizer + KB tagger */
function runSimulation(
  text: string,
  opts: {
    modelType: AsrModelType;
    temperature: number;
    noSpeechThreshold: number;
    splitMode: "A" | "B" | "C";
    includeFurigana: boolean;
    enableRomaji: boolean;
    mappings: PolicyKnowledgeMapping[];
  }
): SimResult {
  // Confidence: higher quality model → higher base confidence, lower temp = less variance
  const modelBonus: Record<AsrModelType, number> = {
    "whisper-large-v3": 0.93,
    "whisper-medium": 0.86,
    "faster-whisper-japanese": 0.80,
  };
  const confidence = Math.min(0.99, modelBonus[opts.modelType] - opts.temperature * 0.08);
  const noiseFiltered = opts.noSpeechThreshold > 0.05;

  // Known token dictionary (surface → furigana, romaji, kbType)
  const TOKEN_DICT: Record<string, { furigana?: string; romaji?: string; kbType?: string; kbColor?: string }> = {
    "マジで":    { romaji: "majide",     kbType: "Slang",     kbColor: "#e74c3c" },
    "エモい":    { romaji: "emoi",       kbType: "Slang",     kbColor: "#e74c3c" },
    "草":        { furigana: "くさ",     romaji: "kusa",      kbType: "Slang",     kbColor: "#e74c3c" },
    "ｗ":         {                       romaji: "w",         kbType: "Slang",     kbColor: "#e74c3c" },
    "このアニメ": { furigana: "このアニメ", romaji: "kono anime", kbType: "Idiom",   kbColor: "#9b59b6" },
    "生えるｗ":  {                        romaji: "haeru w",   kbType: "Slang",     kbColor: "#e74c3c" },
    "弊社":      { furigana: "へいしゃ",  romaji: "heisha",   kbType: "Keigo",     kbColor: "#2980b9" },
    "誠に":      { furigana: "まことに",  romaji: "makotoni", kbType: "Keigo",     kbColor: "#2980b9" },
    "ありがとうございます": { romaji: "arigatou gozaimasu", kbType: "Keigo", kbColor: "#2980b9" },
    "ご出席":    { furigana: "ごしゅっせき", romaji: "go-shusseki", kbType: "Keigo", kbColor: "#2980b9" },
    "いただき":  { furigana: "いただき",  romaji: "itadaki",  kbType: "Grammar",   kbColor: "#5B8267" },
    "新製品":    { furigana: "しんせいひん", romaji: "shinseihin", kbType: "Vocab", kbColor: "#7f8c8d" },
    "発表会":    { furigana: "はっぴょうかい", romaji: "happyoukai", kbType: "Vocab", kbColor: "#7f8c8d" },
  };

  // Check which KB types are enabled
  const enabledKbTypes = new Set(
    opts.mappings
      .filter((m) => m.isEnabled)
      .map((m) => m.knowledgeType)
  );
  const kbTypeAllowed = (type?: string) => {
    if (!type) return false;
    if (type === "Slang" && enabledKbTypes.has("slang")) return true;
    if (type === "Keigo" && enabledKbTypes.has("vocabulary")) return true;
    if (type === "Vocab" && enabledKbTypes.has("vocabulary")) return true;
    if (type === "Idiom" && enabledKbTypes.has("idiom")) return true;
    if (type === "Grammar" && enabledKbTypes.has("grammar_pattern")) return true;
    return false;
  };

  // Tokenise: try to greedily match known multi-char tokens, else split chars
  const tokens: SimToken[] = [];
  let remaining = text;
  while (remaining.length > 0) {
    let matched = false;
    // Try longest match first (descending surface length)
    const candidates = Object.keys(TOKEN_DICT).sort((a, b) => b.length - a.length);
    for (const surface of candidates) {
      if (remaining.startsWith(surface)) {
        const info = TOKEN_DICT[surface];
        tokens.push({
          surface,
          furigana: opts.includeFurigana ? info.furigana : undefined,
          romaji: opts.enableRomaji ? info.romaji : undefined,
          kbTag: kbTypeAllowed(info.kbType) ? info.kbType : undefined,
          kbColor: kbTypeAllowed(info.kbType) ? info.kbColor : undefined,
        });
        remaining = remaining.slice(surface.length);
        matched = true;
        break;
      }
    }
    if (!matched) {
      // Split mode A = each char, B = 2-char chunks, C = 3-char chunks
      const chunkSize = opts.splitMode === "A" ? 1 : opts.splitMode === "B" ? 2 : 3;
      const chunk = remaining.slice(0, chunkSize);
      tokens.push({ surface: chunk });
      remaining = remaining.slice(chunkSize);
    }
  }

  const kbMatchCount = tokens.filter((t) => t.kbTag).length;
  return { confidence, noiseFiltered, tokens, kbMatchCount };
}

const SAMPLE_SENTENCES = [
  "このアニメ、マジでエモくて草が生えるｗ",
  "弊社の新製品発表会にご出席いただき、誠にありがとうございます。",
];

export const PolicyConfigDrawer: React.FC<PolicyConfigDrawerProps> = ({
  policy,
  categories,
  onClose,
  onSave,
}) => {
  // ── Core policy fields ────────────────────────────────────────────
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

  // ── Knowledge mapping state ───────────────────────────────────────
  const [mappings, setMappings] = useState<PolicyKnowledgeMapping[]>([]);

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
    setMappings(buildDefaultMappings(policy.id));
  }, [policy]);

  if (!policy) return null;

  const cat = categories.find((c) => c.id === policy.categoryId);

  // ── Mapping helpers ───────────────────────────────────────────────
  const toggleMapping = (id: string, enabled: boolean) => {
    setMappings((prev) => prev.map((m) => (m.id === id ? { ...m, isEnabled: enabled } : m)));
  };

  const setPriority = (id: string, order: number) => {
    setMappings((prev) => prev.map((m) => (m.id === id ? { ...m, priorityOrder: order } : m)));
  };

  // ── Simulation sandbox state ──────────────────────────────────────
  const [simText, setSimText] = useState("");
  const [simResult, setSimResult] = useState<SimResult | null>(null);
  const [simOpen, setSimOpen] = useState(false);

  const handleSave = () => {
    if (!name.trim()) {
      showTopToast("Tên chính sách không được để trống.", "error");
      return;
    }
    const updated: ProcessingPolicy = {
      ...policy,
      name,
      asrConfig: { modelType, temperature, initialPrompt, noSpeechThreshold, language: "ja" },
      nlpConfig: { engine, splitMode, includeFurigana, enableRomaji },
      slangSensitivity,
      targetProficiency,
      isDefault,
    };
    onSave(updated, mappings);
    onClose();
  };

  const handleSimulate = () => {
    if (!simText.trim()) return;
    setSimResult(runSimulation(simText, { modelType, temperature, noSpeechThreshold, splitMode, includeFurigana, enableRomaji, mappings }));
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
                <Toggle checked={includeFurigana} onChange={setIncludeFurigana} />
                <span className="text-sm">Tách Furigana (Ruby tags)</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <Toggle checked={enableRomaji} onChange={setEnableRomaji} />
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
              <Toggle checked={isDefault} onChange={setIsDefault} />
              <span className="text-sm font-medium">Đặt làm chính sách mặc định</span>
            </label>
          </div>

          {/* Section 4: Knowledge Base Mapping Matrix */}
          <div className={SECTION}>
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#5B8267] mb-1">
              📚 Kho Tri Thức & Từ Điển Áp Dụng
            </h3>
            <p className="text-[11px] text-slate-400 mb-3">
              Chọn và sắp xếp ưu tiên các kho từ điển sẽ được tra cứu khi xử lý video này.
            </p>

            <div className="flex flex-col gap-3">
              {KB_CATALOGUE.map((kb) => {
                const mapping = mappings.find((m) => m.id === `${policy.id}-${kb.id}`);
                if (!mapping) return null;
                return (
                  <div
                    key={kb.id}
                    className={`rounded-lg border p-3 transition-colors ${
                      mapping.isEnabled
                        ? "border-[#5B8267]/50 bg-[#5B8267]/5 dark:bg-[#5B8267]/10"
                        : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/30"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      {/* Left: label + description */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium leading-tight">{kb.label}</span>
                          <span className="px-1.5 py-0.5 text-[10px] rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-mono whitespace-nowrap">
                            {kb.wordCount.toLocaleString()} entries
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">{kb.description}</p>
                      </div>

                      {/* Right: toggle */}
                      <Toggle
                        checked={mapping.isEnabled}
                        onChange={(v) => toggleMapping(mapping.id, v)}
                      />
                    </div>

                    {/* Priority selector – only shown when enabled */}
                    {mapping.isEnabled && (
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">Ưu tiên:</span>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => setPriority(mapping.id, n)}
                              className={`w-6 h-6 text-[11px] rounded font-mono font-semibold border transition-colors ${
                                mapping.priorityOrder === n
                                  ? "bg-[#5B8267] text-white border-[#5B8267]"
                                  : "bg-transparent text-slate-500 border-slate-300 dark:border-slate-600 hover:border-[#5B8267]"
                              }`}
                            >
                              {n}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 5: AI Policy Simulation Sandbox */}
          <div className={SECTION}>
            <button
              type="button"
              onClick={() => { setSimOpen((o) => !o); setSimResult(null); }}
              className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-widest text-[#5B8267] mb-1"
            >
              <span>🧪 Mô phỏng Pipeline AI</span>
              <span className="text-slate-400 font-normal normal-case tracking-normal text-[11px]">
                {simOpen ? "▲ Thu gọn" : "▼ Mở sandbox"}
              </span>
            </button>

            {simOpen && (
              <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-3 bg-slate-50 dark:bg-slate-900/40 space-y-3">
                {/* Sample sentence shortcuts */}
                <div className="flex flex-wrap gap-1.5">
                  {SAMPLE_SENTENCES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => { setSimText(s); setSimResult(null); }}
                      className="px-2 py-0.5 text-[10px] rounded border border-slate-300 dark:border-slate-600 hover:border-[#5B8267] text-slate-500 dark:text-slate-400 transition-colors truncate max-w-[180px]"
                      title={s}
                    >
                      {s.slice(0, 18)}…
                    </button>
                  ))}
                </div>

                {/* Input */}
                <textarea
                  rows={2}
                  placeholder="Nhập câu tiếng Nhật để mô phỏng..."
                  value={simText}
                  onChange={(e) => { setSimText(e.target.value); setSimResult(null); }}
                  className={`${SELECT} resize-none text-xs`}
                />

                <button
                  type="button"
                  onClick={handleSimulate}
                  disabled={!simText.trim()}
                  className="w-full py-1.5 text-xs font-semibold rounded bg-[#5B8267] hover:bg-[#4a6b54] text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Mô phỏng phân tích AI ▶
                </button>

                {/* Results */}
                {simResult && (
                  <div className="space-y-3 text-xs">
                    {/* ASR row */}
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="text-slate-500 dark:text-slate-400 flex-shrink-0">🎙 ASR:</span>
                      <span className="font-mono text-[#5B8267] font-semibold">
                        {(simResult.confidence * 100).toFixed(1)}% confidence
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${simResult.noiseFiltered ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400" : "bg-slate-200 dark:bg-slate-700 text-slate-500"}`}>
                        {simResult.noiseFiltered ? "Noise filtered ✓" : "No noise filter"}
                      </span>
                    </div>

                    {/* Tokens */}
                    <div>
                      <p className="text-slate-500 dark:text-slate-400 mb-1.5">🔬 Tokens ({simResult.tokens.length}):</p>
                      <div className="flex flex-wrap gap-1.5">
                        {simResult.tokens.map((tok, i) => (
                          <span key={i} className="inline-flex flex-col items-center">
                            {tok.furigana && (
                              <span className="text-[9px] text-slate-400 leading-none mb-0.5">{tok.furigana}</span>
                            )}
                            <span
                              className={`px-1.5 py-0.5 rounded font-medium leading-tight ${
                                tok.kbTag
                                  ? "text-white"
                                  : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300"
                              }`}
                              style={tok.kbTag ? { backgroundColor: tok.kbColor } : undefined}
                              title={tok.kbTag ? `KB: ${tok.kbTag}` : undefined}
                            >
                              {tok.surface}
                            </span>
                            {tok.romaji && (
                              <span className="text-[9px] text-slate-400 leading-none mt-0.5 italic">{tok.romaji}</span>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* KB summary */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-slate-500 dark:text-slate-400">📚 KB matches:</span>
                      {simResult.kbMatchCount > 0 ? (
                        <span className="font-semibold text-[#5B8267]">{simResult.kbMatchCount} token(s) tagged</span>
                      ) : (
                        <span className="text-slate-400 italic">Không có kết quả – thử bật thêm kho từ điển</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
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

      {/* Slide-in keyframe */}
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
