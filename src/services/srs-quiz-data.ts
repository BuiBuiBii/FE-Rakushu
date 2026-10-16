import { SrsQuizQuestion, SM2ItemState } from "@/types/srs";
import { MOCK_SAVED_SRS_WORDS } from "./srs-data";

/**
 * Real SM-2 Spaced Repetition Algorithm Implementation
 * Calculates interval (days), repetitions, ease factor (EF), and memory retention score.
 *
 * @param previous Previous SM-2 item state
 * @param quality Grade quality from 0 (blackout) to 5 (perfect recall)
 */
export function calculateSM2NextReview(
  previous: SM2ItemState,
  quality: number // 0 to 5
): {
  repetition: number;
  easeFactor: number;
  intervalDays: number;
  retentionScore: number;
} {
  let { repetitions, easeFactor, intervalDays } = previous;

  // 1. Calculate new Ease Factor
  // EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  const deltaEF = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
  let newEF = easeFactor + deltaEF;
  if (newEF < 1.3) newEF = 1.3; // SM-2 standard floor

  let newRepetitions = 0;
  let newIntervalDays = 1;
  let newRetention = 50;

  // 2. Calculate interval and repetition count based on quality
  if (quality < 3) {
    // Failed recall: reset repetitions, interval restarts at 1 day
    newRepetitions = 0;
    newIntervalDays = 1;
    newRetention = Math.max(35, Math.round(previous.retentionScore * 0.6));
  } else {
    // Successful recall: advance repetition count
    newRepetitions = repetitions + 1;
    if (newRepetitions === 1) {
      newIntervalDays = 1;
      newRetention = 85;
    } else if (newRepetitions === 2) {
      newIntervalDays = 6;
      newRetention = 92;
    } else {
      newIntervalDays = Math.round(intervalDays * newEF);
      newRetention = Math.min(99, Math.round(92 + (newRepetitions - 2) * 2));
    }
  }

  return {
    repetition: newRepetitions,
    easeFactor: Math.round(newEF * 100) / 100,
    intervalDays: newIntervalDays,
    retentionScore: newRetention,
  };
}

export const MOCK_SMART_QUIZ_QUESTIONS: SrsQuizQuestion[] = [
  {
    id: "quiz-1",
    title: "Ngữ cảnh hội thoại thường nhật",
    question: "Khi nhân vật trong video vội vã thốt lên「やばい、遅刻しちゃう！」, cấu trúc rút gọn「〜ちゃう」thể hiện sắc thái tâm lý gì?",
    kanjiWord: "遅刻しちゃう",
    reading: "ちこくしちゃう",
    originType: "saved_phrase",
    originContext: {
      videoId: "japanese-absolute-beginners",
      videoTitle: "Cuộc sống buổi sáng của sinh viên Tokyo",
      timestamp: "00:06",
      savedText: "「やばい、遅刻しちゃう！」",
      videoThumbnail: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=400&auto=format&fit=crop&q=80",
    },
    options: [
      {
        id: "opt-1",
        text: "Hành động lỡ xảy ra ngoài ý muốn và mang cảm xúc tiếc nuối / hốt hoảng",
        subText: "Thế rút gọn trong khẩu ngữ của 〜てしまう",
      },
      {
        id: "opt-2",
        text: "Ý định chủ quan sẽ cố tình đi muộn để nghỉ ngơi",
        subText: "Thể hiện kế hoạch có chủ đích",
      },
      {
        id: "opt-3",
        text: "Sự nhờ vả xin phép đối phương một cách lịch sự",
        subText: "Tương đương với 〜てもいいですか",
      },
      {
        id: "opt-4",
        text: "Dự đoán hiện tượng thời tiết khách quan sắp xảy ra",
        subText: "Dạng phỏng đoán 〜そうだ",
      },
    ],
    correctOptionId: "opt-1",
    adaptiveFeedback: {
      correctTitle: "Chính xác tuyệt đối! Cảm thụ ngữ cảnh xuất sắc.",
      correctExplanation: "「〜ちゃう」chính là dạng rút gọn khẩu ngữ cực kỳ phổ biến của「〜てしまう」(Ví dụ: 食べちゃう = 食べてしまう). Trong văn nói hàng ngày, người Nhật dùng thể này để nhấn mạnh sự bất khả kháng, lỡ làm điều gì đó hoặc lo sợ một kết quả không mong đợi sắp ập đến.",
      wrongExplanation: "Lưu ý rằng「〜ちゃう」hoàn toàn không mang ý định chủ động hay lịch sự. Đây là thể văn nói thân mật diễn tả sự việc xảy ra ngoài mong muốn và kèm theo cảm xúc tiếc nuối, lo lắng.",
      nativeProTip: "Khi nói nhanh,「〜てしまう」thành「〜ちゃう」, còn「〜でしまう」sẽ biến đổi thành「〜じゃう」(vd: 飲んじゃう). Hãy nhớ dùng trong giao tiếp thân mật với bạn bè!",
      usageExampleJp: "「宿題、家に忘れちゃった！」",
      usageExampleVi: "Chết rồi, tớ lỡ để quên bài tập ở nhà mất rồi!",
      pastMistakeHistory: {
        hasPastMistake: true,
        lastAttemptDate: "20/09/2026",
        previousWrongOptionText: "Ý định chủ quan sẽ cố tình đi muộn để nghỉ ngơi",
        historyNote: "Hồi xưa (ngày 20/09) bạn cũng từng chọn nhầm câu này nè! Lúc đó bạn nhầm cấu trúc「〜ちゃう」thành ý định chủ quan thay vì thể tiếc nuối bất khả kháng của「〜てしまう」.",
        successOvercomeNote: "Tuyệt vời! Lần trước bạn từng chọn sai câu này, nhưng hôm nay bạn đã nhớ lại chính xác dạng rút gọn của「〜てしまう」!",
      },
    },
    itemFlashcard: {
      word: "遅刻しちゃう",
      reading: "ちこくしちゃう",
      romaji: "Chikoku shichau",
      meaning: "Sẽ bị muộn mất (ngoài ý muốn, hốt hoảng)",
      partOfSpeech: "Động từ thể 〜てしまう rút gọn (V-ちゃう)",
      jlptLevel: "N4",
      tags: ["Khẩu ngữ", "Hội thoại", "Anime"],
      exampleSentenceJp: "「やばい、遅刻しちゃう！」",
      exampleSentenceVi: "Thôi chết rồi, muộn mất thôi!",
      videoTitle: "Cuộc sống buổi sáng của sinh viên Tokyo",
      timestamp: "00:06",
      videoThumbnail: "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=600&auto=format&fit=crop&q=80",
    },
    sm2State: {
      repetitions: 1,
      easeFactor: 2.5,
      intervalDays: 1,
      retentionScore: 68,
      lastReviewedDate: "2026-09-18",
    },
  },
  {
    id: "quiz-2",
    title: "Ứng dụng từ lóng & Phương ngữ Nhật",
    question: "Bạn đã từng hỏi trợ lý AI về từ「めっちゃ」khi nhân vật khen tô mì Ramen. Từ này mang sắc thái và nguồn gốc giao tiếp như thế nào?",
    kanjiWord: "めっちゃ",
    reading: "めっちゃ",
    originType: "ai_qa",
    originContext: {
      videoId: "everyday-japanese-conversation",
      videoTitle: "Khám phá ẩm thực đường phố Osaka",
      timestamp: "00:11",
      savedText: "「今日のラーメン、めっちゃ美味しかった！」",
      aiUserQuery: "Tại sao trong quán ăn nhân vật lại nói 'めっちゃ' thay vì 'とても'?",
      aiSummaryExplanation: "AI đã giải thích: めっちゃ là từ lóng bắt nguồn từ vùng Kansai, mang sắc thái phóng khoáng, biểu thị mức độ cực kỳ cao hơn とても trong giao tiếp thân mật.",
      videoThumbnail: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=400&auto=format&fit=crop&q=80",
    },
    options: [
      {
        id: "opt-1",
        text: "Từ lóng bắt nguồn từ phương ngữ Kansai, biểu thị mức độ 'cực kỳ, siêu' trong giao tiếp thân mật",
        subText: "Thường dùng với bạn bè, đồng trang lứa",
      },
      {
        id: "opt-2",
        text: "Từ ngữ trang trọng chỉ được phép sử dụng trong văn bản kinh doanh",
        subText: "Kính ngữ Keigo cấp cao",
      },
      {
        id: "opt-3",
        text: "Thán từ dùng để chê bai đồ ăn dở tệ",
        subText: "Mang nghĩa tiêu cực phản đối",
      },
      {
        id: "opt-4",
        text: "Phó từ diễn tả mức độ vừa phải, tàm tạm",
        subText: "Tương đương với まあまあ",
      },
    ],
    correctOptionId: "opt-1",
    adaptiveFeedback: {
      correctTitle: "Rất chuẩn! Bạn nhớ rất rõ lời giải đáp của trợ lý AI.",
      correctExplanation: "「めっちゃ」(Meccha) vốn xuất phát từ phương ngữ Kansai (Osaka/Kyoto) và hiện nay đã trở thành phó từ cực kỳ phổ biến trên toàn nước Nhật. Giới trẻ sử dụng nó hàng ngày để thay cho「とても」khi muốn bộc lộ cảm xúc tự nhiên, gần gũi.",
      wrongExplanation: "Đừng nhầm lẫn!「めっちゃ」là khẩu ngữ tự nhiên, tuyệt đối KHÔNG dùng trong các buổi phỏng vấn hay khi nói chuyện với cấp trên/khách hàng vì sẽ bị đánh giá là thiếu tôn trọng.",
      nativeProTip: "Trong tiếng Nhật còn có từ đồng nghĩa tương tự là「超」(ちょう - Chō) và「バリ」(Bari - phương ngữ Kyushu). Hãy chú ý lắng nghe người bản xứ biến hóa nhé!",
      usageExampleJp: "「この映画、めっちゃ感動した！」",
      usageExampleVi: "Bộ phim này cảm động dã man luôn!",
      pastMistakeHistory: {
        hasPastMistake: true,
        lastAttemptDate: "19/09/2026",
        previousWrongOptionText: "Từ ngữ trang trọng chỉ được phép sử dụng trong văn bản kinh doanh",
        historyNote: "Hồi xưa bạn từng phân vân và chọn sai ở câu này nè! Bạn từng nhầm 'めっちゃ' là kính ngữ vì nghe nhân vật nói rất trịnh trọng trong video.",
        successOvercomeNote: "Rất tốt! Bạn đã khắc phục được lỗi nhầm lẫn ở lần làm trước và nhận diện chuẩn xác phương ngữ Kansai!",
      },
    },
    itemFlashcard: {
      word: "めっちゃ",
      reading: "めっちゃ",
      romaji: "Meccha",
      meaning: "Cực kỳ, siêu, quá chừng (khẩu ngữ Kansai)",
      partOfSpeech: "Phó từ / Từ lóng (Slang)",
      jlptLevel: "Hội thoại",
      tags: ["Kansai-ben", "Slang giới trẻ", "Ẩm thực"],
      exampleSentenceJp: "「今日のラーメン、めっちゃ美味しかった！」",
      exampleSentenceVi: "Bát mì ramen hôm nay siêu ngon luôn!",
      videoTitle: "Khám phá ẩm thực đường phố Osaka",
      timestamp: "00:11",
      videoThumbnail: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=600&auto=format&fit=crop&q=80",
    },
    sm2State: {
      repetitions: 2,
      easeFactor: 2.6,
      intervalDays: 6,
      retentionScore: 78,
      lastReviewedDate: "2026-09-17",
    },
  },
  {
    id: "quiz-3",
    title: "Cấu trúc cảm xúc mãnh liệt (JLPT N2/N3)",
    question: "Điền cấu trúc phù hợp vào chỗ trống thể hiện cảm xúc không thể kìm nén:「久しぶりに家族に会えて、嬉しくて＿＿＿＿。」",
    kanjiWord: "たまらない",
    reading: "たまらない",
    originType: "saved_phrase",
    originContext: {
      videoId: "anime-slice-of-life",
      videoTitle: "Cảnh đoàn tụ gia đình ngày Tết Obon",
      timestamp: "04:12",
      savedText: "「嬉しくてたまらないよ！」",
      videoThumbnail: "https://images.unsplash.com/photo-1528164344705-475426879c0d?w=400&auto=format&fit=crop&q=80",
    },
    options: [
      {
        id: "opt-1",
        text: "たまらない",
        subText: "Vui không chịu nổi / Vui khôn xiết (cảm xúc trào dâng)",
      },
      {
        id: "opt-2",
        text: "ならない",
        subText: "Thường dùng với lo lắng mơ hồ, không kìm được suy nghĩ",
      },
      {
        id: "opt-3",
        text: "いられない",
        subText: "Không thể cứ tiếp tục ở trạng thái đó",
      },
      {
        id: "opt-4",
        text: "ないこともない",
        subText: "Không phải là không...",
      },
    ],
    correctOptionId: "opt-1",
    adaptiveFeedback: {
      correctTitle: "Xuất sắc! Nắm vững điểm ngữ pháp N2 thực chiến.",
      correctExplanation: "「〜てたまらない」diễn tả cảm xúc, ham muốn hoặc cảm giác cơ thể (vui sướng, nhớ nhung, đau đớn, thèm ăn) mãnh liệt đến mức bản thân không tài nào chịu đựng hoặc kiềm chế được.",
      wrongExplanation: "Mặc dù「〜てならない」cũng dịch là 'không kìm được', nhưng nó thường đi với các động từ tâm lý mang tính tự nhiên, mơ hồ (như lo âu, bận tâm 気になってならない), còn「〜てたまらない」nhấn mạnh vào cảm xúc trực diện, mạnh mẽ.",
      nativeProTip: "Khi thời tiết nóng nực vào mùa hè, người Nhật luôn than thở:「暑くてたまらない！」(Nóng không chịu nổi!).",
      usageExampleJp: "「合格したと聞いて、嬉しくてたまらない。」",
      usageExampleVi: "Nghe tin đỗ kỳ thi, tôi vui mừng khôn xiết.",
      pastMistakeHistory: {
        hasPastMistake: true,
        lastAttemptDate: "21/09/2026",
        previousWrongOptionText: "ならない (気になってならない)",
        historyNote: "Hồi xưa bạn vẫn hay nhầm câu này với 'ならない' nè! Cả hai đều mang nghĩa 'không kìm được', nhưng 'たまらない' diễn tả cảm xúc vui sướng trực diện mãnh liệt.",
        successOvercomeNote: "Xuất sắc! Lần trước bạn đã chọn nhầm sang 'ならない', lần này bạn đã phân biệt chuẩn xác sắc thái của 'たまらない'!",
      },
    },
    itemFlashcard: {
      word: "たまらない",
      reading: "たまらない",
      romaji: "Tamaranai",
      meaning: "Không thể chịu nổi / Khôn xiết (cảm xúc trào dâng mãnh liệt)",
      partOfSpeech: "Cụm tính từ / Ngữ pháp N2 [〜てたまらない]",
      jlptLevel: "N2",
      tags: ["Cảm xúc", "JLPT N2", "Văn nói & Văn viết"],
      exampleSentenceJp: "「久しぶりに家族に会えて、嬉しくてたまらない。」",
      exampleSentenceVi: "Được gặp lại gia đình sau bao ngày xa cách, tôi vui mừng khôn xiết.",
      videoTitle: "Cảnh đoàn tụ gia đình ngày Tết Obon",
      timestamp: "04:12",
      videoThumbnail: "https://images.unsplash.com/photo-1528164344705-475426879c0d?w=600&auto=format&fit=crop&q=80",
    },
    sm2State: {
      repetitions: 0,
      easeFactor: 2.4,
      intervalDays: 1,
      retentionScore: 54,
      lastReviewedDate: "2026-09-19",
    },
  },
  {
    id: "quiz-4",
    title: "Nghệ thuật khen ngợi nơi công sở Nhật Bản",
    question: "Bạn đã từng hỏi AI cách khen ngợi đồng nghiệp vừa lập thành tích xuất sắc. Câu nói nào thể hiện sự công nhận tài năng vốn có của họ một cách tự nhiên nhất?",
    kanjiWord: "さすが",
    reading: "さすが",
    originType: "ai_qa",
    originContext: {
      videoId: "business-japanese-culture",
      videoTitle: "Văn hóa công sở Tokyo: Họp dự án và khen ngợi",
      timestamp: "06:45",
      savedText: "「さすが田中さんですね！頼りになります。」",
      aiUserQuery: "Phân biệt 'さすが' và 'やっぱり' khi muốn khen một người làm rất tốt công việc?",
      aiSummaryExplanation: "AI đã chỉ ra: さすが dùng khi kết quả xuất sắc đúng như kỳ vọng dành cho một người tài giỏi. Còn やっぱり nhấn mạnh vào việc dự đoán của mình đã đúng.",
      videoThumbnail: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=400&auto=format&fit=crop&q=80",
    },
    options: [
      {
        id: "opt-1",
        text: "「さすが田中さんですね！頼りになります。」",
        subText: "Đúng như mong đợi từ người tài năng như anh Tanaka!",
      },
      {
        id: "opt-2",
        text: "「やっぱり田中さんですね！」",
        subText: "Quả nhiên là anh Tanaka (thiên về chứng minh suy nghĩ của mình)",
      },
      {
        id: "opt-3",
        text: "「どうしても田中さんですね！」",
        subText: "Dù thế nào cũng là anh Tanaka (sai ngữ cảnh)",
      },
      {
        id: "opt-4",
        text: "「まさか田中さんですね！」",
        subText: "Không ngờ lại là anh Tanaka (thể hiện sự ngỡ ngàng tiêu cực)",
      },
    ],
    correctOptionId: "opt-1",
    adaptiveFeedback: {
      correctTitle: "Chính xác! Kỹ năng giao tiếp công sở rất tinh tế.",
      correctExplanation: "「さすが」(Sasuga) là một trong những từ vàng (褒め言葉) khi khen ngợi ở Nhật. Khi bạn nói「さすが〜」, bạn vừa khen thành quả hiện tại, vừa ngầm khẳng định đối phương từ trước đến nay luôn là người xuất sắc và đáng tin cậy.",
      wrongExplanation: "「やっぱり」chỉ đơn thuần là 'quả đúng như tôi nghĩ', tập trung vào suy đoán của người nói chứ không tạo được cảm giác tán dương người nghe mạnh mẽ như「さすが」.",
      nativeProTip: "Không nên dùng「さすが」khi nói với người có cấp bậc cao hơn mình nhiều (như Giám đốc/Khách hàng), thay vào đó hãy dùng「大変勉強になりました」(Tôi đã học hỏi được rất nhiều).",
      usageExampleJp: "「こんなに早く解決するなんて、さすがプロだね！」",
      usageExampleVi: "Giải quyết nhanh gọn thế này, quả đúng là đẳng cấp chuyên nghiệp!",
      pastMistakeHistory: {
        hasPastMistake: true,
        lastAttemptDate: "18/09/2026",
        previousWrongOptionText: "「やっぱり田中さんですね！」",
        historyNote: "Hồi trước ở câu này bạn vẫn sai khi chọn 'やっぱり' nè! Nhớ rằng 'さすが' là khen tài năng vốn có của đối phương, còn 'やっぱり' chỉ là xác nhận suy đoán ban đầu.",
        successOvercomeNote: "Tiến bộ rõ rệt! Bạn đã ghi nhớ sự khác biệt tinh tế giữa さすが và やっぱり!",
      },
    },
    itemFlashcard: {
      word: "さすが",
      reading: "さすが",
      romaji: "Sasuga",
      meaning: "Quả đúng là, không hổ danh là (khen ngợi thực lực xứng tầm)",
      partOfSpeech: "Phó từ khen ngợi công sở",
      jlptLevel: "N3",
      tags: ["Văn hóa công sở", "Khen ngợi", "Keigo giao tiếp"],
      exampleSentenceJp: "「さすが田中さんですね！頼りになります。」",
      exampleSentenceVi: "Quả không hổ danh là anh Tanaka! Thật đáng tin cậy.",
      videoTitle: "Văn hóa công sở Tokyo: Họp dự án và khen ngợi",
      timestamp: "06:45",
      videoThumbnail: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&auto=format&fit=crop&q=80",
    },
    sm2State: {
      repetitions: 2,
      easeFactor: 2.7,
      intervalDays: 7,
      retentionScore: 82,
      lastReviewedDate: "2026-09-16",
    },
  },
  {
    id: "quiz-5",
    title: "Thành ngữ & Quán dụng ngữ (Idiom)",
    question: "Trong một trích đoạn trinh thám, thám tử nói「犯人の見当がつかない」. Cụm từ「見当がつかない」(Kendou ga tsukanai) mang ý nghĩa gì?",
    kanjiWord: "見当がつかない",
    reading: "けんとうがつかない",
    originType: "saved_phrase",
    originContext: {
      videoId: "detective-drama-clip",
      videoTitle: "Vụ án bí ẩn tại ga Shinjuku - Tập 3",
      timestamp: "08:30",
      savedText: "「犯人の見当が全くつかない。」",
      videoThumbnail: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=400&auto=format&fit=crop&q=80",
    },
    options: [
      {
        id: "opt-1",
        text: "Hoàn toàn không có manh mối, không đoán ra được phương hướng nào",
        subText: "Không thể phỏng đoán hay hình dung",
      },
      {
        id: "opt-2",
        text: "Không tìm thấy chìa khóa phòng do làm rơi",
        subText: "Nghĩa vật lý mất đồ",
      },
      {
        id: "opt-3",
        text: "Mắt bị mờ không nhìn rõ mặt người đối diện",
        subText: "Thị lực suy giảm",
      },
      {
        id: "opt-4",
        text: "Bất đồng quan điểm sâu sắc trong cuộc họp",
        subText: "Bất hòa ý kiến",
      },
    ],
    correctOptionId: "opt-1",
    adaptiveFeedback: {
      correctTitle: "Tuyệt vời! Hiểu đúng quán dụng ngữ cao cấp.",
      correctExplanation: "「見当」(Kendou) nghĩa là 'ước lượng, phương hướng phỏng đoán'. Khi đi với「〜がつかない」(không gắn vào được), cụm từ mang ý nghĩa 'hoàn toàn mù tịt, không có lấy một manh mối hay cơ sở nào để suy đoán'.",
      wrongExplanation: "Đừng để chữ Hán 'KIẾN ĐƯƠNG' đánh lừa! Đây không phải là hành động 'nhìn' (thị giác) hay tìm kiếm đồ vật bị mất, mà là sự ước lượng/phán đoán trong tâm trí.",
      nativeProTip: "Dạng khẳng định là「見当がつく」(Đoán ra rồi, có manh mối rồi). Ví dụ:「誰がやったか、大体の見当はついている」(Tôi đoán sơ sơ được ai làm rồi).",
      usageExampleJp: "「どこで財布を落としたのか、全く見当がつかない。」",
      usageExampleVi: "Tôi hoàn toàn không thể nhớ hay đoán ra mình đã đánh rơi ví ở đâu nữa.",
      pastMistakeHistory: {
        hasPastMistake: true,
        lastAttemptDate: "20/09/2026",
        previousWrongOptionText: "Không tìm thấy chìa khóa phòng do làm rơi",
        historyNote: "Hồi xưa bạn từng bị chữ Hán [見当] đánh lừa là hành động 'tìm đồ bị mất' nè! Nhớ rằng cụm quán dụng ngữ này mang nghĩa 'mù tịt phương hướng/manh mối trong suy nghĩ'.",
        successOvercomeNote: "Tuyệt đỉnh! Bạn không còn bị chữ Hán đánh lừa và đã nắm chắc quán dụng ngữ 見当がつかない!",
      },
    },
    itemFlashcard: {
      word: "見当がつかない",
      reading: "けんとうがつかない",
      romaji: "Kendou ga tsukanai",
      meaning: "Hoàn toàn không có manh mối, mù tịt không đoán ra được",
      partOfSpeech: "Quán dụng ngữ (Idiom)",
      jlptLevel: "N1/N2",
      tags: ["Thành ngữ", "Phim trinh thám", "Hội thoại cao cấp"],
      exampleSentenceJp: "「犯人の見当が全くつかない。」",
      exampleSentenceVi: "Hoàn toàn không có chút manh mối nào về hung thủ cả.",
      videoTitle: "Vụ án bí ẩn tại ga Shinjuku - Tập 3",
      timestamp: "08:30",
      videoThumbnail: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=600&auto=format&fit=crop&q=80",
    },
    sm2State: {
      repetitions: 1,
      easeFactor: 2.5,
      intervalDays: 2,
      retentionScore: 62,
      lastReviewedDate: "2026-09-18",
    },
  },
];

/**
 * Resolves or dynamically generates smart quiz questions for the selected words.
 * Guarantees 100% exact alignment with any active SRS group (Overdue, Due Today, etc.)
 */
export function getQuizQuestionsForWordIds(ids?: string[] | null): SrsQuizQuestion[] {
  if (!ids || ids.length === 0) {
    return MOCK_SMART_QUIZ_QUESTIONS;
  }

  const cleanIds = ids.map((id) => id.trim()).filter(Boolean);
  const resultQuestions: SrsQuizQuestion[] = [];

  // Pool of alternate definitions for generating natural, authentic distractors
  const allMeanings = MOCK_SAVED_SRS_WORDS.map((w) => w.meaning);

  cleanIds.forEach((id, index) => {
    // 1. Try matching by question ID (e.g. "quiz-1")
    const existingById = MOCK_SMART_QUIZ_QUESTIONS.find((q) => q.id === id);
    if (existingById && !resultQuestions.some((rq) => rq.id === existingById.id)) {
      resultQuestions.push(existingById);
      return;
    }

    // 2. Try matching by SavedSrsWord (e.g. "word-2")
    const savedWord = MOCK_SAVED_SRS_WORDS.find((w) => w.id === id || w.word === id);
    if (!savedWord) return;

    // Check if an existing question matches this word
    const matchedExisting = MOCK_SMART_QUIZ_QUESTIONS.find(
      (q) => q.kanjiWord === savedWord.word || (savedWord.quizQuestionId && q.id === savedWord.quizQuestionId)
    );

    if (matchedExisting && !resultQuestions.some((rq) => rq.id === matchedExisting.id)) {
      resultQuestions.push(matchedExisting);
      return;
    }

    // 3. Synthesize a dedicated smart quiz question for this word
    const distractors = allMeanings
      .filter((m) => m !== savedWord.meaning)
      .slice((index * 3) % (allMeanings.length - 3), (index * 3) % (allMeanings.length - 3) + 3);

    const generatedQuestion: SrsQuizQuestion = {
      id: `quiz-gen-${savedWord.id}`,
      title: `Trích đoạn Video: ${savedWord.videoTitle}`,
      question: `Trong phân cảnh tại thời điểm ${savedWord.timestamp}, từ / cụm từ「${savedWord.word}」(${savedWord.reading}) mang ý nghĩa và sắc thái nào?`,
      kanjiWord: savedWord.word,
      reading: savedWord.reading,
      originType: savedWord.savedOrigin,
      originContext: {
        videoId: savedWord.videoId,
        videoTitle: savedWord.videoTitle,
        timestamp: savedWord.timestamp,
        savedText: `「${savedWord.word}」`,
        videoThumbnail: savedWord.videoThumbnail,
      },
      options: [
        {
          id: "opt-1",
          text: savedWord.meaning,
          subText: `Sắc thái chuẩn xác theo ngữ cảnh (${savedWord.tags[0] || "JLPT"})`,
        },
        {
          id: "opt-2",
          text: distractors[0] || "Hành động có chủ đích từ trước",
          subText: "Phương án gây nhiễu",
        },
        {
          id: "opt-3",
          text: distractors[1] || "Trạng thái tâm lý phân vân, do dự",
          subText: "Phương án gây nhiễu",
        },
        {
          id: "opt-4",
          text: distractors[2] || "Lời khuyên nhủ trang trọng trong giao tiếp",
          subText: "Phương án gây nhiễu",
        },
      ],
      correctOptionId: "opt-1",
      adaptiveFeedback: {
        correctTitle: `Chính xác! Nắm rất vững từ vựng「${savedWord.word}」.`,
        correctExplanation: `「${savedWord.word}」(${savedWord.reading}) có nghĩa là: "${savedWord.meaning}". Từ vựng này thường xuyên xuất hiện trong các đoạn hội thoại thực tế của người bản xứ.`,
        wrongExplanation: `Hãy lưu ý ngữ cảnh xuất hiện của từ trong video. Đáp án chính xác là: "${savedWord.meaning}".`,
        nativeProTip: `Gợi ý thực chiến: Hãy nghe kỹ phát âm và sắc thái cảm xúc của nhân vật tại mốc ${savedWord.timestamp} để khắc sâu vào phản xạ nghe - nói!`,
        usageExampleJp: `「${savedWord.word}」`,
        usageExampleVi: savedWord.meaning,
      },
      itemFlashcard: {
        word: savedWord.word,
        reading: savedWord.reading,
        romaji: savedWord.romaji,
        meaning: savedWord.meaning,
        partOfSpeech: savedWord.tags[0] || "Từ vựng",
        jlptLevel: savedWord.tags.find((t) => t.startsWith("N")) || "N3",
        tags: savedWord.tags,
        exampleSentenceJp: `「${savedWord.word}」`,
        exampleSentenceVi: savedWord.meaning,
        videoTitle: savedWord.videoTitle,
        timestamp: savedWord.timestamp,
        videoThumbnail: savedWord.videoThumbnail,
      },
      sm2State: savedWord.sm2State,
    };

    resultQuestions.push(generatedQuestion);
  });

  return resultQuestions.length > 0 ? resultQuestions : MOCK_SMART_QUIZ_QUESTIONS;
}


