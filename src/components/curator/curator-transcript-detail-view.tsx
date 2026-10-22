"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Play,
  Pause,
  Search,
  Filter,
  Check,
  Edit2,
  X,
  Copy,
  Download,
  RefreshCw,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  BookOpen,
  Volume2,
  Clock,
  User,
  Tag,
  Code2,
  ArrowRight,
  HelpCircle,
  Layers,
  ChevronDown,
  Info,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  BookmarkPlus,
  AlertTriangle,
  ShieldAlert,
} from "lucide-react";
import {
  TranscriptDetailResponse,
  TranscriptLineDetail,
  TranscriptSpeaker,
  TranscriptToken,
  TranscriptBunsetsu,
  TranscriptItem,
  TranscriptLearningUnit,
} from "@/types/curator-transcript";
import {
  fetchVideoTranscriptDetail,
  updateTranscriptSubtitle,
  updateTranscriptSpeaker,
  updateSegmentContent,
  formatTimeSpanDisplay,
  USE_REAL_BACKEND_API,
  API_BASE_URL,
} from "@/services/curator-transcript-service";
import { SegmentKuromojiEditorModal } from "@/components/curator/segment-kuromoji-editor-modal";
import { ItemTimestampEnforcerModal } from "@/components/curator/item-timestamp-enforcer-modal";
import { formatDisplayTime } from "@/services/kuromoji-service";

interface CuratorTranscriptDetailViewProps {
  videoId: string;
  videoTitle?: string;
  onJumpToVideoStudioTime?: (seconds: number) => void;
  currentVideoTimeSec?: number;
}

export function CuratorTranscriptDetailView({
  videoId,
  videoTitle = "Video bài học",
  onJumpToVideoStudioTime,
  currentVideoTimeSec = 0,
}: CuratorTranscriptDetailViewProps) {
  // ─── Query & Paging State ──────────────────────────────────────────────────
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [responseMeta, setResponseMeta] = useState<TranscriptDetailResponse | null>(null);
  const [items, setItems] = useState<TranscriptLineDetail[]>([]);

  // ─── Search & Filtering ───────────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSpeakerFilter, setSelectedSpeakerFilter] = useState<string>("ALL");
  const [activeViewMode, setActiveViewMode] = useState<"syntax" | "items" | "compact" | "json">("syntax");
  const [filterLowConfidenceOnly, setFilterLowConfidenceOnly] = useState(false);
  const [filterMissingTimestampOnly, setFilterMissingTimestampOnly] = useState(false);

  // ─── Modals State ─────────────────────────────────────────────────────────
  const [editingSegmentLine, setEditingSegmentLine] = useState<TranscriptLineDetail | null>(null);
  const [timestampEnforceLine, setTimestampEnforceLine] = useState<TranscriptLineDetail | null>(null);

  // ─── Inline Edit Subtitle State ───────────────────────────────────────────
  const [editingSubtitleId, setEditingSubtitleId] = useState<string | null>(null);
  const [editingSubtitleText, setEditingSubtitleText] = useState("");
  const [isSavingSubtitle, setIsSavingSubtitle] = useState(false);

  // ─── Token Detail Inspector Modal State ───────────────────────────────────
  const [selectedToken, setSelectedToken] = useState<TranscriptToken | null>(null);
  const [selectedTokenContextLine, setSelectedTokenContextLine] = useState<TranscriptLineDetail | null>(null);

  // ─── Speaker Edit Modal State ─────────────────────────────────────────────
  const [speakerModalLine, setSpeakerModalLine] = useState<TranscriptLineDetail | null>(null);
  const [speakerNameInput, setSpeakerNameInput] = useState("");
  const [speakerJaNameInput, setSpeakerJaNameInput] = useState("");
  const [speakerColorInput, setSpeakerColorInput] = useState("#5B8267");

  // ─── Toast Feedback ───────────────────────────────────────────────────────
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  }, []);

  // ─── Load Transcript Data ─────────────────────────────────────────────────
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchVideoTranscriptDetail(videoId, pageNumber, pageSize);
      setResponseMeta(res);
      setItems(res.items);
    } catch (err) {
      console.error("Lỗi tải transcript detail:", err);
      showToast("Không thể tải dữ liệu transcript");
    } finally {
      setLoading(false);
    }
  }, [videoId, pageNumber, pageSize, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ─── Filtered Items ───────────────────────────────────────────────────────
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      // Filter Speaker
      if (
        selectedSpeakerFilter !== "ALL" &&
        item.transcriptSpeaker?.speakerLabel !== selectedSpeakerFilter
      ) {
        return false;
      }

      // Filter Low Confidence (< 80%)
      if (filterLowConfidenceOnly) {
        const hasLow = item.transcriptItems?.some((it) => it.confidence < 0.8);
        if (!hasLow) return false;
      }

      // Filter Missing Timestamps
      if (filterMissingTimestampOnly) {
        const hasMissing = item.transcriptItems?.some((it) => !it.startTime || !it.endTime);
        if (!hasMissing) return false;
      }

      // Filter Query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchJa = item.text.toLowerCase().includes(query);
        const matchVn = item.subtitle?.text?.toLowerCase().includes(query);
        const matchSpeaker =
          item.transcriptSpeaker?.name?.toLowerCase().includes(query) ||
          item.transcriptSpeaker?.speakerLabel?.toLowerCase().includes(query);
        const matchItem = item.transcriptItems?.some(
          (it) =>
            it.surface.toLowerCase().includes(query) ||
            (it.reading && it.reading.toLowerCase().includes(query))
        );
        const matchToken = item.bunsetsus.some((b) =>
          b.tokens.some(
            (t) =>
              t.surface.toLowerCase().includes(query) ||
              t.reading.toLowerCase().includes(query) ||
              t.lemma.toLowerCase().includes(query) ||
              t.japanesePartOfSpeech.name.toLowerCase().includes(query) ||
              t.dependencyRelationship.name.toLowerCase().includes(query)
          )
        );
        return matchJa || matchVn || matchSpeaker || matchItem || matchToken;
      }
      return true;
    });
  }, [items, selectedSpeakerFilter, filterLowConfidenceOnly, filterMissingTimestampOnly, searchQuery]);

  // ─── Unique Speakers for Filter ───────────────────────────────────────────
  const availableSpeakers = useMemo(() => {
    const map = new Map<string, TranscriptSpeaker>();
    items.forEach((it) => {
      if (it.transcriptSpeaker?.speakerLabel) {
        map.set(it.transcriptSpeaker.speakerLabel, it.transcriptSpeaker);
      }
    });
    return Array.from(map.values());
  }, [items]);

  // ─── Aggregate Statistics ─────────────────────────────────────────────────
  const stats = useMemo(() => {
    let totalBunsetsu = 0;
    let totalTokens = 0;
    let lowConfidenceCount = 0;
    let missingTimestampCount = 0;
    const posCounts: Record<string, number> = {};

    items.forEach((item) => {
      totalBunsetsu += item.bunsetsus.length;
      item.bunsetsus.forEach((b) => {
        totalTokens += b.tokens.length;
        b.tokens.forEach((t) => {
          const pos = t.japanesePartOfSpeech?.code || "Chưa rõ";
          posCounts[pos] = (posCounts[pos] || 0) + 1;
        });
      });

      item.transcriptItems?.forEach((it) => {
        if (it.confidence < 0.8) {
          lowConfidenceCount++;
        }
        if (!it.startTime || !it.endTime) {
          missingTimestampCount++;
        }
      });
    });

    return {
      totalLines: responseMeta?.totalCount || items.length,
      totalBunsetsu,
      totalTokens,
      uniqueSpeakers: availableSpeakers.length,
      lowConfidenceCount,
      missingTimestampCount,
      posCounts,
    };
  }, [items, responseMeta, availableSpeakers]);

  // ─── Modal Save Handlers ──────────────────────────────────────────────────
  const handleSaveSegmentModal = async (updatedData: {
    text: string;
    subtitleText: string;
    transcriptItems: TranscriptItem[];
    bunsetsus: TranscriptBunsetsu[];
    learningUnits: TranscriptLearningUnit[];
  }) => {
    if (!editingSegmentLine) return;
    try {
      await updateSegmentContent(editingSegmentLine.id, updatedData);
      setItems((prev) =>
        prev.map((it) =>
          it.id === editingSegmentLine.id
            ? {
                ...it,
                text: updatedData.text,
                subtitle: it.subtitle
                  ? { ...it.subtitle, text: updatedData.subtitleText }
                  : {
                      id: `sub-${Date.now()}`,
                      sequence: it.sequence,
                      languageCode: "VN",
                      text: updatedData.subtitleText,
                    },
                transcriptItems: updatedData.transcriptItems,
                bunsetsus: updatedData.bunsetsus,
                learningUnits: updatedData.learningUnits,
              }
            : it
        )
      );
      setEditingSegmentLine(null);
      showToast("✓ Đã phân rã Kuromoji, kiểm tra timestamp và cập nhật Segment thành công!");
    } catch {
      showToast("Lỗi khi lưu Segment");
    }
  };

  const handleSaveEnforcedTimestamps = async (updatedItems: TranscriptItem[]) => {
    if (!timestampEnforceLine) return;
    try {
      await updateSegmentContent(timestampEnforceLine.id, {
        text: timestampEnforceLine.text,
        transcriptItems: updatedItems,
      });
      setItems((prev) =>
        prev.map((it) =>
          it.id === timestampEnforceLine.id
            ? {
                ...it,
                transcriptItems: updatedItems,
              }
            : it
        )
      );
      setTimestampEnforceLine(null);
      showToast("✓ Đã gán đầy đủ Timestamp cho tất cả các từ trong Segment!");
    } catch {
      showToast("Lỗi khi lưu timestamp");
    }
  };

  // ─── Subtitle Edit Handlers ───────────────────────────────────────────────
  const handleStartEditSubtitle = (line: TranscriptLineDetail) => {
    setEditingSubtitleId(line.id);
    setEditingSubtitleText(line.subtitle?.text || "");
  };

  const handleSaveSubtitle = async (lineId: string) => {
    try {
      setIsSavingSubtitle(true);
      await updateTranscriptSubtitle(lineId, editingSubtitleText);
      setItems((prev) =>
        prev.map((it) =>
          it.id === lineId
            ? {
                ...it,
                subtitle: it.subtitle
                  ? { ...it.subtitle, text: editingSubtitleText }
                  : {
                      id: `sub-${Date.now()}`,
                      sequence: it.sequence,
                      languageCode: "VN",
                      text: editingSubtitleText,
                    },
              }
            : it
        )
      );
      setEditingSubtitleId(null);
      showToast("✓ Đã cập nhật bản dịch phụ đề thành công!");
    } catch {
      showToast("Lỗi khi lưu phụ đề");
    } finally {
      setIsSavingSubtitle(false);
    }
  };

  // ─── Speaker Edit Handlers ────────────────────────────────────────────────
  const handleOpenSpeakerModal = (line: TranscriptLineDetail) => {
    setSpeakerModalLine(line);
    setSpeakerNameInput(line.transcriptSpeaker?.name || "");
    setSpeakerJaNameInput(line.transcriptSpeaker?.japaneseName || "");
    setSpeakerColorInput(line.transcriptSpeaker?.themeColor || "#5B8267");
  };

  const handleSaveSpeaker = async () => {
    if (!speakerModalLine) return;
    try {
      const updatedSpeaker: Partial<TranscriptSpeaker> = {
        name: speakerNameInput.trim() || null,
        japaneseName: speakerJaNameInput.trim() || null,
        themeColor: speakerColorInput,
      };

      await updateTranscriptSpeaker(speakerModalLine.id, updatedSpeaker);

      setItems((prev) =>
        prev.map((it) =>
          it.id === speakerModalLine.id
            ? {
                ...it,
                transcriptSpeaker: {
                  ...it.transcriptSpeaker,
                  ...updatedSpeaker,
                },
              }
            : it
        )
      );

      setSpeakerModalLine(null);
      showToast("✓ Đã cập nhật thông tin Người nói!");
    } catch {
      showToast("Lỗi cập nhật người nói");
    }
  };

  // ─── Copy Endpoint URL ────────────────────────────────────────────────────
  const copyEndpointUrl = () => {
    const url = `${API_BASE_URL}/api/videos/${videoId}/transcript/detail?pageNumber=${pageNumber}&pageSize=${pageSize}`;
    navigator.clipboard.writeText(url);
    showToast("✓ Đã sao chép URL endpoint API vào clipboard!");
  };

  // ─── Export JSON ──────────────────────────────────────────────────────────
  const handleExportJson = () => {
    const jsonStr = JSON.stringify(
      {
        videoId,
        generatedAt: new Date().toISOString(),
        totalItems: items.length,
        items,
      },
      null,
      2
    );
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `transcript-detail-${videoId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("✓ Đã xuất tệp JSON transcript hoàn chỉnh!");
  };

  return (
    <div className="space-y-6">
      {/* ── Toast Feedback Notification ── */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-slate-900/95 dark:bg-emerald-950/90 text-white border border-emerald-500/40 shadow-xl backdrop-blur-md text-xs font-semibold animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── Top Header & KPI Summary Cards ── */}
      <div className="bg-white dark:bg-[#151f28] rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        {/* Title & Endpoint Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                <span>AI Transcript &amp; Syntax Engine</span>
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Video ID: <code className="font-mono text-slate-700 dark:text-slate-300 font-semibold">{videoId}</code>
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-1.5 flex items-center gap-2">
              Bóc tách Transcript &amp; Phân tích Cú pháp Ngôn ngữ Học
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Dữ liệu chi tiết từng câu thoại, mốc thời gian, người nói, bản dịch phụ đề, cụm Bunsetsu và cây phụ thuộc từ tố.
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={copyEndpointUrl}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              title="Sao chép URL API endpoint"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy API URL</span>
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Xuất JSON</span>
            </button>

            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] shadow-xs transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Làm mới</span>
            </button>
          </div>
        </div>

        {/* API Endpoint Banner */}
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0e1720] border border-slate-200/60 dark:border-slate-800/80 text-xs">
          <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap font-mono">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/25">
              GET
            </span>
            <span className="text-slate-600 dark:text-slate-300">
              /api/videos/{videoId}/transcript/detail?pageNumber={pageNumber}&amp;pageSize={pageSize}
            </span>
          </div>
          <span className="text-[11px] text-slate-400 shrink-0 hidden sm:inline">
            {USE_REAL_BACKEND_API ? "🟢 Live Backend (Port 5221)" : "🟡 Mock Data Mode (Ready for Backend)"}
          </span>
        </div>

        {/* Metric Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-1">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e1720]/80 border border-slate-200/60 dark:border-slate-800">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>Tổng số câu</span>
            </div>
            <div className="text-xl font-bold text-slate-900 dark:text-white mt-1">
              {stats.totalLines}{" "}
              <span className="text-xs font-normal text-slate-400">câu</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e1720]/80 border border-slate-200/60 dark:border-slate-800">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-blue-500" />
              <span>Cụm Bunsetsu</span>
            </div>
            <div className="text-xl font-bold text-slate-900 dark:text-white mt-1">
              {stats.totalBunsetsu}{" "}
              <span className="text-xs font-normal text-slate-400">cụm</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e1720]/80 border border-slate-200/60 dark:border-slate-800">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Từ tố Tokens</span>
            </div>
            <div className="text-xl font-bold text-slate-900 dark:text-white mt-1">
              {stats.totalTokens}{" "}
              <span className="text-xs font-normal text-slate-400">tokens</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e1720]/80 border border-slate-200/60 dark:border-slate-800">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-purple-500" />
              <span>Người nói</span>
            </div>
            <div className="text-xl font-bold text-slate-900 dark:text-white mt-1">
              {stats.uniqueSpeakers}{" "}
              <span className="text-xs font-normal text-slate-400">nhân vật</span>
            </div>
          </div>

          {/* Low Confidence (< 80%) Card */}
          <div
            onClick={() => setFilterLowConfidenceOnly(!filterLowConfidenceOnly)}
            className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
              filterLowConfidenceOnly
                ? "bg-red-50 dark:bg-red-950/40 border-red-500 ring-2 ring-red-500/20 shadow-xs"
                : "bg-red-50/40 dark:bg-red-950/20 border-red-500/30 hover:border-red-500"
            }`}
          >
            <div className="text-[11px] font-medium text-red-600 dark:text-red-400 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Từ &lt; 80% Conf.</span>
              </span>
              <span className="text-[9px] uppercase font-bold px-1 rounded bg-red-200 dark:bg-red-900 text-red-800 dark:text-red-200">
                AWS
              </span>
            </div>
            <div className="text-xl font-bold text-red-600 dark:text-red-400 mt-1 flex items-baseline gap-1">
              {stats.lowConfidenceCount}{" "}
              <span className="text-xs font-normal opacity-80">từ</span>
            </div>
          </div>

          {/* Missing Timestamp Card */}
          <div
            onClick={() => setFilterMissingTimestampOnly(!filterMissingTimestampOnly)}
            className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
              filterMissingTimestampOnly
                ? "bg-amber-50 dark:bg-amber-950/40 border-amber-500 ring-2 ring-amber-500/20 shadow-xs"
                : "bg-amber-50/40 dark:bg-amber-950/20 border-amber-500/30 hover:border-amber-500"
            }`}
          >
            <div className="text-[11px] font-medium text-amber-600 dark:text-amber-400 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Thiếu Timestamp</span>
              </span>
              {stats.missingTimestampCount > 0 && (
                <span className="text-[9px] uppercase font-bold px-1 rounded bg-amber-200 dark:bg-amber-900 text-amber-800 dark:text-amber-200 animate-pulse">
                  Ép duyệt
                </span>
              )}
            </div>
            <div className="text-xl font-bold text-amber-600 dark:text-amber-400 mt-1 flex items-baseline gap-1">
              {stats.missingTimestampCount}{" "}
              <span className="text-xs font-normal opacity-80">từ</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Controls, Filter & View Mode Bar ── */}
      <div className="bg-white dark:bg-[#151f28] rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search, Speaker Filter, and Quick Alert Toggles */}
        <div className="flex items-center gap-2.5 flex-1 flex-wrap">
          {/* Search box */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm từ vựng, Hiragana, nghĩa tiếng Việt, từ loại..."
              className="w-full pl-9 pr-8 py-2 rounded-xl text-xs bg-slate-50 dark:bg-[#0e1720] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Speaker Dropdown Filter */}
          <div className="flex items-center gap-1.5">
            <select
              value={selectedSpeakerFilter}
              onChange={(e) => setSelectedSpeakerFilter(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs font-medium bg-slate-50 dark:bg-[#0e1720] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
            >
              <option value="ALL">Tất cả người nói</option>
              {availableSpeakers.map((spk) => (
                <option key={spk.speakerLabel} value={spk.speakerLabel}>
                  {spk.speakerLabel} {spk.name ? `(${spk.name})` : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Quick Filter: Low Confidence (< 80%) Button */}
          <button
            type="button"
            onClick={() => setFilterLowConfidenceOnly(!filterLowConfidenceOnly)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
              filterLowConfidenceOnly
                ? "bg-red-500 text-white border-red-500 shadow-xs"
                : "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25 hover:bg-red-500/20"
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>&lt; 80% ({stats.lowConfidenceCount})</span>
          </button>

          {/* Quick Filter: Missing Timestamps Button */}
          <button
            type="button"
            onClick={() => setFilterMissingTimestampOnly(!filterMissingTimestampOnly)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
              filterMissingTimestampOnly
                ? "bg-amber-500 text-white border-amber-500 shadow-xs"
                : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25 hover:bg-amber-500/20"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Thiếu Timestamp ({stats.missingTimestampCount})</span>
          </button>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#0e1720] rounded-xl border border-slate-200 dark:border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => setActiveViewMode("syntax")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeViewMode === "syntax"
                ? "bg-white dark:bg-slate-800 text-[#5B8267] dark:text-[#7ba989] shadow-xs"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
            }`}
          >
            🧩 Bunsetsu &amp; Tokens
          </button>
          <button
            type="button"
            onClick={() => setActiveViewMode("items")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeViewMode === "items"
                ? "bg-white dark:bg-slate-800 text-[#5B8267] dark:text-[#7ba989] shadow-xs"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
            }`}
          >
            🎙️ AWS Items &amp; Conf.
          </button>
          <button
            type="button"
            onClick={() => setActiveViewMode("compact")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeViewMode === "compact"
                ? "bg-white dark:bg-slate-800 text-[#5B8267] dark:text-[#7ba989] shadow-xs"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
            }`}
          >
            📄 Đối chiếu Song ngữ
          </button>
          <button
            type="button"
            onClick={() => setActiveViewMode("json")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeViewMode === "json"
                ? "bg-white dark:bg-slate-800 text-[#5B8267] dark:text-[#7ba989] shadow-xs"
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
            }`}
          >
            💻 JSON Schema
          </button>
        </div>
      </div>

      {/* ── Main Content Area ── */}
      {loading ? (
        <div className="space-y-4 animate-pulse">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-44 bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800"
            />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 p-8">
          <BookOpen className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
            Không tìm thấy câu thoại nào
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Hãy thử thay đổi từ khóa tìm kiếm hoặc bộ lọc người nói.
          </p>
        </div>
      ) : activeViewMode === "json" ? (
        /* ── JSON Raw View ── */
        <div className="bg-slate-950 text-slate-100 rounded-2xl p-5 border border-slate-800 font-mono text-xs overflow-x-auto shadow-inner">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
            <span className="text-slate-400">Response: GET /api/videos/{videoId}/transcript/detail</span>
            <button
              type="button"
              onClick={handleExportJson}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 transition-colors"
            >
              Tải tệp .json
            </button>
          </div>
          <pre>{JSON.stringify({ items: filteredItems }, null, 2)}</pre>
        </div>
      ) : (
        /* ── Card List View (Syntax / Compact) ── */
        <div className="space-y-4">
          {filteredItems.map((line) => {
            const isEditing = editingSubtitleId === line.id;
            const speakerColor = line.transcriptSpeaker?.themeColor || "#5B8267";

            return (
              <div
                key={line.id}
                className="bg-white dark:bg-[#151f28] rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all shadow-xs space-y-4"
              >
                {/* ── Line Header: Sequence, Time, Speaker ── */}
                <div className="flex items-center justify-between gap-3 flex-wrap border-b border-slate-100 dark:border-slate-800/80 pb-3">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    {/* Sequence Badge */}
                    <span className="px-2.5 py-1 rounded-lg font-mono text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      #{line.sequence}
                    </span>

                    {/* Time Range Badge */}
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono text-xs bg-slate-100/70 dark:bg-[#0e1720] text-slate-600 dark:text-slate-300 border border-slate-200/50 dark:border-slate-800">
                      <Clock className="w-3 h-3 text-slate-400" />
                      <span>{formatTimeSpanDisplay(line.startTime)}</span>
                      <ArrowRight className="w-3 h-3 text-slate-400" />
                      <span>{formatTimeSpanDisplay(line.endTime)}</span>
                    </div>

                    {/* Jump to time button */}
                    {onJumpToVideoStudioTime && (
                      <button
                        type="button"
                        onClick={() => {
                          const secs = parseFloat(line.startTime.split(":")[2]) || 0;
                          onJumpToVideoStudioTime(secs);
                        }}
                        className="p-1 rounded-md text-slate-400 hover:text-[#5B8267] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        title="Phát tại thời điểm này trong Studio"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                      </button>
                    )}

                    {/* Speaker Badge */}
                    <button
                      type="button"
                      onClick={() => handleOpenSpeakerModal(line)}
                      style={{
                        borderColor: `${speakerColor}40`,
                        backgroundColor: `${speakerColor}15`,
                        color: speakerColor,
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border hover:opacity-85 transition-opacity cursor-pointer"
                      title="Nhấp để sửa thông tin Người nói"
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: speakerColor }}
                      />
                      <span>
                        {line.transcriptSpeaker?.speakerLabel || "spk"}
                        {line.transcriptSpeaker?.name ? ` • ${line.transcriptSpeaker.name}` : ""}
                      </span>
                      <Edit2 className="w-2.5 h-2.5 ml-0.5 opacity-60" />
                    </button>
                  </div>

                  {/* Right Actions */}
                  <div className="flex items-center gap-1.5 text-xs text-slate-400">
                    <span className="font-mono text-[11px] hidden sm:inline">
                      ID: {line.id.substring(0, 8)}...
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(line.text);
                        showToast("Đã sao chép câu tiếng Nhật");
                      }}
                      className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                      title="Sao chép câu thoại gốc"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* ── Japanese Full Sentence with Low Confidence Highlights (Khoanh đỏ) ── */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span>Phát ngôn tiếng Nhật (Original Text)</span>

                      {line.transcriptItems?.some((it) => it.confidence < 0.8) && (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          <span>Có từ &lt; 80% Conf.</span>
                        </span>
                      )}

                      {line.transcriptItems?.some((it) => !it.startTime || !it.endTime) && (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/40 flex items-center gap-1 animate-pulse">
                          <Clock className="w-3 h-3" />
                          <span>Chưa đủ timestamp</span>
                        </span>
                      )}
                    </div>

                    {/* Quick Action Buttons for Curator */}
                    <div className="flex items-center gap-2">
                      {line.transcriptItems?.some((it) => !it.startTime || !it.endTime) && (
                        <button
                          type="button"
                          onClick={() => setTimestampEnforceLine(line)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-amber-500 text-white hover:bg-amber-600 transition-colors shadow-2xs cursor-pointer animate-pulse"
                          title="Bắt buộc kiểm tra và gán timestamp cho từng từ"
                        >
                          <ShieldAlert className="w-3.5 h-3.5" />
                          <span>Ép duyệt Timestamp</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setEditingSegmentLine(line)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] hover:bg-[#5B8267]/25 border border-[#5B8267]/30 transition-all cursor-pointer"
                        title="Chỉnh sửa cụm dài và phân rã thành token bằng Kuromoji"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Sửa cụm &amp; Kuromoji</span>
                      </button>
                    </div>
                  </div>

                  {/* Japanese Words with Red Circle on Low Confidence */}
                  <div className="text-lg font-bold text-slate-900 dark:text-white font-sans tracking-wide flex flex-wrap items-center gap-2 pt-1 leading-relaxed">
                    {line.transcriptItems && line.transcriptItems.length > 0 ? (
                      line.transcriptItems.map((item) => {
                        const isLowConf = item.confidence < 0.8;
                        const isVeryLow = item.confidence < 0.7;
                        const isMissing = !item.startTime || !item.endTime;

                        if (isLowConf) {
                          return (
                            <span
                              key={item.id}
                              onClick={() => setEditingSegmentLine(line)}
                              className={`group relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border-2 transition-all cursor-pointer shadow-xs ${
                                isVeryLow
                                  ? "border-red-600 bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 ring-2 ring-red-500/30 font-extrabold"
                                  : "border-red-500 bg-red-50/80 dark:bg-red-950/40 text-red-600 dark:text-red-300 ring-2 ring-red-400/20 font-bold"
                              }`}
                              title={`AWS Transcribe confidence: ${(item.confidence * 100).toFixed(0)}% (Dưới 80% - Nhấp để sửa bằng Kuromoji)`}
                            >
                              <span>{item.surface}</span>
                              <span
                                className={`text-[10px] font-mono font-bold px-1 rounded ${
                                  isVeryLow
                                    ? "bg-red-600 text-white"
                                    : "bg-red-200 dark:bg-red-900 text-red-800 dark:text-red-200"
                                }`}
                              >
                                {(item.confidence * 100).toFixed(0)}%
                              </span>
                            </span>
                          );
                        }

                        if (isMissing) {
                          return (
                            <span
                              key={item.id}
                              onClick={() => setTimestampEnforceLine(line)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border-2 border-dashed border-amber-500 bg-amber-50/80 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 font-bold cursor-pointer hover:bg-amber-100"
                              title="Từ này chưa có timestamp! Nhấp để gán mốc giờ"
                            >
                              <span>{item.surface}</span>
                              <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400 font-bold">
                                [⏱️?]
                              </span>
                            </span>
                          );
                        }

                        return (
                          <span
                            key={item.id}
                            className="px-1 py-0.5 rounded hover:text-[#5B8267] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-default"
                          >
                            {item.surface}
                          </span>
                        );
                      })
                    ) : (
                      <span>{line.text}</span>
                    )}
                  </div>
                </div>

                {/* ── Vietnamese Subtitle (Inline Editable) ── */}
                <div className="space-y-1.5 p-3.5 rounded-xl bg-slate-50/80 dark:bg-[#0e1720]/80 border border-slate-200/60 dark:border-slate-800">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#5B8267]/20 text-[#5B8267] dark:text-[#7ba989]">
                        {line.subtitle?.languageCode || "VN"}
                      </span>
                      <span>Bản dịch phụ đề tiếng Việt</span>
                    </div>

                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => handleStartEditSubtitle(line)}
                        className="inline-flex items-center gap-1 text-[#5B8267] dark:text-[#7ba989] hover:underline cursor-pointer"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>Sửa bản dịch</span>
                      </button>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="space-y-2 pt-1">
                      <input
                        type="text"
                        value={editingSubtitleText}
                        onChange={(e) => setEditingSubtitleText(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-[#5B8267] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
                        placeholder="Nhập bản dịch tiếng Việt chuẩn xác..."
                        autoFocus
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingSubtitleId(null)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
                        >
                          Hủy
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveSubtitle(line.id)}
                          disabled={isSavingSubtitle}
                          className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-colors shadow-xs"
                        >
                          {isSavingSubtitle ? "Đang lưu..." : "Lưu thay đổi"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      {line.subtitle?.text || (
                        <span className="text-slate-400 italic">
                          (Chưa có bản dịch phụ đề)
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* ── Learning Units Associated with this Segment ── */}
                {line.learningUnits && line.learningUnits.length > 0 && (
                  <div className="space-y-1.5 pt-0.5">
                    <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <BookOpen className="w-3 h-3 text-purple-500" />
                      <span>Đơn vị học tập (Learning Units / Flashcards)</span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {line.learningUnits.map((lu) => (
                        <span
                          key={lu.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs bg-purple-50 dark:bg-purple-950/30 text-purple-900 dark:text-purple-200 border border-purple-500/25 shadow-2xs"
                        >
                          <strong className="font-bold text-slate-900 dark:text-white">
                            {lu.tokenSurface}
                          </strong>
                          {lu.reading && (
                            <span className="text-[10px] text-purple-600 dark:text-purple-400 font-mono">
                              [{lu.reading}]
                            </span>
                          )}
                          <span className="text-slate-300 dark:text-slate-600">•</span>
                          <span className="text-slate-600 dark:text-slate-300 text-[11px]">
                            {lu.meaningVi}
                          </span>
                          {lu.jlptLevel && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-purple-200 dark:bg-purple-900 text-purple-800 dark:text-purple-200">
                              {lu.jlptLevel}
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* ── AWS Transcribe Items & Confidence View (Chế độ items) ── */}
                {activeViewMode === "items" && line.transcriptItems && line.transcriptItems.length > 0 && (
                  <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/60">
                    <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                      <span>Bảng Từ tố AWS Transcribe &amp; Độ tin cậy (Items &amp; Confidence)</span>
                      <span className="text-slate-400 font-normal normal-case">
                        🔴 Dưới 80%: Cần curator chú ý
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                      {line.transcriptItems.map((it) => {
                        const isLow = it.confidence < 0.8;
                        const isVeryLow = it.confidence < 0.7;
                        const isMissing = !it.startTime || !it.endTime;

                        return (
                          <div
                            key={it.id}
                            className={`p-2 rounded-xl border flex flex-col justify-between space-y-1 text-xs ${
                              isLow
                                ? "border-red-400 bg-red-50/50 dark:bg-red-950/20"
                                : isMissing
                                ? "border-amber-400 bg-amber-50/50 dark:bg-amber-950/20"
                                : "border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0e1720]"
                            }`}
                          >
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="font-mono text-slate-400">#{it.sequence}</span>
                              <span
                                className={`px-1 rounded font-bold ${
                                  isVeryLow
                                    ? "bg-red-600 text-white"
                                    : isLow
                                    ? "bg-red-500/20 text-red-600 dark:text-red-400"
                                    : "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                                }`}
                              >
                                {(it.confidence * 100).toFixed(0)}%
                              </span>
                            </div>

                            <div className="font-bold text-sm text-slate-900 dark:text-white">
                              {it.surface}
                            </div>

                            <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                              {it.startTime ? formatDisplayTime(it.startTime) : "Thiếu mốc"}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* ── Bunsetsu & Token Linguistics Inspector (Chế độ syntax) ── */}
                {activeViewMode === "syntax" && line.bunsetsus.length > 0 && (
                  <div className="space-y-2.5 pt-1">
                    <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                      <span>Cụm cú pháp Bunsetsu &amp; Thẻ Từ tố (Tokens)</span>
                      <span className="text-slate-400 font-normal normal-case">
                        💡 Nhấp vào từ tố để xem chi tiết từ loại &amp; quan hệ ngữ pháp
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-3 items-stretch">
                      {line.bunsetsus.map((bunsetsu) => (
                        <div
                          key={bunsetsu.id}
                          className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#0e1720] border border-slate-200 dark:border-slate-800/80 flex flex-col justify-between space-y-2 hover:border-[#5B8267]/50 transition-colors"
                        >
                          {/* Bunsetsu Header */}
                          <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400 pb-1 border-b border-slate-200/50 dark:border-slate-800/50">
                            <span>Bunsetsu #{bunsetsu.sequence}</span>
                            <span className="font-semibold text-slate-600 dark:text-slate-300">
                              {bunsetsu.text}
                            </span>
                          </div>

                          {/* Tokens Flow */}
                          <div className="flex flex-wrap items-center gap-2">
                            {bunsetsu.tokens.map((token) => (
                              <button
                                key={token.id}
                                type="button"
                                onClick={() => {
                                  setSelectedToken(token);
                                  setSelectedTokenContextLine(line);
                                }}
                                className="group relative flex flex-col items-center px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700/80 hover:border-[#5B8267] hover:ring-2 hover:ring-[#5B8267]/20 transition-all cursor-pointer text-left shadow-2xs"
                              >
                                {/* Reading (Furigana / Katakana) */}
                                <span className="text-[10px] font-mono text-purple-600 dark:text-purple-400">
                                  {token.reading}
                                </span>

                                {/* Surface Word */}
                                <span className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                                  {token.surface}
                                </span>

                                {/* POS & Dependency Badges */}
                                <div className="flex items-center gap-1 mt-1">
                                  <span
                                    className="px-1.5 py-0.5 rounded text-[9px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 truncate max-w-[80px]"
                                    title={token.japanesePartOfSpeech.name}
                                  >
                                    {token.japanesePartOfSpeech.code}
                                  </span>
                                  <span
                                    className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20"
                                    title={token.dependencyRelationship.name}
                                  >
                                    {token.dependencyRelationship.code}
                                  </span>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── Pagination Bar ── */}
      <div className="bg-white dark:bg-[#151f28] rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-3">
          <span className="text-slate-500 dark:text-slate-400">
            Hiển thị trang <strong>{pageNumber}</strong> / <strong>{responseMeta?.totalPages || 1}</strong> (Tổng cộng {responseMeta?.totalCount || items.length} câu)
          </span>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">Số câu/trang:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPageNumber(1);
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-[#0e1720] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold focus:outline-none"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>

        {/* Prev / Next controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={pageNumber <= 1 || loading}
            onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-40"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Trang trước</span>
          </button>

          <span className="px-3 py-1.5 rounded-xl font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989]">
            {pageNumber}
          </span>

          <button
            type="button"
            disabled={pageNumber >= (responseMeta?.totalPages || 1) || loading}
            onClick={() => setPageNumber((p) => p + 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-40"
          >
            <span>Trang tiếp</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL: TOKEN LINGUISTIC INSPECTOR
      ═══════════════════════════════════════════════════════════════════════ */}
      {selectedToken && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-lg bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden p-6 space-y-5 animate-in zoom-in-95">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="space-y-1">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/15 text-purple-600 dark:text-purple-400">
                  Linguistic Token Inspector
                </span>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                  <span>{selectedToken.surface}</span>
                  <span className="text-sm font-mono font-normal text-purple-600 dark:text-purple-400">
                    [{selectedToken.reading}]
                  </span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedToken(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Token Properties Grid */}
            <div className="space-y-3.5 text-xs">
              {/* Lemma */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#0e1720]">
                <span className="text-slate-500 dark:text-slate-400">Từ nguyên mẫu (Lemma / Base):</span>
                <span className="font-bold text-slate-900 dark:text-white text-sm font-sans">
                  {selectedToken.lemma}
                </span>
              </div>

              {/* Japanese Part of Speech */}
              <div className="p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-500/20 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    Từ loại tiếng Nhật (Part of Speech):
                  </span>
                  <span className="font-mono font-bold text-emerald-800 dark:text-emerald-300">
                    {selectedToken.japanesePartOfSpeech.code}
                  </span>
                </div>
                <div className="text-slate-800 dark:text-slate-200 font-medium">
                  {selectedToken.japanesePartOfSpeech.name} ({selectedToken.japanesePartOfSpeech.japaneseName})
                </div>
                <div className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                  {selectedToken.japanesePartOfSpeech.description}
                </div>
              </div>

              {/* Dependency Relationship */}
              <div className="p-3.5 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-500/20 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-blue-700 dark:text-blue-400">
                    Quan hệ cú pháp phụ thuộc (Dependency):
                  </span>
                  <span className="font-mono font-bold text-blue-800 dark:text-blue-300">
                    {selectedToken.dependencyRelationship.code}
                  </span>
                </div>
                <div className="text-slate-800 dark:text-slate-200 font-medium">
                  {selectedToken.dependencyRelationship.name} ({selectedToken.dependencyRelationship.japaneseName})
                </div>
                <div className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                  {selectedToken.dependencyRelationship.description}
                </div>
              </div>

              {/* Position indices */}
              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0e1720] text-slate-500">
                <span>Vị trí ký tự trong câu (Character Indices):</span>
                <span className="font-mono font-semibold">
                  [{selectedToken.startIndex} : {selectedToken.endIndex}]
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(JSON.stringify(selectedToken, null, 2));
                  showToast("Đã copy JSON của Token!");
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                Copy JSON Token
              </button>
              <button
                type="button"
                onClick={() => setSelectedToken(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-colors shadow-xs"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL: SPEAKER ASSIGNMENT & EDIT
      ═══════════════════════════════════════════════════════════════════════ */}
      {speakerModalLine && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden p-6 space-y-4 animate-in zoom-in-95">
            <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B8267]">
                  Speaker Configuration
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Gán &amp; Sửa Người nói: {speakerModalLine.transcriptSpeaker?.speakerLabel}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSpeakerModalLine(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tên hiển thị nhân vật (Display Name):
                </label>
                <input
                  type="text"
                  value={speakerNameInput}
                  onChange={(e) => setSpeakerNameInput(e.target.value)}
                  placeholder="Ví dụ: Sensei Takahashi, Naruto, BTV NHK..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0e1720] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tên tiếng Nhật (Japanese Name):
                </label>
                <input
                  type="text"
                  value={speakerJaNameInput}
                  onChange={(e) => setSpeakerJaNameInput(e.target.value)}
                  placeholder="Ví dụ: 高橋先生, うずまきナルト..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0e1720] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Màu sắc nhận diện (Theme Color):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={speakerColorInput}
                    onChange={(e) => setSpeakerColorInput(e.target.value)}
                    className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent"
                  />
                  <input
                    type="text"
                    value={speakerColorInput}
                    onChange={(e) => setSpeakerColorInput(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl font-mono bg-slate-50 dark:bg-[#0e1720] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSpeakerModalLine(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleSaveSpeaker}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-colors shadow-xs"
              >
                Lưu người nói
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL: SEGMENT KUROMOJI TOKENIZER & SUBTITLE / LEARNING UNITS EDITOR
      ═══════════════════════════════════════════════════════════════════════ */}
      {editingSegmentLine && (
        <SegmentKuromojiEditorModal
          segment={editingSegmentLine}
          isOpen={!!editingSegmentLine}
          onClose={() => setEditingSegmentLine(null)}
          onSave={handleSaveSegmentModal}
          onJumpToTime={onJumpToVideoStudioTime}
        />
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL: ENFORCE TIMESTAMP VERIFICATION PER ITEM
      ═══════════════════════════════════════════════════════════════════════ */}
      {timestampEnforceLine && (
        <ItemTimestampEnforcerModal
          segment={timestampEnforceLine}
          isOpen={!!timestampEnforceLine}
          onClose={() => setTimestampEnforceLine(null)}
          onSave={handleSaveEnforcedTimestamps}
          onJumpToTime={onJumpToVideoStudioTime}
          currentVideoTimeSec={currentVideoTimeSec}
        />
      )}
    </div>
  );
}
