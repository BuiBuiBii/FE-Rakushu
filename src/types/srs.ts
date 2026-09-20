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
  lastReviewedDate?: string;
  nextReviewDate?: string;
}

export interface SrsQuizQuestion {
  id: string;
  title: string;
  question: string;
  kanjiWord?: string;
  reading?: string;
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
  };
  sm2State: SM2ItemState;
}

export interface QuizSessionResult {
  totalQuestions: number;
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

