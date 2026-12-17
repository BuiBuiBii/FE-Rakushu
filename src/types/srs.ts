export type SM2Grade = "again" | "hard" | "good" | "easy";

export interface SM2Option {
  grade: SM2Grade;
  label: string;
  interval: string;
  variant: "rose" | "amber" | "emerald" | "sky";
}

export interface FlashcardItem {
  id: string;
  word: string;
  reading: string;
  meaning: string;
  exampleSentence?: string;
  exampleSentenceVi?: string;
  partOfSpeech?: string;
  videoId?: string;
  timestamp: string; // e.g. "00:06"
  nextReview: string; // e.g. "Today"
  reviewCount: number; // e.g. 2
  repetitionTimes: number;
}

export interface SrsSessionStats {
  currentIndex: number;
  totalCards: number;
  reviewedCount: number;
  againCount: number;
  goodCount: number;
  easyCount: number;
}

export type QuizOriginType = "saved_phrase" | "ai_qa";

export interface QuizOriginContext {
  videoId: string;
  videoTitle: string;
  timestamp: string; // e.g. "02:45"
  timestampSeconds?: number;
  startTimeSeconds?: number;
  endTimeSeconds?: number;
  videoThumbnail?: string;
  videoSrc?: string;
  savedText: string; // The phrase or subtitle line
  targetWord?: string;
  aiUserQuery?: string; // If from AI Q&A: learner's question
  aiSummaryExplanation?: string; // AI's previous answer in chat
}

export interface QuizOption {
  id: string;
  text: string;
  subText?: string; // Romaji or nuance note
}

export interface SM2ItemState {
  repetitions: number;
  easeFactor: number; // starts at 2.5
  intervalDays: number;
  retentionScore: number; // 0 - 100%
  lapses?: number;
  lastReviewedDate?: string;
  nextReviewDate?: string;
}

export interface QuizPastMistakeHistory {
  hasPastMistake: boolean;
  lastAttemptDate: string; // e.g. "20/09/2026"
  previousWrongOptionText?: string;
  historyNote: string; // "Hồi xưa bạn cũng từng chọn nhầm câu này nè..."
  successOvercomeNote?: string; // "Lần này bạn đã vượt qua bẫy câu này thành công!"
}

export interface QuizItemFlashcard {
  id?: string;
  word: string;
  reading: string;
  romaji: string;
  meaning: string;
  partOfSpeech?: string;
  jlptLevel?: string;
  tags?: string[];
  exampleSentenceJp?: string;
  exampleSentenceVi?: string;
  videoTitle?: string;
  timestamp?: string;
  videoThumbnail?: string;
}

export interface SrsQuizQuestion {
  id: string;
  bankQuestionId?: string;
  title: string;
  question: string;
  questionType?: string;
  questionTypeName?: string | null;
  answerMode?: "MultipleChoice" | "Typing" | null;
  kanjiWord?: string;
  reading?: string;
  /** (SRS 2.0) Đánh dấu từ vựng chưa có câu hỏi chính thức trong ngân hàng đề, đang chờ Curator biên soạn */
  isSkipped?: boolean;
  originType: QuizOriginType;
  originContext: QuizOriginContext;
  options: QuizOption[];
  correctOptionId: string;
  adaptiveFeedback: {
    correctTitle: string;
    correctExplanation: string;
    wrongExplanation: string;
    nativeProTip: string;
    usageExampleJp: string;
    usageExampleVi: string;
    aiFeedback?: string | null;
    baseExplanation?: string | null;
    isPendingAiEvaluation?: boolean;
    pastMistakeHistory?: QuizPastMistakeHistory;
  };
  itemFlashcard?: QuizItemFlashcard;
  sm2State: SM2ItemState;
  imageUrl?: string;
  audioUrl?: string;
  videoUrl?: string;
  mediaUrl?: string | null;
  mediaType?: string;
  mediaMetadata?: any;
  startTimeSeconds?: number;
  endTimeSeconds?: number;
  audioDurationSeconds?: number;
}

export interface QuizSessionResult {
  totalQuestions: number;
  status?: string;
  isExpired?: boolean;
  answeredQuestions?: number;
  totalAttemptQuestions?: number;
  dueReviewedCount?: number;
  isEvaluated?: boolean;
  aiEvalTimedOut?: boolean;
  correctCount: number;
  accuracyRate: number; // e.g. 80%
  xpEarned: number;
  solidifiedCount: number; // moved to long-term memory
  updatedQuestions: {
    question: SrsQuizQuestion;
    userSelectedId: string;
    isCorrect: boolean;
    previousRetention: number;
    newRetention: number;
    newIntervalDays: number;
  }[];
}

export interface ImmersionSentenceToken {
  kanji?: string;
  ruby?: string; // Furigana reading
  text?: string; // Plain kana or punctuation
  isTargetWord?: boolean;
}

export type FlashcardReviewStatus = "learning" | "completed" | "pending";

export interface VideoContextClip {
  id: string;
  videoId?: string; // Real videoId (UUID)
  videoTitle: string; // e.g. "Jujutsu Kaisen · Tập 2 (00:15 / 23:40)"
  seriesTitle?: string; // e.g. "Jujutsu Kaisen"
  episode?: string; // e.g. "Tập 2"
  videoThumbnail: string;
  videoUrl?: string; // Real video URL from Backend Flashcard Session
  startTimeSeconds?: number; // Start time in seconds (e.g. 15.2)
  endTimeSeconds?: number; // End time in seconds (e.g. 18.4)
  startTokenIndex?: number | null; // Target word start token index
  endTokenIndex?: number | null; // Target word end token index
  sourceType?: "anime" | "news" | "drama" | "vlog";
  characterSpeaker?: string; // e.g. "Gojo Satoru"
  clipInterval: string; // e.g. "Clip 00:14 - 00:18"
  timestamp: string; // e.g. "00:15"
  loopStart: string; // e.g. "00:15.2"
  loopEnd: string; // e.g. "00:18.4"
  subtitleJp: string; // Full Japanese sentence
  sentenceTokens: ImmersionSentenceToken[];
  sentenceRomaji: string;
  sentenceVi: string;
  grammarPoint?: string;
  originalSentence?: string;
  translatedSentence?: string;
  transcriptSegmentId?: string;
  learningUnitId?: string;
}

export interface ImmersionFlashcard {
  id: string;
  cardIndex: string; // e.g. "01"
  romaji: string; // e.g. "Jikan no mondai"
  word: string; // e.g. "時間の問題"
  reading: string; // e.g. "じかんのもんだい"
  meaning: string; // e.g. "Vấn đề thời gian"
  status: FlashcardReviewStatus;
  statusLabel?: string; // e.g. "ĐANG HỌC", "HOÀN THÀNH"
  rating?: "Forgot" | "Hard" | "Easy";
  clipInterval: string; // e.g. "Clip 00:14 - 00:18"
  timestamp: string; // e.g. "00:15"
  loopStart: string; // e.g. "00:15.2"
  loopEnd: string; // e.g. "00:18.4"
  videoTitle: string; // e.g. "Jujutsu Kaisen · Tập 2 (00:15 / 23:40)"
  videoThumbnail: string;
  videoUrl?: string; // Real video URL from Backend Flashcard Session
  startTimeSeconds?: number;
  endTimeSeconds?: number;
  startTokenIndex?: number | null;
  endTokenIndex?: number | null;
  subtitleJp: string; // e.g. "soiu koto ni naru to, jikan no mondai dakede iito omouyo."
  sentenceTokens: ImmersionSentenceToken[];
  sentenceRomaji: string;
  sentenceVi: string;
  grammarPoint?: string; // e.g. "[〜になると]"
  deckName?: string; // e.g. "Mẫu câu N3 - Hội thoại Anime"
  videoClips?: VideoContextClip[]; // Collection of authentic videos featuring this word
  sm2State?: SM2ItemState;
}

export type SrsDueStatus = "due_today" | "overdue" | "learning" | "solidified";

export interface SavedSrsWord {
  id: string;
  word: string; // e.g. "時間の問題"
  reading: string; // e.g. "じかんのもんだい"
  romaji: string; // e.g. "Jikan no mondai"
  meaning: string; // e.g. "Vấn đề thời gian"
  videoId: string;
  videoTitle: string; // e.g. "Jujutsu Kaisen · Tập 2"
  timestamp: string; // e.g. "00:15"
  videoThumbnail: string;
  videoUrl?: string;
  videoCount?: number; // Total video appearances in immersion library
  videoClips?: VideoContextClip[]; // Collection of video clips
  savedOrigin: "saved_phrase" | "ai_qa";
  savedDate: string; // e.g. "2026-09-20"
  savedAt?: string; // ISO timestamp chuẩn từ Backend e.g. "2026-11-13T02:53:33.03076Z"
  dueAt?: string; // Mốc thời gian đến hạn ôn tập SM-2 chuẩn (ISO)
  sm2State: SM2ItemState;
  isDue: boolean; // Calculated from SM-2 retention & nextReviewDate
  dueStatus: SrsDueStatus;
  dueText: string; // e.g. "Hôm nay (Due today)", "Quá hạn 1 ngày"
  tags: string[]; // e.g. ["N3", "Anime", "Hội thoại"]
  status?: string; // Trạng thái thẻ từ vựng từ Backend: "Active" | "Suspended" | "Learning" | "Review"
  flashcardId?: string;
  quizQuestionId?: string;
  recentEncounterCount?: number; // Số lần nghe thấy trong video 7 ngày qua (Case 2)
  isRevoked?: boolean;
  isKnowledgeUnitActive?: boolean;
  jlptLevel?: string | null;
  knowledgeType?: string | null;
  knowledgeCollectionId?: string | null;
  knowledgeCollectionCode?: string | null;
  knowledgeCollectionName?: string | null;
}
