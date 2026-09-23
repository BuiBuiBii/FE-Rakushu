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
