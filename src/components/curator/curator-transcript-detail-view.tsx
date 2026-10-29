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
  Plus,
  Trash2,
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
  createTranscriptSegment,
  deleteTranscriptSegment,
  formatTimeSpanDisplay,
  USE_REAL_BACKEND_API,
  API_BASE_URL,
} from "@/services/curator-transcript-service";
import { SegmentKuromojiEditorModal } from "@/components/curator/segment-kuromoji-editor-modal";
import { ItemTimestampEnforcerModal } from "@/components/curator/item-timestamp-enforcer-modal";
import { CreateSegmentKuromojiModal } from "@/components/curator/create-segment-kuromoji-modal";
import {
  formatDisplayTime,
  timeSpanToSeconds,
  secondsToTimeSpan,
} from "@/services/kuromoji-service";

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
  const [isCreateSegmentOpen, setIsCreateSegmentOpen] = useState(false);
  const [createInsertAfterId, setCreateInsertAfterId] = useState<string | undefined>(undefined);
  const [createInsertAfterSequence, setCreateInsertAfterSequence] = useState<number | undefined>(undefined);
  const [deletingSegment, setDeletingSegment] = useState<TranscriptLineDetail | null>(null);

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
        const hasLow = item.transcriptItems?.some((it) => {
          const isPunct = it.type?.toLowerCase() === "punctuation" || it.surface === "。" || it.surface === "、";
          return !isPunct && typeof it.confidence === "number" && it.confidence < 0.8;
        });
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

  // ─── Master-Detail Selection ──────────────────────────────────────────────
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsDarkMode(document.documentElement.classList.contains("dark"));
    }
  }, []);

  const toggleTheme = useCallback(() => {
    if (typeof window !== "undefined") {
      const isDark = document.documentElement.classList.toggle("dark");
      setIsDarkMode(isDark);
      try {
        localStorage.setItem("rakushu_theme", isDark ? "dark" : "light");
      } catch {
        // ignore
      }
    }
  }, []);

  // Auto-select first segment when items change or selection is invalid
  useEffect(() => {
    if (filteredItems.length > 0) {
      if (!selectedSegmentId || !filteredItems.some((it) => it.id === selectedSegmentId)) {
        setSelectedSegmentId(filteredItems[0].id);
      }
    }
  }, [filteredItems, selectedSegmentId]);

  const selectedSegment = useMemo(() => {
    if (!filteredItems.length) return null;
    return filteredItems.find((it) => it.id === selectedSegmentId) || filteredItems[0];
  }, [filteredItems, selectedSegmentId]);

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
        const isPunct = it.type?.toLowerCase() === "punctuation" || it.surface === "。" || it.surface === "、";
        if (!isPunct && typeof it.confidence === "number" && it.confidence < 0.8) {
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
      await updateSegmentContent(editingSegmentLine.id, {
        ...updatedData,
        videoId,
        speakerId: editingSegmentLine.transcriptSpeaker?.id || undefined,
        startTime: editingSegmentLine.startTime,
        endTime: editingSegmentLine.endTime,
        sequence: editingSegmentLine.sequence,
      });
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

  // ─── Create & Delete Segment Handlers ─────────────────────────────────────
  const handleOpenCreateSegment = (insertAfter?: TranscriptLineDetail) => {
    setCreateInsertAfterId(insertAfter?.id);
    setCreateInsertAfterSequence(insertAfter?.sequence);
    setIsCreateSegmentOpen(true);
  };

  const handleCreateSegment = async (newSegmentData: {
    text: string;
    subtitleText: string;
    startTime: string;
    endTime: string;
    speaker: TranscriptSpeaker;
    transcriptItems: TranscriptItem[];
    bunsetsus: TranscriptBunsetsu[];
    learningUnits: TranscriptLearningUnit[];
    insertAfterId?: string;
  }) => {
    try {
      const created = await createTranscriptSegment({
        startTime: newSegmentData.startTime,
        endTime: newSegmentData.endTime,
        text: newSegmentData.text,
        transcriptSpeaker: newSegmentData.speaker,
        subtitle: newSegmentData.subtitleText
          ? {
            id: `sub-${Date.now()}`,
            sequence: 0,
            languageCode: "VN",
            text: newSegmentData.subtitleText,
          }
          : null,
        transcriptItems: newSegmentData.transcriptItems,
        bunsetsus: newSegmentData.bunsetsus,
        learningUnits: newSegmentData.learningUnits,
        insertAfterId: newSegmentData.insertAfterId,
      });

      setItems((prev) => {
        let insertIndex = prev.length;
        if (newSegmentData.insertAfterId) {
          const idx = prev.findIndex((it) => it.id === newSegmentData.insertAfterId);
          if (idx !== -1) insertIndex = idx + 1;
        }
        const updated = [...prev];
        updated.splice(insertIndex, 0, created);
        return updated.map((item, idx) => ({ ...item, sequence: idx + 1 }));
      });

      setSelectedSegmentId(created.id);
      setIsCreateSegmentOpen(false);
      showToast(`✓ Đã thêm phân đoạn #${created.sequence} thành công bằng Kuromoji!`);
    } catch (err) {
      console.error("Lỗi tạo phân đoạn:", err);
      showToast("Lỗi khi thêm phân đoạn mới");
    }
  };

  const handleDeleteSegmentConfirm = async () => {
    if (!deletingSegment) return;
    try {
      const segmentToDeleteId = deletingSegment.id;
      const sequenceNum = deletingSegment.sequence;

      await deleteTranscriptSegment(segmentToDeleteId);

      setItems((prev) => {
        const remaining = prev.filter((it) => it.id !== segmentToDeleteId);
        return remaining.map((it, idx) => ({ ...it, sequence: idx + 1 }));
      });

      // Nếu phân đoạn đang chọn bị xoá, chọn phân đoạn khác
      if (selectedSegmentId === segmentToDeleteId) {
        const remaining = items.filter((it) => it.id !== segmentToDeleteId);
        setSelectedSegmentId(remaining[0]?.id || null);
      }

      setDeletingSegment(null);
      showToast(`✓ Đã xoá phân đoạn #${sequenceNum} thành công!`);
    } catch (err) {
      console.error("Lỗi xoá phân đoạn:", err);
      showToast("Lỗi khi xoá phân đoạn");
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
      <div className="bg-white dark:bg-[#151f28] rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
        {/* Title & Quick Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Bóc tách transcript và phân tích cú pháp ngôn ngữ học
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Từng câu thoại, mốc thời gian, người nói, bản dịch phụ đề, cụm Bunsetsu và thẻ từ tố. Video ID: {videoId}
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={copyEndpointUrl}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-2xs"
              title="Sao chép URL API endpoint"
            >
              <span>Copy API URL</span>
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-2xs"
            >
              <span>Xuất JSON</span>
            </button>

            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#2d5638] hover:bg-[#22442c] text-white transition-colors shadow-2xs disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Làm mới</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-2xs cursor-pointer"
            >
              <span>Sáng/Tối</span>
            </button>
          </div>
        </div>

        {/* API Endpoint Banner */}
        <div className="flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl bg-slate-50/70 dark:bg-[#0e1720] border border-dashed border-slate-200 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap font-mono text-[11px]">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#5B8267]/15 text-[#2d5638] dark:text-[#7ba989] border border-[#5B8267]/30">
              GET
            </span>
            <span className="text-slate-600 dark:text-slate-300">
              /api/videos/{videoId}/transcript/detail?pageNumber={pageNumber}&amp;pageSize={pageSize}
            </span>
          </div>
          <span className="text-[11px] text-slate-400 shrink-0 hidden sm:inline">
            Mock data mode (sẵn sàng nối backend)
          </span>
        </div>

        {/* Metric Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-1">
          <div className="p-3.5 rounded-xl bg-white dark:bg-[#0e1720]/80 border border-slate-200/80 dark:border-slate-800 shadow-2xs">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Tổng số câu
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {stats.totalLines}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white dark:bg-[#0e1720]/80 border border-slate-200/80 dark:border-slate-800 shadow-2xs">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Cụm Bunsetsu
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {stats.totalBunsetsu}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white dark:bg-[#0e1720]/80 border border-slate-200/80 dark:border-slate-800 shadow-2xs">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Từ tố
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {stats.totalTokens}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white dark:bg-[#0e1720]/80 border border-slate-200/80 dark:border-slate-800 shadow-2xs">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Người nói
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {stats.uniqueSpeakers}
            </div>
          </div>

          {/* Low Confidence (< 80%) Card */}
          <div
            onClick={() => setFilterLowConfidenceOnly(!filterLowConfidenceOnly)}
            className={`p-3.5 rounded-xl border transition-all cursor-pointer ${filterLowConfidenceOnly
              ? "bg-red-50 dark:bg-red-950/40 border-red-500 ring-2 ring-red-500/20 shadow-xs"
              : "bg-[#fff5f5] dark:bg-red-950/20 border-red-200 dark:border-red-900/40 hover:border-red-400"
              }`}
          >
            <div className="text-[11px] font-medium text-red-600 dark:text-red-400">
              Từ dưới 80% độ tin cậy
            </div>
            <div className="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">
              {stats.lowConfidenceCount}
            </div>
          </div>

          {/* Missing Timestamp Card */}
          <div
            onClick={() => setFilterMissingTimestampOnly(!filterMissingTimestampOnly)}
            className={`p-3.5 rounded-xl border transition-all cursor-pointer ${filterMissingTimestampOnly
              ? "bg-amber-50 dark:bg-amber-950/40 border-amber-500 ring-2 ring-amber-500/20 shadow-xs"
              : "bg-[#fff9f0] dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/40 hover:border-amber-400"
              }`}
          >
            <div className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
              Thiếu timestamp
            </div>
            <div className="text-2xl font-bold text-amber-700 dark:text-amber-400 mt-1">
              {stats.missingTimestampCount}
            </div>
          </div>
        </div>
      </div>

      {/* ── Filter Bar & View Modes ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-1 flex-wrap">
          {/* Search box with green border like screenshot */}
          <div className="relative flex-1 min-w-[280px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm từ vựng, hiragana, nghĩa tiếng Việt, từ loại"
              className="w-full pl-9 pr-8 py-2.5 rounded-xl text-xs bg-white dark:bg-[#151f28] border border-[#2d5638]/70 dark:border-[#5B8267]/60 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267] shadow-2xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Speaker select */}
          <div className="flex items-center gap-1.5">
            <select
              value={selectedSpeakerFilter}
              onChange={(e) => setSelectedSpeakerFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl text-xs font-medium bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267] shadow-2xs"
            >
              <option value="ALL">Tất cả người nói</option>
              {availableSpeakers.map((spk) => (
                <option key={spk.speakerLabel} value={spk.speakerLabel}>
                  {spk.speakerLabel} {spk.name ? `(${spk.name})` : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* View mode toggle pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveViewMode("syntax")}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all shadow-2xs cursor-pointer ${activeViewMode === "syntax"
              ? "bg-[#5B8267]/20 text-[#2d5638] dark:text-[#88be96] border border-[#5B8267]/40"
              : "bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
          >
            Bunsetsu
          </button>
          <button
            type="button"
            onClick={() => setActiveViewMode("items")}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all shadow-2xs cursor-pointer ${activeViewMode === "items"
              ? "bg-[#5B8267]/20 text-[#2d5638] dark:text-[#88be96] border border-[#5B8267]/40"
              : "bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
          >
            Độ tin cậy
          </button>
          <button
            type="button"
            onClick={() => setActiveViewMode("compact")}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all shadow-2xs cursor-pointer ${activeViewMode === "compact"
              ? "bg-[#5B8267]/20 text-[#2d5638] dark:text-[#88be96] border border-[#5B8267]/40"
              : "bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
          >
            Đối chiếu song ngữ
          </button>
          <button
            type="button"
            onClick={() => setActiveViewMode("json")}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all shadow-2xs cursor-pointer ${activeViewMode === "json"
              ? "bg-[#5B8267]/20 text-[#2d5638] dark:text-[#88be96] border border-[#5B8267]/40"
              : "bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
          >
            JSON schema
          </button>
        </div>
      </div>

      {/* ── Main Content Area (Master-Detail 2-Column Split) ── */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-pulse">
          <div className="lg:col-span-5 xl:col-span-4 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-20 bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800"
              />
            ))}
          </div>
          <div className="lg:col-span-7 xl:col-span-8">
            <div className="h-96 bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800" />
          </div>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 p-8 shadow-xs">
          <BookOpen className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
            Không tìm thấy câu thoại nào
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Hãy thử thay đổi từ khóa tìm kiếm hoặc bộ lọc người nói.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* ── LEFT COLUMN: Segment Master List (~38% width) ── */}
          <div className="lg:col-span-5 xl:col-span-4 space-y-2 max-h-[720px] overflow-y-auto pr-1">
            {/* Action Bar for Segments List: Count + Add Button */}
            <div className="flex items-center justify-between px-1 pb-1">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Danh sách câu thoại ({filteredItems.length})
              </div>
              <button
                type="button"
                onClick={() => handleOpenCreateSegment(selectedSegment || undefined)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#2d5638] text-white hover:bg-[#22442c] transition-all cursor-pointer shadow-2xs"
                title="Thêm câu thoại mới sử dụng Kuromoji"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm segment</span>
              </button>
            </div>

            {filteredItems.map((line) => {
              const isSelected = selectedSegment?.id === line.id;
              const hasLowConf = line.transcriptItems?.some((it) => {
                const isPunct = it.type?.toLowerCase() === "punctuation" || it.surface === "。" || it.surface === "、";
                return !isPunct && typeof it.confidence === "number" && it.confidence < 0.8;
              });
              const hasMissingTs = line.transcriptItems?.some((it) => !it.startTime || !it.endTime);
              const hasAssignedSpeaker = line.transcriptSpeaker?.name && !line.transcriptSpeaker.name.toLowerCase().startsWith("spk_") && !line.transcriptSpeaker.name.toLowerCase().startsWith("người nói");
              const speakerName = hasAssignedSpeaker ? line.transcriptSpeaker!.name : "Chưa gán vai";
              const timeText = hasMissingTs ? "thiếu timestamp" : formatTimeSpanDisplay(line.startTime);

              return (
                <div
                  key={line.id}
                  onClick={() => setSelectedSegmentId(line.id)}
                  className={`group p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 text-left ${isSelected
                    ? "border-l-4 border-l-[#2d5638] dark:border-l-[#5B8267] bg-white dark:bg-[#151f28] border-slate-300 dark:border-slate-700 shadow-xs"
                    : "border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-[#151f28]/70 hover:bg-white dark:hover:bg-[#151f28] hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                >
                  {/* Sequence badge & Text snippet */}
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400 shrink-0 mt-0.5">
                      #{line.sequence}
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {line.text}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        <span>{speakerName}</span>
                        <span className="mx-1">·</span>
                        <span className={hasMissingTs ? "text-amber-700 dark:text-amber-400 font-medium" : ""}>
                          {timeText}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Warning Indicator Dots & Delete on Hover */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeletingSegment(line);
                      }}
                      className="p-1 rounded-md text-slate-300 dark:text-slate-600 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 opacity-0 group-hover:opacity-100 transition-all"
                      title="Xoá câu thoại này"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    {hasMissingTs && (
                      <span
                        className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"
                        title="Có từ thiếu mốc thời gian"
                      />
                    )}
                    {hasLowConf && (
                      <span
                        className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block"
                        title="Có từ dưới 80% độ tin cậy"
                      />
                    )}
                  </div>
                </div>
              );
            })}

            {/* Thanh phân trang Segment List */}
            {filteredItems.length > 0 && (
              <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-1.5 flex-wrap text-xs select-none">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Trang <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{pageNumber}</span> / <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{responseMeta?.totalPages || 1}</span> ({responseMeta?.totalCount || items.length} câu)
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={pageNumber <= 1}
                    onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                    className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1c2630] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    title="Trang trước"
                    aria-label="Trang trước"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono px-2 py-0.5 rounded-md bg-[#5B8267]/15 text-[#5B8267] font-bold text-xs border border-[#5B8267]/30">
                    {pageNumber}
                  </span>
                  <button
                    type="button"
                    disabled={responseMeta ? (!responseMeta.hasNextPage && pageNumber >= (responseMeta.totalPages ?? 1)) : (pageNumber >= Math.max(1, Math.ceil(items.length / pageSize)))}
                    onClick={() => setPageNumber((p) => p + 1)}
                    className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1c2630] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    title="Trang sau"
                    aria-label="Trang sau"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPageNumber(1);
                    }}
                    className="ml-1 px-1.5 py-0.5 rounded-md bg-white dark:bg-[#1c2630] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-mono cursor-pointer"
                  >
                    <option value={10}>10/trang</option>
                    <option value={20}>20/trang</option>
                    <option value={50}>50/trang</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* ── RIGHT COLUMN: Selected Segment Detail Panel (~62% width) ── */}
          <div className="lg:col-span-7 xl:col-span-8">
            {selectedSegment ? (
              <div className="bg-white dark:bg-[#151f28] rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5">
                {/* Meta Header */}
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Sequence Badge */}
                    <span className="px-2.5 py-1 rounded-lg font-mono text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      #{selectedSegment.sequence}
                    </span>

                    {/* Time Range Badge */}
                    <span className="px-2.5 py-1 rounded-lg font-mono text-xs bg-slate-100/70 dark:bg-[#0e1720] text-slate-600 dark:text-slate-300 border border-slate-200/50 dark:border-slate-800">
                      {formatTimeSpanDisplay(selectedSegment.startTime)} — {formatTimeSpanDisplay(selectedSegment.endTime)}
                    </span>

                    {/* Play button */}
                    {onJumpToVideoStudioTime && (
                      <button
                        type="button"
                        onClick={() => {
                          const secs = parseFloat(selectedSegment.startTime.split(":")[2]) || 0;
                          onJumpToVideoStudioTime(secs);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shadow-2xs cursor-pointer"
                        title="Phát tại thời điểm này trong Studio"
                      >
                        <Play className="w-3 h-3 fill-current text-slate-600 dark:text-slate-300" />
                        <span>Phát</span>
                      </button>
                    )}

                    {/* Speaker Badge */}
                    <button
                      type="button"
                      onClick={() => handleOpenSpeakerModal(selectedSegment)}
                      style={{
                        borderColor: `${selectedSegment.transcriptSpeaker?.themeColor || "#5B8267"}40`,
                        backgroundColor: `${selectedSegment.transcriptSpeaker?.themeColor || "#5B8267"}15`,
                        color: selectedSegment.transcriptSpeaker?.themeColor || "#5B8267",
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold border hover:opacity-85 transition-opacity cursor-pointer shadow-2xs"
                      title="Nhấp để sửa thông tin Người nói"
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: selectedSegment.transcriptSpeaker?.themeColor || "#5B8267" }}
                      />
                      <span>
                        {(selectedSegment.transcriptSpeaker?.name && !selectedSegment.transcriptSpeaker.name.toLowerCase().startsWith("spk_") && !selectedSegment.transcriptSpeaker.name.toLowerCase().startsWith("người nói"))
                          ? selectedSegment.transcriptSpeaker.name
                          : "Chưa gán vai"}
                      </span>
                      <Edit2 className="w-2.5 h-2.5 ml-0.5 opacity-60" />
                    </button>

                    {/* Enforce Timestamp button if missing */}
                    {selectedSegment.transcriptItems?.some((it) => !it.startTime || !it.endTime) && (
                      <button
                        type="button"
                        onClick={() => setTimestampEnforceLine(selectedSegment)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-amber-500 text-white hover:bg-amber-600 transition-colors shadow-2xs cursor-pointer animate-pulse"
                        title="Bắt buộc kiểm tra và gán timestamp cho từng từ"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>Ép duyệt Timestamp</span>
                      </button>
                    )}
                  </div>

                  {/* Segment Actions & ID */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Insert after button */}
                    <button
                      type="button"
                      onClick={() => handleOpenCreateSegment(selectedSegment)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-[#5B8267] hover:text-[#5B8267] transition-colors shadow-2xs cursor-pointer"
                      title="Chèn câu thoại mới ngay sau phân đoạn này"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Chèn sau</span>
                    </button>

                    {/* Delete Segment Button */}
                    <button
                      type="button"
                      onClick={() => setDeletingSegment(selectedSegment)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/40 transition-colors shadow-2xs cursor-pointer"
                      title="Xoá câu thoại này"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xoá</span>
                    </button>

                    <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                      {selectedSegment.id}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(selectedSegment.text);
                        showToast("Đã sao chép câu tiếng Nhật");
                      }}
                      className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                      title="Sao chép câu thoại gốc"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* ── Two Side-by-Side Boxes ── */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Box 1: Japanese Sentence */}
                  <div className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-[#0e1720]/40 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                        Phát ngôn tiếng Nhật
                      </div>
                      <div className="text-2xl font-bold text-slate-900 dark:text-white font-sans tracking-wide leading-relaxed flex flex-wrap items-center gap-2">
                        {selectedSegment.transcriptItems && selectedSegment.transcriptItems.length > 0 ? (
                          [...selectedSegment.transcriptItems]
                            .sort((a, b) => (a.sequence || 0) - (b.sequence || 0))
                            .map((item) => {
                              const surface = item.surface || item.text || "";
                              const isPunct =
                                item.type?.toLowerCase() === "punctuation" ||
                                surface === "。" ||
                                surface === "、" ||
                                surface === "？" ||
                                surface === "！" ||
                                surface === "." ||
                                surface === ",";
                              const isLowConf = !isPunct && typeof item.confidence === "number" && item.confidence < 0.8;
                              const isVeryLow = !isPunct && typeof item.confidence === "number" && item.confidence < 0.7;
                              const isMissing = !item.startTime || !item.endTime;

                              if (isLowConf) {
                                return (
                                  <span
                                    key={item.id}
                                    onClick={() => setEditingSegmentLine(selectedSegment)}
                                    className={`group relative inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg border-2 transition-all cursor-pointer shadow-xs ${isVeryLow
                                      ? "border-red-600 bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 ring-2 ring-red-500/30 font-extrabold"
                                      : "border-red-500 bg-red-50/80 dark:bg-red-950/40 text-red-600 dark:text-red-300 ring-2 ring-red-400/20 font-bold"
                                      }`}
                                    title={`AWS Transcribe confidence: ${(item.confidence * 100).toFixed(0)}% (Dưới 80% - Nhấp để sửa bằng Kuromoji)`}
                                  >
                                    <span>{surface}</span>
                                    <span className="text-[10px] font-mono font-bold px-1 rounded bg-red-200 dark:bg-red-900 text-red-800 dark:text-red-200">
                                      {(item.confidence * 100).toFixed(0)}%
                                    </span>
                                  </span>
                                );
                              }

                              if (isMissing) {
                                return (
                                  <span
                                    key={item.id}
                                    onClick={() => setTimestampEnforceLine(selectedSegment)}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border-2 border-dashed border-amber-500 bg-amber-50/80 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 font-bold cursor-pointer hover:bg-amber-100"
                                    title="Từ này chưa có timestamp! Nhấp để gán mốc giờ"
                                  >
                                    <span>{surface}</span>
                                    <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400 font-bold">
                                      [⏱️?]
                                    </span>
                                  </span>
                                );
                              }

                              return (
                                <span key={item.id} className="px-0.5 py-0.5">
                                  {surface}
                                </span>
                              );
                            })
                        ) : (
                          <span>{selectedSegment.text}</span>
                        )}
                      </div>
                    </div>

                    <div>
                      <button
                        type="button"
                        onClick={() => setEditingSegmentLine(selectedSegment)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:border-[#5B8267] hover:text-[#5B8267] transition-all cursor-pointer shadow-2xs"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#5B8267]" />
                        <span>Sửa cụm</span>
                      </button>
                    </div>
                  </div>

                  {/* Box 2: Vietnamese Subtitle */}
                  <div className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-[#0e1720]/40 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                        Bản dịch phụ đề tiếng Việt
                      </div>

                      {editingSubtitleId === selectedSegment.id ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={editingSubtitleText}
                            onChange={(e) => setEditingSubtitleText(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-[#5B8267] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
                            placeholder="Nhập bản dịch tiếng Việt..."
                            autoFocus
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingSubtitleId(null)}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                            >
                              Hủy
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveSubtitle(selectedSegment.id)}
                              disabled={isSavingSubtitle}
                              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#2d5638] text-white hover:bg-[#22442c]"
                            >
                              {isSavingSubtitle ? "Đang lưu..." : "Lưu"}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="text-base text-slate-800 dark:text-slate-200 font-medium">
                          {selectedSegment.subtitle?.text || (
                            <span className="text-slate-400 italic">(Chưa có bản dịch)</span>
                          )}
                        </div>
                      )}
                    </div>

                    {editingSubtitleId !== selectedSegment.id && (
                      <div>
                        <button
                          type="button"
                          onClick={() => handleStartEditSubtitle(selectedSegment)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:border-[#5B8267] hover:text-[#5B8267] transition-all cursor-pointer shadow-2xs"
                        >
                          <Edit2 className="w-3 h-3 text-[#5B8267]" />
                          <span>Sửa bản dịch</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Learning Units Section (if any) */}
                {selectedSegment.learningUnits && selectedSegment.learningUnits.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <BookOpen className="w-3 h-3 text-purple-500" />
                      <span>Đơn vị học tập (Learning Units / Flashcards)</span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {selectedSegment.learningUnits.map((lu) => {
                        const surface = lu.knowledgeUnit?.expression || lu.tokenSurface || "";
                        const reading = lu.knowledgeUnit?.reading || lu.reading || "";
                        const meaning = lu.knowledgeMeaning?.meaning || lu.meaningVi || "";
                        const rawLvl =
                          lu.knowledgeUnit?.proficiencyLevel || lu.jlptLevel;
                        const level =
                          (typeof rawLvl === "object" && rawLvl !== null
                            ? rawLvl.name || rawLvl.code
                            : rawLvl) || "";
                        const collectionName = lu.knowledgeUnit?.knowledgeCollection?.name;

                        return (
                          <span
                            key={lu.id}
                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs bg-purple-50 dark:bg-purple-950/40 text-purple-900 dark:text-purple-200 border border-purple-500/30 shadow-2xs"
                          >
                            <strong className="font-bold text-slate-900 dark:text-white text-sm">
                              {surface}
                            </strong>
                            {reading && (
                              <span className="text-[11px] text-purple-700 dark:text-purple-300 font-medium">
                                [{reading}]
                              </span>
                            )}
                            {meaning && (
                              <>
                                <span className="text-slate-300 dark:text-slate-600">•</span>
                                <span className="text-slate-700 dark:text-slate-300 text-xs">
                                  {meaning}
                                </span>
                              </>
                            )}
                            {level && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-200 dark:bg-purple-900 text-purple-800 dark:text-purple-200">
                                {level}
                              </span>
                            )}
                            {collectionName && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-300/40">
                                {collectionName}
                              </span>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* ── Syntax Mode: Bunsetsu & Tokens ── */}
                {activeViewMode === "syntax" && (
                  <div className="space-y-3 pt-1">
                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      Cụm Bunsetsu
                    </div>

                    {selectedSegment.bunsetsus.length > 0 ? (
                      <div className="space-y-3">
                        {selectedSegment.bunsetsus.map((bunsetsu) => (
                          <div
                            key={bunsetsu.id}
                            className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0e1720]/60 space-y-2.5"
                          >
                            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                              Bunsetsu #{bunsetsu.sequence}
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5">
                              {bunsetsu.tokens.map((token) => (
                                <button
                                  key={token.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedToken(token);
                                    setSelectedTokenContextLine(selectedSegment);
                                  }}
                                  className="group flex flex-col items-center justify-between p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 min-w-[58px] hover:border-[#5B8267] hover:ring-2 hover:ring-[#5B8267]/20 transition-all cursor-pointer shadow-2xs text-center"
                                >
                                  {/* Reading */}
                                  <span className="text-[10px] font-mono text-slate-400 dark:text-slate-400 min-h-[14px]">
                                    {token.reading || ""}
                                  </span>
                                  {/* Surface */}
                                  <span className="text-lg font-bold text-slate-900 dark:text-white my-1">
                                    {token.surface}
                                  </span>
                                  {/* POS */}
                                  <span className="text-[9px] font-medium text-slate-500 dark:text-slate-400">
                                    {token.japanesePartOfSpeech.name || token.japanesePartOfSpeech.code}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-4 text-center text-xs text-slate-400">
                        Chưa có dữ liệu Bunsetsu cho phân đoạn này.
                      </div>
                    )}
                  </div>
                )}

                {/* ── Items Mode: AWS Transcribe Items & Confidence ── */}
                {activeViewMode === "items" && (
                  <div className="space-y-3 pt-1">
                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 flex items-center justify-between">
                      <span>Bảng độ tin cậy từ tố</span>
                      <span className="text-[11px] text-slate-400">🔴 Dưới 80%: Cần chú ý</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                      {[...(selectedSegment.transcriptItems || [])]
                        .sort((a, b) => (a.sequence || 0) - (b.sequence || 0))
                        .map((it) => {
                          const surface = it.surface || it.text || "";
                          const isPunct =
                            it.type?.toLowerCase() === "punctuation" ||
                            surface === "。" ||
                            surface === "、" ||
                            surface === "？" ||
                            surface === "！" ||
                            surface === "." ||
                            surface === ",";
                          const isLow = !isPunct && typeof it.confidence === "number" && it.confidence < 0.8;
                          const isVeryLow = !isPunct && typeof it.confidence === "number" && it.confidence < 0.7;
                          const isMissing = !it.startTime || !it.endTime;

                          return (
                            <div
                              key={it.id}
                              className={`p-2.5 rounded-xl border flex flex-col justify-between space-y-1.5 text-xs ${isLow
                                ? "border-red-400 bg-red-50/50 dark:bg-red-950/20"
                                : isMissing
                                  ? "border-amber-400 bg-amber-50/50 dark:bg-amber-950/20"
                                  : isPunct
                                    ? "border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-[#0e1720]/40 opacity-80"
                                    : "border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0e1720]"
                                }`}
                            >
                              <div className="flex items-center justify-between text-[10px]">
                                <span className="font-mono text-slate-400">#{it.sequence}</span>
                                {isPunct ? (
                                  <span className="px-1.5 py-0.5 rounded font-mono text-slate-400 bg-slate-200 dark:bg-slate-800 text-[10px]">
                                    Dấu câu
                                  </span>
                                ) : (
                                  <span
                                    className={`px-1.5 py-0.5 rounded font-bold ${isVeryLow
                                      ? "bg-red-600 text-white"
                                      : isLow
                                        ? "bg-red-500/20 text-red-600 dark:text-red-400"
                                        : "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                                      }`}
                                  >
                                    {(it.confidence * 100).toFixed(0)}%
                                  </span>
                                )}
                              </div>
                              <div className="font-bold text-base text-slate-900 dark:text-white">
                                {surface}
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

                {/* ── Compact Mode: Bilingual Comparison ── */}
                {activeViewMode === "compact" && (
                  <div className="space-y-3 pt-1">
                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      Đối chiếu song ngữ Nhật - Việt
                    </div>
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0e1720]/60 space-y-3">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-[#5B8267]">Tiếng Nhật</span>
                        <div className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                          {selectedSegment.text}
                        </div>
                      </div>
                      <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
                        <span className="text-[10px] font-bold uppercase text-blue-500">Tiếng Việt</span>
                        <div className="text-sm font-medium text-slate-800 dark:text-slate-200 mt-1">
                          {selectedSegment.subtitle?.text || "(Chưa có bản dịch)"}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── JSON Mode ── */}
                {activeViewMode === "json" && (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                      <span>JSON Schema Phân đoạn #{selectedSegment.sequence}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(JSON.stringify(selectedSegment, null, 2));
                          showToast("Đã copy JSON phân đoạn!");
                        }}
                        className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs text-slate-700 dark:text-slate-200 transition-colors"
                      >
                        Copy JSON
                      </button>
                    </div>
                    <div className="bg-slate-950 text-slate-100 rounded-xl p-4 border border-slate-800 font-mono text-xs overflow-x-auto max-h-96">
                      <pre>{JSON.stringify(selectedSegment, null, 2)}</pre>
                    </div>
                  </div>
                )}

                {/* Bottom Tip Box */}
                <div className="p-3.5 rounded-xl bg-slate-100/70 dark:bg-[#0e1720] border border-slate-200/50 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 text-left">
                  Nhấp vào một từ tố để xem từ loại và độ tin cậy.
                </div>
              </div>
            ) : null}
          </div>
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

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL: CREATE NEW SEGMENT USING KUROMOJI
      ═══════════════════════════════════════════════════════════════════════ */}
      {isCreateSegmentOpen && (
        <CreateSegmentKuromojiModal
          isOpen={isCreateSegmentOpen}
          onClose={() => setIsCreateSegmentOpen(false)}
          onSave={handleCreateSegment}
          availableSpeakers={availableSpeakers}
          defaultStartTime={selectedSegment ? selectedSegment.endTime : "00:00:00.0000000"}
          defaultEndTime={
            selectedSegment
              ? secondsToTimeSpan(timeSpanToSeconds(selectedSegment.endTime) + 3)
              : "00:00:03.0000000"
          }
          insertAfterId={createInsertAfterId}
          insertAfterSequence={createInsertAfterSequence}
          existingCues={items.map((it) => ({
            id: it.id,
            startTime: timeSpanToSeconds(it.startTime),
            endTime: timeSpanToSeconds(it.endTime),
            japaneseText: it.text,
            vietnameseMeaning: it.subtitle?.text,
          }))}
        />
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL: CONFIRM DELETE SEGMENT
      ═══════════════════════════════════════════════════════════════════════ */}
      {deletingSegment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md bg-white dark:bg-[#151f28] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-950/50 flex items-center justify-center text-red-600 dark:text-red-400 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Xác nhận xoá phân đoạn #{deletingSegment.sequence}?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Thao tác này sẽ xoá câu thoại và toàn bộ từ tố, Bunsetsu liên quan.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0e1720] border border-slate-200 dark:border-slate-800 space-y-1 text-xs">
              <div className="font-bold text-sm text-slate-900 dark:text-white">
                {deletingSegment.text}
              </div>
              {deletingSegment.subtitle?.text && (
                <div className="text-slate-500 dark:text-slate-400">
                  {deletingSegment.subtitle.text}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeletingSegment(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleDeleteSegmentConfirm}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors shadow-2xs cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xác nhận xoá</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
