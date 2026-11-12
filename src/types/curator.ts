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
  categoryCode?: string; // anime, vlog, gaming, business, news, culture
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
// Kho từ điển & Tri thức hệ thống (Knowledge Base)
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
  categoryCode?: string;      // Khóa ngoại thể loại nội dung (anime, vlog, news, drama, lecture)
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

  // Mở rộng phục vụ hiển thị theo Trung tâm kiểm duyệt nội dung (Curator Workspace)
  ticketCode?: string; // vd: "#REP-1024"
  targetSurface?: "BankQuestion" | "LearningUnit" | "Meaning" | "Video" | string;
  errorCategoryCode?: "WrongAnswerKey" | "IncorrectMatching" | "UnclearMeaning" | "CutoffContext" | "TypoOrFormatError" | string;
  targetDetail?: string; // Nội dung lỗi cụ thể
  sourceEntityId?: string; // vd: "2000...0001"
  assignedCurator?: string; // vd: "Minh", "Lan" hoặc null
  questionData?: {
    questionTitle: string;
    options: {
      key: string;
      text: string;
      isCurrentAnswer?: boolean;
      reportedCount?: number;
    }[];
  };
  learnerFeedbacks?: {
    id: string;
    reporterName: string;
    reporterLevel?: string;
    timeFormatted: string;
    comment: string;
    userSelection?: string;
  }[];
  historyTimeline?: {
    id: string;
    timeFormatted: string;
    actionText: string;
  }[];
}

export type ReportTargetSurface = "all" | "BankQuestion" | "LearningUnit" | "Meaning" | "Video";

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
  category: "all" | SubtitleReportCategory | string;
  status: "all" | SubtitleReportStatus | string;
  priority: "all" | SubtitleReportPriority;
  targetSurface?: ReportTargetSurface | string;
  sortBy: "upvotes_desc" | "date_desc" | "priority_desc" | "date_asc";
}

// ==========================================
// 4. LEARNER VIDEO & SUBTITLE STUDIO (Root 1)
// ==========================================

export type UniversalPartOfSpeech =
  | "NOUN"   // Danh từ (Noun)
  | "VERB"   // Động từ (Verb)
  | "ADJ"    // Tính từ (Adjective)
  | "ADV"    // Phó từ (Adverb)
  | "PRON"   // Đại từ (Pronoun)
  | "PROPN"  // Danh từ riêng (Proper Noun)
  | "ADP"    // Giới từ / Trợ từ tiếp ngữ (Adposition / Postposition)
  | "AUX"    // Trợ động từ (Auxiliary Verb)
  | "CCONJ"  // Liên từ đẳng lập (Coordinating Conjunction)
  | "SCONJ"  // Liên từ phụ thuộc (Subordinating Conjunction)
  | "PART"   // Tiểu từ / Trợ từ (Particle)
  | "PUNCT"  // Dấu câu (Punctuation)
  | "SYM"    // Ký hiệu (Symbol)
  | "NUM"    // Số từ (Numeral)
  | "INTJ"   // Thán từ (Interjection)
  | "DET"    // Chỉ từ (Determiner)
  | "X";     // Chưa phân loại (Other)

export type DependencyRelationType =
  | "root"    // Gốc vị ngữ của câu (Vị ngữ chính)
  | "nsubj"   // Chủ ngữ danh từ (Nominal Subject)
  | "obj"     // Tân ngữ trực tiếp (Direct Object)
  | "iobj"    // Tân ngữ gián tiếp (Indirect Object)
  | "obl"     // Bổ ngữ trạng ngữ / Nơi chốn / Đối tượng hướng tới (Oblique)
  | "advmod"  // Trạng từ bổ nghĩa (Adverbial Modifier)
  | "amod"    // Tính từ bổ nghĩa danh từ (Adjectival Modifier)
  | "acl"     // Mệnh đề định ngữ bổ nghĩa cho danh từ (Adnominal Clause)
  | "compound"// Từ ghép (Compound word)
  | "case"    // Trợ từ cách (Case-marking particle, e.g. は, が, を, に)
  | "aux"     // Trợ động từ phụ thuộc (Auxiliary)
  | "mark"    // Dấu hiệu liên từ phụ thuộc (Marker)
  | "cc"      // Liên từ nối (Coordinating conjunction)
  | "conj"    // Thành phần liên hợp (Conjunct)
  | "punct"   // Dấu câu (Punctuation)
  | "other";  // Quan hệ khác

export interface CuratorToken {
  id: string;
  surface: string;            // Mặt chữ hiển thị (vd: 私, 猫, 好き)
  lemma: string;              // Từ nguyên thể từ điển (vd: 私, 猫, 好きだ)
  reading: string;            // Cách đọc Katakana/Hiragana (vd: わたし, ねこ, すき)
  furigana?: string;          // Chuỗi Furigana hiển thị trên chữ Hán
  romaji?: string;            // Phiên âm Latin (vd: watashi, neko, suki)
  japanesePos: JapanesePartOfSpeech;  // Từ loại tiếng Nhật truyền thống (名詞, 動詞...)
  universalPos: UniversalPartOfSpeech; // Chuẩn quốc tế UPOS (NOUN, VERB, ADJ...)
  conjunctionCategory?: string; // Nhóm liên từ nếu có (接続詞)
  jlptLevel?: "N5" | "N4" | "N3" | "N2" | "N1";
  vietnameseMeaning?: string; // Nghĩa tiếng Việt ngắn gọn
  isOov?: boolean;            // Cờ đánh dấu từ mới ngoài từ điển chuẩn
  tokenIndex: number;         // Thứ tự từ trong Bunsetsu
}

export interface CuratorBunsetsu {
  id: string;
  index: number;              // Thứ tự cụm trong câu (0, 1, 2...)
  surfaceText: string;        // Toàn bộ cụm (vd: 私は, 猫が, 好きです)
  tokens: CuratorToken[];     // Danh sách từ tố bóc tách
  dependencyHeadIndex: number;// Chỉ số cụm cha mà cụm này phụ thuộc vào (-1 nếu là ROOT)
  dependencyRelation: DependencyRelationType; // Quan hệ cú pháp (nsubj, obj, root...)
  isRoot?: boolean;           // true nếu là gốc của câu
}

/**
 * Đại diện cho một nhân vật người nói trong video (phục vụ chia vai luyện nói - Imitation / Collaborative Shadowing)
 */
export interface CharacterSpeaker {
  id: string; // vd: "char-1" hoặc transcriptSpeakerId
  label?: string | null; // Nhãn giọng nói gốc (vd: "spk_0", "spk_1", "An", "Hoàn")
  speakerId?: string | null; // ID người nói hệ thống (Speaker.id)
  name: string; // vd: "Uzumaki Naruto"
  japaneseName?: string; // vd: "うずまきナルト"
  avatarUrl?: string;
  badgeColor: string; // Mã màu nhận diện nhân vật (vd: "#E8A33D" cho Naruto, "#2E90D9" cho Sasuke)
  themeColor?: string; // Mã màu sắc thương hiệu / chủ đạo của nhân vật
  gender?: "male" | "female" | "other";
  linesCount?: number; // Số câu thoại đã gán
}

export type ImitationReadinessStatus = "not_configured" | "in_progress" | "ready";

export interface CuratorSubtitleCue {
  id: string;
  cueIndex: number;
  startTime: number;          // Mốc bắt đầu (giây, vd: 12.350)
  endTime: number;            // Mốc kết thúc (giây, vd: 15.820)
  duration: number;           // endTime - startTime
  textJa: string;             // Câu tiếng Nhật hoàn chỉnh
  textVi: string;             // Bản dịch tiếng Việt chuẩn
  bunsetsuList: CuratorBunsetsu[]; // Danh sách các cụm Bunsetsu
  hasTimingIssue?: boolean;   // Cờ cảnh báo lệch sóng âm hoặc chồng lấn
  confidenceScore?: number;   // Độ tin cậy Whisper ASR (0.00 -> 1.00)
  isEdited?: boolean;         // Đã được Curator chỉnh sửa thủ công
  speakerId?: string;         // Khóa ngoại liên kết với CharacterSpeaker
  isLearningUnit?: boolean;   // Đã duyệt làm Đơn vị Học tập (Learning Unit cho Flashcard)
}

export interface VideoKeyframe {
  timestamp: number;
  imageUrl: string;
  label?: string;
}

export interface VideoMediaAssets {
  videoSourceUrl: string;     // URL video gốc MP4/WebM
  audioTrackUrl: string;      // URL audio sạch tách riêng 16kHz WAV mono cho Whisper
  waveformPeaks: number[];    // Mảng dữ liệu biên độ sóng âm (0.0 -> 1.0)
  waveformDuration: number;   // Tổng thời lượng audio (giây)
  keyframes: VideoKeyframe[]; // Ảnh chụp keyframe tại các mốc giây
  fileSizeBytes?: number;
  audioChannels?: number;     // 1 (mono)
  sampleRateHz?: number;      // 16000
}

export type LearnerVideoStatus =
  | "pending"       // Chờ duyệt / Vừa tải lên
  | "processing"    // AI Whisper & GiNZA đang phân tích
  | "in_review"     // Curator đang kiểm định
  | "approved"      // Đã duyệt & Phát hành cho học viên
  | "rejected";     // Từ chối (Lỗi bản quyền, chất lượng kém)

export interface LearnerVideo {
  id: string;
  title: string;
  description?: string;
  thumbnailUrl: string;
  durationSeconds: number;
  durationFormatted: string;  // Vd: "03:45"
  status: LearnerVideoStatus;

  // Thể loại & Trình độ
  categoryId: string;         // Khóa ngoại ContentCategory (vd: "anime", "news", "vlog")
  categoryName: string;
  proficiencyLevel: "N5" | "N4" | "N3" | "N2" | "N1";

  // Người đăng (Learner)
  uploaderId: string;
  uploaderName: string;
  uploaderAvatar?: string;
  createdAt: string;
  updatedAt: string;

  // Thống kê & Kiểm định
  totalCues: number;
  totalTokens: number;
  cuesNeedingReview: number;  // Số câu có cảnh báo lệch nhịp hoặc OOV
  curatedBy?: string;
  curatedAt?: string;

  // Dữ liệu chi tiết đa phương tiện & phụ đề
  mediaAssets?: VideoMediaAssets;
  cues?: CuratorSubtitleCue[];

  // Kịch bản luyện nói (Imitation) & Đơn vị học tập (Flashcard)
  imitationStatus?: ImitationReadinessStatus;
  characterSpeakers?: CharacterSpeaker[];
  learningUnitsCount?: number;
}

export interface LearnerVideoMetrics {
  totalVideos: number;
  pendingReview: number;
  timingIssuesCount: number;
  approvedCount: number;
  avgCuratingTimeMinutes: number;
}

export interface LearnerVideoFilterState {
  searchQuery: string;
  status: "all" | LearnerVideoStatus;
  categoryId: "all" | string;
  proficiencyLevel: "all" | "N5" | "N4" | "N3" | "N2" | "N1";
  sortBy: "date_desc" | "duration_desc" | "issues_desc" | "date_asc";
}



/**
 * Represents a content category such as anime, news, vlog, or business.
 */
export interface ContentCategory {
  id: string;
  /** Short code identifier, e.g. "anime", "news" */
  code: string;
  nameJa: string;
  nameVi: string;
  description?: string;
  /** Display order priority, 0 is highest */
  displayOrder?: number;
  /** Hex or CSS color for badge */
  badgeColor: string;
  /** Icon name or URL */
  icon: string;
  activePoliciesCount: number;
  totalVideosCount: number;
  createdAt: string;
  updatedAt: string;
}

/** Supported ASR model identifiers. */
export type AsrModelType = "whisper-large-v3" | "whisper-medium" | "faster-whisper-japanese";

/** Configuration for an ASR model. */
export interface AsrModelConfig {
  modelType: AsrModelType;
  temperature: number;
  initialPrompt: string;
  noSpeechThreshold: number;
  language: "ja";
}

/** Tokenizer engine options. */
export type TokenizerEngine = "ginza-electra" | "sudachi-py";
/** Tokenizer split mode options. */
export type SplitMode = "A" | "B" | "C";
/** Configuration for the NLP tokenizer. */
export interface NlpTokenizerConfig {
  engine: TokenizerEngine;
  splitMode: SplitMode;
  includeFurigana: boolean;
  enableRomaji: boolean;
}

/** Processing policy linking a category with ASR/NLP settings. */
export interface ProcessingPolicy {
  id: string;
  name: string;
  categoryId: string;
  asrConfig: AsrModelConfig;
  nlpConfig: NlpTokenizerConfig;
  slangSensitivity: "low" | "medium" | "high";
  targetProficiency: "all" | "N5" | "N4" | "N3" | "N2" | "N1";
  isDefault: boolean;
  status: "active" | "draft" | "archived";
}


/** Mapping between a policy and a knowledge type. */
export interface PolicyKnowledgeMapping {
  id: string;
  policyId: string;
  knowledgeType: KnowledgeType;
  priorityOrder: number;
  isEnabled: boolean;
}

/** Summary statistics for dashboard KPI cards – category level. */
export interface CategoryMetrics {
  totalVideos: number;
  activePolicies: number;
  pendingVideos: number;
}

/** Summary statistics for dashboard KPI cards – policy level. */
export interface PolicyMetrics {
  totalVideos: number;
  pendingApproval: number;
  approvedVideos: number;
}

/** Filter state for categories & policies page. */
export interface CategoryFilterState {
  /** Text entered in the search box. */
  searchQuery: string;
  /** Category status filter. */
  status: "all" | "active" | "draft" | "archived";
  /** Optional filter for policy status. */
  policyStatus?: "all" | "active" | "draft" | "archived";
}

// ═══════════════════════════════════════════════════════════════════════════════
// ─── LINGUISTICS & MASTER DATA TYPES (Flow 4 - Stage 4) ──────────────────────
// ═══════════════════════════════════════════════════════════════════════════════

export type JlptLevel = "N5" | "N4" | "N3" | "N2" | "N1";
export type CefrLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

/** Standard language proficiency benchmark record (JLPT & CEFR mapping). */
export interface ProficiencyLevelRecord {
  id: string;
  jlptLevel: JlptLevel;
  cefrEquivalent: CefrLevel;
  title: string;
  descriptionVi: string;
  descriptionJa: string;
  targetVocabCount: number;
  targetKanjiCount: number;
  grammarPointsCount: number;
  recommendedAudioSpeedWpm: number;
  requiredImmersionHours?: number;
  requiredShadowingCount?: number;
  learnerCount?: number;
  status: "active" | "draft" | "deprecated";
  canDoStatements: string[];
}

/** Universal Dependencies POS tags standard. */
export type UniversalPosTag =
  | "NOUN"
  | "PROPN"
  | "VERB"
  | "ADJ"
  | "ADV"
  | "PRON"
  | "DET"
  | "ADP"
  | "AUX"
  | "CCONJ"
  | "SCONJ"
  | "NUM"
  | "PART"
  | "INTJ"
  | "PUNCT"
  | "SYM"
  | "X";

/** Japanese morphological Part-of-Speech tag (UniDic / GiNZA to UPOS). */
export interface JapanesePosRecord {
  id: string;
  tagJa: string;
  subCategoryJa?: string;
  romaji: string;
  vietnameseName: string;
  description: string;
  uposEquivalent: UniversalPosTag;
  ginzaSudachiCode: string;
  exampleTokens: string[];
  status: "active" | "review";
}

/** Discourse relation classification for Japanese conjunctions (接続詞). */
export type ConjunctionDiscourseType =
  | "junsetsu"     // 順接 (Nguyên nhân - Kết quả)
  | "gyakusetsu"   // 逆接 (Tương phản - Đối lập)
  | "heiretsu"     // 並列 (Liệt kê đồng đẳng)
  | "ruika"        // 累加 (Bổ sung - Gia tăng)
  | "sentaku"      // 選択 (Lựa chọn)
  | "setsumei"     // 説明 (Giải thích - Bổ nghĩa)
  | "tenkan";      // 転換 (Chuyển ý - Đổi đề tài)

/** Japanese conjunction entry with pedagogical nuance. */
export interface JapaneseConjunctionRecord {
  id: string;
  token: string;
  reading: string;
  romaji: string;
  discourseType: ConjunctionDiscourseType;
  jlptLevel: JlptLevel;
  vietnameseMeaning: string;
  usageNuance: string;
  exampleSentenceJa: string;
  exampleSentenceVi: string;
  frequencyRank: number;
  status: "active" | "draft";
}

/** Dependency syntax grammar relation record (Universal Dependencies v2). */
export interface DependencyRelationRecord {
  id: string;
  depRel: string;
  nameVi: string;
  nameJa: string;
  category: "core_argument" | "non_core_dependent" | "nominal_dependent" | "clause_dependent" | "other";
  descriptionVi: string;
  exampleJa: string;
  headToken: string;
  dependentToken: string;
  direction: "left_to_right" | "right_to_left";
  status: "standard" | "extended";
}

/** Unified filter state across linguistics master data tables. */
export interface LinguisticsFilterState {
  searchQuery: string;
  levelFilter: "all" | JlptLevel;
  typeFilter: string;
  status: "all" | "active" | "draft" | "review";
}

/** KPI summary metrics for linguistic standards hub. */
export interface LinguisticsMetrics {
  totalProficiencyLevels: number;
  totalPosTags: number;
  totalConjunctions: number;
  totalDependencyRelations: number;
  standardizedCoverageRate: number;
}

