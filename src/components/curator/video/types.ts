import { CharacterSpeaker, ImitationReadinessStatus } from "@/types/curator";
import { VideoContentCategory } from "@/types/video-api";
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

export type { CharacterSpeaker, ImitationReadinessStatus, TranscriptItem, TranscriptLineDetail };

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
  speakerName?: string; // Tên hiển thị người nói (CharacterSpeaker.name)
  isLearningUnit?: boolean; // Đạt chuẩn & Đã duyệt làm Đơn vị Học tập Flashcard
  isOovPinned?: boolean; // Đã được ghim từ OOV vào hàng đợi
  pinnedOovToken?: string; // Mặt chữ từ vựng OOV đã ghim
  transcriptItems?: TranscriptItem[];
  originalSegment?: TranscriptLineDetail;
  learningUnits?: TranscriptLearningUnit[];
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
  category: string;
  contentCategory?: VideoContentCategory | null;
  contentCategoryId?: string;
  contentCategoryName?: string;
  proficiency: "N5" | "N4" | "N3" | "N2" | "N1";
  status: "draft" | "importing" | "moderating" | "pending" | "processing" | "reviewing" | "approved" | "rejected" | "archived";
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
  isTranscriptReviewed?: boolean;
}

// ─── Default Fallback Schemas ────────────────────────────────────────────────

export const DEFAULT_MEDIA_METADATA: MediaAssetMetadata = {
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
  cdnEdgeNode: "sin1-edge-03.rakushu.io",
  etagChecksum: "e4d909c290d0fb1ca068ffaddf22cbd0",
};

export const DEFAULT_POLICY_INFO: ProcessingPolicyInfo = {
  policyCode: "POL-ANIME-N5N4-V2",
  policyName: "Chính sách Anime & Đời sống (Tối ưu JLPT N5-N4)",
  categoryCode: "CAT-ANIME",
  categoryNameJa: "アニメ・日常会話",
  categoryNameVi: "Anime & Hội thoại thường ngày",
  asrEngine: "OpenAI Whisper Large-v3 (Fine-tuned Japanese Core)",
  asrTemperature: 0.0,
  asrBeamSize: 5,
  initialPrompt: "日本語の自然な会話、アニメのセリフ、くだけた表現、敬語表現を含む。",
  vadFilter: "Silero VAD v4.0 (Min silence: 320ms, Speech pad: 80ms)",
  fastDtwLatency: "14ms (Dynamic Time Warping Audio-to-Phoneme)",
  nlpEngine: "GiNZA v5.1 + spaCy 3.7 (SudachiPy Universal Dependencies)",
  tokenizer: "SudachiPy (Mode C - Đơn vị từ vựng hoàn chỉnh)",
  dictionary: "SudachiDict-core 20240409 + Rakushu IT Domain Jargon",
  furiganaEngine: "Rakushu Furigana Generator (Kanji-to-Hiragana strict ruby)",
  bunsetsuChunker: "GiNZA Bunsetsu Chunking Engine (Mẫu câu cơ bản)",
  slangSensitivity: "Cao",
  dialectHandling: "Nhận diện phương ngữ Kansai / Kantō và quy chuẩn Romaji",
  profanityFilter: "Bật (Kiểm duyệt từ ngữ nhạy cảm & bạo lực)",
};

export const DEFAULT_TIMELINE_STEPS: ProcessingTimelineStep[] = [
  {
    id: "step-1",
    title: "1. Trích xuất âm thanh & Chuyển đổi VAD",
    time: "00:00:03",
    status: "completed",
    detail: "Tách kênh WAV 16kHz mono, phát hiện 16 khoảng lặng qua Silero VAD",
  },
  {
    id: "step-2",
    title: "2. Nhận dạng tiếng nói tự động (Whisper ASR)",
    time: "00:00:11",
    status: "completed",
    detail: "Whisper Large-v3 sinh 20 câu phụ đề, độ tin cậy trung bình 98.6%",
  },
  {
    id: "step-3",
    title: "3. Đồng bộ mốc thời gian âm thanh (FastDTW)",
    time: "00:00:15",
    status: "completed",
    detail: "Độ trễ trung bình 14ms, không phát hiện hiện tượng trượt mốc quá 300ms",
  },
  {
    id: "step-4",
    title: "4. Phân tích ngữ pháp Bunsetsu & Tạo Furigana (GiNZA NLP)",
    time: "00:00:22",
    status: "completed",
    detail: "Phân tách 42 đoản ngữ Bunsetsu, gán nhãn 98 token với SudachiPy Mode C",
  },
  {
    id: "step-5",
    title: "5. Kiểm định chất lượng Curator (Studio Workspace)",
    time: "Hiện tại",
    status: "in_progress",
    detail: "Curator đang kiểm tra đồng bộ, gán vai nhân vật và thẩm định Đơn vị Học tập",
  },
];

export const DEFAULT_LINGUISTIC_METRICS: LinguisticMetrics = {
  totalTokens: 98,
  totalBunsetsu: 42,
  speechRateCpm: 260,
  vocabularyJlptRatio: {
    n5: 68,
    n4: 24,
    n3: 8,
  },
  driftIssuesCount: 0,
};

export const PALETTE_COLORS = [
  { hex: "#E8A33D", label: "Akane Cam" },
  { hex: "#2E90D9", label: "Aoi Lam" },
  { hex: "#5B8267", label: "Matcha Lục" },
  { hex: "#9333EA", label: "Murasaki Tím" },
  { hex: "#DC2626", label: "Kurenai Đỏ" },
  { hex: "#0D9488", label: "Asagi Ngọc" },
];

export const SPEAKER_INFO_MAP: Record<string, { name: string; jaName: string; color: string; avatarUrl?: string }> = {};

// ─── Format & Helper Functions ───────────────────────────────────────────────

export function formatSecondsToTimestamp(totalSeconds: number): string {
  if (isNaN(totalSeconds) || totalSeconds < 0) return "00:00.00";
  const totalCentiseconds = Math.round(totalSeconds * 100);
  const mins = Math.floor(totalCentiseconds / 6000);
  const secs = Math.floor((totalCentiseconds % 6000) / 100);
  const cs = totalCentiseconds % 100;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

export function formatTime(totalSeconds: number): string {
  if (isNaN(totalSeconds) || totalSeconds < 0) return "00:00";
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function timeSpanToSeconds(timeSpan: string | null | undefined): number {
  if (!timeSpan) return 0;
  const parts = timeSpan.trim().split(":");
  if (parts.length < 3) return 0;
  const hours = parseFloat(parts[0]) || 0;
  const minutes = parseFloat(parts[1]) || 0;
  const seconds = parseFloat(parts[2]) || 0;
  return hours * 3600 + minutes * 60 + seconds;
}

export function katakanaToHiragana(str: string): string {
  return (str || "").replace(/[\u30a1-\u30f6]/g, (c) =>
    String.fromCharCode(c.charCodeAt(0) - 0x60)
  );
}

export function generateFuriganaHtml(bunsetsus: any[]): string {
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

export function buildStudioCharactersFromTranscript(rawItems: any[]): CharacterSpeaker[] {
  const map = new Map<string, CharacterSpeaker>();
  (rawItems || []).forEach((seg) => {
    const rawSpeaker = seg.transcriptSpeaker || seg.speaker;
    const realId =
      rawSpeaker?.id && rawSpeaker.id.length > 10
        ? rawSpeaker.id
        : seg.speakerId && seg.speakerId.length > 10
          ? seg.speakerId
          : null;
    const label = rawSpeaker?.speakerLabel || realId || "spk_0";
    const key = realId || label;
    const hasAssignedName =
      rawSpeaker?.name &&
      rawSpeaker.name !== "Chưa gán vai" &&
      !rawSpeaker.name.toLowerCase().startsWith("spk_");

    if (!map.has(key)) {
      map.set(key, {
        id: realId || label,
        label,
        speakerId: (rawSpeaker as any)?.speakerId || undefined,
        name: hasAssignedName ? rawSpeaker.name : "Chưa gán vai",
        japaneseName: hasAssignedName ? (rawSpeaker?.japaneseName || label) : undefined,
        badgeColor: hasAssignedName ? (rawSpeaker?.themeColor || "#5B8267") : "#94a3b8",
        avatarUrl: hasAssignedName ? (rawSpeaker?.avatarUrl || (rawSpeaker as any)?.avatar || undefined) : undefined,
        gender: "male",
      });
    }
  });
  return Array.from(map.values());
}

export const LOW_CONFIDENCE_THRESHOLD = 0.8;
export const MIN_CONFIDENCE_THRESHOLD = 0.5;
export const MAX_CONFIDENCE_THRESHOLD = 0.8;

export function isPunctuationToken(it: TranscriptItem | any): boolean {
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

/** Kiểm tra câu thoại có ít nhất 1 từ không phải dấu câu có độ tin cậy dưới ngưỡng (mặc định 80%) */
export function hasLowConfidenceToken(
  cue: SubtitleCue,
  threshold = LOW_CONFIDENCE_THRESHOLD
): boolean {
  const items = cue.transcriptItems || cue.originalSegment?.transcriptItems || [];
  return items.some(
    (it) =>
      !isPunctuationToken(it) &&
      typeof it.confidence === "number" &&
      it.confidence < threshold
  );
}

export function cueToTranscriptLineDetail(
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

export function buildStudioCuesFromTranscript(rawItems: any[]): SubtitleCue[] {
  return (rawItems || []).map((rawSeg: any, idx: number) => {
    const seg = normalizeSegmentItem(rawSeg);
    const startTime = timeSpanToSeconds(seg.startTime);
    const endTime = timeSpanToSeconds(seg.endTime);
    const furiganaHtml = generateFuriganaHtml(seg.bunsetsus) || seg.text;
    const speakerId =
      seg.transcriptSpeaker?.speakerLabel ||
      rawSeg.speakerId ||
      seg.transcriptSpeaker?.id ||
      "spk_0";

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

    const learningUnits: TranscriptLearningUnit[] = Array.isArray(seg.learningUnits)
      ? seg.learningUnits.map((lu: any) => ({
        ...lu,
        startTokenIndex: lu.startTokenIndex ?? lu.startIndex,
        endTokenIndex: lu.endTokenIndex ?? lu.endIndex,
      }))
      : [];
    const isLearningUnit = learningUnits.length > 0;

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
      learningUnits,
    };
  });
}

const rawTranscriptItems = (mockTranscriptsData as any)?.items || [];
export const MOCK_TRANSCRIPT_STUDIO_CUES: SubtitleCue[] = buildStudioCuesFromTranscript(rawTranscriptItems);
export const MOCK_TRANSCRIPT_STUDIO_CHARACTERS: CharacterSpeaker[] = buildStudioCharactersFromTranscript(rawTranscriptItems);

export const MOCK_STUDIO_VIDEOS: Record<string, StudioVideo> = {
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
              { surface: "平均", furigana: "へいきん", upos: "NOUN", pos: "名詞", meaningVi: "trung bình" },
              { surface: "株価", furigana: "かぶか", upos: "NOUN", pos: "名詞", meaningVi: "giá cổ phiếu" },
              { surface: "は", furigana: "は", upos: "ADP", pos: "助詞", meaningVi: "thì" },
            ],
            head: "上昇しました",
            relation: "nsubj",
            relationLabelVi: "Chủ ngữ (Subject)",
          },
          {
            id: "b203",
            surface: "上昇しました。",
            tokens: [
              { surface: "上昇", furigana: "じょうしょう", upos: "NOUN", pos: "サ変名詞", meaningVi: "tăng trưởng" },
              { surface: "し", furigana: "し", upos: "AUX", pos: "動詞（する）", meaningVi: "làm/đã" },
              { surface: "ました", furigana: "ました", upos: "AUX", pos: "助動詞", meaningVi: "lịch sự quá khứ" },
              { surface: "。", furigana: "", upos: "PUNCT", pos: "補助記号", meaningVi: "chấm câu" },
            ],
            head: "ROOT",
            relation: "root",
            relationLabelVi: "Vị ngữ chính (Root Predicate)",
          },
        ],
      },
    ],
  },
  v3: {
    id: "v3",
    title: "Tokyo Vlog – Một ngày dạo quanh phố đi bộ Shinjuku",
    description: "Vlog đời sống ghi lại tiếng Nhật giao tiếp tự nhiên của giới trẻ Tokyo khi ăn uống tại Izakaya và mua sắm tại ga Shinjuku.",
    japaneseSnippet: "今日は東京の新宿に来ています。美味しいラーメンを食べに行きましょう。",
    category: "Vlog",
    proficiency: "N4",
    status: "pending",
    thumbnailUrl: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop&q=80",
    durationSeconds: 185,
    durationFormatted: "03:05",
    src: "/sample-video.mp4",
    asrConfidence: 96.8,
    syncLatencyMs: 18,
    uploaderName: "Vũ Thùy Linh",
    uploaderAvatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80",
    uploaderRole: "Học viên N4 Cấp tốc",
    uploaderEmail: "linh.vu@rakushu.edu.vn",
    sourceOrigin: "Tải lên tệp cục bộ (Local MP4 Upload)",
    videoType: "Learner",
    seriesName: "Vlog Đời sống & Du lịch Nhật Bản",
    viewsCount: 920,
    submittedAt: "2 giờ trước",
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
