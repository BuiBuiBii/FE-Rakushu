"use client";

import React, { useEffect, useLayoutEffect, useRef, useState, useMemo, useCallback, Suspense } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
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
  ArrowRight,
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
  FileAudio,
  FileVideo,
  Sliders,
  Cpu,
  BarChart3,
  Database,
  Tag,
  Calendar,
  User,
  Copy,
  ExternalLink,
  ShieldCheck,
  Hash,
  Terminal,
  Code2,
  CheckCircle,
  RefreshCw,
  Music,
  Workflow,
  Radio,
  FileCode,
  HardDrive,
  Gauge,
  BookOpen,
  Info,
  ChevronDown,
  ChevronUp,
  Eye,
  FileText,
  Share2,
  Users,
  UserPlus,
  Bookmark,
  Pin,
  BookmarkPlus,
  BookmarkCheck,
  Mail,
  GraduationCap,
} from "lucide-react";

import { CharacterSpeaker, ImitationReadinessStatus, OovCandidate } from "@/types/curator";
import { updateStoredOovCandidate } from "@/services/curator-mock-data";
import { SegmentKuromojiEditorModal } from "@/components/curator/segment-kuromoji-editor-modal";
import { ItemTimestampEnforcerModal } from "@/components/curator/item-timestamp-enforcer-modal";
import { CreateSegmentKuromojiModal } from "@/components/curator/create-segment-kuromoji-modal";
import {
  TranscriptLineDetail,
  TranscriptItem,
  TranscriptBunsetsu,
  TranscriptToken,
  TranscriptLearningUnit,
  TranscriptSpeaker,
} from "@/types/curator-transcript";
import { normalizeSegmentItem } from "@/services/curator-transcript-service";
import { secondsToTimeSpan } from "@/services/kuromoji-service";
import mockTranscriptsData from "@/data/mock-transcripts.json";
export type { CharacterSpeaker, ImitationReadinessStatus };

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
  speakerId?: string; // Khóa ngoại nhân vật người nói (CharacterSpeaker.id)
  isLearningUnit?: boolean; // Đạt chuẩn & Đã duyệt làm Đơn vị Học tập Flashcard
  isOovPinned?: boolean; // Đã được ghim từ OOV vào hàng đợi
  pinnedOovToken?: string; // Mặt chữ từ vựng OOV đã ghim
  transcriptItems?: TranscriptItem[];
  originalSegment?: TranscriptLineDetail;
}

export interface MediaAssetMetadata {
  resolution: string;
  aspectRatio: string;
  fps: number;
  videoCodec: string;
  videoBitrate: string;
  fileSizeBytes: number;
  fileSizeFormatted: string;
  container: string;
  audioExtractionUrl: string;
  audioCodec: string;
  audioSampleRate: string;
  audioChannels: string;
  audioBitrate: string;
  audioFileSize: string;
  waveformPeaksCount: number;
  dynamicRange: string;
  silenceThreshold: string;
  storageBucket: string;
  cdnEdgeNode: string;
  etagChecksum: string;
}

export interface ProcessingPolicyInfo {
  policyCode: string;
  policyName: string;
  categoryCode: string;
  categoryNameJa: string;
  categoryNameVi: string;
  asrEngine: string;
  asrTemperature: number;
  asrBeamSize: number;
  initialPrompt: string;
  vadFilter: string;
  fastDtwLatency: string;
  nlpEngine: string;
  tokenizer: string;
  dictionary: string;
  furiganaEngine: string;
  bunsetsuChunker: string;
  slangSensitivity: "Cao" | "Trung bình" | "Thấp";
  dialectHandling: string;
  profanityFilter: string;
}

export interface ProcessingTimelineStep {
  id: string;
  title: string;
  time: string;
  status: "completed" | "in_progress" | "pending";
  detail: string;
}

export interface LinguisticMetrics {
  totalTokens: number;
  totalBunsetsu: number;
  speechRateCpm: number;
  vocabularyJlptRatio: {
    n5: number;
    n4: number;
    n3: number;
  };
  driftIssuesCount: number;
}

export interface StudioVideo {
  id: string;
  title: string;
  description?: string;
  japaneseSnippet: string;
  category: "Anime" | "News" | "Vlog" | "Drama" | "Lecture" | "Business";
  proficiency: "N5" | "N4" | "N3" | "N2" | "N1";
  status: "pending" | "approved" | "rejected";
  thumbnailUrl: string;
  durationSeconds: number;
  durationFormatted: string;
  src: string;
  asrConfidence: number;
  syncLatencyMs: number;
  uploaderName: string;
  uploaderAvatar?: string;
  uploaderRole?: string;
  uploaderEmail?: string;
  videoType?: "Curated" | "Learner";
  seriesName?: string;
  submittedAt: string;
  viewsCount?: number;
  sourceOrigin?: string;
  cues: SubtitleCue[];
  mediaMetadata?: MediaAssetMetadata;
  policyInfo?: ProcessingPolicyInfo;
  linguisticMetrics?: LinguisticMetrics;
  timelineSteps?: ProcessingTimelineStep[];
  imitationStatus?: ImitationReadinessStatus;
  characterSpeakers?: CharacterSpeaker[];
  learningUnitsCount?: number;
}

// ─── Default Fallback Schemas ────────────────────────────────────────────────

const DEFAULT_MEDIA_METADATA: MediaAssetMetadata = {
  resolution: "1920 × 1080 (1080p FHD)",
  aspectRatio: "16:9 Landscape",
  fps: 29.97,
  videoCodec: "H.264 / AVC (High@L4.2)",
  videoBitrate: "4,500 kbps (VBR)",
  fileSizeBytes: 78400000,
  fileSizeFormatted: "74.8 MB",
  container: "MP4 (video/mp4)",
  audioExtractionUrl: "https://assets.rakushu.io/media/audio/16k-mono/sample-track.wav",
  audioCodec: "Linear PCM 16-bit (WAV)",
  audioSampleRate: "16,000 Hz",
  audioChannels: "1 Channel (Mono downmixed for Whisper)",
  audioBitrate: "256 kbps",
  audioFileSize: "14.2 MB",
  waveformPeaksCount: 1250,
  dynamicRange: "-48.2 dBFS ~ -1.1 dBFS",
  silenceThreshold: "-42 dBFS (Silero VAD)",
  storageBucket: "rakushu-media-prod-sin1",
  cdnEdgeNode: "Cloudflare Edge (Singapore POP - HKG-SIN)",
  etagChecksum: "9f83ab7192c4501a2d8e48b9487c603e",
};

const DEFAULT_POLICY_INFO: ProcessingPolicyInfo = {
  policyCode: "POL-ASR-NLP-ANIME-01",
  policyName: "Chính sách Bóc tách Hội thoại Thường ngày & Anime v3.2",
  categoryCode: "ANIME_SLICE_OF_LIFE",
  categoryNameJa: "アニメ・日常会話",
  categoryNameVi: "Anime & Hội thoại đời sống",
  asrEngine: "OpenAI Whisper Large-v3 (CTranslate2 INT8)",
  asrTemperature: 0.0,
  asrBeamSize: 5,
  initialPrompt: "「こんにちは。日本語の会話と若者言葉・スラングを正確に聞き取ってください。」",
  vadFilter: "Silero VAD v4.0 (Threshold: 0.5)",
  fastDtwLatency: "< 8ms",
  nlpEngine: "GiNZA v5.1 (Universal Dependencies v2.10)",
  tokenizer: "SudachiPy 0.6.7 (Split Mode C)",
  dictionary: "SudachiDict-core + Neologd Modern Slang",
  furiganaEngine: "Unidic 3.1.0 (Phân giải đa âm Kana & Furigana)",
  bunsetsuChunker: "Mecab-CaboCha Dependency Formatter",
  slangSensitivity: "Cao",
  dialectHandling: "Chuẩn Kantō & Phương ngữ Kansai-ben",
  profanityFilter: "Tắt (Bảo toàn nguyên bản ngữ cảnh)",
};

const DEFAULT_TIMELINE_STEPS: ProcessingTimelineStep[] = [
  {
    id: "step-1",
    title: "Tải lên & Khởi tạo Media",
    time: "10:12:05",
    status: "completed",
    detail: "File video gốc MP4 tải lên hoàn tất, lưu trữ tại Cloudflare R2 bucket.",
  },
  {
    id: "step-2",
    title: "Bóc tách Audio 16kHz Mono WAV",
    time: "10:12:18",
    status: "completed",
    detail: "FFmpeg worker downmix sang kênh Mono 16,000Hz PCM tối ưu cho Whisper ASR.",
  },
  {
    id: "step-3",
    title: "Whisper Large-v3 Speech-to-Text",
    time: "10:12:44",
    status: "completed",
    detail: "Nhận diện 4 câu thoại tiếng Nhật với độ tin cậy trung bình 98.6%.",
  },
  {
    id: "step-4",
    title: "GiNZA NLP & Phân tích Bunsetsu",
    time: "10:13:05",
    status: "completed",
    detail: "Tách từ Sudachi C, sinh mã Furigana HTML và gán nhãn cây phụ thuộc Bunsetsu.",
  },
  {
    id: "step-5",
    title: "Sẵn sàng cho Curator kiểm định",
    time: "10:13:15",
    status: "completed",
    detail: "Đã phân bổ về hàng đợi của Linguistic Curator để đánh giá và xuất bản.",
  },
];

const DEFAULT_LINGUISTIC_METRICS: LinguisticMetrics = {
  totalTokens: 26,
  totalBunsetsu: 11,
  speechRateCpm: 138,
  vocabularyJlptRatio: {
    n5: 68,
    n4: 22,
    n3: 10,
  },
  driftIssuesCount: 1,
};

const PALETTE_COLORS = [
  { hex: "#E8A33D", label: "Akane Cam" },
  { hex: "#2E90D9", label: "Aoi Lam" },
  { hex: "#5B8267", label: "Matcha Lục" },
  { hex: "#9333EA", label: "Murasaki Tím" },
  { hex: "#DC2626", label: "Kurenai Đỏ" },
  { hex: "#0D9488", label: "Asagi Ngọc" },
];

// ─── Convert mock-transcripts.json to Studio Cues & Characters ───────────────

function timeSpanToSeconds(timeSpan: string | null | undefined): number {
  if (!timeSpan) return 0;
  const parts = timeSpan.trim().split(":");
  if (parts.length < 3) return 0;
  const hours = parseFloat(parts[0]) || 0;
  const minutes = parseFloat(parts[1]) || 0;
  const seconds = parseFloat(parts[2]) || 0;
  return hours * 3600 + minutes * 60 + seconds;
}

function katakanaToHiragana(str: string): string {
  return (str || "").replace(/[\u30a1-\u30f6]/g, (c) =>
    String.fromCharCode(c.charCodeAt(0) - 0x60)
  );
}

function generateFuriganaHtml(bunsetsus: any[]): string {
  if (!bunsetsus || bunsetsus.length === 0) return "";
  const sortedB = [...bunsetsus].sort(
    (a, b) => (a.startIndex ?? a.sequence ?? 0) - (b.startIndex ?? b.sequence ?? 0)
  );
  return sortedB
    .map((b) => {
      const sortedT = [...(b.tokens || [])].sort(
        (a, b) => (a.startIndex ?? a.sequence ?? 0) - (b.startIndex ?? b.sequence ?? 0)
      );
      return sortedT
        .map((t) => {
          const hasKanji = /[\u4e00-\u9faf]/.test(t.surface);
          if (hasKanji && t.reading && t.reading !== t.surface) {
            const hira = katakanaToHiragana(t.reading);
            return `<ruby>${t.surface}<rt>${hira}</rt></ruby>`;
          }
          return t.surface;
        })
        .join("");
    })
    .join("");
}

const SPEAKER_INFO_MAP: Record<string, { name: string; jaName: string; color: string }> = {
  spk_0: { name: "Ann (アン)", jaName: "アン (PM)", color: "#E8A33D" },
  spk_1: { name: "Komaki (小牧)", jaName: "小牧 (責任者)", color: "#2E90D9" },
  spk_2: { name: "Phan (ファン)", jaName: "ファン (部門長)", color: "#5B8267" },
  spk_3: { name: "Kuroda (黒田)", jaName: "黒田 (前任者)", color: "#9333EA" },
};

function buildStudioCharactersFromTranscript(rawItems: any[]): CharacterSpeaker[] {
  const map = new Map<string, CharacterSpeaker>();
  (rawItems || []).forEach((seg) => {
    const label = seg.transcriptSpeaker?.speakerLabel || "spk_0";
    if (!map.has(label)) {
      const def = SPEAKER_INFO_MAP[label] || {
        name: `Người nói (${label})`,
        jaName: label,
        color: "#5B8267",
      };
      map.set(label, {
        id: label,
        name: seg.transcriptSpeaker?.name || def.name,
        japaneseName: seg.transcriptSpeaker?.japaneseName || def.jaName,
        badgeColor: seg.transcriptSpeaker?.themeColor || def.color,
        gender: "male",
      });
    }
  });
  return Array.from(map.values());
}

function isPunctuationToken(it: TranscriptItem | any): boolean {
  const surface = it.surface || it.text || "";
  return (
    it.type?.toLowerCase() === "punctuation" ||
    surface === "。" ||
    surface === "、" ||
    surface === "？" ||
    surface === "！" ||
    surface === "." ||
    surface === ","
  );
}

function cueToTranscriptLineDetail(
  cue: SubtitleCue,
  sequence: number,
  characters: CharacterSpeaker[]
): TranscriptLineDetail {
  if (cue.originalSegment) {
    return {
      ...cue.originalSegment,
      sequence,
      startTime: secondsToTimeSpan(cue.startTime),
      endTime: secondsToTimeSpan(cue.endTime),
      text: cue.japaneseText,
      subtitle: {
        id: `sub-${cue.id}`,
        sequence,
        languageCode: "VN",
        text: cue.vietnameseMeaning,
      },
      transcriptItems: cue.transcriptItems || cue.originalSegment.transcriptItems || [],
    };
  }

  const char = characters.find((c) => c.id === cue.speakerId);
  return {
    id: cue.id,
    sequence,
    startTime: secondsToTimeSpan(cue.startTime),
    endTime: secondsToTimeSpan(cue.endTime),
    text: cue.japaneseText,
    subtitle: {
      id: `sub-${cue.id}`,
      sequence,
      languageCode: "VN",
      text: cue.vietnameseMeaning,
    },
    transcriptSpeaker: char
      ? {
          speakerLabel: char.id,
          id: char.id,
          name: char.name,
          japaneseName: char.japaneseName || null,
          themeColor: char.badgeColor,
          avatarKey: null,
          description: null,
        }
      : {
          speakerLabel: cue.speakerId || "spk_0",
          id: null,
          name: "Chưa gán vai",
          japaneseName: null,
          themeColor: "#94a3b8",
          avatarKey: null,
          description: null,
        },
    bunsetsus: (cue.bunsetsuList || []).map((b, bIdx) => ({
      id: b.id,
      sequence: bIdx + 1,
      text: b.surface,
      startIndex: 0,
      endIndex: b.surface.length,
      tokens: (b.tokens || []).map((t, tIdx) => ({
        id: `tok-${b.id}-${tIdx}`,
        sequence: tIdx,
        startIndex: 0,
        endIndex: t.surface.length,
        surface: t.surface,
        lemma: t.romaji || t.surface,
        reading: t.furigana || t.surface,
        confidence: 0.95,
        japanesePartOfSpeech: {
          id: `pos-${t.pos}`,
          code: t.upos || "NOUN",
          name: t.pos,
          japaneseName: t.pos,
          description: t.meaningVi || "",
        },
        dependencyRelationship: {
          id: `dep-${b.relation}`,
          code: b.relation,
          name: b.relationLabelVi,
          japaneseName: b.relation,
          description: "",
        },
      })),
    })),
    transcriptItems: cue.transcriptItems || [],
    learningUnits: [],
  };
}

function buildStudioCuesFromTranscript(rawItems: any[]): SubtitleCue[] {
  return (rawItems || []).map((rawSeg: any, idx: number) => {
    const seg = normalizeSegmentItem(rawSeg);
    const startTime = timeSpanToSeconds(seg.startTime);
    const endTime = timeSpanToSeconds(seg.endTime);
    const furiganaHtml = generateFuriganaHtml(seg.bunsetsus) || seg.text;
    const speakerId = seg.transcriptSpeaker?.speakerLabel || "spk_0";
    const isLearningUnit = Array.isArray(seg.learningUnits) && seg.learningUnits.length > 0;

    const sortedB = [...(seg.bunsetsus || [])].sort(
      (a, b) => (a.startIndex ?? a.sequence ?? 0) - (b.startIndex ?? b.sequence ?? 0)
    );

    const bunsetsuList: Bunsetsu[] = sortedB.map((b: any, bIdx: number) => {
      const sortedT = [...(b.tokens || [])].sort(
        (a, b) => (a.startIndex ?? a.sequence ?? 0) - (b.startIndex ?? b.sequence ?? 0)
      );

      const tokens: Token[] = sortedT.map((t: any) => ({
        surface: t.surface,
        furigana: t.reading ? katakanaToHiragana(t.reading) : t.surface,
        romaji: t.lemma || "",
        upos: t.japanesePartOfSpeech?.code || "NOUN",
        pos: t.japanesePartOfSpeech?.name || t.japanesePartOfSpeech?.code || "Từ tố",
        meaningVi: t.japanesePartOfSpeech?.description || "",
      }));

      const firstToken = sortedT[0];
      const relation = firstToken?.dependencyRelationship?.code || (bIdx === sortedB.length - 1 ? "root" : "nmod");
      const relationLabelVi = firstToken?.dependencyRelationship?.name || "Quan hệ cú pháp";

      return {
        id: b.id || `b-${seg.id}-${bIdx}`,
        surface: b.text,
        tokens,
        head: tokens[0]?.surface || b.text,
        relation,
        relationLabelVi,
      };
    });

    return {
      id: seg.id || `c-${idx + 1}`,
      startTime,
      endTime,
      japaneseText: seg.text,
      furiganaHtml,
      vietnameseMeaning: seg.subtitle?.text || "",
      bunsetsuList,
      asrConfidence: 98.6,
      speakerId,
      isLearningUnit,
      transcriptItems: seg.transcriptItems,
      originalSegment: seg,
    };
  });
}

const rawTranscriptItems = (mockTranscriptsData as any)?.items || [];
const MOCK_TRANSCRIPT_STUDIO_CUES: SubtitleCue[] = buildStudioCuesFromTranscript(rawTranscriptItems);
const MOCK_TRANSCRIPT_STUDIO_CHARACTERS: CharacterSpeaker[] = buildStudioCharactersFromTranscript(rawTranscriptItems);

// ─── Mock Database ────────────────────────────────────────────────────────────

const MOCK_STUDIO_VIDEOS: Record<string, StudioVideo> = {
  v1: {
    id: "v1",
    title: "Anime Episode 1 – Lời chào mở đầu câu chuyện",
    description: "Bóc tách 20 câu hội thoại chào hỏi, giới thiệu dự án e-learning IT và quy chuẩn kính ngữ Keigo khi tiếp xúc đối tác Nhật Bản.",
    japaneseSnippet: "第1課。初回訪問の挨拶。どうぞよろしくお願いいたします。",
    category: "Anime",
    proficiency: "N5",
    status: "pending",
    thumbnailUrl: "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80",
    durationSeconds: 97,
    durationFormatted: "01:37",
    src: "/sample-video.mp4",
    asrConfidence: 98.6,
    syncLatencyMs: 14,
    uploaderName: "Nguyễn Văn Tuấn",
    uploaderAvatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80",
    uploaderRole: "Học viên Premium (N5-N4 Track)",
    uploaderEmail: "tuan.nguyen@rakushu.edu.vn",
    sourceOrigin: "Tải lên tệp cục bộ (Local MP4 Upload)",
    videoType: "Learner",
    seriesName: "Anime Shounen Phiêu lưu – Mùa 1",
    viewsCount: 1420,
    submittedAt: "10 phút trước",
    imitationStatus: "ready",
    characterSpeakers: MOCK_TRANSCRIPT_STUDIO_CHARACTERS,
    cues: MOCK_TRANSCRIPT_STUDIO_CUES,
  },
  v2: {
    id: "v2",
    title: "NHK News – Tình hình kinh tế Nhật Bản quý 3",
    description: "Bản tin truyền hình NHK News phân tích chỉ số kinh tế Tokyo với thuật ngữ tài chính thương mại JLPT N2, giọng đọc phát thanh viên chuẩn vùng Kantō.",
    japaneseSnippet: "東京株式市場の平均株価は、前日比で上昇して取引を終えました。",
    category: "News",
    proficiency: "N2",
    status: "approved",
    thumbnailUrl: "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=800&auto=format&fit=crop&q=80",
    durationSeconds: 320,
    durationFormatted: "05:20",
    src: "/sample-video.mp4",
    asrConfidence: 99.2,
    syncLatencyMs: 8,
    uploaderName: "Trần Bảo Long",
    uploaderAvatar: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=120&auto=format&fit=crop&q=80",
    uploaderRole: "Giảng viên / Curator Cộng tác",
    uploaderEmail: "long.tran@rakushu.edu.vn",
    sourceOrigin: "Trích xuất NHK News On-Demand",
    videoType: "Curated",
    seriesName: "Bản tin Thời sự NHK Nhật Bản",
    viewsCount: 3890,
    submittedAt: "1 giờ trước",
    cues: [
      {
        id: "c201",
        isLearningUnit: true,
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
    description: "Video Vlog trải nghiệm dạo phố đêm và khám phá thiên đường ẩm thực mì ramen tại quận Shinjuku, Tokyo với nhiều từ lóng giới trẻ và hội thoại tự nhiên đời sống.",
    thumbnailUrl: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop&q=80",
    durationSeconds: 525,
    durationFormatted: "08:45",
    src: "/sample-video.mp4",
    asrConfidence: 94.5,
    syncLatencyMs: 32,
    uploaderName: "Lê Minh Thư",
    uploaderAvatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=120&auto=format&fit=crop&q=80",
    uploaderRole: "Creator Học liệu Tiếng Nhật",
    uploaderEmail: "thu.le@rakushu.edu.vn",
    sourceOrigin: "YouTube Creator Sync (Link CC-BY)",
    viewsCount: 2750,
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

// ─── Seamless Continuous Counter-Clockwise Perimeter Runner ────────────────

function CueCardPerimeterRunner({
  isActive,
  cueProgress,
  speakerColor,
}: {
  isActive: boolean;
  cueProgress: number;
  speakerColor: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const [size, setSize] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const [measuredLength, setMeasuredLength] = useState(0);

  // Continuously track parent card dimensions whether active or inactive
  useLayoutEffect(() => {
    const el = containerRef.current?.parentElement;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize((prev) => {
          if (prev.width === rect.width && prev.height === rect.height) return prev;
          return { width: rect.width, height: rect.height };
        });
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isActive]);

  const { width: w, height: h } = size;
  const pad = 2;
  const r = 14;
  const x1 = pad;
  const y1 = pad;
  const x2 = w - pad;
  const y2 = h - pad;

  // Single continuous, counter-clockwise closed path around the rounded card
  // Start Top-Right -> Top-Left -> Bottom-Left -> Bottom-Right -> Top-Right
  const pathD =
    w > 0 && h > 0
      ? `M ${x2 - r} ${y1} H ${x1 + r} A ${r} ${r} 0 0 0 ${x1} ${y1 + r} V ${y2 - r} A ${r} ${r} 0 0 0 ${x1 + r} ${y2} H ${x2 - r} A ${r} ${r} 0 0 0 ${x2} ${y2 - r} V ${y1 + r} A ${r} ${r} 0 0 0 ${x2 - r} ${y1} Z`
      : "";

  useLayoutEffect(() => {
    if (isActive && pathRef.current && pathD) {
      try {
        const len = pathRef.current.getTotalLength();
        if (len > 0) setMeasuredLength(len);
      } catch { }
    }
  }, [isActive, pathD]);

  // Keep containerRef mounted so parentElement is always tracked even before becoming active
  // NOTE: Called AFTER all hooks to strictly adhere to React Rules of Hooks
  if (!isActive) {
    return <div ref={containerRef} className="absolute inset-0 pointer-events-none" />;
  }

  const fallbackLength = Math.max(1, 2 * (x2 - x1 - 2 * r) + 2 * (y2 - y1 - 2 * r) + 2 * Math.PI * r);
  const totalLength = measuredLength > 0 ? measuredLength : fallbackLength;

  const clampedProgress = Math.min(1, Math.max(0, cueProgress));
  const dashOffset = (1 - clampedProgress) * totalLength;

  let beadPos: { x: number; y: number } | null = null;
  if (pathRef.current && clampedProgress > 0 && clampedProgress < 1) {
    try {
      const pt = pathRef.current.getPointAtLength(clampedProgress * totalLength);
      beadPos = { x: pt.x, y: pt.y };
    } catch { }
  } else if (w > 0) {
    beadPos = { x: x2 - r, y: y1 };
  }

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 pointer-events-none z-20 overflow-visible rounded-2xl"
    >
      {w > 0 && h > 0 && pathD && (
        <>
          <svg className="w-full h-full overflow-visible" width={w} height={h}>
            {/* 1. Subtle background track guide */}
            <path
              d={pathD}
              fill="none"
              stroke={speakerColor}
              strokeWidth="2"
              strokeOpacity="0.22"
            />

            {/* 2. Seamless continuous counter-clockwise progress runner */}
            <path
              ref={pathRef}
              d={pathD}
              fill="none"
              stroke={speakerColor}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={totalLength}
              strokeDashoffset={dashOffset}
              style={{
                filter: `drop-shadow(0 0 8px ${speakerColor}) drop-shadow(0 0 3px ${speakerColor})`,
              }}
            />
          </svg>

          {/* 3. Glowing Laser Bead gliding at the tip */}
          {beadPos && (
            <div
              className="absolute w-4 h-4 rounded-full z-30 pointer-events-none -translate-x-1/2 -translate-y-1/2"
              style={{
                left: beadPos.x,
                top: beadPos.y,
                backgroundColor: "#ffffff",
                border: `2.5px solid ${speakerColor}`,
                boxShadow: `0 0 16px 5px ${speakerColor}, 0 0 6px ${speakerColor}`,
              }}
            />
          )}
        </>
      )}
    </div>
  );
}

// ─── Main Subtitle Studio Component ──────────────────────────────────────────

function CuratorStudioWorkspaceContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const videoId = (params?.id as string) || "v1";
  const timestampParam = searchParams ? searchParams.get("t") : null;
  const tabParam = searchParams ? searchParams.get("tab") : null;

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

  // Pin OOV Modal State (Flow 4: OOV & Slang Capture from Video)
  const [pinOovCue, setPinOovCue] = useState<SubtitleCue | null>(null);
  const [selectedPinToken, setSelectedPinToken] = useState<string>("");
  const [selectedPinReading, setSelectedPinReading] = useState<string>("");
  const [selectedPinMeaning, setSelectedPinMeaning] = useState<string>("");
  const [selectedPinCategory, setSelectedPinCategory] = useState<string>("anime");
  const [selectedPinPos, setSelectedPinPos] = useState<string>("noun");
  const [pinTagType, setPinTagType] = useState<"Slang" | "Neologism" | "Dialect" | "Jargon">("Slang");
  const [pinNuanceNote, setPinNuanceNote] = useState<string>("");

  // Studio feedback toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isAligningAi, setIsAligningAi] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Tab state & Studio Workspace Ref for Auto-scroll
  const [activeTab, setActiveTab] = useState<"studio" | "transcript">("studio");
  const studioWorkspaceRef = useRef<HTMLDivElement>(null);
  const leftColumnRef = useRef<HTMLDivElement>(null);
  const cuesContainerRef = useRef<HTMLDivElement>(null);
  const lastScrolledCueIdRef = useRef<string | null>(null);
  const [leftColumnHeight, setLeftColumnHeight] = useState<number | null>(null);

  // Kuromoji & Transcript Modals State (Unified Studio)
  const [editingKuromojiCue, setEditingKuromojiCue] = useState<TranscriptLineDetail | null>(null);
  const [timestampEnforceCue, setTimestampEnforceCue] = useState<TranscriptLineDetail | null>(null);
  const [isCreateSegmentOpen, setIsCreateSegmentOpen] = useState(false);
  const [createInsertAfterId, setCreateInsertAfterId] = useState<string | undefined>(undefined);
  const [createInsertAfterSequence, setCreateInsertAfterSequence] = useState<number | undefined>(undefined);

  // Quality filters (Unified Studio)
  const [filterLowConfidenceOnly, setFilterLowConfidenceOnly] = useState(false);
  const [filterMissingTimestampOnly, setFilterMissingTimestampOnly] = useState(false);

  // Sync right column height strictly with left column (video + waveform + shortcuts)
  useEffect(() => {
    if (activeTab !== "studio") return;
    const updateHeight = () => {
      if (leftColumnRef.current && window.innerWidth >= 1024) {
        setLeftColumnHeight(leftColumnRef.current.offsetHeight);
      } else {
        setLeftColumnHeight(null);
      }
    };

    updateHeight();
    const el = leftColumnRef.current;
    if (!el) return;

    const ro = new ResizeObserver(updateHeight);
    ro.observe(el);
    window.addEventListener("resize", updateHeight);

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updateHeight);
    };
  }, [activeTab]);

  const handleSelectStudioTab = useCallback(() => {
    setActiveTab("studio");
    setTimeout(() => {
      studioWorkspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
  }, []);

  // Character Roster State (Flow 4: Imitation / Collaborative Shadowing)
  const [characters, setCharacters] = useState<CharacterSpeaker[]>([]);
  const [isCharModalOpen, setIsCharModalOpen] = useState(false);

  // Edit Side in Big Popup
  const [editingCharId, setEditingCharId] = useState<string | null>(null);
  const [editCharName, setEditCharName] = useState("");
  const [editCharJaName, setEditCharJaName] = useState("");
  const [editCharColor, setEditCharColor] = useState("#E8A33D");

  // Add Side in Big Popup
  const [addCharName, setAddCharName] = useState("");
  const [addCharJaName, setAddCharJaName] = useState("");
  const [addCharColor, setAddCharColor] = useState("#5B8267");

  const charactersWithCounts = useMemo(() => {
    return characters.map((char) => ({
      ...char,
      linesCount: cues.filter((c) => c.speakerId === char.id).length,
    }));
  }, [characters, cues]);

  const availableTranscriptSpeakers: TranscriptSpeaker[] = useMemo(() => {
    return characters.map((c) => ({
      speakerLabel: c.id,
      id: c.id,
      name: c.name,
      japaneseName: c.japaneseName || null,
      themeColor: c.badgeColor,
      avatarKey: null,
      description: null,
    }));
  }, [characters]);

  const handleOpenCharManagementModal = (charToSelect?: CharacterSpeaker) => {
    if (charToSelect) {
      setEditingCharId(charToSelect.id);
      setEditCharName(charToSelect.name);
      setEditCharJaName(charToSelect.japaneseName || "");
      setEditCharColor(charToSelect.badgeColor);
    } else if (characters.length > 0) {
      const first = characters[0];
      setEditingCharId(first.id);
      setEditCharName(first.name);
      setEditCharJaName(first.japaneseName || "");
      setEditCharColor(first.badgeColor);
    } else {
      setEditingCharId(null);
      setEditCharName("");
      setEditCharJaName("");
      setEditCharColor("#E8A33D");
    }
    setAddCharName("");
    setAddCharJaName("");
    setAddCharColor("#5B8267");
    setIsCharModalOpen(true);
  };

  const handleOpenAddCharacter = () => handleOpenCharManagementModal();
  const handleOpenEditCharacter = (char: CharacterSpeaker) => handleOpenCharManagementModal(char);

  const handleSelectCharToEdit = (char: CharacterSpeaker) => {
    setEditingCharId(char.id);
    setEditCharName(char.name);
    setEditCharJaName(char.japaneseName || "");
    setEditCharColor(char.badgeColor);
  };

  const handleSaveEditCharacter = () => {
    if (!editingCharId || !editCharName.trim()) return;
    setCharacters((prev) =>
      prev.map((c) =>
        c.id === editingCharId
          ? {
            ...c,
            name: editCharName.trim(),
            japaneseName: editCharJaName.trim() || undefined,
            badgeColor: editCharColor,
          }
          : c
      )
    );
    setHasUnsavedChanges(true);
    showToast("✓ Đã cập nhật thông tin nhân vật!");
  };

  const handleAddNewCharacter = () => {
    if (!addCharName.trim()) return;
    const newChar: CharacterSpeaker = {
      id: `char-${Date.now()}`,
      name: addCharName.trim(),
      japaneseName: addCharJaName.trim() || undefined,
      badgeColor: addCharColor,
      gender: "male",
    };
    setCharacters((prev) => [...prev, newChar]);
    setHasUnsavedChanges(true);
    showToast(`✓ Đã thêm nhân vật mới "${newChar.name}"!`);
    // Select newly created character on the edit side
    setEditingCharId(newChar.id);
    setEditCharName(newChar.name);
    setEditCharJaName(newChar.japaneseName || "");
    setEditCharColor(newChar.badgeColor);
    // Clear add form
    setAddCharName("");
    setAddCharJaName("");
    setAddCharColor("#5B8267");
  };

  const handleDeleteCharacter = (charId: string) => {
    setCharacters((prev) => prev.filter((c) => c.id !== charId));
    setCues((prev) =>
      prev.map((c) => (c.speakerId === charId ? { ...c, speakerId: undefined } : c))
    );
    if (selectedSpeakerFilter === charId) {
      setSelectedSpeakerFilter("all");
    }
    const remaining = characters.filter((c) => c.id !== charId);
    if (remaining.length > 0) {
      setEditingCharId(remaining[0].id);
      setEditCharName(remaining[0].name);
      setEditCharJaName(remaining[0].japaneseName || "");
      setEditCharColor(remaining[0].badgeColor);
    } else {
      setEditingCharId(null);
      setEditCharName("");
      setEditCharJaName("");
    }
    setHasUnsavedChanges(true);
    showToast("Đã xóa nhân vật. Các câu thoại đã được chuyển về 'Chưa gán vai'.");
  };

  // Speaker Dropdown & Script Filter States (Flow 4: Imitation / Collaborative Shadowing)
  const [speakerMenuCueId, setSpeakerMenuCueId] = useState<string | null>(null);
  const [selectedSpeakerFilter, setSelectedSpeakerFilter] = useState<string>("all");
  const [isCharFilterDropdownOpen, setIsCharFilterDropdownOpen] = useState<boolean>(false);

  const activeFilteredCharacter = useMemo(() => {
    if (selectedSpeakerFilter === "all" || selectedSpeakerFilter === "unassigned") return null;
    return charactersWithCounts.find((c) => c.id === selectedSpeakerFilter) || null;
  }, [charactersWithCounts, selectedSpeakerFilter]);

  // Learning Unit (Flashcard) Filter & Counters (Flow 2: Learning Units Approval)
  const [filterOnlyLearningUnits, setFilterOnlyLearningUnits] = useState<boolean>(false);

  const approvedLearningUnitsCount = useMemo(() => {
    return cues.filter((c) => c.isLearningUnit).length;
  }, [cues]);

  const unassignedCount = useMemo(() => {
    const charIds = new Set(characters.map((c) => c.id));
    return cues.filter((c) => !c.speakerId || !charIds.has(c.speakerId)).length;
  }, [cues, characters]);

  const filteredCues = useMemo(() => {
    let list = cues;
    if (selectedSpeakerFilter === "unassigned") {
      const charIds = new Set(characters.map((c) => c.id));
      list = list.filter((c) => !c.speakerId || !charIds.has(c.speakerId));
    } else if (selectedSpeakerFilter !== "all") {
      list = list.filter((c) => c.speakerId === selectedSpeakerFilter);
    }

    if (filterOnlyLearningUnits) {
      list = list.filter((c) => c.isLearningUnit);
    }

    if (filterLowConfidenceOnly) {
      list = list.filter((c) =>
        c.transcriptItems?.some(
          (it) => !isPunctuationToken(it) && typeof it.confidence === "number" && it.confidence < 0.8
        )
      );
    }

    if (filterMissingTimestampOnly) {
      list = list.filter((c) =>
        c.transcriptItems?.some((it) => !it.startTime || !it.endTime)
      );
    }

    return list;
  }, [cues, selectedSpeakerFilter, characters, filterOnlyLearningUnits, filterLowConfidenceOnly, filterMissingTimestampOnly]);

  // ─── Studio Linguistic & Quality Metrics ────────────────────────────────────
  const linguisticStats = useMemo(() => {
    let totalBunsetsu = 0;
    let totalTokens = 0;
    let lowConfidenceCount = 0;
    let missingTimestampCount = 0;

    cues.forEach((c) => {
      totalBunsetsu += c.bunsetsuList?.length || 0;
      c.bunsetsuList?.forEach((b) => {
        totalTokens += b.tokens?.length || 0;
      });

      c.transcriptItems?.forEach((it) => {
        if (!isPunctuationToken(it) && typeof it.confidence === "number" && it.confidence < 0.8) {
          lowConfidenceCount++;
        }
        if (!it.startTime || !it.endTime) {
          missingTimestampCount++;
        }
      });
    });

    return {
      totalCues: cues.length,
      totalBunsetsu,
      totalTokens,
      uniqueSpeakers: characters.length,
      lowConfidenceCount,
      missingTimestampCount,
    };
  }, [cues, characters]);

  const handleAssignSpeaker = (cueId: string, speakerId?: string) => {
    setCues((prev) =>
      prev.map((c) => (c.id === cueId ? { ...c, speakerId } : c))
    );
    setHasUnsavedChanges(true);
    const assignedChar = characters.find((ch) => ch.id === speakerId);
    if (assignedChar) {
      showToast(`✓ Đã gán vai câu này cho "${assignedChar.name}"!`);
    } else {
      showToast("Đã chuyển câu thoại về trạng thái 'Chưa gán vai'.");
    }
  };

  const handleToggleLearningUnit = (cue: SubtitleCue) => {
    const cueIndex = cues.findIndex((c) => c.id === cue.id);
    const cueNum = cueIndex !== -1 ? cueIndex + 1 : 1;

    // If currently true, allow toggling off
    if (cue.isLearningUnit) {
      setCues((prev) =>
        prev.map((c) => (c.id === cue.id ? { ...c, isLearningUnit: false } : c))
      );
      setHasUnsavedChanges(true);
      showToast(`Đã bỏ trạng thái Learning Unit cho câu #${cueNum}.`);
      return;
    }

    // Validation criteria before approving as a learning unit
    if (!cue.japaneseText?.trim()) {
      showToast("❌ Không thể duyệt làm Learning Unit: Câu còn thiếu nội dung tiếng Nhật.");
      return;
    }
    if (!cue.vietnameseMeaning?.trim()) {
      showToast("❌ Không thể duyệt làm Learning Unit: Câu còn thiếu bản dịch tiếng Việt.");
      return;
    }
    if (cue.isDriftFlagged) {
      showToast("❌ Không thể duyệt làm Learning Unit: Cần sửa cảnh báo lệch mốc thời gian trước.");
      return;
    }

    // Passed criteria
    setCues((prev) =>
      prev.map((c) => (c.id === cue.id ? { ...c, isLearningUnit: true } : c))
    );
    setHasUnsavedChanges(true);
    showToast(`🎴 Đã phê duyệt câu #${cueNum} đạt chuẩn Đơn vị Học tập (Learning Unit cho Flashcard)!`);
  };

  // Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  }, []);

  const handleCopyText = useCallback((text: string, label: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      showToast(`📋 Đã sao chép ${label} vào bộ nhớ tạm!`);
    }
  }, [showToast]);

  // ─── Initialize Data ────────────────────────────────────────────────────────

  useEffect(() => {
    setLoading(true);
    setLoadError(false);
    const timer = setTimeout(() => {
      const v = MOCK_STUDIO_VIDEOS[videoId] || MOCK_STUDIO_VIDEOS["v1"];
      if (v) {
        setVideo(v);
        setCues(v.cues);
        setCharacters(v.characterSpeakers || []);
        setDuration(v.durationSeconds);
      } else {
        setLoadError(true);
      }
      setLoading(false);
    }, 450);

    return () => clearTimeout(timer);
  }, [videoId]);

  // ─── Deep-Linking by Timestamp (?t=seconds) ─────────────────────────────────
  const hasHandledDeepLink = useRef(false);

  useEffect(() => {
    if (!loading && video && timestampParam && !hasHandledDeepLink.current) {
      hasHandledDeepLink.current = true;
      const parsedSeconds = parseFloat(timestampParam);
      if (!isNaN(parsedSeconds) && parsedSeconds >= 0) {
        // Jump directly to Studio tab
        setActiveTab("studio");
        // Seek video
        seekTo(parsedSeconds);

        // Find matching cue and scroll
        const matchedCue =
          cues.find((c) => parsedSeconds >= c.startTime && parsedSeconds <= c.endTime) ||
          cues.find((c) => Math.abs(c.startTime - parsedSeconds) < 2.0);

        if (matchedCue) {
          setActiveCueId(matchedCue.id);
          setTimeout(() => {
            const el = document.getElementById(`cue-${matchedCue.id}`);
            el?.scrollIntoView({ behavior: "smooth", block: "center" });
          }, 350);
        }

        showToast(`⏱️ Đã chuyển tới mốc ${formatSecondsToTimestamp(parsedSeconds)} từ báo cáo học viên!`);
      }
    }
  }, [loading, video, timestampParam, cues, showToast]);

  // Auto-scroll to studio when tab=studio query parameter is present, or tab=transcript
  useEffect(() => {
    if (!loading && video && !hasHandledDeepLink.current) {
      if (tabParam === "studio") {
        hasHandledDeepLink.current = true;
        setActiveTab("studio");
        setTimeout(() => {
          studioWorkspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 250);
      } else if (tabParam === "transcript") {
        hasHandledDeepLink.current = true;
        setActiveTab("transcript");
      }
    }
  }, [loading, video, tabParam]);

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

  // ── Auto-scroll active cue card to top (chỉ khi phát toàn bộ video, KHÔNG cuộn khi replay riêng 1 câu) ──
  useEffect(() => {
    // Nếu người dùng đang phát lại riêng câu đó (single replay) thì khỏi cuộn theo yêu cầu
    if (singleReplayCueId) return;

    if (!activeCueId) return;
    if (activeCueId === lastScrolledCueIdRef.current) return;
    if (editingCueId) return; // Do not interrupt inline editing
    if (activeTab !== "studio") return;
    if (!isPlaying) return; // Chỉ tự động cuộn khi đang phát video liên tục

    const container = cuesContainerRef.current;
    if (!container) return;

    const targetEl = document.getElementById(`cue-${activeCueId}`);
    if (!targetEl) return;

    lastScrolledCueIdRef.current = activeCueId;

    // Calculate relative offset of targetEl inside container
    const containerRect = container.getBoundingClientRect();
    const targetRect = targetEl.getBoundingClientRect();
    const targetTopInsideContainer = targetRect.top - containerRect.top + container.scrollTop;

    // Smoothly scroll the container so the active cue sits neatly at the top
    container.scrollTo({
      top: Math.max(0, targetTopInsideContainer - 8),
      behavior: "smooth",
    });
  }, [activeCueId, singleReplayCueId, isPlaying, editingCueId, activeTab]);

  // Continuous 60fps playhead & border runner loop while video is actively playing
  useEffect(() => {
    let animId: number;
    const tick = () => {
      if (videoRef.current && !videoRef.current.paused) {
        setCurrentTime(videoRef.current.currentTime);
      }
      animId = requestAnimationFrame(tick);
    };

    if (isPlaying) {
      animId = requestAnimationFrame(tick);
    }

    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [isPlaying]);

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
    setActiveCueId(cue.id);
    const playPromise = v.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          setIsPlaying(true);
        })
        .catch((err) => {
          console.warn("Video playback error, retrying:", err);
          setTimeout(() => {
            v.play().then(() => setIsPlaying(true)).catch(() => { });
          }, 80);
        });
    } else {
      setIsPlaying(true);
    }
    showToast(`Phát lại câu thoại: [${formatSecondsToTimestamp(cue.startTime)} → ${formatSecondsToTimestamp(cue.endTime)}]`);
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
    setCreateInsertAfterId(undefined);
    setCreateInsertAfterSequence(cues.length);
    setIsCreateSegmentOpen(true);
  };

  // ─── Pin OOV Handlers (Flow 4: Capture OOV directly from video cues) ────────
  const handleOpenPinOov = (cue: SubtitleCue, specificToken?: Token) => {
    setPinOovCue(cue);

    // Extract all unique tokens from bunsetsu
    const allTokens: Token[] = [];
    cue.bunsetsuList.forEach((b) => {
      b.tokens.forEach((t) => {
        if (t.surface && !allTokens.some((x) => x.surface === t.surface)) {
          allTokens.push(t);
        }
      });
    });

    const targetToken =
      specificToken ||
      allTokens.find((t) => t.upos !== "ADP" && t.upos !== "PUNCT") ||
      allTokens[0];

    if (targetToken) {
      setSelectedPinToken(targetToken.surface);
      setSelectedPinReading(targetToken.furigana || targetToken.surface);
      setSelectedPinMeaning(targetToken.meaningVi || "");
      setSelectedPinPos(
        targetToken.pos?.includes("動詞")
          ? "godan_verb"
          : targetToken.pos?.includes("形容詞")
            ? "i_adjective"
            : "noun"
      );
    } else {
      setSelectedPinToken(cue.japaneseText);
      setSelectedPinReading("");
      setSelectedPinMeaning(cue.vietnameseMeaning);
      setSelectedPinPos("noun");
    }

    setSelectedPinCategory(video?.category || "anime");
    setPinTagType("Slang");
    setPinNuanceNote("");
  };

  const handleConfirmPinOov = () => {
    if (!pinOovCue || !selectedPinToken.trim()) {
      showToast("Vui lòng chọn hoặc nhập từ vựng cần ghim!");
      return;
    }

    const tokenSurface = selectedPinToken.trim();
    const newCandidate: OovCandidate = {
      id: `oov_${Date.now()}`,
      token: tokenSurface,
      dictionaryForm: tokenSurface,
      reading: selectedPinReading.trim() || tokenSurface,
      romaji: tokenSurface.toLowerCase(),
      partOfSpeech: (selectedPinPos as any) || "noun",
      vietnameseMeaning:
        selectedPinMeaning.trim() || "Chờ Curator thẩm định nghĩa chính thức",
      confidenceScore: 0.98,
      confidenceLevel: "high",
      occurrences: 1,
      status: "pending",
      categoryCode: selectedPinCategory || video?.category || "anime",
      videoId: video?.id || "vid_curator",
      videoTitle: video?.title || "Video đang kiểm định",
      videoChannel: video?.sourceOrigin || "Rakushu Video Studio",
      context: {
        sentenceJa: pinOovCue.japaneseText,
        sentenceVi: pinOovCue.vietnameseMeaning,
        targetToken: tokenSurface,
        timestamp: `${formatSecondsToTimestamp(pinOovCue.startTime)}`,
        timeInSeconds: Math.round(pinOovCue.startTime),
      },
      jlptEquivalent: "none",
      tags: [
        pinTagType,
        video?.category ? video.category.toUpperCase() : "SLANG",
        "Video-Extracted",
      ],
      nuanceNotes:
        pinNuanceNote.trim() ||
        `Trích xuất từ video「${video?.title || ""}」tại mốc [${formatSecondsToTimestamp(
          pinOovCue.startTime
        )} → ${formatSecondsToTimestamp(pinOovCue.endTime)}]`,
      detectionMethod: "MANUAL_INPUT",
    };

    // Save to localStorage & trigger sync event
    updateStoredOovCandidate(newCandidate);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("rakushu:oov-updated"));
    }

    // Mark cue with pinned state
    setCues((prev) =>
      prev.map((c) =>
        c.id === pinOovCue.id
          ? {
            ...c,
            isOovPinned: true,
            pinnedOovToken: tokenSurface,
          }
          : c
      )
    );

    setHasUnsavedChanges(true);
    setPinOovCue(null);
    showToast(`📌 Đã ghim từ「${tokenSurface}」vào Hàng đợi Thẩm định OOV!`);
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

  const handleExportJson = () => {
    const jsonStr = JSON.stringify(
      {
        videoId: video?.id || videoId,
        generatedAt: new Date().toISOString(),
        totalItems: cues.length,
        items: cues.map((c, idx) => cueToTranscriptLineDetail(c, idx + 1, characters)),
      },
      null,
      2
    );
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `transcript-detail-${video?.id || videoId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("✓ Đã xuất tệp JSON transcript hoàn chỉnh!");
  };

  const handleSaveKuromojiModal = async (updatedData: {
    text: string;
    subtitleText: string;
    transcriptItems: TranscriptItem[];
    bunsetsus: TranscriptBunsetsu[];
    learningUnits: TranscriptLearningUnit[];
  }) => {
    if (!editingKuromojiCue) return;
    const cueId = editingKuromojiCue.id;

    const newBunsetsuList: Bunsetsu[] = (updatedData.bunsetsus || []).map((b, bIdx) => {
      const tokens: Token[] = (b.tokens || []).map((t) => ({
        surface: t.surface,
        furigana: t.reading ? katakanaToHiragana(t.reading) : t.surface,
        romaji: t.lemma || "",
        upos: t.japanesePartOfSpeech?.code || "NOUN",
        pos: t.japanesePartOfSpeech?.name || t.japanesePartOfSpeech?.code || "Từ tố",
        meaningVi: t.japanesePartOfSpeech?.description || "",
      }));
      const firstToken = b.tokens?.[0];
      const relation = firstToken?.dependencyRelationship?.code || "root";
      const relationLabelVi = firstToken?.dependencyRelationship?.name || "Quan hệ cú pháp";
      return {
        id: b.id || `b-${cueId}-${bIdx}`,
        surface: b.text,
        tokens,
        head: tokens[0]?.surface || b.text,
        relation,
        relationLabelVi,
      };
    });

    const furiganaHtml = generateFuriganaHtml(updatedData.bunsetsus) || updatedData.text;

    setCues((prev) =>
      prev.map((c) => {
        if (c.id !== cueId) return c;
        const originalSegment: TranscriptLineDetail = {
          ...(c.originalSegment || ({} as any)),
          id: c.id,
          sequence: c.originalSegment?.sequence || 1,
          startTime: secondsToTimeSpan(c.startTime),
          endTime: secondsToTimeSpan(c.endTime),
          text: updatedData.text,
          subtitle: {
            id: `sub-${c.id}`,
            sequence: 1,
            languageCode: "VN",
            text: updatedData.subtitleText,
          },
          bunsetsus: updatedData.bunsetsus,
          transcriptItems: updatedData.transcriptItems,
          learningUnits: updatedData.learningUnits,
        };

        return {
          ...c,
          japaneseText: updatedData.text,
          furiganaHtml,
          vietnameseMeaning: updatedData.subtitleText,
          bunsetsuList: newBunsetsuList,
          transcriptItems: updatedData.transcriptItems,
          isLearningUnit: updatedData.learningUnits.length > 0,
          originalSegment,
        };
      })
    );

    setEditingKuromojiCue(null);
    setHasUnsavedChanges(true);
    showToast("✓ Đã cập nhật phân tích Kuromoji và bản dịch phụ đề!");
  };

  const handleCreateSegmentSuccess = async (newSegmentData: {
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
    const startTime = timeSpanToSeconds(newSegmentData.startTime);
    const endTime = timeSpanToSeconds(newSegmentData.endTime);
    const furiganaHtml = generateFuriganaHtml(newSegmentData.bunsetsus) || newSegmentData.text;

    const newBunsetsuList: Bunsetsu[] = (newSegmentData.bunsetsus || []).map((b, bIdx) => {
      const tokens: Token[] = (b.tokens || []).map((t) => ({
        surface: t.surface,
        furigana: t.reading ? katakanaToHiragana(t.reading) : t.surface,
        romaji: t.lemma || "",
        upos: t.japanesePartOfSpeech?.code || "NOUN",
        pos: t.japanesePartOfSpeech?.name || t.japanesePartOfSpeech?.code || "Từ tố",
        meaningVi: t.japanesePartOfSpeech?.description || "",
      }));
      const firstToken = b.tokens?.[0];
      const relation = firstToken?.dependencyRelationship?.code || "root";
      const relationLabelVi = firstToken?.dependencyRelationship?.name || "Quan hệ cú pháp";
      return {
        id: b.id || `b-${Date.now()}-${bIdx}`,
        surface: b.text,
        tokens,
        head: tokens[0]?.surface || b.text,
        relation,
        relationLabelVi,
      };
    });

    const newSegmentId = `seg-${Date.now()}`;
    const newCue: SubtitleCue = {
      id: newSegmentId,
      startTime,
      endTime,
      japaneseText: newSegmentData.text,
      furiganaHtml,
      vietnameseMeaning: newSegmentData.subtitleText,
      bunsetsuList: newBunsetsuList,
      asrConfidence: 99.0,
      speakerId: newSegmentData.speaker?.speakerLabel || "spk_0",
      isLearningUnit: (newSegmentData.learningUnits?.length || 0) > 0,
      transcriptItems: newSegmentData.transcriptItems || [],
      originalSegment: {
        id: newSegmentId,
        sequence: (createInsertAfterSequence ?? cues.length) + 1,
        startTime: newSegmentData.startTime,
        endTime: newSegmentData.endTime,
        text: newSegmentData.text,
        transcriptSpeaker: newSegmentData.speaker,
        subtitle: {
          id: `sub-${newSegmentId}`,
          sequence: 1,
          languageCode: "VN",
          text: newSegmentData.subtitleText,
        },
        learningUnits: newSegmentData.learningUnits || [],
        transcriptItems: newSegmentData.transcriptItems || [],
        bunsetsus: newSegmentData.bunsetsus || [],
      },
    };

    setCues((prev) => {
      if (newSegmentData.insertAfterId) {
        const idx = prev.findIndex((c) => c.id === newSegmentData.insertAfterId);
        if (idx !== -1) {
          const next = [...prev];
          next.splice(idx + 1, 0, newCue);
          return next;
        }
      }
      return [...prev, newCue].sort((a, b) => a.startTime - b.startTime);
    });

    setIsCreateSegmentOpen(false);
    setCreateInsertAfterId(undefined);
    setCreateInsertAfterSequence(undefined);
    setHasUnsavedChanges(true);
    showToast("✓ Đã thêm câu thoại mới với Kuromoji Tokenizer!");
  };

  const handleSaveTimestampEnforcer = async (updatedItems: TranscriptItem[]) => {
    if (!timestampEnforceCue) return;
    const cueId = timestampEnforceCue.id;

    setCues((prev) =>
      prev.map((c) => {
        if (c.id !== cueId) return c;
        return {
          ...c,
          transcriptItems: updatedItems,
          originalSegment: c.originalSegment
            ? { ...c.originalSegment, transcriptItems: updatedItems }
            : undefined,
        };
      })
    );

    setTimestampEnforceCue(null);
    setHasUnsavedChanges(true);
    showToast("✓ Đã cập nhật và phân bổ mốc timestamp từng từ!");
  };

  // ─── Active Cue for Overlay ─────────────────────────────────────────────────

  const activeCue = useMemo(
    () => cues.find((c) => c.id === activeCueId),
    [cues, activeCueId]
  );

  const mediaMeta = useMemo(
    () => video?.mediaMetadata || DEFAULT_MEDIA_METADATA,
    [video]
  );
  const policy = useMemo(
    () => video?.policyInfo || DEFAULT_POLICY_INFO,
    [video]
  );
  const metrics = useMemo(
    () => video?.linguisticMetrics || DEFAULT_LINGUISTIC_METRICS,
    [video]
  );
  const timeline = useMemo(
    () => video?.timelineSteps || DEFAULT_TIMELINE_STEPS,
    [video]
  );



  // ─── Render: Loading State ──────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="w-full space-y-6 text-slate-800 dark:text-slate-100 animate-pulse">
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
    <div className="w-full space-y-5 text-slate-800 dark:text-slate-100">
      {/* ── Toast Feedback (z-[9999] Top-Layer Notification) ── */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-[9999] flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-2xl bg-[#5B8267] text-white text-xs font-semibold animate-in fade-in slide-in-from-bottom-2 border border-white/20 pointer-events-auto">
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
          className="flex items-center gap-1.5 hover:text-[#5B8267] dark:hover:text-[#7ba989] transition-colors mr-2 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Quay lại Danh sách Video</span>
        </Link>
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
          Kiểm định Video &amp; Phụ đề
        </span>
      </nav>

      {/* ── Master Video Top Header ── */}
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
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${video.status === "approved"
                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                : video.status === "rejected"
                  ? "bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30"
                  : "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                }`}
            >
              {video.status === "approved" ? "Đã duyệt" : video.status === "rejected" ? "Từ chối" : "Chờ duyệt"}
            </span>

            {hasUnsavedChanges && (
              <span className="text-amber-600 dark:text-amber-400 flex items-center gap-1.5 font-medium bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/25 text-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                Có thay đổi chưa lưu
              </span>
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
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-h-[44px]"
            title="Xuất chi tiết toàn bộ transcript & cú pháp định dạng JSON"
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>Xuất JSON</span>
          </button>

          <button
            type="button"
            onClick={handleSaveWorkspace}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#5B8267]/40 bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7ba989] hover:bg-[#5B8267]/20 transition-colors min-h-[44px]"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Lưu thay đổi</span>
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

      {/* ── Video & Learner Information Banner ── */}
      <div className="mb-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200/90 dark:border-slate-800/80 shadow-xs p-3.5 sm:p-4 space-y-2.5">
        {/* 1. Dòng 1: FullName Learner - Email - JLPT Level (Chỉ có ở video của Learner, video của Curator không có dòng 1) */}
        {video.videoType !== "Curated" && (
          <div className="flex items-center justify-between gap-2.5 flex-wrap pb-2.5 border-b border-slate-100 dark:border-slate-800/70 text-xs sm:text-sm">
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap text-slate-700 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                <span className="w-6 h-6 rounded-full bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center shrink-0">
                  <User className="w-3.5 h-3.5" />
                </span>
                <span>{video.uploaderName || "Nguyễn Văn Tuấn"}</span>
              </span>

              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>

              <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400 font-mono text-xs">
                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{video.uploaderEmail || "tuan.nguyen@rakushu.edu.vn"}</span>
              </span>

              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>

              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 dark:text-slate-400 text-xs">Trình độ JLPT:</span>
                <span className="px-2 py-0.5 rounded-md font-bold text-[11px] font-mono bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                  {video.proficiency || "N5"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/25 flex items-center gap-1">
                <GraduationCap className="w-3 h-3" />
                Video Học viên (Learner)
              </span>
            </div>
          </div>
        )}

        {/* 2. Dòng 2: Video Title - Video Content category - Series ? (Video Curator sẽ chỉ có 1 dòng này) */}
        <div className="flex items-center justify-between gap-2.5 flex-wrap text-xs sm:text-sm">
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            <span className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
              <Film className="w-4 h-4 text-[#5B8267] shrink-0" />
              <span>{video.title}</span>
            </span>

            <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>

            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 dark:text-slate-400 text-xs">Thể loại:</span>
              <span className="px-2 py-0.5 rounded-md font-semibold text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 flex items-center gap-1">
                <Tag className="w-3 h-3 text-[#5B8267]" />
                {video.category || "Anime"}
              </span>
            </div>

            <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>

            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 dark:text-slate-400 text-xs">Chuỗi bài học (Series):</span>
              <span className="px-2 py-0.5 rounded-md font-semibold text-xs bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/25 flex items-center gap-1">
                <Layers className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                {video.seriesName || "Anime Shounen Phiêu lưu – Mùa 1"}
              </span>
            </div>
          </div>

          {video.videoType === "Curated" && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/25 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                Nội dung Tuyển chọn (Curated)
              </span>
            </div>
          )}
        </div>
      </div>

      {activeTab === "studio" && (
        <div
          id="studio-workspace"
          ref={studioWorkspaceRef}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-in fade-in slide-in-from-bottom-2 scroll-mt-6"
        >
          {/* ══════════════════════════════════════════════════════════════════════
            LEFT COLUMN: Cinema Player + Interactive Waveform (7 Cols)
        ══════════════════════════════════════════════════════════════════════ */}
          <div ref={leftColumnRef} className="lg:col-span-7 space-y-4 flex flex-col">
            {/* Cinema Frame */}
            <div className="relative rounded-2xl overflow-hidden bg-neutral-900 border border-neutral-800 shadow-2xl group">
              {/* HTML5 Video Element (z-0) */}
              <video
                ref={videoRef}
                src={video.src}
                poster={video.thumbnailUrl}
                onTimeUpdate={handleTimeUpdate}
                onLoadedMetadata={() => {
                  if (videoRef.current && videoRef.current.duration > 0) {
                    setDuration(videoRef.current.duration);
                  }
                }}
                onError={() => {
                  if (videoRef.current && !videoRef.current.src.includes("oceans.mp4")) {
                    videoRef.current.src = "https://vjs.zencdn.net/v/oceans.mp4";
                  }
                }}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => {
                  setIsPlaying(false);
                  setSingleReplayCueId(null);
                }}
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
                      className={`min-h-[44px] px-3 flex items-center gap-1.5 rounded-xl text-xs font-semibold transition-colors ${singleReplayCueId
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
                          className={`px-1.5 py-1 rounded transition-colors ${playbackRate === rate ? "bg-[#5B8267] text-white font-bold" : "text-neutral-300 hover:text-white"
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
                      className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors ${showSubtitleOverlay ? "text-[#5B8267]" : "text-neutral-400 hover:text-white"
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
                Phím tắt trình phát:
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
          <div
            className="lg:col-span-5 flex flex-col space-y-3 min-h-0 w-full"
            style={leftColumnHeight ? { height: `${leftColumnHeight}px`, maxHeight: `${leftColumnHeight}px` } : undefined}
          >
            {/* ── Character Roster & Dialogue Filter Card ── */}
            <div className="p-3.5 sm:p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm space-y-3 shrink-0">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center">
                    <Users className="w-3.5 h-3.5" />
                  </div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <span>Nhân vật Luyện nói (Imitation)</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-mono font-bold text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700">
                      {characters.length}
                    </span>
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenCharManagementModal()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#5B8267] dark:text-[#7ba989] bg-[#5B8267]/10 hover:bg-[#5B8267]/20 border border-[#5B8267]/25 transition-all cursor-pointer min-h-[32px] hover:shadow-xs"
                  title="Mở bảng quản lý thêm mới và chỉnh sửa nhân vật"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm &amp; Sửa nhân vật</span>
                </button>
              </div>

              {/* Filter Controls embedded directly on the character card */}
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap pt-0.5">
                {/* Tab Tất cả */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSpeakerFilter("all");
                    setIsCharFilterDropdownOpen(false);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 border ${selectedSpeakerFilter === "all"
                    ? "bg-[#5B8267] text-white border-[#5B8267] shadow-xs font-bold"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-700/80"
                    }`}
                  title="Hiển thị toàn bộ câu thoại"
                >
                  <span>Tất cả</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${selectedSpeakerFilter === "all"
                      ? "bg-white/20 text-white font-bold"
                      : "bg-slate-200 dark:bg-slate-700 text-slate-500"
                      }`}
                  >
                    {cues.length}
                  </span>
                </button>

                {/* Character Dropdown Selector */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsCharFilterDropdownOpen((prev) => !prev)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 border ${activeFilteredCharacter
                      ? "text-white shadow-xs font-bold border-transparent"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-700/80"
                      }`}
                    style={{
                      backgroundColor: activeFilteredCharacter ? activeFilteredCharacter.badgeColor : undefined,
                    }}
                    title="Nhấp để chọn nhân vật lọc câu thoại"
                  >
                    {activeFilteredCharacter ? (
                      <>
                        <span
                          className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white shrink-0 shadow-2xs"
                          style={{ backgroundColor: "rgba(255,255,255,0.3)" }}
                        >
                          {activeFilteredCharacter.name.charAt(0).toUpperCase()}
                        </span>
                        <span className="truncate max-w-[120px]">{activeFilteredCharacter.name}</span>
                        {activeFilteredCharacter.japaneseName && (
                          <span className="font-japanese text-[10px] hidden sm:inline truncate max-w-[80px] text-white/85">
                            ({activeFilteredCharacter.japaneseName})
                          </span>
                        )}
                        <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-white/25 text-white font-bold">
                          {activeFilteredCharacter.linesCount}
                        </span>
                        <ChevronDown className="w-3.5 h-3.5 text-white/80 shrink-0" />
                      </>
                    ) : (
                      <>
                        <User className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                        <span>Lọc theo nhân vật</span>
                        <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                          {characters.length}
                        </span>
                        <ChevronDown className="w-3.5 h-3.5 opacity-60 shrink-0" />
                      </>
                    )}
                  </button>

                  {isCharFilterDropdownOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-30"
                        onClick={() => setIsCharFilterDropdownOpen(false)}
                      />
                      <div className="absolute left-0 top-full mt-1.5 z-40 w-72 sm:w-80 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden py-1.5 text-xs animate-in fade-in zoom-in-95">
                        <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                          <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-[#5B8267]" />
                            Danh sách nhân vật ({characters.length})
                          </span>
                          {activeFilteredCharacter && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedSpeakerFilter("all");
                                setIsCharFilterDropdownOpen(false);
                              }}
                              className="text-[11px] text-[#5B8267] font-semibold hover:underline cursor-pointer"
                            >
                              Bỏ lọc
                            </button>
                          )}
                        </div>

                        <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
                          {charactersWithCounts.length === 0 ? (
                            <div className="p-4 text-center text-slate-400 text-xs">
                              Chưa có nhân vật nào. Bấm nút quản lý bên dưới để tạo mới.
                            </div>
                          ) : (
                            charactersWithCounts.map((char) => {
                              const isSelected = selectedSpeakerFilter === char.id;
                              return (
                                <button
                                  key={char.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedSpeakerFilter(char.id);
                                    setIsCharFilterDropdownOpen(false);
                                  }}
                                  className={`w-full px-3.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer ${isSelected ? "bg-[#5B8267]/10 dark:bg-[#5B8267]/15 font-semibold" : ""
                                    }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span
                                      className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0 shadow-2xs"
                                      style={{ backgroundColor: char.badgeColor }}
                                    >
                                      {char.name.charAt(0).toUpperCase()}
                                    </span>
                                    <div className="min-w-0 flex flex-col">
                                      <span className="text-slate-800 dark:text-slate-200 truncate font-medium">
                                        {char.name}
                                      </span>
                                      {char.japaneseName && (
                                        <span className="font-japanese text-[10px] text-slate-400 truncate">
                                          {char.japaneseName}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/60 dark:border-slate-700">
                                      {char.linesCount} câu
                                    </span>
                                    {isSelected && (
                                      <Check className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
                                    )}
                                  </div>
                                </button>
                              );
                            })
                          )}
                        </div>

                        <div className="p-1.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                          <button
                            type="button"
                            onClick={() => {
                              setIsCharFilterDropdownOpen(false);
                              handleOpenCharManagementModal();
                            }}
                            className="w-full py-1.5 px-2 rounded-xl text-center text-xs font-medium text-[#5B8267] hover:bg-[#5B8267]/10 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Quản lý &amp; Thêm nhân vật mới</span>
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Tab Chưa gán vai */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSpeakerFilter("unassigned");
                    setIsCharFilterDropdownOpen(false);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 border ${selectedSpeakerFilter === "unassigned"
                    ? "bg-slate-700 text-white border-slate-700 shadow-xs font-bold"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200/80 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-700/80"
                    }`}
                  title="Lọc xem các câu thoại chưa được gán vai"
                >
                  <span>Chưa gán vai</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${selectedSpeakerFilter === "unassigned"
                      ? "bg-white/20 text-white font-bold"
                      : "bg-slate-200 dark:bg-slate-700 text-slate-500"
                      }`}
                  >
                    {unassignedCount}
                  </span>
                </button>
              </div>
            </div>

            {/* ── Subtitle Cues Panel Container (Khung danh sách phân đoạn phụ đề) ── */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm overflow-hidden flex flex-col flex-1 min-h-0">
              {/* Khung Header (Gọn gàng trên 1 hàng, không rớt dòng) */}
              <div className="p-3 sm:p-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/60 dark:bg-[#111822]/60 shrink-0">
                <div className="flex items-center gap-2 min-w-0 flex-wrap sm:flex-nowrap">
                  <div className="w-7 h-7 rounded-lg bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center shrink-0">
                    <Subtitles className="w-3.5 h-3.5" />
                  </div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 shrink-0">
                    Danh sách phân đoạn phụ đề
                  </h3>

                  {/* Learning Unit Filter / Counter */}
                  <button
                    type="button"
                    onClick={() => setFilterOnlyLearningUnits((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer border shrink-0 ${filterOnlyLearningUnits
                      ? "bg-[#5B8267] text-white border-[#5B8267] shadow-xs"
                      : "bg-[#5B8267]/10 text-[#5B8267] dark:text-[#7ba989] border-[#5B8267]/30 hover:bg-[#5B8267]/20"
                      }`}
                    title="Bấm để lọc xem riêng các câu đã thẩm định làm Flashcard"
                  >
                    <Bookmark className="w-3 h-3" />
                    <span>
                      Đã duyệt: {approvedLearningUnitsCount}/{cues.length} Learning Units
                    </span>
                  </button>
                </div>

                {/* Nút thêm câu mới thu gọn thành dấu cộng nằm cùng 1 hàng */}
                <button
                  type="button"
                  onClick={handleAddNewCue}
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center bg-[#5B8267] text-white hover:bg-[#4a6b54] shadow-xs transition-colors shrink-0 cursor-pointer"
                  title="Thêm câu phân đoạn phụ đề mới"
                  aria-label="Thêm câu mới"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Cues Body strictly bounded inside the frame with bottom alignment */}
              <div
                ref={cuesContainerRef}
                className="p-3 sm:p-4 space-y-3 flex-1 overflow-y-auto min-h-0 pr-2 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-200 dark:[&::-webkit-scrollbar-thumb]:bg-slate-700 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#5B8267]/50"
              >
                {filteredCues.length === 0 ? (
                  <div className="p-8 text-center bg-white dark:bg-[#151f28] rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 space-y-2">
                    <Bookmark className="w-8 h-8 mx-auto opacity-40 text-slate-400" />
                    <p className="text-xs">
                      {filterOnlyLearningUnits
                        ? "Chưa có câu thoại nào được duyệt làm Learning Unit. Bấm nút 'Duyệt Learning Unit' trên các câu đạt chuẩn để học viên lưu Flashcard."
                        : "Không có câu thoại nào phù hợp với bộ lọc nhân vật đã chọn."}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSpeakerFilter("all");
                        setFilterOnlyLearningUnits(false);
                      }}
                      className="px-3 py-1 rounded-lg text-xs font-semibold text-[#5B8267] hover:underline cursor-pointer"
                    >
                      Xem tất cả câu thoại
                    </button>
                  </div>
                ) : (
                  filteredCues.map((cue, index) => {
                    const isActive = cue.id === activeCueId;
                    const isEditing = cue.id === editingCueId;
                    const currentSpeaker = characters.find((ch) => ch.id === cue.speakerId);
                    const speakerColor = currentSpeaker?.badgeColor || "#5B8267";

                    // Realtime continuous perimeter progress (0.0 -> 1.0)
                    const cueDuration = Math.max(0.1, cue.endTime - cue.startTime);
                    const elapsed = Math.max(0, Math.min(cueDuration, currentTime - cue.startTime));
                    const cueProgress = elapsed / cueDuration;

                    return (
                      <div
                        key={cue.id}
                        id={`cue-${cue.id}`}
                        onClick={() => {
                          if (!isEditing) {
                            handleReplaySingle(cue);
                          }
                        }}
                        style={{
                          borderLeftColor: currentSpeaker ? currentSpeaker.badgeColor : undefined,
                          borderLeftWidth: currentSpeaker ? "4px" : undefined,
                          boxShadow: isActive
                            ? `0 8px 24px -4px ${speakerColor}30`
                            : undefined,
                        }}
                        className={`rounded-2xl p-4 transition-all border relative overflow-visible group select-none ${isEditing ? "cursor-default" : "cursor-pointer hover:border-[#5B8267]/60 hover:shadow-md"
                          } ${isActive
                            ? "bg-[#5B8267]/5 dark:bg-[#5B8267]/10 border-slate-300 dark:border-slate-700"
                            : "bg-white dark:bg-[#151f28] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-sm"
                          }`}
                        title={!isEditing ? "Nhấp thẻ để phát lại đoạn này" : undefined}
                      >
                        {/* Seamless Continuous Counter-Clockwise Perimeter Border Runner */}
                        <CueCardPerimeterRunner
                          isActive={isActive}
                          cueProgress={cueProgress}
                          speakerColor={speakerColor}
                        />

                        {/* Card Header: Timestamp & Badges */}
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                              #{index + 1}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                seekTo(cue.startTime);
                              }}
                              className="text-xs font-mono font-semibold text-[#2E90D9] hover:underline flex items-center gap-1 cursor-pointer"
                              title="Nhấp để tua tới mốc thời gian này"
                            >
                              <Clock className="w-3 h-3" />
                              {formatSecondsToTimestamp(cue.startTime)} → {formatSecondsToTimestamp(cue.endTime)}
                            </button>

                            {/* ── Speaker Assignment Pill ── */}
                            <div className="relative">
                              {currentSpeaker ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSpeakerMenuCueId(speakerMenuCueId === cue.id ? null : cue.id);
                                  }}
                                  className="inline-flex items-center gap-1.5 pl-1.5 pr-2 py-0.5 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer hover:opacity-90"
                                  style={{
                                    backgroundColor: `${currentSpeaker.badgeColor}15`,
                                    borderColor: `${currentSpeaker.badgeColor}40`,
                                    color: currentSpeaker.badgeColor,
                                  }}
                                  title="Nhân vật người nói. Nhấp để đổi vai"
                                >
                                  <span
                                    className="w-3.5 h-3.5 rounded-full flex items-center justify-center text-[8.5px] font-bold text-white shrink-0"
                                    style={{ backgroundColor: currentSpeaker.badgeColor }}
                                  >
                                    {currentSpeaker.name.charAt(0).toUpperCase()}
                                  </span>
                                  <span className="truncate max-w-[85px]">{currentSpeaker.name}</span>
                                  <ChevronDown className="w-3 h-3 opacity-60" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSpeakerMenuCueId(speakerMenuCueId === cue.id ? null : cue.id);
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-medium text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 bg-slate-100/70 dark:bg-slate-800/60 border border-dashed border-slate-300 dark:border-slate-700 hover:border-slate-400 transition-all cursor-pointer"
                                  title="Chưa gán vai nhân vật. Nhấp để gán vai"
                                >
                                  <User className="w-3 h-3" />
                                  <span>Chưa gán vai</span>
                                  <ChevronDown className="w-2.5 h-2.5 opacity-50" />
                                </button>
                              )}

                              {/* Speaker Selector Popover */}
                              {speakerMenuCueId === cue.id && (
                                <>
                                  <div
                                    className="fixed inset-0 z-30"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSpeakerMenuCueId(null);
                                    }}
                                  />
                                  <div
                                    className="absolute left-0 top-full mt-1 z-40 w-52 rounded-xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 shadow-xl py-1 text-xs animate-in fade-in zoom-in-95"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
                                      Gán vai kịch bản
                                    </div>

                                    <div className="max-h-48 overflow-y-auto py-1">
                                      {characters.map((ch) => {
                                        const isSelected = ch.id === cue.speakerId;
                                        return (
                                          <button
                                            key={ch.id}
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleAssignSpeaker(cue.id, ch.id);
                                              setSpeakerMenuCueId(null);
                                            }}
                                            className={`w-full text-left px-3 py-1.5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer ${isSelected ? "bg-slate-50/80 dark:bg-slate-800/80 font-bold" : ""
                                              }`}
                                          >
                                            <div className="flex items-center gap-2 min-w-0">
                                              <span
                                                className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white shrink-0"
                                                style={{ backgroundColor: ch.badgeColor }}
                                              >
                                                {ch.name.charAt(0).toUpperCase()}
                                              </span>
                                              <span className="truncate text-slate-800 dark:text-slate-200">
                                                {ch.name}
                                              </span>
                                            </div>
                                            {isSelected && <Check className="w-3.5 h-3.5 text-[#5B8267]" />}
                                          </button>
                                        );
                                      })}

                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleAssignSpeaker(cue.id, undefined);
                                          setSpeakerMenuCueId(null);
                                        }}
                                        className="w-full text-left px-3 py-1.5 flex items-center gap-2 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors border-t border-slate-100 dark:border-slate-800 cursor-pointer text-[11px]"
                                      >
                                        <User className="w-3.5 h-3.5 text-slate-400" />
                                        <span>Bỏ gán vai (Chưa gán)</span>
                                      </button>
                                    </div>

                                    <div className="p-1 border-t border-slate-100 dark:border-slate-800">
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setSpeakerMenuCueId(null);
                                          handleOpenAddCharacter();
                                        }}
                                        className="w-full text-left px-2 py-1 rounded-lg text-[11px] font-medium text-[#5B8267] hover:bg-[#5B8267]/10 flex items-center gap-1.5 cursor-pointer"
                                      >
                                        <Plus className="w-3.5 h-3.5" />
                                        <span>Tạo nhân vật mới...</span>
                                      </button>
                                    </div>
                                  </div>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap">
                            {/* Learning Unit (Flashcard) Toggle */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleLearningUnit(cue);
                              }}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-semibold border transition-all cursor-pointer ${cue.isLearningUnit
                                ? "bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border-[#5B8267]/40 shadow-xs hover:bg-[#5B8267]/25"
                                : "bg-slate-100/70 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500 border-dashed border-slate-300 dark:border-slate-700 hover:text-slate-600 dark:hover:text-slate-300 hover:border-slate-400"
                                }`}
                              title={
                                cue.isLearningUnit
                                  ? "Đạt chuẩn ngữ pháp – Học viên có thể lưu vào Flashcard. Bấm để bỏ duyệt."
                                  : "Chưa duyệt làm Learning Unit. Bấm để thẩm định và phê duyệt cho Flashcard."
                              }
                            >
                              <Bookmark className={`w-3 h-3 ${cue.isLearningUnit ? "fill-[#5B8267]" : ""}`} />
                              <span>{cue.isLearningUnit ? "Đã duyệt Learning Unit" : "Duyệt Learning Unit"}</span>
                            </button>

                            {cue.isDriftFlagged && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" />
                                Lệch mốc
                              </span>
                            )}

                            {cue.isOovPinned && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1">
                                <Pin className="w-3 h-3 text-amber-600 fill-amber-600" />
                                <span>OOV: {cue.pinnedOovToken}</span>
                              </span>
                            )}

                            {cue.transcriptItems?.some(
                              (it) => !isPunctuationToken(it) && typeof it.confidence === "number" && it.confidence < 0.8
                            ) && (
                              <span
                                className="px-2 py-0.5 rounded text-[10px] font-semibold bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30 flex items-center gap-1"
                                title="Có từ độ chính xác AI < 80%"
                              >
                                <span>🔴 &lt; 80%</span>
                              </span>
                            )}

                            {cue.transcriptItems?.some((it) => !it.startTime || !it.endTime) && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setTimestampEnforceCue(cueToTranscriptLineDetail(cue, index + 1, characters));
                                }}
                                className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1 hover:bg-amber-500/25 cursor-pointer"
                                title="Bấm để phân bổ timestamp cho các từ thiếu mốc"
                              >
                                <Clock className="w-3 h-3" />
                                <span>⚠️ Thiếu mốc</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Card Body: Japanese Text with Furigana (or Editing Mode) */}
                        {isEditing ? (
                          <div className="space-y-2 my-2" onClick={(e) => e.stopPropagation()}>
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
                                className="px-2.5 py-1 rounded text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                              >
                                Hủy
                              </button>
                              <button
                                type="button"
                                onClick={() => saveEditCue(cue.id)}
                                className="px-3 py-1 rounded text-xs font-semibold bg-[#5B8267] text-white hover:bg-[#4a6b54] cursor-pointer"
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
                          {/* Left: Replay Status Indicator / Click Hint */}
                          {isActive ? (
                            <div
                              className="flex items-center gap-1.5 text-[11px] font-semibold select-none"
                              style={{ color: speakerColor }}
                            >
                              <span
                                className="w-2 h-2 rounded-full animate-ping shrink-0"
                                style={{ backgroundColor: speakerColor }}
                              />
                              <span>
                                {isPlaying ? "Đang phát" : "Tạm dừng"} ({Math.round(cueProgress * 100)}%)
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 font-medium group-hover:text-[#5B8267] transition-colors select-none">
                              <Play className="w-3 h-3 fill-current opacity-70" />
                              <span>Bấm thẻ để phát lại</span>
                            </div>
                          )}

                          <div className="flex items-center gap-1">
                            {/* Inspect Bunsetsu Modal Trigger */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setInspectorCue(cue);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[#2E90D9] hover:bg-[#2E90D9]/10 transition-colors font-semibold min-h-[36px] cursor-pointer"
                              title="Xem chi tiết phân tích ngữ pháp Bunsetsu & Token"
                            >
                              <Layers className="w-3.5 h-3.5" />
                              <span>Xem phân tích</span>
                            </button>

                            {/* Ghim OOV */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenPinOov(cue);
                              }}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer min-h-[36px] ${cue.isOovPinned
                                ? "bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 hover:bg-amber-500/25"
                                : "text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
                                }`}
                              title="Ghim từ vựng / từ lóng (OOV) trong câu này vào hàng đợi kiểm định"
                            >
                              <Pin className={`w-3.5 h-3.5 ${cue.isOovPinned ? "fill-current" : ""}`} />
                              <span>{cue.isOovPinned ? "Đã ghim OOV" : "Ghim OOV"}</span>
                            </button>

                            {/* Sửa câu (Kuromoji Tokenizer & Furigana) */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingKuromojiCue(cueToTranscriptLineDetail(cue, index + 1, characters));
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#5B8267] hover:bg-[#5B8267]/10 transition-colors cursor-pointer min-h-[36px]"
                              title="Chỉnh sửa cú pháp câu với Kuromoji Tokenizer & Furigana"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Sửa câu</span>
                            </button>

                            {/* Chèn câu sau */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setCreateInsertAfterId(cue.id);
                                setCreateInsertAfterSequence(index + 1);
                                setIsCreateSegmentOpen(true);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer min-h-[36px]"
                              title="Chèn thêm câu thoại mới ngay sau câu này"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>+ Chèn sau</span>
                            </button>

                            {/* Delete Cue */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteCue(cue.id);
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer min-h-[36px]"
                              title="Xóa câu này"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Kuromoji Segment Editor Modal ── */}
      {editingKuromojiCue && (
        <SegmentKuromojiEditorModal
          segment={editingKuromojiCue}
          isOpen={!!editingKuromojiCue}
          onClose={() => setEditingKuromojiCue(null)}
          onSave={handleSaveKuromojiModal}
          onJumpToTime={(sec) => seekTo(sec)}
        />
      )}

      {/* ── Item Timestamp Enforcer Modal ── */}
      {timestampEnforceCue && (
        <ItemTimestampEnforcerModal
          segment={timestampEnforceCue}
          isOpen={!!timestampEnforceCue}
          onClose={() => setTimestampEnforceCue(null)}
          onSave={handleSaveTimestampEnforcer}
          onJumpToTime={(sec) => seekTo(sec)}
          currentVideoTimeSec={currentTime}
        />
      )}

      {/* ── Create Segment Kuromoji Modal ── */}
      {isCreateSegmentOpen && (
        <CreateSegmentKuromojiModal
          isOpen={isCreateSegmentOpen}
          onClose={() => {
            setIsCreateSegmentOpen(false);
            setCreateInsertAfterId(undefined);
            setCreateInsertAfterSequence(undefined);
          }}
          onSave={handleCreateSegmentSuccess}
          availableSpeakers={availableTranscriptSpeakers}
          insertAfterId={createInsertAfterId}
          insertAfterSequence={createInsertAfterSequence}
          defaultStartTime={
            createInsertAfterId
              ? secondsToTimeSpan(cues.find((c) => c.id === createInsertAfterId)?.endTime ?? 0)
              : undefined
          }
        />
      )}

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
                                    setInspectorCue(null);
                                    handleOpenPinOov(inspectorCue, tok);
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
                onClick={() => setInspectorCue(null)}
                className="px-5 py-2.5 rounded-xl bg-[#5B8267] text-white text-xs font-semibold hover:bg-[#4a6b54] shadow-sm transition-colors min-h-[44px]"
              >
                Đã hiểu &amp; Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          PIN OOV & SLANG MODAL (z-[9999])
      ══════════════════════════════════════════════════════════════════════ */}
      {pinOovCue && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-xl max-h-[92vh] flex flex-col rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0 bg-slate-50/50 dark:bg-[#111822]/50">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Pin className="w-4 h-4 fill-current" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Ghim từ vựng / Từ lóng (OOV) vào hàng đợi
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Trích xuất từ vựng và ngữ cảnh video để đưa vào quy trình thẩm định
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPinOovCue(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body (Scrollable) */}
            <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1 min-h-0 text-xs">
              {/* Context Box */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#101822] border border-slate-200/80 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap text-[11px]">
                  <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium truncate max-w-[280px]">
                    <Film className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />
                    <span>{video?.title || "Video hiện tại"}</span>
                  </span>
                  <span className="flex items-center gap-1 font-mono text-[#2E90D9] bg-[#2E90D9]/10 px-2 py-0.5 rounded-md font-semibold">
                    <Clock className="w-3 h-3" />
                    {formatSecondsToTimestamp(pinOovCue.startTime)} → {formatSecondsToTimestamp(pinOovCue.endTime)}
                  </span>
                </div>

                <div className="pt-1 border-t border-slate-200/60 dark:border-slate-800/60">
                  <div
                    className="font-japanese text-sm sm:text-base font-bold text-slate-900 dark:text-white furigana-line"
                    style={{ lineHeight: 2.1 }}
                    dangerouslySetInnerHTML={{ __html: pinOovCue.furiganaHtml }}
                  />
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 italic">
                    {pinOovCue.vietnameseMeaning}
                  </p>
                </div>
              </div>

              {/* 1-Click Token Selector Chips */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>1-Chạm: Chọn từ trong câu để tự động điền</span>
                </label>
                <div className="flex items-center gap-1.5 flex-wrap p-2 rounded-xl bg-slate-100/70 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-800">
                  {pinOovCue.bunsetsuList
                    .flatMap((b) => b.tokens)
                    .map((tok, idx) => {
                      const isSelected = selectedPinToken === tok.surface;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setSelectedPinToken(tok.surface);
                            setSelectedPinReading(tok.furigana || tok.surface);
                            if (tok.meaningVi) setSelectedPinMeaning(tok.meaningVi);
                            if (tok.pos?.includes("動詞")) setSelectedPinPos("godan_verb");
                            else if (tok.pos?.includes("形容詞")) setSelectedPinPos("i_adjective");
                            else setSelectedPinPos("noun");
                          }}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer border ${isSelected
                            ? "bg-[#5B8267] text-white border-[#5B8267] shadow-xs scale-105"
                            : "bg-white dark:bg-[#151f28] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/50 hover:bg-slate-50 dark:hover:bg-slate-800"
                            }`}
                        >
                          <span className="font-japanese font-bold">{tok.surface}</span>
                          {tok.furigana && tok.furigana !== tok.surface && (
                            <span className="text-[10px] opacity-75 font-japanese">({tok.furigana})</span>
                          )}
                        </button>
                      );
                    })}
                </div>
              </div>

              {/* Target Word & Reading Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    Mặt chữ từ vựng (Surface) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={selectedPinToken}
                    onChange={(e) => setSelectedPinToken(e.target.value)}
                    placeholder="Ví dụ: エモい, 沼る..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] font-japanese font-bold text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    Cách đọc (Furigana / Hiragana)
                  </label>
                  <input
                    type="text"
                    value={selectedPinReading}
                    onChange={(e) => setSelectedPinReading(e.target.value)}
                    placeholder="Ví dụ: えもい, ぬまる..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] font-japanese text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
                  />
                </div>
              </div>

              {/* Tag Type & POS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    Phân loại OOV
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: "Slang", label: "🔥 Từ lóng (Slang)" },
                      { id: "Neologism", label: "✨ Từ mới nổi" },
                      { id: "Dialect", label: "🗾 Phương ngữ" },
                      { id: "Jargon", label: "💼 Chuyên ngành" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPinTagType(opt.id as any)}
                        className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-all border text-left cursor-pointer ${pinTagType === opt.id
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/40"
                          : "bg-slate-50 dark:bg-[#111822] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-100"
                          }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    Từ loại (Part of Speech)
                  </label>
                  <select
                    value={selectedPinPos}
                    onChange={(e) => setSelectedPinPos(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
                  >
                    <option value="noun">Danh từ (名詞)</option>
                    <option value="godan_verb">Động từ nhóm 1 (五段動詞)</option>
                    <option value="ichidan_verb">Động từ nhóm 2 (一段動詞)</option>
                    <option value="suru_verb">Động từ Suru (サ変動詞)</option>
                    <option value="i_adjective">Tính từ đuôi -i (い形容詞)</option>
                    <option value="na_adjective">Tính từ đuôi -na (な形容詞)</option>
                    <option value="adverb">Phó từ (副詞)</option>
                    <option value="expression">Quán ngữ / Cụm từ (慣用句)</option>
                  </select>

                  <div className="pt-2">
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      Chủ đề tri thức
                    </label>
                    <select
                      value={selectedPinCategory}
                      onChange={(e) => setSelectedPinCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] mt-1"
                    >
                      <option value="anime">Anime &amp; Hoạt họa</option>
                      <option value="gaming">Gaming &amp; E-Sports</option>
                      <option value="vlog">Đời sống &amp; Vlog</option>
                      <option value="it_tech">Công nghệ (IT)</option>
                      <option value="business">Kinh doanh &amp; Thương mại</option>
                      <option value="news">Tin tức &amp; Thời sự</option>
                      <option value="music">Âm nhạc &amp; Nghệ thuật</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Meaning Input */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  Nghĩa tiếng Việt sơ bộ
                </label>
                <input
                  type="text"
                  value={selectedPinMeaning}
                  onChange={(e) => setSelectedPinMeaning(e.target.value)}
                  placeholder="Ghi nhận nghĩa ban đầu của từ trong ngữ cảnh này..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267]"
                />
              </div>

              {/* Nuance Note Input */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  Ghi chú sắc thái ngữ cảnh (Dành cho Curator thẩm định)
                </label>
                <textarea
                  rows={2}
                  value={pinNuanceNote}
                  onChange={(e) => setPinNuanceNote(e.target.value)}
                  placeholder="Ví dụ: Từ này dùng với ngữ khí trẻ trung, mang nghĩa phóng đại, hay gặp trong giới otaku..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e161e] text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#5B8267] resize-none"
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#111822]/70 flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setPinOovCue(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer min-h-[44px]"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmPinOov}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs sm:text-sm font-bold shadow-md hover:shadow transition-all cursor-pointer min-h-[44px]"
              >
                <Pin className="w-4 h-4 fill-current" />
                <span>Lưu vào Hàng đợi OOV</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Big Character Management Modal (2-Column: Edit Existing | Add New) ── */}
      {isCharModalOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-6">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Quản lý &amp; Thiết lập Nhân vật Luyện nói (Imitation)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Kịch bản phân vai đối thoại phục vụ người học luyện phát âm và phản xạ hội thoại
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCharModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                title="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal 2-Column Body */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              {/* ── CỘT TRÁI: CHỈNH SỬA NHÂN VẬT HIỆN CÓ ── */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0e161e]/50 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                      <Edit3 className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                        Chỉnh sửa nhân vật hiện có
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        {characters.length} nhân vật trong kịch bản
                      </p>
                    </div>
                  </div>
                </div>

                {characters.length === 0 ? (
                  <div className="p-6 text-center text-slate-400 text-xs italic">
                    Chưa có nhân vật nào trong video. Hãy tạo nhân vật đầu tiên ở cột bên phải.
                  </div>
                ) : (
                  <>
                    {/* Character Selector Chips */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                        Chọn nhân vật cần sửa:
                      </label>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {characters.map((ch) => {
                          const isCurrent = editingCharId === ch.id;
                          return (
                            <button
                              key={ch.id}
                              type="button"
                              onClick={() => handleSelectCharToEdit(ch)}
                              className={`px-2.5 py-1 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 border ${isCurrent
                                ? "border-blue-500 bg-blue-500/15 text-blue-700 dark:text-blue-300 font-bold shadow-xs"
                                : "border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-700 dark:text-slate-300 hover:border-slate-300"
                                }`}
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: ch.badgeColor }}
                              />
                              <span className="truncate max-w-[100px]">{ch.name}</span>
                              {isCurrent && <Check className="w-3 h-3 text-blue-600 dark:text-blue-400 ml-0.5" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Edit Form */}
                    <div className="space-y-3 pt-2 text-xs">
                      <div>
                        <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                          Tên nhân vật (Latin / Romaji) *
                        </label>
                        <input
                          type="text"
                          value={editCharName}
                          onChange={(e) => setEditCharName(e.target.value)}
                          placeholder="Ví dụ: Uzumaki Naruto"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                          Tên tiếng Nhật (Kanji / Kana)
                        </label>
                        <input
                          type="text"
                          value={editCharJaName}
                          onChange={(e) => setEditCharJaName(e.target.value)}
                          placeholder="Ví dụ: うずまきナルト"
                          className="w-full px-3 py-2 font-japanese rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                          Màu sắc nhận diện (Theme Palette)
                        </label>
                        <div className="flex items-center gap-2 pt-1 flex-wrap">
                          {PALETTE_COLORS.map((c) => (
                            <button
                              key={c.hex}
                              type="button"
                              onClick={() => setEditCharColor(c.hex)}
                              className={`w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer ${editCharColor === c.hex
                                ? "ring-2 ring-offset-2 ring-blue-500 scale-110"
                                : "opacity-80 hover:opacity-100"
                                }`}
                              style={{ backgroundColor: c.hex }}
                              title={c.label}
                            >
                              {editCharColor === c.hex && <Check className="w-3.5 h-3.5 text-white" />}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Edit Actions */}
                      <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-200/80 dark:border-slate-800">
                        {editingCharId && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCharacter(editingCharId)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 border border-rose-500/25 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Xóa nhân vật</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={handleSaveEditCharacter}
                          disabled={!editCharName.trim() || !editingCharId}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#2E90D9] text-white hover:bg-[#1d7bc0] disabled:opacity-50 transition-colors shadow-xs cursor-pointer ml-auto"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Lưu thay đổi</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* ── CỘT PHẢI: THÊM NHÂN VẬT MỚI ── */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0e161e]/50 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center">
                      <UserPlus className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                        Thêm nhân vật mới
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        Tạo nhân vật mới để gán vào các câu thoại
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-1 text-xs">
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                      Tên nhân vật (Latin / Romaji) *
                    </label>
                    <input
                      type="text"
                      value={addCharName}
                      onChange={(e) => setAddCharName(e.target.value)}
                      placeholder="Ví dụ: Haruno Sakura"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                      Tên tiếng Nhật (Kanji / Kana)
                    </label>
                    <input
                      type="text"
                      value={addCharJaName}
                      onChange={(e) => setAddCharJaName(e.target.value)}
                      placeholder="Ví dụ: 春野サクラ"
                      className="w-full px-3 py-2 font-japanese rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151f28] text-slate-900 dark:text-white focus:outline-none focus:border-[#5B8267]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">
                      Màu sắc nhận diện (Theme Palette)
                    </label>
                    <div className="flex items-center gap-2 pt-1 flex-wrap">
                      {PALETTE_COLORS.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => setAddCharColor(c.hex)}
                          className={`w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer ${addCharColor === c.hex
                            ? "ring-2 ring-offset-2 ring-[#5B8267] scale-110"
                            : "opacity-80 hover:opacity-100"
                            }`}
                          style={{ backgroundColor: c.hex }}
                          title={c.label}
                        >
                          {addCharColor === c.hex && <Check className="w-3.5 h-3.5 text-white" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 flex justify-end">
                    <button
                      type="button"
                      onClick={handleAddNewCharacter}
                      disabled={!addCharName.trim()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#5B8267] text-white hover:bg-[#4a6b54] disabled:opacity-50 transition-colors shadow-xs cursor-pointer w-full sm:w-auto justify-center"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Thêm nhân vật vào kịch bản</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Bottom Close Button */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <span className="text-slate-400 hidden sm:inline">
                💡 Thay đổi về nhân vật sẽ được áp dụng ngay vào bộ lọc và kịch bản phân vai.
              </span>
              <button
                type="button"
                onClick={() => setIsCharModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer ml-auto"
              >
                Hoàn tất &amp; Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Suspense Boundary Export ─────────────────────────────────────────────────

function StudioLoadingSkeleton() {
  return (
    <div className="w-full space-y-6 text-slate-800 dark:text-slate-100 animate-pulse">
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

export default function CuratorStudioWorkspacePage() {
  return (
    <Suspense fallback={<StudioLoadingSkeleton />}>
      <CuratorStudioWorkspaceContent />
    </Suspense>
  );
}
