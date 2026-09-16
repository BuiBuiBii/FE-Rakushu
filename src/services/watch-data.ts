import { VideoDetail } from "@/types/watch";

export const MOCK_WATCH_VIDEO: VideoDetail = {
  id: "english-podcast-shadowing",
  title: "English Podcast For Shadowing English Speaking Practice w/ Comprehensible Input",
  duration: "16:12",
  durationInSeconds: 972,
  currentTimeInSeconds: 334, // 05:34
  thumbnail:
    "https://lh3.googleusercontent.com/aida/AEtjO1UH-h8Iu6Ugo1wh5YqqP7_9wjx81A7tu-4z5P5kyn0bFbJQB27h0BMy76_BfDfbB3qvc7lgAvzcHRNj92G71LBIZknYFh5QxaBwEV0YjDDV9eDh7hIt5RmtY6ev_053qVmcMHfWjzQ3ADK15RMDEyYjPFfVXL--bxk61tK1OD03uDY-FjAGek2g4qK1KnaqIGyXwNzi26aEvA0sHTpfG9iSm8PLsXYgcCPnzGTZllbFZkm22SurpbY5dBdvUmWDmzJREsZkV-sStA",
  subtitles: [
    {
      id: "sub-1",
      timestamp: "05:22",
      timeInSeconds: 322,
      durationInSeconds: 12,
      japanese: "古い街並みを歩くのが本当に好きです。",
      vietnamese: "Tôi thực sự rất thích đi dạo qua những con phố cổ kính.",
      tokens: [
        { id: "tok-1-1", kanji: "古い", furigana: "ふるい", meaning: "Cũ, cổ kính" },
        { id: "tok-1-2", kanji: "街並みを", furigana: "まちなみを", meaning: "Những con phố" },
        { id: "tok-1-3", kanji: "歩くのが", furigana: "あるくのが", meaning: "Việc đi bộ" },
        { id: "tok-1-4", kanji: "本当に", furigana: "ほんとうに", meaning: "Thật sự" },
        { id: "tok-1-5", kanji: "好きです", furigana: "すきです", meaning: "Rất thích" },
      ],
    },
    {
      id: "sub-2", // Currently playing active subtitle
      timestamp: "05:34",
      timeInSeconds: 334,
      durationInSeconds: 14,
      japanese: "京都の伝統的な街並みが大好きです。",
      vietnamese: "Tôi rất yêu thích những con phố truyền thống của Kyoto.",
      tokens: [
        { id: "tok-2-1", kanji: "京都の", furigana: "きょうと", meaning: "Địa danh cố đô Kyoto" },
        { id: "tok-2-2", kanji: "伝統的な", furigana: "でんとうてき", meaning: "Mang tính truyền thống" },
        { id: "tok-2-3", kanji: "街並みが", furigana: "まちなみ", meaning: "Cảnh quan dãy phố" },
        { id: "tok-2-4", kanji: "大好きです", furigana: "だいすき", meaning: "Rất yêu thích" },
      ],
    },
    {
      id: "sub-3",
      timestamp: "05:48",
      timeInSeconds: 348,
      durationInSeconds: 17,
      japanese: "特に夕暮れ時の祇園は格別に風情がありますね。",
      vietnamese: "Đặc biệt là khu Gion vào lúc hoàng hôn mang một phong vị thật đặc biệt.",
      tokens: [
        { id: "tok-3-1", kanji: "特に", furigana: "とくに", meaning: "Đặc biệt là" },
        { id: "tok-3-2", kanji: "夕暮れ時の", furigana: "ゆうぐれときの", meaning: "Khoảnh khắc hoàng hôn" },
        { id: "tok-3-3", kanji: "祇園は", furigana: "ぎおんは", meaning: "Phố cổ Gion" },
        { id: "tok-3-4", kanji: "格別に", furigana: "かくべつに", meaning: "Đặc biệt khác thường" },
        { id: "tok-3-5", kanji: "風情がありますね", furigana: "ふぜいがありますね", meaning: "Có phong vị thanh nhã" },
      ],
    },
    {
      id: "sub-4",
      timestamp: "06:05",
      timeInSeconds: 365,
      durationInSeconds: 15,
      japanese: "次の目的地に向かってゆっくり進みましょう。",
      vietnamese: "Hãy thong thả di chuyển về phía điểm đến tiếp theo nào.",
      tokens: [
        { id: "tok-4-1", kanji: "次の", furigana: "つぎの", meaning: "Tiếp theo" },
        { id: "tok-4-2", kanji: "目的地に", furigana: "もくてきちに", meaning: "Điểm đến" },
        { id: "tok-4-3", kanji: "向かって", furigana: "むかって", meaning: "Hướng về" },
        { id: "tok-4-4", kanji: "ゆっくり", furigana: "ゆっくり", meaning: "Chầm chậm, thong thả" },
        { id: "tok-4-5", kanji: "進みましょう", furigana: "すすみましょう", meaning: "Cùng tiến bước nào" },
      ],
    },
  ],
};
