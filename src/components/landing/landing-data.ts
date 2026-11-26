export interface RubyPart {
  text: string;
  reading?: string;
}

export interface DemoToken {
  parts: RubyPart[];
  pos: string;
  lemma: string;
  meaning: string;
  aiNotePrefix: string;
  aiNoteHighlight?: string;
  aiNoteSuffix: string;
  exJp: string;
  exVi: string;
}

export interface DemoSentence {
  time: string;
  progress: string;
  speaker: string;
  speakerInitial: string;
  speakerBadgeClass: string;
  image: string;
  vi: string;
  plainJp: string;
  tokens: DemoToken[];
}

export interface HowItWorksStep {
  number: string;
  title: string;
  description: string;
  highlighted?: boolean;
}

export interface RealLifeContextCard {
  badge: string;
  quote: string;
  aiPrefix: string;
  aiEmphasis: string;
  aiSuffix: string;
}

export interface TeamMember {
  number: string;
  name: string;
  role: string;
}

export const AMBIENT_FRAMES: string[] = [
  "https://images.unsplash.com/photo-1542051841857-5f90071e7989?auto=format&fit=crop&w=500&q=75",
  "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=500&q=75",
  "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=500&q=75",
  "https://images.unsplash.com/photo-1528360983277-13d401cdc186?auto=format&fit=crop&w=500&q=75",
  "https://images.unsplash.com/photo-1524413840807-0c3cb6fa808d?auto=format&fit=crop&w=500&q=75",
  "https://images.unsplash.com/photo-1492571350019-22de08371fd3?auto=format&fit=crop&w=500&q=75",
  "https://images.unsplash.com/photo-1536098561742-ca998e48cbcc?auto=format&fit=crop&w=500&q=75",
  "https://images.unsplash.com/photo-1545569341-9eb8b30979d9?auto=format&fit=crop&w=500&q=75",
];

export interface GreetingPair {
  jp: string;
  vi: string;
}

export const ROTATING_JP_GREETINGS: GreetingPair[] = [
  {
    jp: "ちょっとだけ話せます。",
    vi: "Mình nói được một chút tiếng Nhật.",
  },
  {
    jp: "アニメで日本語を学ぼう！",
    vi: "Cùng học tiếng Nhật qua anime nhé!",
  },
  {
    jp: "毎日5分、自然に聞き取れる。",
    vi: "Mỗi ngày 5 phút, nghe hiểu tự nhiên.",
  },
  {
    jp: "渋谷を散歩しましょうか。",
    vi: "Chúng ta cùng đi dạo quanh Shibuya nhé?",
  },
];

export const HOW_IT_WORKS_STEPS: HowItWorksStep[] = [
  {
    number: "01",
    title: "Nhập video & chạm hiểu ngữ cảnh",
    description:
      "Dán liên kết YouTube hoặc tải video cá nhân để AI tạo phụ đề tách cụm kèm phiên âm, rồi chạm vào từ bất kỳ để tra nghĩa tức thì và hỏi trợ lý AI giải thích sắc thái.",
    highlighted: true,
  },
  {
    number: "02",
    title: "Ôn lại đúng phân cảnh",
    description:
      "Lưu thẻ từ vựng kèm ảnh cắt cảnh và đoạn âm thanh 4 giây, sau đó ôn tập theo lịch nhắc thông minh.",
  },
  {
    number: "03",
    title: "Luyện nói theo giọng mẫu",
    description:
      "Tạo bộ luyện nói từ video, phân vai luyện tập cùng bạn học và so sánh điểm phát âm, nhịp nói, ngữ điệu.",
  },
];

export const DEMO_SENTENCES: DemoSentence[] = [
  {
    time: "00:14",
    progress: "33%",
    speaker: "An",
    speakerInitial: "A",
    speakerBadgeClass: "bg-[#E8A33D] text-slate-950",
    image:
      "https://images.unsplash.com/photo-1542051841857-5f90071e7989?auto=format&fit=crop&w=1200&q=85",
    vi: '"Hôm nay trời đẹp quá, chúng ta cùng đi dạo quanh Shibuya nhé."',
    plainJp: "今日は天気がいいので、渋谷を散歩しましょうか。",
    tokens: [
      {
        parts: [{ text: "今日", reading: "きょう" }, { text: "は" }],
        pos: "Danh từ + Trợ từ",
        lemma: "今日 (きょう) · Từ điển Nhật - Việt",
        meaning: "Hôm nay",
        aiNotePrefix: "Trợ từ ",
        aiNoteHighlight: "は",
        aiNoteSuffix:
          ' đánh dấu chủ đề thời gian "hôm nay", mở đầu tự nhiên cho câu trò chuyện đời thường.',
        exJp: "今日はとても暖かいですね。",
        exVi: "Hôm nay trời ấm áp quá nhỉ.",
      },
      {
        parts: [
          { text: "天気", reading: "てんき" },
          { text: "がいいので、" },
        ],
        pos: "Cụm nguyên nhân",
        lemma: "天気 (てんき) + ので · Từ điển Nhật - Việt",
        meaning: "Vì thời tiết đẹp",
        aiNotePrefix: "Cấu trúc ",
        aiNoteHighlight: "〜ので",
        aiNoteSuffix:
          " diễn tả nguyên nhân khách quan, mang sắc thái mềm mại và lịch sự hơn so với cách nói 〜から.",
        exJp: "雨が降っているので、傘を持ちましょう。",
        exVi: "Vì trời đang mưa nên hãy mang theo ô nhé.",
      },
      {
        parts: [{ text: "渋谷", reading: "しぶや" }, { text: "を" }],
        pos: "Địa danh + Trợ từ",
        lemma: "渋谷 (しぶや) · Từ điển Nhật - Việt",
        meaning: "Quanh Shibuya",
        aiNotePrefix: "Trợ từ ",
        aiNoteHighlight: "を",
        aiNoteSuffix:
          " đi cùng động từ di chuyển 散歩する để chỉ không gian đi qua hoặc dạo quanh.",
        exJp: "週末によく渋谷を歩きます。",
        exVi: "Cuối tuần tôi thường đi bộ quanh Shibuya.",
      },
      {
        parts: [
          { text: "散歩", reading: "さんぽ" },
          { text: "しましょうか。" },
        ],
        pos: "Động từ mời rủ",
        lemma: "散歩する · Từ điển Nhật - Việt",
        meaning: "Cùng đi dạo nhé",
        aiNotePrefix: "Dạng rủ rê nhẹ nhàng ",
        aiNoteHighlight: "「散歩しましょうか」",
        aiNoteSuffix:
          " thể hiện sự thân thiện, lịch sự vừa phải khi mời bạn bè đi dạo cùng.",
        exJp: "毎朝、公園を散歩するのが好きです。",
        exVi: "Tôi thích đi dạo trong công viên mỗi sáng.",
      },
    ],
  },
  {
    time: "01:08",
    progress: "66%",
    speaker: "Haru",
    speakerInitial: "H",
    speakerBadgeClass: "bg-[#5B8267] text-white",
    image:
      "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=1200&q=85",
    vi: '"Nghe nói quán cà phê cổ kia có bánh matcha cực kỳ ngon đấy!"',
    plainJp: "あの喫茶店の抹茶ケーキ、めっちゃ美味しいらしいよ。",
    tokens: [
      {
        parts: [
          { text: "あの" },
          { text: "喫茶店", reading: "きっさてん" },
          { text: "の" },
        ],
        pos: "Danh từ",
        lemma: "喫茶店 (きっさてん) · Từ điển Nhật - Việt",
        meaning: "Quán cà phê cổ kia",
        aiNotePrefix: "",
        aiNoteHighlight: "喫茶店",
        aiNoteSuffix:
          " thường chỉ những quán cà phê kiểu Nhật truyền thống, mang hơi hướng hoài cổ khác với các tiệm cà phê hiện đại.",
        exJp: "駅前の古い喫茶店で本を読みます。",
        exVi: "Tôi đọc sách ở quán cà phê cổ trước nhà ga.",
      },
      {
        parts: [
          { text: "抹茶", reading: "まっちゃ" },
          { text: "ケーキ、" },
        ],
        pos: "Danh từ ghép",
        lemma: "抹茶 (まっちゃ) · Từ điển Nhật - Việt",
        meaning: "Bánh Matcha",
        aiNotePrefix: "Trong văn nói thân mật, trợ từ chủ ngữ ",
        aiNoteHighlight: "は hoặc が",
        aiNoteSuffix:
          " thường được lược bỏ để câu nói nghe ngắn gọn và tự nhiên hơn.",
        exJp: "京都の抹茶スイーツが大好きです。",
        exVi: "Tôi rất thích đồ ngọt matcha ở Kyoto.",
      },
      {
        parts: [{ text: "めっちゃ" }],
        pos: "Từ lóng đời thường",
        lemma: "めっちゃ · Khẩu ngữ vùng Kansai",
        meaning: "Cực kỳ / Rất",
        aiNotePrefix: "Từ lóng ",
        aiNoteHighlight: "めっちゃ",
        aiNoteSuffix:
          " bắt nguồn từ phương ngữ Kansai nhưng nay cực kỳ phổ biến trên toàn nước Nhật trong giao tiếp giới trẻ.",
        exJp: "昨日の映画、めっちゃ面白かった！",
        exVi: "Bộ phim hôm qua hay cực kỳ luôn!",
      },
      {
        parts: [
          { text: "美味", reading: "おい" },
          { text: "しいらしいよ。" },
        ],
        pos: "Tính từ + Nghe nói",
        lemma: "美味しい + らしい · Từ điển Nhật - Việt",
        meaning: "Nghe nói là ngon đấy",
        aiNotePrefix: "Đuôi ",
        aiNoteHighlight: "〜らしい",
        aiNoteSuffix:
          " diễn tả thông tin nghe được từ người khác hoặc đánh giá trên mạng; tiểu từ よ mang sắc thái chia sẻ hào hứng.",
        exJp: "来週から寒くなるらしいよ。",
        exVi: "Nghe nói từ tuần sau trời sẽ trở lạnh đấy.",
      },
    ],
  },
  {
    time: "02:45",
    progress: "100%",
    speaker: "Minh",
    speakerInitial: "M",
    speakerBadgeClass: "bg-[#2E90D9] text-white",
    image:
      "https://images.unsplash.com/photo-1528360983277-13d401cdc186?auto=format&fit=crop&w=1200&q=85",
    vi: '"Xin lỗi đã để quý khách chờ lâu. Xin mời dùng trà ạ."',
    plainJp: "お待たせいたしました。お茶をどうぞ。",
    tokens: [
      {
        parts: [
          { text: "お" },
          { text: "待", reading: "ま" },
          { text: "たせ" },
        ],
        pos: "Kính ngữ",
        lemma: "待たせる · Từ điển Nhật - Việt",
        meaning: "Để quý khách chờ",
        aiNotePrefix: "Tiền tố ",
        aiNoteHighlight: "お",
        aiNoteSuffix:
          " kết hợp với động từ 待たせ là mẫu câu phục vụ chuẩn mực tại nhà hàng và công sở Nhật Bản.",
        exJp: "大変お待たせして申し訳ございません。",
        exVi: "Thành thật xin lỗi vì đã để quý khách chờ rất lâu.",
      },
      {
        parts: [{ text: "いたしました。" }],
        pos: "Khiêm nhường ngữ",
        lemma: "致す (いたす) · Từ điển Nhật - Việt",
        meaning: "Đã thực hiện (lịch sự cao)",
        aiNotePrefix: "",
        aiNoteHighlight: "いたしました",
        aiNoteSuffix:
          " là dạng khiêm nhường của しました, hạ thấp hành động của người nói để bày tỏ sự tôn trọng với khách hàng.",
        exJp: "資料を確認いたしました。",
        exVi: "Tôi đã kiểm tra tài liệu xong rồi ạ.",
      },
      {
        parts: [
          { text: "お" },
          { text: "茶", reading: "ちゃ" },
          { text: "をどうぞ。" },
        ],
        pos: "Cụm mời lịch sự",
        lemma: "お茶 + どうぞ · Từ điển Nhật - Việt",
        meaning: "Xin mời dùng trà",
        aiNotePrefix: "",
        aiNoteHighlight: "どうぞ",
        aiNoteSuffix:
          " dùng khi mời hoặc trao đồ cho đối phương, ngắn gọn nhưng rất lịch sự trong bối cảnh quán trà.",
        exJp: "熱いのでお気をつけて、どうぞ。",
        exVi: "Trà còn nóng nên xin cẩn thận, mời quý khách dùng.",
      },
    ],
  },
];

export const REAL_LIFE_CONTEXTS: RealLifeContextCard[] = [
  {
    badge: "Anime · Tiếng lóng đời thường",
    quote: "「めっちゃ美味しいらしい！」",
    aiPrefix: "Tự nhận diện từ lóng ",
    aiEmphasis: "めっちゃ",
    aiSuffix: " (cực kỳ) và giải thích cách dùng phổ biến của giới trẻ Nhật.",
  },
  {
    badge: "Công sở · Kính ngữ",
    quote: "「お待たせいたしました。」",
    aiPrefix: "Phân biệt rõ cách dùng lịch sự cao ",
    aiEmphasis: "いたしました",
    aiSuffix: " thay cho cách nói thông thường しました khi tiếp khách.",
  },
  {
    badge: "Vlog · Giao tiếp tự nhiên",
    quote: "「渋谷を散歩しましょうか。」",
    aiPrefix: "Tách cụm theo đúng nhịp nói tự nhiên, kèm ",
    aiEmphasis: "5 câu ví dụ đời thực",
    aiSuffix: " để bạn áp dụng ngay trong hội thoại hằng ngày.",
  },
];

export const TEAM_MEMBERS: TeamMember[] = [
  {
    number: "01",
    name: "Thành viên 1 • Trưởng nhóm",
    role: "Định hướng sản phẩm & Kết nối trải nghiệm AI",
  },
  {
    number: "02",
    name: "Thành viên 2 • Ngôn ngữ Nhật",
    role: "Xử lý phụ đề thông minh & Từ vựng đời sống",
  },
  {
    number: "03",
    name: "Thành viên 3 • Trải nghiệm học",
    role: "Trình phát video tương tác & Thẻ ôn tập",
  },
  {
    number: "04",
    name: "Thành viên 4 • Vận hành nền tảng",
    role: "Tài khoản, Lịch ôn tập & Quản lý gói học",
  },
];
