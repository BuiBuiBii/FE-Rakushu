export type OovStatus = "pending" | "in_review" | "approved" | "rejected";

export type OovConfidenceLevel = "high" | "medium" | "low";

export type JapanesePartOfSpeech =
  | "i_adjective"     // 形容詞 (Tính từ đuôi い)
  | "na_adjective"    // 形容動詞 (Tính từ đuôi な)
  | "noun"            // 名詞 (Danh từ)
  | "godan_verb"      // 五段動詞 (Động từ nhóm 1)
  | "ichidan_verb"    // 一段動詞 (Động từ nhóm 2)
  | "suru_verb"       // サ変 (Động từ nhóm 3)
  | "adverb"          // 副詞 (Phó từ)
  | "interjection"    // 感動詞 (Thán từ / Từ cảm thán)
  | "slang_phrase"    // スラング・連語 (Cụm từ lóng)
  | "other";

export interface OovContextSentence {
  sentenceJa: string;
  sentenceVi: string;
  targetToken: string;
  timestamp: string;
  timeInSeconds: number;
}

export interface OovCandidate {
  id: string;
  token: string;              // Từ gốc bóc tách từ video (ví dụ: チルい, エモい)
  dictionaryForm: string;     // Dạng nguyên thể (Lemma)
  reading: string;            // Cách đọc Hiragana/Katakana (ví dụ: ちるい)
  romaji: string;             // Phiên âm Latin (ví dụ: chirui)
  partOfSpeech: JapanesePartOfSpeech;
  vietnameseMeaning: string;  // Nghĩa tiếng Việt chuẩn
  confidenceScore: number;    // Độ tin cậy AI (0.00 -> 1.00)
  confidenceLevel: OovConfidenceLevel;
  occurrences: number;        // Tần suất xuất hiện trên các video
  status: OovStatus;
  
  // Nguồn ngữ cảnh đa phương tiện
  videoId: string;
  videoTitle: string;
  videoChannel?: string;
  context: OovContextSentence;
  audioSnippetUrl?: string;
  frameSnapshotUrl?: string;

  // Thẩm định ngôn ngữ học
  jlptEquivalent?: "N5" | "N4" | "N3" | "N2" | "N1" | "none";
  tags: string[];             // ví dụ: ["Slang", "Gen Z", "Anime", "Vlog", "Youth"]
  nuanceNotes?: string;       // Ghi chú sắc thái ngữ cảnh (khi nào nên dùng)
  curatedBy?: string;         // Tên Curator đã duyệt
  curatedAt?: string;
  rejectionReason?: string;

  // Metadata theo bảng learning_units & Flow 4
  detectionMethod?: "ASR_WHISPER" | "GINZA_NLP" | "HYBRID" | "MANUAL_INPUT";
}

export interface OovMetrics {
  totalPending: number;
  aiPrecisionRate: number;      // Tỷ lệ % (vd: 88.5%)
  approvedThisWeek: number;
  asrArtifactsFiltered: number; // Lỗi nghe nhầm của Whisper đã lọc bỏ
}

export interface OovFilterState {
  searchQuery: string;
  status: "all" | OovStatus;
  confidence: "all" | OovConfidenceLevel;
  sortBy: "date_desc" | "confidence_desc" | "frequency_desc";
}

// ==========================================
// Kho từ điển bổ sung & Tri thức hệ thống (Knowledge Base)
// ==========================================
export type KnowledgeType = "vocabulary" | "slang" | "grammar_pattern" | "idiom";

export interface CustomDictionaryExample {
  sentenceJa: string;
  sentenceVi: string;
  sourceTitle?: string;
  timestamp?: string;
}

export interface CustomDictionaryEntry {
  id: string;
  token: string;              // Kanji / Katakana (ví dụ: チルい)
  reading: string;            // Hiragana / Furigana (ví dụ: ちるい)
  romaji: string;             // Phiên âm Latin (ví dụ: chirui)
  partOfSpeech: JapanesePartOfSpeech;
  knowledgeType?: KnowledgeType; // vocabulary, slang, grammar_pattern, idiom (bảng linguistic_knowledges)
  vietnameseMeaning: string;  // Nghĩa tiếng Việt chuẩn
  additionalMeanings?: string[]; // Hỗ trợ 1 từ có nhiều nghĩa (bảng knowledge_meanings 1-N)
  tags: string[];             // ["Slang", "Gen Z", "Anime", ...]
  jlptEquivalent?: "N5" | "N4" | "N3" | "N2" | "N1" | "none";
  lookupCount: number;        // Số lượt học viên đã tra cứu trên video
  occurrences: number;        // Số lượng video có xuất hiện từ này
  examples: CustomDictionaryExample[];
  nuanceNotes?: string;       // Ghi chú ngữ cảnh / sắc thái
  curatedBy: string;          // Curator thẩm định
  curatedAt: string;          // Ngày phê duyệt
  status: "active" | "archived";
}

export interface DictionaryMetrics {
  totalEntries: number;           // Tổng số từ vựng trong kho
  totalLearnerLookups: number;    // Lượt tra cứu tích lũy từ học viên
  mostSearchedWord: {
    token: string;
    reading: string;
    count: number;
  };
  fts5SyncStatus: "synced" | "syncing" | "pending";
  fts5LatencyMs: number;          // Tốc độ tra cứu FTS5 (vd: 145ms)
}

export interface DictionaryFilterState {
  searchQuery: string;
  selectedTag: "all" | string;
  partOfSpeech: "all" | JapanesePartOfSpeech;
  knowledgeType?: "all" | KnowledgeType;
  sortBy: "lookups_desc" | "date_desc" | "alpha_asc";
}

// ==========================================
// 3. LEARNER SUBTITLE REPORTS & MODERATION
// ==========================================

export type SubtitleReportCategory =
  | "wrong_spelling"         // Sai chính tả / Kanji
  | "mistranslation"         // Dịch sai nghĩa / Sắc thái
  | "timing_mismatch"        // Lệch thời gian phát âm / Video
  | "grammar_error"          // Lỗi ngữ pháp / Kính ngữ
  | "inappropriate_context"  // Không phù hợp bối cảnh / Quá thô tục
  | "other";                 // Khác

export type SubtitleReportStatus = "pending" | "accepted" | "rejected" | "in_review";

export type SubtitleReportPriority = "urgent" | "high" | "medium" | "low";

export interface SubtitleReport {
  id: string;
  videoId: string;
  videoTitle: string;
  videoThumbnail: string;
  videoDurationFormatted: string;
  videoTimestamp: number;          // Vị trí giây trong video (vd: 84.5)
  timestampFormatted: string;      // Vd: "01:24"
  targetToken: string;             // Từ vựng hoặc cụm từ bị báo lỗi (vd: "草生える")
  originalSubtitleJp: string;      // Phụ đề tiếng Nhật hiện tại
  originalSubtitleVn: string;      // Phụ đề tiếng Việt hiện tại
  suggestedCorrectionJp?: string;  // Đề xuất sửa đổi phụ đề tiếng Nhật (tùy chọn)
  suggestedCorrectionVn: string;   // Đề xuất sửa đổi phụ đề tiếng Việt
  reportedReason: string;          // Lời giải thích / Phản ánh của học viên
  reportCategory: SubtitleReportCategory;
  priority: SubtitleReportPriority;
  status: SubtitleReportStatus;
  reporterName: string;
  reporterLevel?: string;          // Vd: "Học viên"
  reporterAvatar?: string;
  upvotesCount: number;            // Số học viên khác cùng đồng tình / bấm +1
  createdAt: string;               // ISO Date string
  reviewedAt?: string;             // ISO Date string
  curatorNotes?: string;           // Ghi chú của Curator khi xử lý
  // Subtitle items sync metadata (ERD table subtitle_items)
  adjustedTimestamp?: number;
  syncStatus?: "synchronized" | "pending_sync";
}

export interface ReportMetrics {
  pendingCount: number;
  acceptedCount: number;
  rejectedCount: number;
  urgentCount: number;
  avgResolutionTimeHours: number;
  acceptanceRatePercent: number;
}

export interface ReportFilterState {
  searchQuery: string;
  category: "all" | SubtitleReportCategory;
  status: "all" | SubtitleReportStatus;
  priority: "all" | SubtitleReportPriority;
  sortBy: "upvotes_desc" | "date_desc" | "priority_desc" | "date_asc";
}

