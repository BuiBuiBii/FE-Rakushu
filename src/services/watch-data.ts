import { VideoDetail } from "@/types/watch";

export const MOCK_WATCH_VIDEO: VideoDetail = {
  id: "kyoto-traditional-streets",
  title: "【日本語聴解】京都の伝統的な街並みを歩く・自然な会話とシャドーイング練習",
  duration: "16:12",
  durationInSeconds: 972,
  currentTimeInSeconds: 334, // 05:34
  thumbnail:
    "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?q=80&w=1920&auto=format&fit=crop",
  subtitles: [
    {
      id: "sub-1",
      timestamp: "05:22",
      timeInSeconds: 322,
      durationInSeconds: 12,
      japanese: "古い街並みを歩くのが本当に好きです。",
      vietnamese: "Tôi thực sự rất thích đi dạo qua những con phố cổ kính.",
      tokens: [
        { id: "tok-1-1", kanji: "古い", furigana: "ふるい", romaji: "furui", sinoVietnamese: "CỔ", jlpt: "N5", meaning: "Cũ, cổ kính" },
        { id: "tok-1-2", kanji: "街並みを", furigana: "まちなみを", romaji: "machinami o", sinoVietnamese: "NHAI TỊNH", jlpt: "N4", meaning: "Những con phố cổ" },
        { id: "tok-1-3", kanji: "歩くのが", furigana: "あるくのが", romaji: "aruku no ga", sinoVietnamese: "BỘ", jlpt: "N5", meaning: "Việc đi bộ dạo quanh" },
        { id: "tok-1-4", kanji: "本当に", furigana: "ほんとうに", romaji: "hontou ni", sinoVietnamese: "BẢN ĐƯƠNG", jlpt: "N5", meaning: "Thật sự, quả thực" },
        { id: "tok-1-5", kanji: "好きです", furigana: "すきです", romaji: "suki desu", sinoVietnamese: "HẢO", jlpt: "N5", meaning: "Rất thích" },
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
        { id: "tok-2-1", kanji: "京都の", furigana: "きょうとの", romaji: "kyouto no", sinoVietnamese: "KINH ĐÔ", jlpt: "N5", meaning: "Của cố đô Kyoto" },
        { id: "tok-2-2", kanji: "伝統的な", furigana: "でんとうてきな", romaji: "dentouteki na", sinoVietnamese: "TRUYỀN THỐNG ĐÍCH", jlpt: "N4", meaning: "Mang đậm nét truyền thống" },
        { id: "tok-2-3", kanji: "街並みが", furigana: "まちなみが", romaji: "machinami ga", sinoVietnamese: "NHAI TỊNH", jlpt: "N4", meaning: "Cảnh quan dãy phố cổ" },
        { id: "tok-2-4", kanji: "大好きです", furigana: "だいすきです", romaji: "daisuki desu", sinoVietnamese: "ĐẠI HẢO", jlpt: "N5", meaning: "Rất đỗi yêu thích" },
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
        { id: "tok-3-1", kanji: "特に", furigana: "とくに", romaji: "toku ni", sinoVietnamese: "ĐẶC", jlpt: "N4", meaning: "Đặc biệt là" },
        { id: "tok-3-2", kanji: "夕暮れ時の", furigana: "ゆうぐれときの", romaji: "yuugure toki no", sinoVietnamese: "TỊCH MỘ THỜI", jlpt: "N3", meaning: "Khoảnh khắc hoàng hôn buông xuống" },
        { id: "tok-3-3", kanji: "祇園は", furigana: "ぎおんは", romaji: "gion wa", sinoVietnamese: "KỲ VIÊN", jlpt: "N4", meaning: "Phố cổ Gion nổi tiếng" },
        { id: "tok-3-4", kanji: "格別に", furigana: "かくべつに", romaji: "kakubetsu ni", sinoVietnamese: "CÁCH BIỆT", jlpt: "N3", meaning: "Khác thường, đặc biệt" },
        { id: "tok-3-5", kanji: "風情がありますね", furigana: "ふぜいがありますね", romaji: "fuzei ga arimasu ne", sinoVietnamese: "PHONG TÌNH", jlpt: "N3", meaning: "Mang phong vị thanh nhã, nét đẹp riêng" },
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
        { id: "tok-4-1", kanji: "次の", furigana: "つぎの", romaji: "tsugi no", sinoVietnamese: "THỨ", jlpt: "N5", meaning: "Kế tiếp, tiếp theo" },
        { id: "tok-4-2", kanji: "目的地に", furigana: "もくてきちに", romaji: "mokutekichi ni", sinoVietnamese: "MỤC ĐÍCH ĐỊA", jlpt: "N4", meaning: "Điểm đến, nơi cần đến" },
        { id: "tok-4-3", kanji: "向かって", furigana: "むかって", romaji: "mukatte", sinoVietnamese: "HƯỚNG", jlpt: "N4", meaning: "Hướng về phía trước" },
        { id: "tok-4-4", kanji: "ゆっくり", furigana: "ゆっくり", romaji: "yukkuri", sinoVietnamese: "—", jlpt: "N5", meaning: "Chầm chậm, thong thả" },
        { id: "tok-4-5", kanji: "進みましょう", furigana: "すすめましょう", romaji: "susumimashou", sinoVietnamese: "TIẾN", jlpt: "N4", meaning: "Cùng bước tiếp nào" },
      ],
    },
  ],
};
