import { FlashcardItem, SM2Option } from "@/types/srs";

export const SM2_RATING_OPTIONS: SM2Option[] = [
  {
    grade: "again",
    label: "Quên",
    interval: "< 10 phút",
    variant: "rose",
  },
  {
    grade: "hard",
    label: "Khó",
    interval: "1 ngày",
    variant: "amber",
  },
  {
    grade: "good",
    label: "Tốt",
    interval: "3 ngày",
    variant: "emerald",
  },
  {
    grade: "easy",
    label: "Dễ",
    interval: "6 ngày",
    variant: "sky",
  },
];

export const MOCK_FLASHCARDS_DECK: FlashcardItem[] = [
  {
    id: "card-1",
    word: "遅刻しちゃう",
    reading: "ちこくしちゃう",
    meaning: "Gonna end up being late (unintended result) / Sẽ bị muộn mất (ngoài ý muốn)",
    exampleSentence: "「やばい、遅刻しちゃう！」",
    exampleSentenceVi: "Thôi chết rồi, muộn mất thôi!",
    partOfSpeech: "Động từ (Verb - Thể te shimau rút gọn)",
    timestamp: "00:06",
    nextReview: "Today",
    reviewCount: 2,
    repetitionTimes: 2,
    videoId: "japanese-absolute-beginners",
  },
  {
    id: "card-2",
    word: "めっちゃ",
    reading: "めっちゃ",
    meaning: "Insanely; super; ridiculously (colloquial) / Cực kỳ, siêu (khẩu ngữ)",
    exampleSentence: "「今日のラーメン、めっちゃ美味しかった！」",
    exampleSentenceVi: "Bát mì ramen hôm nay siêu ngon luôn!",
    partOfSpeech: "Phó từ (Adverb - Slang)",
    timestamp: "00:11",
    nextReview: "Today",
    reviewCount: 1,
    repetitionTimes: 1,
    videoId: "everyday-japanese-conversation",
  },
  {
    id: "card-3",
    word: "天気",
    reading: "てんき",
    meaning: "Weather; fair weather / Thời tiết, trời đẹp",
    exampleSentence: "「明日はいい天気になるでしょう。」",
    exampleSentenceVi: "Ngày mai trời chắc sẽ đẹp đấy.",
    partOfSpeech: "Danh từ (Noun)",
    timestamp: "00:02",
    nextReview: "Today",
    reviewCount: 3,
    repetitionTimes: 3,
    videoId: "japanese-greetings-phrases",
  },
];

