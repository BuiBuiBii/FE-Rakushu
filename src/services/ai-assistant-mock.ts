"use client";

import { SubtitleItem } from "@/types/watch";

export interface AiResponseData {
  replyText: string;
  japaneseContext?: {
    sentence: string;
    reading?: string;
    translation: string;
    notes?: string[];
  };
  suggestedFollowUps?: string[];
}

export interface ChatHistoryItem {
  id: string;
  sender: "ai" | "user";
  text: string;
  japaneseContext?: {
    sentence: string;
    reading?: string;
    translation: string;
    notes?: string[];
  };
}

/**
 * Intelligent Mock Engine xử lý 4 Use Case học tập chuyên sâu:
 * Case 1: So sánh các tầng nghĩa của từ (Meaning Comparison)
 * Case 2: Phân tích ngữ pháp & Giải mã văn nói đời thực (Spoken Japanese)
 * Case 3: Hỏi về diễn biến, nhân vật & sắc thái (Video Context & Nuance)
 * Case 4: Câu hỏi nối tiếp đa lượt (Multi-turn Follow-up)
 */
export function generateAiAssistantResponse(
  userInput: string,
  history: ChatHistoryItem[] = [],
  activeSub?: SubtitleItem | null
): AiResponseData {
  const text = userInput.trim().toLowerCase();
  const currentSentence =
    activeSub?.japanese || "本日のキックオフミーティングはお疲れ様でした。";
  const currentTranslation =
    activeSub?.vietnamese ||
    "Cảm ơn mọi người vì buổi họp khởi động dự án hôm nay.";

  // Tìm tin nhắn gần nhất của bot và user để hỗ trợ Multi-turn Follow-up (Case 4)
  const lastAiMsg = [...history].reverse().find((m) => m.sender === "ai");
  const lastUserMsg = [...history]
    .reverse()
    .slice(1)
    .find((m) => m.sender === "user");

  // =========================================================================
  // CASE 4: CÂU HỎI NỐI TIẾP ĐA LƯỢT (Multi-turn Follow-up)
  // =========================================================================

  // 4.1: Chuyển câu vừa nói sang Kính ngữ (Keigo)
  if (
    text.includes("kính ngữ") ||
    text.includes("keigo") ||
    text.includes("nói với sếp") ||
    text.includes("trang trọng hơn")
  ) {
    const baseSentence =
      lastAiMsg?.japaneseContext?.sentence || currentSentence;
    return {
      replyText:
        "Khi chuyển câu đàm thoại vừa rồi sang Kính ngữ (Keigo) trang trọng để thưa gửi với cấp trên hoặc đối tác:",
      japaneseContext: {
        sentence: "本日の会議につきまして、誠にありがとうございました。",
        reading: "ほんじつのかいぎにつきまして、まことにありがとうございました。",
        translation:
          "Về buổi họp ngày hôm nay, tôi xin chân thành cảm ơn anh/chị.",
        notes: [
          "Thay trợ từ は bằng 〜につきまして để tạo sắc thái trang trọng chuẩn mực trong công sở",
          "Dùng phó từ 誠に (まことに) thay cho とても / 大変 để bày tỏ sự cảm kích sâu sắc",
          "Đuôi câu thể quá khứ lịch sự cao độ: ありがとうございました",
        ],
      },
      suggestedFollowUps: [
        "Cách dùng trong email công việc",
        "Có thể dùng khiêm nhường ngữ không?",
      ],
    };
  }

  // 4.2: Hỏi về từ đứng ngay trước hoặc ngay sau trong câu thoại
  if (
    text.includes("từ đứng trước") ||
    text.includes("từ trước") ||
    text.includes("từ đứng ngay trước") ||
    text.includes("từ phía trước")
  ) {
    return {
      replyText:
        "Xét trong cùng câu thoại, từ đứng liền trước từ vừa giải thích là:",
      japaneseContext: {
        sentence: "本日 (ほんじつ - Honjitsu)",
        reading: "ほんじつ",
        translation: "Hôm nay (Cách diễn đạt trang trọng của 今日 - きょう)",
        notes: [
          "Phân biệt mức độ: 今日 (きょう) dùng trong hội thoại thân mật thường ngày",
          "本日 (ほんじつ) là cách nói trang trọng, bắt buộc dùng trong báo cáo, thuyết trình và đón tiếp đối tác",
          "Âm Hán Việt: BẢN NHẬT",
        ],
      },
      suggestedFollowUps: [
        "Nếu đổi câu lúc nãy sang kính ngữ (Keigo) để nói với sếp thì nói thế nào?",
        "So sánh 本日 với 今日 và 当日",
      ],
    };
  }

  // =========================================================================
  // CASE 1: SO SÁNH CÁC TẦNG NGHĨA CỦA TỪ (Meaning Comparison)
  // =========================================================================

  // 1.1: Từ かける (Kakeru) so với めがねをかける hay 時間がかかる
  if (
    text.includes("かける") ||
    text.includes("kakeru") ||
    text.includes("めがねをかける") ||
    text.includes("時間がかかる")
  ) {
    return {
      replyText:
        "Động từ かける (掛ける) là một trong những từ đa nghĩa bậc nhất tiếng Nhật với hơn 20 tầng nghĩa tùy tân ngữ đi kèm:",
      japaneseContext: {
        sentence: "声をかける vs めがねをかける vs 時間がかかる",
        translation: "Cất lời bắt chuyện vs Đeo kính mắt vs Tốn kém thời gian",
        notes: [
          "Trong ngữ cảnh câu này (声をかける / 電話をかける): Mang nghĩa hướng tác động giao tiếp đến đối phương (cất tiếng gọi, bắt chuyện, gọi điện)",
          "めがねをかける: Mang nghĩa đeo hoặc gá vật lên khuôn mặt (móc qua sống mũi, vành tai)",
          "時間がかかる: Sử dụng tự động từ かかる (không phải tha động từ かける) biểu đạt sự tiêu tốn thời gian hoặc tiền bạc",
        ],
      },
      suggestedFollowUps: [
        "Thế còn từ đứng ngay trước nó thì sao?",
        "Cho ví dụ thêm về động từ かける",
      ],
    };
  }

  // 1.2: Từ 案件 (Anken) dịch là dự án mà không phải vụ án kiện tụng
  if (
    text.includes("案件") ||
    text.includes("anken") ||
    text.includes("vụ án") ||
    text.includes("dự án")
  ) {
    return {
      replyText:
        "Lý do từ 案件 ở đây được dịch là dự án mà không phải vụ án kiện tụng:",
      japaneseContext: {
        sentence: "新規案件のキックオフミーティングを進めます。",
        reading: "しんきあんけんのキックオフミーティングをすすめます。",
        translation:
          "Chúng ta sẽ tiến hành cuộc họp khởi động cho dự án mới.",
        notes: [
          "Trong văn bản pháp lý cổ, 案件 (Án Kiện) từng dùng để chỉ hồ sơ hoặc vụ việc pháp lý cần phân xử",
          "Trong tiếng Nhật công sở hiện đại và ngành CNTT, 案件 là thuật ngữ tiêu chuẩn để chỉ 'dự án, hợp đồng kinh doanh, hạng mục công việc' (Project / Business Deal)",
          "Dịch là 'dự án' giúp câu văn phản ánh chuẩn xác môi trường làm việc doanh nghiệp",
        ],
      },
      suggestedFollowUps: [
        "Từ 案件 khác gì với プロジェクト?",
        "Nếu đổi câu lúc nãy sang kính ngữ (Keigo) để nói với sếp thì nói thế nào?",
      ],
    };
  }

  // 1.3: Từ 甘い (Amai) mang nghĩa bóng
  if (
    text.includes("甘い") ||
    text.includes("amai") ||
    text.includes("vị ngọt") ||
    text.includes("nghĩa bóng")
  ) {
    return {
      replyText:
        "Từ 甘い (Amai) ngoài vị ngọt của thực phẩm còn mang 2 tầng nghĩa bóng rất phổ biến trong đời sống:",
      japaneseContext: {
        sentence: "考えが甘いと言わざるを得ません。",
        reading: "かんがえがあまいといわざるをえません。",
        translation:
          "Tôi buộc phải nói rằng suy nghĩ của bạn còn quá đơn giản, chủ quan.",
        notes: [
          "Nghĩa bóng 1 (Chủ quan, ngây thơ): '考えが甘い' miêu tả suy nghĩ còn nông cạn, đánh giá sự việc quá dễ dàng",
          "Nghĩa bóng 2 (Nuông chiều, dễ dãi): '子どもに甘い' (nuông chiều con cái) hoặc '自分に甘い' (dễ dãi với bản thân, thiếu kỷ luật)",
          "Trong câu thoại bài học, nhân vật dùng với nghĩa bóng cảnh báo sự việc phức tạp hơn dự tính",
        ],
      },
      suggestedFollowUps: [
        "Cách dùng từ 甘い khi nhận xét công việc",
        "Từ đồng nghĩa với 甘い theo nghĩa bóng",
      ],
    };
  }

  // =========================================================================
  // CASE 2: PHÂN TÍCH NGỮ PHÁP & GIẢI MÃ VĂN NÓI ĐỜI THỰC (Spoken Japanese)
  // =========================================================================

  // 2.1: Câu 行かなきゃ (Ikanakya) rút gọn từ đâu
  if (
    text.includes("行かなきゃ") ||
    text.includes("ikanakya") ||
    text.includes("rút gọn") ||
    text.includes("nuốt âm")
  ) {
    return {
      replyText:
        "Cụm từ 行かなきゃ (Ikanakya) là dạng nói tắt đặc trưng của văn nói đời thực từ cấu trúc bắt buộc:",
      japaneseContext: {
        sentence: "行かなければなりません → 行かなきゃ",
        reading: "いかなければなりません → いかなきゃ",
        translation: "Tôi phải đi bây giờ (Nói tắt trong giao tiếp thân mật)",
        notes: [
          "Dạng chuẩn mực sách giáo khoa: 行かなければなりません (Bắt buộc phải đi)",
          "Bước lược bỏ 1: Lược đuôi なりません còn 行かなければ",
          "Bước biến âm văn nói: Đuôi 〜なければ chuyển thành 〜なきゃ (hoặc 〜なくちゃ trong văn phong mềm hơn)",
          "Sắc thái: Thể hiện việc phải hành động gấp gáp, thường dùng khi chia tay bạn bè để rời đi",
        ],
      },
      suggestedFollowUps: [
        "Khác nhau giữa 〜なきゃ và 〜なくちゃ",
        "Nếu đổi câu lúc nãy sang kính ngữ (Keigo) để nói với sếp thì nói thế nào?",
      ],
    };
  }

  // 2.2: Tại sao phụ đề ghi là 〜てる mà không phải 〜ている
  if (
    text.includes("〜てる") ||
    text.includes("〜ている") ||
    text.includes("teru") ||
    text.includes("teiru") ||
    text.includes("bỏ i")
  ) {
    return {
      replyText:
        "Hiện tượng viết 〜てる thay vì 〜ている được gọi là quy tắc lược âm い trong khẩu ngữ (い抜き言葉):",
      japaneseContext: {
        sentence: "知っている → 知ってる / 待っている → 待ってる",
        reading: "しっている → しってる / まっている → まってる",
        translation: "Đang biết / Đang chờ đợi (Văn nói rút gọn âm い)",
        notes: [
          "Trong văn viết chính quy hoặc phát biểu trang trọng: Bắt buộc giữ âm い (知っています, 待っています)",
          "Trong giao tiếp đời thực hàng ngày: Người Nhật gần như luôn nuốt âm い để phát âm nhanh và tự nhiên hơn",
          "Phụ đề hiển thị 〜てる là để phản ánh chân thực cách diễn xuất âm thanh của nhân vật trong video",
        ],
      },
      suggestedFollowUps: [
        "Còn những hiện tượng nuốt âm nào khác trong văn nói?",
        "Cách luyện phát âm chuẩn ngữ điệu văn nói",
      ],
    };
  }

  // 2.3: Trợ từ に trong câu này đóng vai trò gì
  if (
    text.includes("trợ từ に") ||
    text.includes("trợ từ ni") ||
    text.includes("vai trò của に") ||
    (text.includes("trợ từ") && text.includes("vai trò"))
  ) {
    return {
      replyText:
        "Cách phân biệt vai trò của trợ từ に tùy theo thành phần đứng trước:",
      japaneseContext: {
        sentence: "明日の10時に会議室で田中さんに相談しに行きます。",
        reading: "あすのじゅうじにかいぎしつでたなかさんにそうだんにいきます。",
        translation:
          "Vào lúc 10 giờ sáng mai, tôi sẽ đến phòng họp để thảo luận với anh Tanaka.",
        notes: [
          "10時に (Đi với mốc thời gian có con số cụ thể): Đóng vai trò xác định thời điểm xảy ra hành động",
          "田中さんに (Đi với đối tượng tiếp nhận): Đóng vai trò chỉ người cùng tiếp nhận hoặc trao đổi thông tin",
          "相談しに (Đi với thể liên dụng động từ V-masu): Đóng vai trò chỉ mục đích của hành động di chuyển",
        ],
      },
      suggestedFollowUps: [
        "Khi nào mốc thời gian không cần dùng trợ từ に?",
        "Khác nhau giữa trợ từ に và で khi chỉ địa điểm",
      ],
    };
  }

  // =========================================================================
  // CASE 3: HỎI VỀ DIỄN BIẾN, NHÂN VẬT & SẮC THÁI (Video Context & Nuance)
  // =========================================================================

  // 3.1: Tại sao Tanaka lại dùng thể suồng sã với Sato, hai người có quan hệ gì
  if (
    text.includes("tanaka") ||
    text.includes("sato") ||
    text.includes("suồng sã") ||
    text.includes("quan hệ") ||
    text.includes("thể thường") ||
    text.includes("tameguchi")
  ) {
    return {
      replyText:
        "Về mối quan hệ và nguyên nhân Tanaka dùng thể thân mật (Tameguchi) với Sato:",
      japaneseContext: {
        sentence: "田中と佐藤は同期入社の同僚関係です。",
        reading: "たなかとさとうはどうきにゅうしゃのどうりょうかんけいです。",
        translation: "Tanaka và Sato là đồng nghiệp cùng kỳ tuyển dụng (Đồng kỳ).",
        notes: [
          "Khái niệm Đồng kỳ (同期 - Douki): Những nhân viên gia nhập doanh nghiệp cùng một năm thường duy trì tình bạn đặc biệt thân thiết",
          "Dù làm việc trong môi trường công sở trang trọng, khi đối thoại riêng tư ngoài cuộc họp chính thức, họ dùng thể thường để thể hiện sự gắn kết và bình đẳng",
          "Nếu bước vào phòng họp chung có cấp trên, cả hai sẽ chuyển sang thể lịch sự ます / です để giữ đúng tôn ti trật tự",
        ],
      },
      suggestedFollowUps: [
        "Văn hóa xưng hô giữa tiền bối (Senpai) và hậu bối (Kohai)",
        "Tóm tắt ngắn gọn nội dung video từ đầu đến đoạn này giúp tôi",
      ],
    };
  }

  // 3.2: Câu này nghe lịch sự nhưng nhân vật đang mỉa mai hay khen thật lòng
  if (
    text.includes("mỉa mai") ||
    text.includes("khen thật lòng") ||
    text.includes("sắc thái") ||
    text.includes("ẩn ý") ||
    text.includes("thái độ")
  ) {
    return {
      replyText:
        "Phân tích sắc thái giao tiếp: Đây là trường hợp biểu đạt lời nói xã giao (Tatemae) mang hàm ý nhắc nhở tinh tế:",
      japaneseContext: {
        sentence: "ずいぶん思い切ったご提案ですね。",
        reading: "ずいぶんおもいきったごていあんですね。",
        translation:
          "Quả là một đề xuất hết sức táo bạo đấy nhỉ. (Ẩn ý: Đề xuất quá mạo hiểm và thiếu cơ sở khả thi).",
        notes: [
          "Về mặt từ ngữ: Sử dụng tiền tố tôn kính ご (ご提案) và ngữ điệu phẳng lặng",
          "Về mặt ngữ cảnh: Nhân vật không dùng từ 'tuyệt vời' mà dùng '思い切った' (táo bạo / liều lĩnh), kết hợp ánh mắt ngập ngừng, cho thấy họ đang nghi ngại tính khả thi của phương án",
          "Người Nhật thường tránh chê bai trực diện, thay vào đó dùng cách khen gián tiếp để người nghe tự nhận ra điểm bất cập",
        ],
      },
      suggestedFollowUps: [
        "Cách nhận biết lời từ chối khéo trong tiếng Nhật",
        "Nếu đổi câu lúc nãy sang kính ngữ (Keigo) để nói với sếp thì nói thế nào?",
      ],
    };
  }

  // 3.3: Tóm tắt ngắn gọn nội dung video từ đầu đến đoạn này
  if (
    text.includes("tóm tắt") ||
    text.includes("nội dung video") ||
    text.includes("từ đầu đến đoạn này") ||
    text.includes("diễn biến")
  ) {
    return {
      replyText:
        "Tóm tắt diễn biến video bài học từ đầu đến phân đoạn hiện tại theo 3 diễn biến chính:",
      japaneseContext: {
        sentence: "キックオフミーティングの進捗概要",
        reading: "キックオフミーティングのしんちょくがいよう",
        translation: "Tóm tắt tiến trình cuộc họp khởi động dự án",
        notes: [
          "Phần 1: Trưởng nhóm mở đầu cuộc họp, chào đón các thành viên và công bố mục tiêu chung của giai đoạn phát triển",
          "Phần 2: Hai nhân viên phụ trách kỹ thuật thảo luận về thời hạn bàn giao tài liệu và giải quyết thắc mắc về phân công nhiệm vụ",
          "Phần 3: Các bên thống nhất lịch họp định kỳ vào sáng thứ Hai tuần tới và kết thúc phiên làm việc với tinh thần hợp tác cao",
        ],
      },
      suggestedFollowUps: [
        "Điểm ngữ pháp quan trọng nhất trong video này là gì?",
        "Cho tôi danh sách các từ vựng công sở xuất hiện trong video",
      ],
    };
  }

  // =========================================================================
  // XỬ LÝ CÁC TỪ KHÓA MẶC ĐỊNH / CHIPS GỢI Ý CHUNG
  // =========================================================================

  if (text.includes("ngữ pháp") || text.includes("phân tích")) {
    return {
      replyText: "Phân tích cấu trúc ngữ pháp trọng tâm trong câu thoại hiện tại:",
      japaneseContext: {
        sentence: currentSentence,
        translation: currentTranslation,
        notes: [
          "Mẫu câu thể hiện hình thức kết thúc trang trọng phù hợp môi trường giao tiếp",
          "Trợ từ liên kết làm rõ chủ thể hành động và mối quan hệ giữa các mệnh đề",
        ],
      },
      suggestedFollowUps: [
        "Câu 行かなきゃ thực chất là rút gọn của cấu trúc ngữ pháp nào?",
        "Trợ từ に trong câu này đóng vai trò gì?",
      ],
    };
  }

  if (text.includes("ví dụ") || text.includes("tương tự")) {
    return {
      replyText: "Dưới đây là một ví dụ tương tự được sử dụng rất phổ biến:",
      japaneseContext: {
        sentence: "本日の進捗報告はお疲れ様でした。明日また確認しましょう。",
        reading: "ほんじつのしんちょくほうこくはおつかれさまでした。あすまたかくにんしましょう。",
        translation:
          "Cảm ơn bạn vì buổi báo cáo tiến độ hôm nay. Ngày mai chúng ta hãy cùng kiểm tra lại nhé.",
        notes: [
          "進捗報告 (しんちょくほうこく): Báo cáo tiến độ công việc",
          "〜ましょう: Thể rủ rê, đề xuất thực hiện hành động một cách lịch sự",
        ],
      },
      suggestedFollowUps: [
        "Nếu đổi câu lúc nãy sang kính ngữ (Keigo) để nói với sếp thì nói thế nào?",
        "Cho thêm ví dụ trong văn nói thân mật",
      ],
    };
  }

  if (text.includes("từ vựng") || text.includes("tra từ")) {
    return {
      replyText: "Giải thích các từ vựng nổi bật trong câu:",
      japaneseContext: {
        sentence: currentSentence,
        translation: currentTranslation,
        notes:
          activeSub?.learningUnits && activeSub.learningUnits.length > 0
            ? activeSub.learningUnits.map(
                (lu) => `${lu.expression} (${lu.reading || ""}): ${lu.meaning}`
              )
            : [
                "Từ vựng nòng cốt truyền tải thông điệp chính xác theo ngữ cảnh hội thoại",
                "Cách diễn đạt tự nhiên chuẩn mực của người bản xứ",
              ],
      },
      suggestedFollowUps: [
        "Tại sao từ 案件 ở đoạn này lại dịch là dự án mà không phải vụ án kiện tụng?",
        "Từ かける ở câu này có nghĩa là gì? Khác gì với めがねをかける?",
      ],
    };
  }

  if (text.includes("phát âm") || text.includes("nói") || text.includes("đàm thoại")) {
    return {
      replyText:
        "Hướng dẫn luyện phát âm và kỹ thuật nhại giọng (Shadowing) cho câu này:",
      japaneseContext: {
        sentence: currentSentence,
        translation: currentTranslation,
        notes: [
          "Lưu ý cao độ âm tiết (Pitch Accent): Giữ nhịp ổn định và hạ giọng tự nhiên ở cuối câu",
          "Tập ngắt nghỉ đúng chỗ sau các trợ từ liên kết để câu nói nghe liền mạch và truyền cảm",
        ],
      },
      suggestedFollowUps: [
        "Tại sao phụ đề ghi là 〜てる mà không phải 〜ている?",
        "Nghe thử phát âm chuẩn từng từ",
      ],
    };
  }

  if (text.includes("cảm ơn") || text.includes("thank")) {
    return {
      replyText:
        "Rất vui được đồng hành cùng bạn. Bất cứ khi nào bạn thắc mắc về tầng nghĩa của từ, cách nói tắt hay sắc thái nhân vật, hãy nhắn cho tôi nhé.",
      suggestedFollowUps: [
        "Tóm tắt ngắn gọn nội dung video từ đầu đến đoạn này giúp tôi",
        "Phân tích ngữ pháp câu này",
      ],
    };
  }

  // Phản hồi thông minh mặc định khi nhận câu hỏi bất kỳ
  return {
    replyText: `Tôi đã ghi nhận câu hỏi của bạn về nội dung này: "${userInput}". Dưới đây là phân tích chi tiết:`,
    japaneseContext: {
      sentence: currentSentence,
      translation: currentTranslation,
      notes: [
        "Câu thoại phản ánh quy chuẩn đàm thoại tự nhiên của người Nhật trong hoàn cảnh cụ thể",
        "Bạn có thể chọn các gợi ý bên dưới để tìm hiểu sâu hơn về nghĩa bóng, văn nói hoặc kính ngữ",
      ],
    },
    suggestedFollowUps: [
      "Tại sao từ 案件 ở đoạn này lại dịch là dự án?",
      "Câu này nghe có vẻ lịch sự nhưng nhân vật đang mỉa mai hay khen thật lòng?",
      "Nếu đổi câu lúc nãy sang kính ngữ (Keigo) để nói với sếp thì nói thế nào?",
    ],
  };
}

