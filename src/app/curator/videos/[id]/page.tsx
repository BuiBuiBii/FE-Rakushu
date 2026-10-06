"use client";

import React, { useEffect, useRef, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  SkipBack,
  SkipForward,
  Sparkles,
  Check,
  Download,
  Save,
  Clock,
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  Home,
  Film,
  X,
  Plus,
  Trash2,
  Edit3,
  GitCommit,
  CheckCircle2,
  HelpCircle,
  Subtitles,
  Activity,
  Layers,
} from "lucide-react";

// ─── Data Contracts ──────────────────────────────────────────────────────────

export interface Token {
  surface: string;
  furigana: string;
  romaji?: string;
  upos: string; // Universal POS (PRON, NOUN, VERB, ADJ, ADP, AUX...)
  pos: string; // Japanese POS (名詞, 動詞, 助詞...)
  meaningVi?: string;
}

export interface Bunsetsu {
  id: string;
  surface: string;
  tokens: Token[];
  head: string; // Head token surface
  relation: string; // Dependency relation: nsubj, obj, obl, advmod, amod, root
  relationLabelVi: string;
}

export interface SubtitleCue {
  id: string;
  startTime: number; // in seconds
  endTime: number; // in seconds
  japaneseText: string;
  furiganaHtml: string; // Safe ruby/rt representation
  vietnameseMeaning: string;
  bunsetsuList: Bunsetsu[];
  asrConfidence: number; // 0-100%
  isDriftFlagged?: boolean; // offset drift > 300ms
}

export interface StudioVideo {
  id: string;
  title: string;
  japaneseSnippet: string;
  category: "Anime" | "News" | "Vlog" | "Drama" | "Lecture";
  proficiency: "N5" | "N4" | "N3" | "N2" | "N1";
  status: "pending" | "approved" | "rejected";
  thumbnailUrl: string;
  durationSeconds: number;
  durationFormatted: string;
  src: string;
  asrConfidence: number;
  syncLatencyMs: number;
  uploaderName: string;
  submittedAt: string;
  cues: SubtitleCue[];
}

// ─── Mock Database ────────────────────────────────────────────────────────────

const MOCK_STUDIO_VIDEOS: Record<string, StudioVideo> = {
  v1: {
    id: "v1",
    title: "Anime Episode 1 – Lời chào mở đầu câu chuyện",
    japaneseSnippet: "こんにちは、皆さん。新しい冒険を始めましょう！",
    category: "Anime",
    proficiency: "N5",
    status: "pending",
    thumbnailUrl: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80",
    durationSeconds: 125,
    durationFormatted: "02:05",
    src: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    asrConfidence: 98.6,
    syncLatencyMs: 14,
    uploaderName: "Nguyễn Văn Tuấn",
    submittedAt: "10 phút trước",
    cues: [
      {
        id: "c1",
        startTime: 0.5,
        endTime: 4.2,
        japaneseText: "こんにちは、皆さん。",
        furiganaHtml: "こんにちは、<ruby>皆<rt>みな</rt></ruby>さん。",
        vietnameseMeaning: "Xin chào tất cả mọi người.",
        asrConfidence: 99.4,
        bunsetsuList: [
          {
            id: "b1",
            surface: "こんにちは、",
            tokens: [
              { surface: "こんにちは", furigana: "こんにちは", romaji: "konnichiwa", upos: "INTJ", pos: "感動詞", meaningVi: "xin chào" },
              { surface: "、", furigana: "", upos: "PUNCT", pos: "補助記号", meaningVi: "dấu phẩy" },
            ],
            head: "皆さん",
            relation: "discourse",
            relationLabelVi: "Lời chào hỏi (Discourse)",
          },
          {
            id: "b2",
            surface: "皆さん。",
            tokens: [
              { surface: "皆", furigana: "みな", romaji: "mina", upos: "NOUN", pos: "名詞", meaningVi: "mọi người" },
              { surface: "さん", furigana: "さん", romaji: "san", upos: "SUFFIX", pos: "接尾辞", meaningVi: "hậu tố kính trọng" },
              { surface: "。", furigana: "", upos: "PUNCT", pos: "補助記号", meaningVi: "dấu chấm" },
            ],
            head: "ROOT",
            relation: "vocative",
            relationLabelVi: "Hô ngữ gọi đáp (Vocative)",
          },
        ],
      },
      {
        id: "c2",
        startTime: 4.8,
        endTime: 9.3,
        japaneseText: "新しい冒険を始めましょう！",
        furiganaHtml: "<ruby>新<rt>あたら</rt></ruby>しい<ruby>冒険<rt>ぼうけん</rt></ruby>を<ruby>始<rt>はじ</rt></ruby>めましょう！",
        vietnameseMeaning: "Hãy cùng bắt đầu một chuyến phiêu lưu mới nào!",
        asrConfidence: 98.1,
        bunsetsuList: [
          {
            id: "b3",
            surface: "新しい",
            tokens: [
              { surface: "新し", furigana: "あたらし", romaji: "atarashi", upos: "ADJ", pos: "形容詞", meaningVi: "mới mẻ" },
              { surface: "い", furigana: "い", romaji: "i", upos: "AUX", pos: "助動詞", meaningVi: "đuôi tính từ đuôi i" },
            ],
            head: "冒険を",
            relation: "amod",
            relationLabelVi: "Bổ ngữ tính từ (Adnominal Modifier)",
          },
          {
            id: "b4",
            surface: "冒険を",
            tokens: [
              { surface: "冒険", furigana: "ぼうけん", romaji: "bouken", upos: "NOUN", pos: "名詞", meaningVi: "cuộc phiêu lưu" },
              { surface: "を", furigana: "を", romaji: "o", upos: "ADP", pos: "助詞", meaningVi: "trợ từ tân ngữ" },
            ],
            head: "始めましょう",
            relation: "obj",
            relationLabelVi: "Tân ngữ trực tiếp (Direct Object)",
          },
          {
            id: "b5",
            surface: "始めましょう！",
            tokens: [
              { surface: "始め", furigana: "はじめ", romaji: "hajime", upos: "VERB", pos: "動詞", meaningVi: "bắt đầu" },
              { surface: "ましょう", furigana: "ましょう", romaji: "mashou", upos: "AUX", pos: "助動詞", meaningVi: "hãy cùng nhau" },
              { surface: "！", furigana: "", upos: "PUNCT", pos: "補助記号", meaningVi: "chấm than" },
            ],
            head: "ROOT",
            relation: "root",
            relationLabelVi: "Vị ngữ hạt nhân câu (Root Clause)",
          },
        ],
      },
      {
        id: "c3",
        startTime: 10.0,
        endTime: 14.6,
        japaneseText: "準備はもうできましたか？",
        furiganaHtml: "<ruby>準備<rt>じゅんび</rt></ruby>はもうできましたか？",
        vietnameseMeaning: "Mọi người đã chuẩn bị xong xuôi chưa?",
        asrConfidence: 97.5,
        isDriftFlagged: true,
        bunsetsuList: [
          {
            id: "b6",
            surface: "準備は",
            tokens: [
              { surface: "準備", furigana: "じゅんび", romaji: "junbi", upos: "NOUN", pos: "名詞", meaningVi: "sự chuẩn bị" },
              { surface: "は", furigana: "は", romaji: "wa", upos: "ADP", pos: "助詞", meaningVi: "trợ từ chủ đề" },
            ],
            head: "できましたか",
            relation: "nsubj",
            relationLabelVi: "Chủ đề câu (Topic / Subject)",
          },
          {
            id: "b7",
            surface: "もう",
            tokens: [
              { surface: "もう", furigana: "もう", romaji: "mou", upos: "ADV", pos: "副詞", meaningVi: "đã, rồi" },
            ],
            head: "できましたか",
            relation: "advmod",
            relationLabelVi: "Phó từ bổ nghĩa (Adverbial Modifier)",
          },
          {
            id: "b8",
            surface: "できましたか？",
            tokens: [
              { surface: "でき", furigana: "でき", romaji: "deki", upos: "VERB", pos: "動詞", meaningVi: "hoàn thành / có thể" },
              { surface: "ました", furigana: "ました", romaji: "mashita", upos: "AUX", pos: "助動詞", meaningVi: "quá khứ lịch sự" },
              { surface: "か", furigana: "か", romaji: "ka", upos: "PART", pos: "終助詞", meaningVi: "trợ từ nghi vấn" },
              { surface: "？", furigana: "", upos: "PUNCT", pos: "補助記号", meaningVi: "dấu hỏi" },
            ],
            head: "ROOT",
            relation: "root",
            relationLabelVi: "Vị ngữ chính câu hỏi (Root Question)",
          },
        ],
      },
      {
        id: "c4",
        startTime: 15.2,
        endTime: 19.8,
        japaneseText: "一緒に日本語を勉強しましょう。",
        furiganaHtml: "<ruby>一緒<rt>いっしょ</rt></ruby>に<ruby>日本語<rt>にほんご</rt></ruby>を<ruby>勉強<rt>べんきょう</rt></ruby>しましょう。",
        vietnameseMeaning: "Chúng ta hãy cùng nhau học tiếng Nhật nhé.",
        asrConfidence: 98.9,
        bunsetsuList: [
          {
            id: "b9",
            surface: "一緒に",
            tokens: [
              { surface: "一緒", furigana: "いっしょ", romaji: "issho", upos: "NOUN", pos: "名詞", meaningVi: "cùng nhau" },
              { surface: "に", furigana: "に", romaji: "ni", upos: "ADP", pos: "助詞", meaningVi: "trợ từ thể cách" },
            ],
            head: "勉強しましょう",
            relation: "obl",
            relationLabelVi: "Trạng ngữ bổ sung (Oblique Modifier)",
          },
          {
            id: "b10",
            surface: "日本語を",
            tokens: [
              { surface: "日本語", furigana: "にほんご", romaji: "nihongo", upos: "NOUN", pos: "名詞", meaningVi: "tiếng Nhật" },
              { surface: "を", furigana: "を", romaji: "o", upos: "ADP", pos: "助詞", meaningVi: "trợ từ tân ngữ" },
            ],
            head: "勉強しましょう",
            relation: "obj",
            relationLabelVi: "Tân ngữ trực tiếp (Direct Object)",
          },
          {
            id: "b11",
            surface: "勉強しましょう。",
            tokens: [
              { surface: "勉強", furigana: "べんきょう", romaji: "benkyou", upos: "NOUN", pos: "名詞", meaningVi: "học tập" },
              { surface: "し", furigana: "し", romaji: "shi", upos: "VERB", pos: "動詞", meaningVi: "làm" },
              { surface: "ましょう", furigana: "ましょう", romaji: "mashou", upos: "AUX", pos: "助動詞", meaningVi: "hãy cùng" },
              { surface: "。", furigana: "", upos: "PUNCT", pos: "補助記号", meaningVi: "dấu chấm" },
            ],
            head: "ROOT",
            relation: "root",
            relationLabelVi: "Vị ngữ hạt nhân (Root Clause)",
          },
        ],
      },
    ],
  },
  v2: {
    id: "v2",
    title: "NHK News – Tình hình kinh tế Nhật Bản quý 3",
    japaneseSnippet: "東京株式市場の平均株価は、前日比で上昇して取引を終えました。",
    category: "News",
    proficiency: "N2",
    status: "approved",
    thumbnailUrl: "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=800&auto=format&fit=crop&q=80",
    durationSeconds: 320,
    durationFormatted: "05:20",
    src: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    asrConfidence: 99.2,
    syncLatencyMs: 8,
    uploaderName: "Trần Bảo Long",
    submittedAt: "1 giờ trước",
    cues: [
      {
        id: "c201",
        startTime: 0.8,
        endTime: 5.8,
        japaneseText: "東京株式市場の平均株価は上昇しました。",
        furiganaHtml: "<ruby>東京<rt>とうきょう</rt></ruby><ruby>株式<rt>かぶしき</rt></ruby><ruby>市場<rt>しじょう</rt></ruby>の<ruby>平均<rt>へいきん</rt></ruby><ruby>株価<rt>かぶか</rt></ruby>は<ruby>上昇<rt>じょうしょう</rt></ruby>しました。",
        vietnameseMeaning: "Chỉ số cổ phiếu bình quân trên thị trường chứng khoán Tokyo đã tăng điểm.",
        asrConfidence: 99.5,
        bunsetsuList: [
          {
            id: "b201",
            surface: "東京株式市場の",
            tokens: [
              { surface: "東京", furigana: "とうきょう", upos: "PROPN", pos: "固有名詞", meaningVi: "Tokyo" },
              { surface: "株式", furigana: "かぶしき", upos: "NOUN", pos: "名詞", meaningVi: "cổ phần" },
              { surface: "市場", furigana: "しじょう", upos: "NOUN", pos: "名詞", meaningVi: "thị trường" },
              { surface: "の", furigana: "の", upos: "ADP", pos: "助詞", meaningVi: "của" },
            ],
            head: "平均株価は",
            relation: "nmod",
            relationLabelVi: "Định ngữ danh từ (Noun Modifier)",
          },
          {
            id: "b202",
            surface: "平均株価は",
            tokens: [
              { surface: "平均", furigana: "へいきん", upos: "NOUN", pos: "名詞", meaningVi: "bình quân" },
              { surface: "株価", furigana: "かぶか", upos: "NOUN", pos: "名詞", meaningVi: "giá cổ phiếu" },
              { surface: "は", furigana: "は", upos: "ADP", pos: "助詞", meaningVi: "chủ từ" },
            ],
            head: "上昇しました",
            relation: "nsubj",
            relationLabelVi: "Chủ ngữ chính (Subject)",
          },
          {
            id: "b203",
            surface: "上昇しました。",
            tokens: [
              { surface: "上昇", furigana: "じょうしょう", upos: "NOUN", pos: "名詞", meaningVi: "tăng trưởng" },
              { surface: "し", furigana: "し", upos: "VERB", pos: "動詞", meaningVi: "làm" },
              { surface: "ました", furigana: "ました", upos: "AUX", pos: "助動詞", meaningVi: "quá khứ" },
              { surface: "。", furigana: "", upos: "PUNCT", pos: "補助記号", meaningVi: "chấm" },
            ],
            head: "ROOT",
            relation: "root",
            relationLabelVi: "Vị ngữ cốt lõi (Root)",
          },
        ],
      },
    ],
  },
  v3: {
    id: "v3",
    title: "Vlog: Tokyo Street – Khám phá ẩm thực đường phố Shinjuku",
    japaneseSnippet: "今日は東京の新宿に来ています。美味しいラーメンを食べに行きましょう。",
    category: "Vlog",
    proficiency: "N4",
    status: "pending",
    thumbnailUrl: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop&q=80",
    durationSeconds: 525,
    durationFormatted: "08:45",
    src: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    asrConfidence: 94.5,
    syncLatencyMs: 32,
    uploaderName: "Lê Minh Thư",
    submittedAt: "3 giờ trước",
    cues: [
      {
        id: "c301",
        startTime: 0.5,
        endTime: 4.8,
        japaneseText: "今日は東京の新宿に来ています。",
        furiganaHtml: "<ruby>今日<rt>きょう</rt></ruby>は<ruby>東京<rt>とうきょう</rt></ruby>の<ruby>新宿<rt>しんじゅく</rt></ruby>に<ruby>来<rt>き</rt></ruby>ています。",
        vietnameseMeaning: "Hôm nay mình đang có mặt tại Shinjuku, Tokyo.",
        asrConfidence: 95.2,
        bunsetsuList: [
          {
            id: "b301",
            surface: "今日は",
            tokens: [
              { surface: "今日", furigana: "きょう", upos: "NOUN", pos: "名詞", meaningVi: "hôm nay" },
              { surface: "は", furigana: "は", upos: "ADP", pos: "助詞", meaningVi: "thì" },
            ],
            head: "来ています",
            relation: "nsubj",
            relationLabelVi: "Chủ đề (Topic)",
          },
          {
            id: "b302",
            surface: "新宿に",
            tokens: [
              { surface: "新宿", furigana: "しんじゅく", upos: "PROPN", pos: "固有名詞", meaningVi: "Shinjuku" },
              { surface: "に", furigana: "に", upos: "ADP", pos: "助詞", meaningVi: "tại/đến" },
            ],
            head: "来ています",
            relation: "obl",
            relationLabelVi: "Địa điểm đích (Location Target)",
          },
          {
            id: "b303",
            surface: "来ています。",
            tokens: [
              { surface: "来", furigana: "き", upos: "VERB", pos: "動詞", meaningVi: "đến" },
              { surface: "て", furigana: "て", upos: "SCONJ", pos: "接続助詞", meaningVi: "và" },
              { surface: "います", furigana: "います", upos: "AUX", pos: "助動詞", meaningVi: "đang" },
              { surface: "。", furigana: "", upos: "PUNCT", pos: "補助記号", meaningVi: "chấm" },
            ],
            head: "ROOT",
            relation: "root",
            relationLabelVi: "Hành động tiếp diễn (Root)",
          },
        ],
      },
    ],
  },
};

// ─── Format Helpers ──────────────────────────────────────────────────────────

function formatSecondsToTimestamp(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  const ms = Math.floor((totalSeconds % 1) * 100);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(ms).padStart(2, "0")}`;
}

// ─── Main Subtitle Studio Component ──────────────────────────────────────────

export default function CuratorStudioWorkspacePage() {
  const params = useParams();
  const videoId = (params?.id as string) || "v1";

  // Data & loading states
  const [video, setVideo] = useState<StudioVideo | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  // Studio playback states
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [showSubtitleOverlay, setShowSubtitleOverlay] = useState(true);

  // Single Replay mechanism (DESIGN.md standard: play current cue once and stop)
  const [singleReplayCueId, setSingleReplayCueId] = useState<string | null>(null);

  // Cues state
  const [cues, setCues] = useState<SubtitleCue[]>([]);
  const [activeCueId, setActiveCueId] = useState<string | null>(null);
  const [editingCueId, setEditingCueId] = useState<string | null>(null);
  const [editedText, setEditedText] = useState("");
  const [editedMeaning, setEditedMeaning] = useState("");

  // Bunsetsu Inspector Modal
  const [inspectorCue, setInspectorCue] = useState<SubtitleCue | null>(null);

  // Studio feedback toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isAligningAi, setIsAligningAi] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  }, []);

  // ─── Initialize Data ────────────────────────────────────────────────────────

  useEffect(() => {
    setLoading(true);
    setLoadError(false);
    const timer = setTimeout(() => {
      const v = MOCK_STUDIO_VIDEOS[videoId] || MOCK_STUDIO_VIDEOS["v1"];
      if (v) {
        setVideo(v);
        setCues(v.cues);
        setDuration(v.durationSeconds);
      } else {
        setLoadError(true);
      }
      setLoading(false);
    }, 450);

    return () => clearTimeout(timer);
  }, [videoId]);

  // ─── Active Cue Tracking & Single Replay Listener ────────────────────────────

  useEffect(() => {
    const currentCue = cues.find(
      (c) => currentTime >= c.startTime && currentTime <= c.endTime
    );
    setActiveCueId(currentCue ? currentCue.id : null);

    // Single replay boundary check
    if (singleReplayCueId) {
      const replayCue = cues.find((c) => c.id === singleReplayCueId);
      if (replayCue && currentTime >= replayCue.endTime) {
        if (videoRef.current) {
          videoRef.current.pause();
          setIsPlaying(false);
        }
        setSingleReplayCueId(null);
      }
    }
  }, [currentTime, cues, singleReplayCueId]);

  // ─── Waveform Canvas Rendering ──────────────────────────────────────────────

  const drawWaveform = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || duration <= 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    // Background grid lines
    ctx.fillStyle = "#151f28";
    ctx.fillRect(0, 0, width, height);

    // Draw Subtitle Cue Range Highlighting
    cues.forEach((cue) => {
      const startX = (cue.startTime / duration) * width;
      const endX = (cue.endTime / duration) * width;
      const cueWidth = Math.max(endX - startX, 2);

      const isActive = cue.id === activeCueId;
      ctx.fillStyle = isActive ? "rgba(91, 130, 103, 0.28)" : "rgba(46, 144, 217, 0.12)";
      ctx.fillRect(startX, 0, cueWidth, height);

      // Cue boundary line
      ctx.strokeStyle = isActive ? "#5B8267" : "rgba(255, 255, 255, 0.2)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(startX, 0);
      ctx.lineTo(startX, height);
      ctx.moveTo(endX, 0);
      ctx.lineTo(endX, height);
      ctx.stroke();
    });

    // Waveform simulation bars
    const totalBars = 160;
    const barWidth = width / totalBars;
    const centerY = height / 2;

    for (let i = 0; i < totalBars; i++) {
      const x = i * barWidth;
      const progress = i / totalBars;
      const isPastPlayhead = progress <= currentTime / duration;

      // Realistic pseudo audio envelope
      const seed = Math.sin(i * 0.3) * Math.cos(i * 0.15);
      const amplitude = Math.max(0.12, Math.abs(seed)) * (height * 0.75);

      ctx.fillStyle = isPastPlayhead ? "#5B8267" : "#475569";
      ctx.fillRect(x + 1, centerY - amplitude / 2, barWidth - 2, amplitude);
    }

    // Playhead line
    const playheadX = (currentTime / duration) * width;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(playheadX, 0);
    ctx.lineTo(playheadX, height);
    ctx.stroke();

    // Playhead head icon
    ctx.fillStyle = "#5B8267";
    ctx.beginPath();
    ctx.arc(playheadX, 6, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }, [cues, activeCueId, currentTime, duration]);

  useEffect(() => {
    drawWaveform();
  }, [drawWaveform]);

  // ─── Playback Controls Handlers ─────────────────────────────────────────────

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play();
      setIsPlaying(true);
    } else {
      v.pause();
      setIsPlaying(false);
    }
  };

  const seekTo = (seconds: number) => {
    const v = videoRef.current;
    if (!v) return;
    const clamped = Math.max(0, Math.min(seconds, duration));
    v.currentTime = clamped;
    setCurrentTime(clamped);
  };

  const handleWaveformClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || duration <= 0) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const targetSeconds = (clickX / rect.width) * duration;
    seekTo(targetSeconds);
  };

  // Replay 1x mechanism per DESIGN.md
  const handleReplaySingle = (cue: SubtitleCue) => {
    const v = videoRef.current;
    if (!v) return;
    seekTo(cue.startTime);
    setSingleReplayCueId(cue.id);
    v.play();
    setIsPlaying(true);
    showToast(`Phát lại ↺ (1 lần): [${formatSecondsToTimestamp(cue.startTime)} → ${formatSecondsToTimestamp(cue.endTime)}]`);
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleVolumeChange = (newVolume: number) => {
    setVolume(newVolume);
    if (videoRef.current) {
      videoRef.current.volume = newVolume;
      videoRef.current.muted = newVolume === 0;
    }
    setIsMuted(newVolume === 0);
  };

  const toggleMute = () => {
    if (videoRef.current) {
      const nextMuted = !isMuted;
      videoRef.current.muted = nextMuted;
      setIsMuted(nextMuted);
    }
  };

  const changePlaybackRate = (rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
    showToast(`Tốc độ phát: ${rate}x`);
  };

  // ─── Keyboard Accessibility (Space, J/L, K, R) ──────────────────────────────

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in inputs or textarea
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }

      switch (e.code) {
        case "Space":
          e.preventDefault();
          togglePlay();
          break;
        case "KeyK":
          e.preventDefault();
          if (videoRef.current) {
            videoRef.current.pause();
            setIsPlaying(false);
          }
          break;
        case "KeyJ":
          e.preventDefault();
          seekTo(currentTime - 5);
          break;
        case "KeyL":
          e.preventDefault();
          seekTo(currentTime + 5);
          break;
        case "KeyR":
          e.preventDefault();
          if (activeCueId) {
            const cue = cues.find((c) => c.id === activeCueId);
            if (cue) handleReplaySingle(cue);
          }
          break;
        case "ArrowUp":
          e.preventDefault();
          handleVolumeChange(Math.min(1, volume + 0.1));
          break;
        case "ArrowDown":
          e.preventDefault();
          handleVolumeChange(Math.max(0, volume - 0.1));
          break;
        default:
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentTime, duration, volume, isPlaying, activeCueId, cues]);

  // ─── AI Whisper Auto-Realignment ────────────────────────────────────────────

  const handleAiAutoAlign = () => {
    setIsAligningAi(true);
    setTimeout(() => {
      setCues((prev) =>
        prev.map((cue) => ({
          ...cue,
          startTime: Math.max(0, cue.startTime - 0.15),
          endTime: cue.endTime + 0.1,
          isDriftFlagged: false,
          asrConfidence: Math.min(99.8, cue.asrConfidence + 1.2),
        }))
      );
      if (video) {
        setVideo({
          ...video,
          syncLatencyMs: 6,
          asrConfidence: 99.4,
        });
      }
      setIsAligningAi(false);
      setHasUnsavedChanges(true);
      showToast("✨ Đã tự động căn chỉnh mốc phụ đề Whisper & Fast-DTW (Độ trễ còn 6ms)!");
    }, 900);
  };

  // ─── Cue CRUD & Editing ─────────────────────────────────────────────────────

  const startEditCue = (cue: SubtitleCue) => {
    setEditingCueId(cue.id);
    setEditedText(cue.japaneseText);
    setEditedMeaning(cue.vietnameseMeaning);
  };

  const saveEditCue = (cueId: string) => {
    setCues((prev) =>
      prev.map((c) =>
        c.id === cueId
          ? {
              ...c,
              japaneseText: editedText,
              vietnameseMeaning: editedMeaning,
              furiganaHtml: editedText, // Simplified for manual edit
            }
          : c
      )
    );
    setEditingCueId(null);
    setHasUnsavedChanges(true);
    showToast("Đã lưu cập nhật nội dung phụ đề!");
  };

  const handleDeleteCue = (cueId: string) => {
    setCues((prev) => prev.filter((c) => c.id !== cueId));
    setHasUnsavedChanges(true);
    showToast("Đã xóa phân đoạn phụ đề.");
  };

  const handleAddNewCue = () => {
    const newStart = currentTime;
    const newEnd = Math.min(duration, currentTime + 3.5);
    const newCue: SubtitleCue = {
      id: `c_${Date.now()}`,
      startTime: Number(newStart.toFixed(1)),
      endTime: Number(newEnd.toFixed(1)),
      japaneseText: "新しい文を追加しました。",
      furiganaHtml: "<ruby>新<rt>あたら</rt></ruby>しい<ruby>文<rt>ぶん</rt></ruby>を<ruby>追加<rt>ついか</rt></ruby>しました。",
      vietnameseMeaning: "Đã thêm câu phụ đề mới.",
      asrConfidence: 95.0,
      bunsetsuList: [
        {
          id: `b_${Date.now()}`,
          surface: "新しい文を",
          tokens: [
            { surface: "新しい", furigana: "あたらしい", upos: "ADJ", pos: "形容詞", meaningVi: "mới" },
            { surface: "文", furigana: "ぶん", upos: "NOUN", pos: "名詞", meaningVi: "câu" },
            { surface: "を", furigana: "を", upos: "ADP", pos: "助詞", meaningVi: "trợ từ" },
          ],
          head: "追加しました",
          relation: "obj",
          relationLabelVi: "Tân ngữ trực tiếp",
        },
      ],
    };

    setCues((prev) => [...prev, newCue].sort((a, b) => a.startTime - b.startTime));
    setHasUnsavedChanges(true);
    showToast("Đã chèn 1 phân đoạn phụ đề mới tại vị trí phát hiện tại!");
  };

  // ─── Export & Save Handlers ─────────────────────────────────────────────────

  const handleSaveWorkspace = () => {
    setHasUnsavedChanges(false);
    showToast("✓ Đã lưu toàn bộ dữ liệu phụ đề và mốc thời gian vào cơ sở dữ liệu!");
  };

  const handlePublishApprove = () => {
    if (video) {
      setVideo({ ...video, status: "approved" });
    }
    showToast("✓ Video đã được phê duyệt và sẵn sàng xuất bản cho học viên!");
  };

  const handleExportSrt = () => {
    let srtContent = "";
    cues.forEach((c, idx) => {
      const start = formatSecondsToTimestamp(c.startTime).replace(".", ",");
      const end = formatSecondsToTimestamp(c.endTime).replace(".", ",");
      srtContent += `${idx + 1}\n00:${start}0 --> 00:${end}0\n${c.japaneseText}\n${c.vietnameseMeaning}\n\n`;
    });

    const blob = new Blob([srtContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${video?.id || "video"}_subtitles.srt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Đã tải xuống tệp phụ đề định dạng .SRT!");
  };

  // ─── Active Cue for Overlay ─────────────────────────────────────────────────

  const activeCue = useMemo(
    () => cues.find((c) => c.id === activeCueId),
    [cues, activeCueId]
  );

  // ─── Render: Loading State ──────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="space-y-6 p-4 sm:p-6 bg-slate-50 dark:bg-[#0e161e] min-h-screen text-slate-800 dark:text-slate-100 animate-pulse">
        <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/4" />
        <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <div className="aspect-video bg-slate-200 dark:bg-[#151f28] rounded-2xl" />
            <div className="h-24 bg-slate-200 dark:bg-[#151f28] rounded-xl" />
          </div>
          <div className="lg:col-span-5 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 bg-slate-200 dark:bg-[#151f28] rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ─── Render: Error State ────────────────────────────────────────────────────

  if (loadError || !video) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mb-4">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-2">
          Không tìm thấy video học viên
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mb-6">
          Video ID 「{videoId}」 không tồn tại hoặc đã bị gỡ khỏi hệ thống kiểm định.
        </p>
        <Link
          href="/curator/videos"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B8267] text-white text-sm font-semibold hover:bg-[#4a6b54] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Quay lại danh sách video
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5 p-4 sm:p-6 bg-slate-50 dark:bg-[#0e161e] min-h-screen text-slate-800 dark:text-slate-100">
      {/* ── Toast Feedback (z-60) ── */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-60 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-2xl bg-[#5B8267] text-white text-xs font-semibold animate-in fade-in slide-in-from-bottom-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ── Breadcrumb Navigation ── */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap"
      >
        <Link
          href="/curator/videos"
          className="flex items-center gap-1 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>Curator</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <Link
          href="/curator/videos"
          className="hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors"
        >
          Video Học viên
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[200px] sm:max-w-none">
          {video.title}
        </span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989]">
          Subtitle Studio
        </span>
      </nav>

      {/* ── Master Studio Top Header ── */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Link
              href="/curator/videos"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#151f28] transition-colors"
              title="Quay lại danh sách"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              {video.title}
            </h1>
            <span className="px-2 py-0.5 rounded font-mono font-bold text-[11px] bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
              {video.proficiency}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                video.status === "approved"
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                  : video.status === "rejected"
                  ? "bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30"
                  : "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
              }`}
            >
              {video.status === "approved" ? "Đã duyệt" : video.status === "rejected" ? "Từ chối" : "Chờ duyệt"}
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
            <span>Người đăng: <strong className="text-slate-700 dark:text-slate-200">{video.uploaderName}</strong></span>
            <span>•</span>
            <span>ASR Whisper: <strong className="text-emerald-600 dark:text-emerald-400 font-mono">{video.asrConfidence}%</strong></span>
            <span>•</span>
            <span>Độ lệch âm: <strong className="text-slate-700 dark:text-slate-200 font-mono">{video.syncLatencyMs}ms</strong></span>
            {hasUnsavedChanges && (
              <>
                <span>•</span>
                <span className="text-amber-500 flex items-center gap-1 font-medium">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                  Có thay đổi chưa lưu
                </span>
              </>
            )}
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleAiAutoAlign}
            disabled={isAligningAi}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20 transition-colors disabled:opacity-50 min-h-[44px]"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isAligningAi ? "animate-spin" : ""}`} />
            <span>{isAligningAi ? "Đang đồng bộ AI..." : "Căn chỉnh AI"}</span>
          </button>

          <button
            type="button"
            onClick={handleExportSrt}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-h-[44px]"
            title="Tải phụ đề định dạng SRT"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất SRT</span>
          </button>

          <button
            type="button"
            onClick={handleSaveWorkspace}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#5B8267]/40 bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7ba989] hover:bg-[#5B8267]/20 transition-colors min-h-[44px]"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Lưu Studio</span>
          </button>

          <button
            type="button"
            onClick={handlePublishApprove}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] shadow-sm transition-colors min-h-[44px]"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Duyệt xuất bản</span>
          </button>
        </div>
      </div>

      {/* ── Main Two-Column Theater Workspace ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ══════════════════════════════════════════════════════════════════════
            LEFT COLUMN: Cinema Player + Interactive Waveform (7 Cols)
        ══════════════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-7 space-y-4">
          {/* Cinema Frame */}
          <div className="relative rounded-2xl overflow-hidden bg-neutral-900 border border-neutral-800 shadow-2xl group">
            {/* HTML5 Video Element (z-0) */}
            <video
              ref={videoRef}
              src={video.src}
              poster={video.thumbnailUrl}
              onTimeUpdate={handleTimeUpdate}
              onEnded={() => setIsPlaying(false)}
              className="w-full aspect-video object-cover cursor-pointer z-0"
              onClick={togglePlay}
            />

            {/* Subtitle Overlay on Video (z-10) with Furigana (DESIGN.md line-height >= 2.0) */}
            {showSubtitleOverlay && activeCue && (
              <div className="absolute bottom-16 inset-x-4 z-10 flex flex-col items-center justify-center pointer-events-none">
                <div className="px-5 py-2.5 rounded-2xl bg-black/75 backdrop-blur-md border border-white/10 text-center max-w-xl shadow-2xl transition-all">
                  <div
                    className="font-japanese text-lg sm:text-xl font-bold text-white furigana-line"
                    style={{ lineHeight: 2.2 }}
                    dangerouslySetInnerHTML={{ __html: activeCue.furiganaHtml }}
                  />
                  <div className="text-xs sm:text-sm text-amber-200/90 font-medium mt-1">
                    {activeCue.vietnameseMeaning}
                  </div>
                </div>
              </div>
            )}

            {/* Custom Cinema Controls Bar (z-20) */}
            <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/95 via-black/70 to-transparent p-3 pt-6 flex flex-col gap-2">
              {/* Scrub Progress Bar */}
              <div
                className="relative h-1.5 w-full bg-neutral-700/80 hover:h-2.5 rounded-full cursor-pointer transition-all group/slider"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const clickRatio = (e.clientX - rect.left) / rect.width;
                  seekTo(clickRatio * duration);
                }}
              >
                <div
                  className="absolute inset-y-0 left-0 bg-[#5B8267] rounded-full transition-all"
                  style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
                />
                <div
                  className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-white rounded-full shadow border-2 border-[#5B8267] opacity-0 group-hover/slider:opacity-100 transition-opacity"
                  style={{ left: `calc(${(currentTime / (duration || 1)) * 100}% - 7px)` }}
                />
              </div>

              {/* Controls Action Row */}
              <div className="flex items-center justify-between text-white text-xs">
                <div className="flex items-center gap-1 sm:gap-2">
                  {/* Play / Pause (min 44px) */}
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-white/15 text-white transition-colors"
                    title={isPlaying ? "Tạm dừng (Space)" : "Phát (Space)"}
                  >
                    {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current" />}
                  </button>

                  {/* Skip -5s */}
                  <button
                    type="button"
                    onClick={() => seekTo(currentTime - 5)}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-white/15 text-neutral-300 hover:text-white transition-colors"
                    title="Lùi 5s (J)"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>

                  {/* Skip +5s */}
                  <button
                    type="button"
                    onClick={() => seekTo(currentTime + 5)}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-white/15 text-neutral-300 hover:text-white transition-colors"
                    title="Tiến 5s (L)"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>

                  {/* Single Replay Button per DESIGN.md */}
                  <button
                    type="button"
                    onClick={() => {
                      if (activeCue) handleReplaySingle(activeCue);
                      else showToast("Chưa có phân đoạn phụ đề tại thời điểm này.");
                    }}
                    className={`min-h-[44px] px-3 flex items-center gap-1.5 rounded-xl text-xs font-semibold transition-colors ${
                      singleReplayCueId
                        ? "bg-[#5B8267] text-white"
                        : "bg-white/10 hover:bg-[#5B8267]/20 text-neutral-200 hover:text-[#7ba989]"
                    }`}
                    title="Phát lại câu hiện tại 1 lần rồi dừng (R)"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Phát lại ↺ (1 lần)</span>
                  </button>

                  {/* Time indicator */}
                  <span className="font-mono text-[11px] text-neutral-300 ml-1">
                    {formatSecondsToTimestamp(currentTime)} / {formatSecondsToTimestamp(duration)}
                  </span>
                </div>

                <div className="flex items-center gap-1 sm:gap-2">
                  {/* Volume Control */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={toggleMute}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-white/15 text-neutral-300 hover:text-white transition-colors"
                      title="Bật/Tắt âm"
                    >
                      {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={isMuted ? 0 : volume}
                      onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                      className="w-14 sm:w-18 accent-[#5B8267] h-1 rounded cursor-pointer"
                    />
                  </div>

                  {/* Playback Rate Selector */}
                  <div className="flex items-center rounded-lg bg-white/10 p-0.5 text-[11px]">
                    {[0.75, 1.0, 1.25].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => changePlaybackRate(rate)}
                        className={`px-1.5 py-1 rounded transition-colors ${
                          playbackRate === rate ? "bg-[#5B8267] text-white font-bold" : "text-neutral-300 hover:text-white"
                        }`}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>

                  {/* Toggle Subtitle Overlay */}
                  <button
                    type="button"
                    onClick={() => setShowSubtitleOverlay(!showSubtitleOverlay)}
                    className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors ${
                      showSubtitleOverlay ? "text-[#5B8267]" : "text-neutral-400 hover:text-white"
                    }`}
                    title="Bật/Tắt phụ đề trên video"
                  >
                    <Subtitles className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* ── Interactive Audio Waveform Canvas ── */}
          <div className="rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-[#5B8267]" />
                Waveform âm thanh &amp; Mốc phân đoạn (Nhấp để tua nhanh)
              </span>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#5B8267]/40 border border-[#5B8267]" />
                  Phân đoạn đang chọn
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#2E90D9]/20 border border-[#2E90D9]/40" />
                  Các cue khác
                </span>
              </div>
            </div>

            <canvas
              ref={canvasRef}
              width={900}
              height={90}
              onClick={handleWaveformClick}
              className="w-full h-24 rounded-xl cursor-crosshair border border-slate-200 dark:border-slate-800/80 bg-[#151f28]"
            />
          </div>

          {/* ── Minimalist Keyboard Shortcut Guide ── */}
          <div className="rounded-xl bg-slate-100 dark:bg-[#121920] border border-slate-200 dark:border-slate-800/60 p-3 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between flex-wrap gap-2">
            <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5 text-[#5B8267]" />
              Phím tắt Studio:
            </span>
            <div className="flex items-center gap-3 text-[11px] font-mono flex-wrap">
              <span><kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border">Space</kbd> Phát/Dừng</span>
              <span><kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border">J</kbd>/<kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border">L</kbd> Tua ±5s</span>
              <span><kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border">R</kbd> Lặp câu 1x</span>
              <span><kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border">↑</kbd>/<kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border">↓</kbd> Âm lượng</span>
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════════
            RIGHT COLUMN: Subtitle Cue Studio List & Bunsetsu Actions (5 Cols)
        ══════════════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Danh sách phân đoạn phụ đề
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-[#5B8267]/15 text-[#5B8267]">
                {cues.length} Cues
              </span>
            </div>

            <button
              type="button"
              onClick={handleAddNewCue}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] shadow-sm transition-colors min-h-[36px]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm câu mới</span>
            </button>
          </div>

          {/* Cue Cards Container */}
          <div className="space-y-3 max-h-[720px] overflow-y-auto pr-1">
            {cues.map((cue, index) => {
              const isActive = cue.id === activeCueId;
              const isEditing = cue.id === editingCueId;

              return (
                <div
                  key={cue.id}
                  className={`rounded-2xl p-4 transition-all border shadow-sm ${
                    isActive
                      ? "bg-white dark:bg-[#151f28] border-[#5B8267] ring-2 ring-[#5B8267]/20"
                      : "bg-white dark:bg-[#151f28] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                  }`}
                >
                  {/* Card Header: Timestamp & Badges */}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        #{index + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => seekTo(cue.startTime)}
                        className="text-xs font-mono font-semibold text-[#2E90D9] hover:underline flex items-center gap-1"
                        title="Nhấp để tua tới mốc thời gian này"
                      >
                        <Clock className="w-3 h-3" />
                        {formatSecondsToTimestamp(cue.startTime)} → {formatSecondsToTimestamp(cue.endTime)}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {cue.isDriftFlagged && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          Lệch mốc
                        </span>
                      )}
                      {isActive && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#5B8267] text-white animate-pulse">
                          ĐANG PHÁT
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Body: Japanese Text with Furigana (or Editing Mode) */}
                  {isEditing ? (
                    <div className="space-y-2 my-2">
                      <input
                        type="text"
                        value={editedText}
                        onChange={(e) => setEditedText(e.target.value)}
                        className="w-full px-3 py-1.5 text-sm font-japanese rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                        placeholder="Nội dung tiếng Nhật..."
                      />
                      <input
                        type="text"
                        value={editedMeaning}
                        onChange={(e) => setEditedMeaning(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
                        placeholder="Bản dịch tiếng Việt..."
                      />
                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditingCueId(null)}
                          className="px-2.5 py-1 rounded text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white"
                        >
                          Hủy
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEditCue(cue.id)}
                          className="px-3 py-1 rounded text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54]"
                        >
                          Lưu
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5 my-2">
                      <div
                        className="font-japanese text-base font-bold text-slate-900 dark:text-white furigana-line"
                        style={{ lineHeight: 2.2 }}
                        dangerouslySetInnerHTML={{ __html: cue.furiganaHtml }}
                      />
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {cue.vietnameseMeaning}
                      </p>

                      {/* Bunsetsu Chunks Quick Preview */}
                      <div className="flex items-center gap-1.5 flex-wrap pt-1">
                        {cue.bunsetsuList.map((b) => (
                          <span
                            key={b.id}
                            className="px-2 py-0.5 rounded text-[10px] font-japanese bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 flex items-center gap-1"
                          >
                            <strong>{b.surface}</strong>
                            <span className="text-[9px] text-[#5B8267] font-mono">({b.relation})</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Card Footer: Action Toolbar */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                    {/* Replay 1x (DESIGN.md Standard) */}
                    <button
                      type="button"
                      onClick={() => handleReplaySingle(cue)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:text-[#5B8267] hover:bg-[#5B8267]/10 transition-colors font-medium min-h-[36px]"
                      title="Nghe lại câu này 1 lần rồi dừng"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-[#5B8267]" />
                      <span>Phát lại ↺ (1 lần)</span>
                    </button>

                    <div className="flex items-center gap-1">
                      {/* Inspect Bunsetsu Modal Trigger */}
                      <button
                        type="button"
                        onClick={() => setInspectorCue(cue)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[#2E90D9] hover:bg-[#2E90D9]/10 transition-colors font-semibold min-h-[36px]"
                        title="Xem chi tiết phân tích ngữ pháp Bunsetsu & Token"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Xem phân tích</span>
                      </button>

                      {/* Edit Text */}
                      <button
                        type="button"
                        onClick={() => startEditCue(cue)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        title="Chỉnh sửa câu này"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete Cue */}
                      <button
                        type="button"
                        onClick={() => handleDeleteCue(cue.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors"
                        title="Xóa câu này"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          BUNSETSU & TOKEN LINGUISTIC INSPECTOR MODAL (z-50)
      ══════════════════════════════════════════════════════════════════════ */}
      {inspectorCue && (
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
                onClick={() => setInspectorCue(null)}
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
                    Mốc thời gian: {formatSecondsToTimestamp(inspectorCue.startTime)} → {formatSecondsToTimestamp(inspectorCue.endTime)}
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
                        <span>Head: <strong className="font-japanese text-slate-700 dark:text-slate-200">{bun.head}</strong></span>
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
                onClick={() => setInspectorCue(null)}
                className="px-5 py-2.5 rounded-xl bg-[#5B8267] text-white text-xs font-semibold hover:bg-[#4a6b54] shadow-sm transition-colors min-h-[44px]"
              >
                Đã hiểu &amp; Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
