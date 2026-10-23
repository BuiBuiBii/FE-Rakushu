/**
 * Tiện ích xử lý Slug URL hỗ trợ đa ngôn ngữ (Tiếng Việt, Tiếng Anh, Tiếng Nhật Hiragana/Katakana/Kanji)
 * Đảm bảo luôn sinh ra slug URL hợp lệ theo chuẩn SEO và quy tắc: [a-z0-9]+(?:-[a-z0-9]+)*
 */

// Bảng ánh xạ Kana kép (Youon - 拗音)
const KANA_COMPOUNDS: Record<string, string> = {
  // Hiragana
  きゃ: "kya", きゅ: "kyu", きょ: "kyo",
  しゃ: "sha", しゅ: "shu", しょ: "sho",
  ちゃ: "cha", ちゅ: "chu", ちょ: "cho",
  にゃ: "nya", にゅ: "nyu", にょ: "nyo",
  ひゃ: "hya", ひゅ: "hyu", ひょ: "hyo",
  みゃ: "mya", みゅ: "myu", みょ: "myo",
  りゃ: "rya", りゅ: "ryu", りょ: "ryo",
  ぎゃ: "gya", ぎゅ: "gyu", ぎょ: "gyo",
  じゃ: "ja", じゅ: "ju", じょ: "jo",
  ぢゃ: "ja", ぢゅ: "ju", ぢょ: "jo",
  びゃ: "bya", びゅ: "byu", びょ: "byo",
  ぴゃ: "pya", ぴゅ: "pyu", ぴょ: "pyo",
  ふぁ: "fa", ふぃ: "fi", ふぇ: "fe", ふぉ: "fo",
  てぃ: "ti", でぃ: "di",

  // Katakana
  キャ: "kya", キュ: "kyu", キョ: "kyo",
  シャ: "sha", シュ: "shu", ショ: "sho",
  チャ: "cha", チュ: "chu", チョ: "cho",
  ニャ: "nya", ニュ: "nyu", ニョ: "nyo",
  ヒャ: "hya", ヒュ: "hyu", ヒョ: "hyo",
  ミャ: "mya", ミュ: "myu", ミョ: "myo",
  リャ: "rya", リュ: "ryu", リョ: "ryo",
  ギャ: "gya", ギュ: "gyu", ギョ: "gyo",
  ジャ: "ja", ジュ: "ju", ジョ: "jo",
  ヂャ: "ja", ヂュ: "ju", ヂョ: "jo",
  ビャ: "bya", ビュ: "byu", ビョ: "byo",
  ピャ: "pya", ピュ: "pyu", ピョ: "pyo",
  ファ: "fa", フィ: "fi", フェ: "fe", フォ: "fo",
  ティ: "ti", ディ: "di", ウィ: "wi", ウェ: "we", ウォ: "wo",
  ヴァ: "va", ヴィ: "vi", ヴ: "vu", ヴェ: "ve", ヴォ: "vo",
};

// Bảng ánh xạ Kana đơn (Gojūon, Dakuon, Handakuon)
const KANA_SINGLES: Record<string, string> = {
  // Hiragana
  あ: "a", い: "i", う: "u", え: "e", お: "o",
  か: "ka", き: "ki", く: "ku", け: "ke", こ: "ko",
  さ: "sa", し: "shi", す: "su", せ: "se", そ: "so",
  た: "ta", ち: "chi", つ: "tsu", て: "te", と: "to",
  な: "na", に: "ni", ぬ: "nu", ね: "ne", の: "no",
  は: "ha", ひ: "hi", ふ: "fu", へ: "he", ほ: "ho",
  ま: "ma", み: "mi", む: "mu", め: "me", も: "mo",
  や: "ya", ゆ: "yu", よ: "yo",
  ら: "ra", り: "ri", る: "ru", れ: "re", ろ: "ro",
  わ: "wa", を: "wo", ん: "n",
  が: "ga", ぎ: "gi", ぐ: "gu", げ: "ge", ご: "go",
  ざ: "za", じ: "ji", ず: "zu", ぜ: "ze", ぞ: "zo",
  だ: "da", ぢ: "ji", づ: "dzu", で: "de", ど: "do",
  ば: "ba", び: "bi", ぶ: "bu", べ: "be", ぼ: "bo",
  ぱ: "pa", ぴ: "pi", ぷ: "pu", ぺ: "pe", ぽ: "po",
  ぁ: "a", ぃ: "i", ぅ: "u", ぇ: "e", ぉ: "o",

  // Katakana
  ア: "a", イ: "i", ウ: "u", エ: "e", オ: "o",
  カ: "ka", キ: "ki", ク: "ku", ケ: "ke", コ: "ko",
  サ: "sa", シ: "shi", ス: "su", セ: "se", ソ: "so",
  タ: "ta", チ: "chi", ツ: "tsu", テ: "te", ト: "to",
  ナ: "na", ニ: "ni", ヌ: "nu", ネ: "ne", ノ: "no",
  ハ: "ha", ヒ: "hi", フ: "fu", ヘ: "he", ホ: "ho",
  マ: "ma", ミ: "mi", ム: "mu", メ: "me", モ: "mo",
  ヤ: "ya", ユ: "yu", ヨ: "yo",
  ラ: "ra", リ: "ri", ル: "ru", レ: "re", ロ: "ro",
  ワ: "wa", ヲ: "wo", ン: "n",
  ガ: "ga", ギ: "gi", グ: "gu", ゲ: "ge", ゴ: "go",
  ザ: "za", ジ: "ji", ズ: "zu", ゼ: "ze", ゾ: "zo",
  ダ: "da", ヂ: "ji", ヅ: "dzu", デ: "de", ド: "do",
  バ: "ba", ビ: "bi", ブ: "bu", ベ: "be", ボ: "bo",
  パ: "pa", ピ: "pi", プ: "pu", ペ: "pe", ポ: "po",
  ァ: "a", ィ: "i", ゥ: "u", ェ: "e", ォ: "o",
  ヴ: "vu",
};

// Từ vựng Kanji thông dụng trong giáo dục tiếng Nhật & đời sống
const COMMON_KANJI_WORDS: Record<string, string> = {
  // Cụm từ thường gặp
  日本語: "nihongo",
  日本: "nihon",
  忘れられない: "wasurerarenai",
  夏の日: "natsu-no-hi",
  夏休み: "natsuyasumi",
  春休み: "haruyasumi",
  冬休み: "fuyuyasumi",
  会話: "kaiwa",
  文法: "bunpou",
  単語: "tango",
  語彙: "goi",
  漢字: "kanji",
  発音: "hatsuon",
  聴解: "choukai",
  読解: "dokkai",
  作文: "sakubun",
  練習: "renshuu",
  復習: "fukushuu",
  予習: "yoshuu",
  宿題: "shukudai",
  試験: "shiken",
  初級: "shokyuu",
  中級: "chuukyuu",
  上級: "joukyuu",
  入門: "nyuumon",
  紹介: "shoukai",
  解説: "kaisetsu",
  説明: "setsumei",
  旅行: "ryokou",
  日常: "nichijou",
  生活: "seikatsu",
  仕事: "shigoto",
  会社: "kaisha",
  家族: "kazoku",
  友達: "tomodachi",
  料理: "ryouri",
  音楽: "ongaku",
  映画: "eiga",
  動画: "douga",
  授業: "jugyou",
  先生: "sensei",
  学生: "gakusei",
  質問: "shitsumon",
  回答: "kaitou",

  // Kanji đơn lẻ thông dụng
  忘: "wasure",
  覚: "obo",
  夏: "natsu",
  春: "haru",
  秋: "aki",
  冬: "fuyu",
  日: "hi",
  月: "tsuki",
  年: "nen",
  時: "ji",
  分: "fun",
  秒: "byou",
  朝: "asa",
  昼: "hiru",
  夜: "yoru",
  今: "ima",
  昨: "kino",
  明: "ashita",
  人: "hito",
  男: "otoko",
  女: "onna",
  子: "ko",
  親: "oya",
  友: "tomo",
  本: "hon",
  語: "go",
  話: "hana",
  聞: "ki",
  見: "mi",
  読: "yo",
  書: "ka",
  言: "i",
  食: "tabe",
  飲: "nomi",
  行: "i",
  来: "ki",
  帰: "kae",
  出: "de",
  入: "hai",
  買: "kai",
  売: "uri",
  思: "omo",
  知: "shi",
  愛: "ai",
  好: "suki",
  大: "dai",
  中: "chuu",
  小: "shou",
  新: "shin",
  古: "furu",
  高: "taka",
  安: "yasu",
  長: "naga",
  短: "mijika",
  多: "oo",
  少: "suku",
  白: "shiro",
  黒: "kuro",
  赤: "aka",
  青: "ao",
  山: "yama",
  川: "kawa",
  海: "umi",
  空: "sora",
  雨: "ame",
  雪: "yuki",
  花: "hana",
  風: "kaze",
  道: "michi",
  車: "kuruma",
  駅: "eki",
  店: "mise",
  家: "ie",
  国: "kuni",
  町: "machi",
  一: "ichi",
  二: "ni",
  三: "san",
  四: "yon",
  五: "go",
  六: "roku",
  七: "nana",
  八: "hachi",
  九: "kyuu",
  十: "juu",
  百: "hyaku",
  千: "sen",
  万: "man",
};

/**
 * Chuyển đổi văn bản tiếng Nhật (Hiragana, Katakana, Kanji) sang Romaji
 */
export function japaneseToRomaji(input: string): string {
  if (!input) return "";

  let str = input;

  // 1. Thay thế các cụm từ & Kanji thông dụng trước
  for (const [kanji, romaji] of Object.entries(COMMON_KANJI_WORDS)) {
    if (str.includes(kanji)) {
      str = str.split(kanji).join(` ${romaji} `);
    }
  }

  // 2. Chuyển đổi Kana kép (Youon)
  for (const [kana, romaji] of Object.entries(KANA_COMPOUNDS)) {
    if (str.includes(kana)) {
      str = str.split(kana).join(` ${romaji} `);
    }
  }

  // 3. Xử lý xúc âm sokuon (っ / ッ)
  str = str.replace(/[っッ]([ksthmyrwgzjdbpfc])/gi, "$1$1");
  str = str.replace(/[っッ]/g, "t");

  // 4. Xử lý trường âm Katakana (ー)
  str = str.replace(/ー/g, "-");

  // 5. Chuyển đổi Kana đơn
  let result = "";
  for (let i = 0; i < str.length; i++) {
    const char = str[i];
    if (KANA_SINGLES[char]) {
      result += KANA_SINGLES[char];
    } else {
      result += char;
    }
  }

  return result;
}

/**
 * Tạo slug chuẩn URL từ chuỗi bất kỳ:
 * - Hỗ trợ Tiếng Việt có dấu
 * - Hỗ trợ Tiếng Nhật (Hiragana, Katakana, Kanji)
 * - Tự động fallback an toàn (vd: video-k9x1m) nếu chuỗi không chứa ký tự Latin/số hợp lệ
 */
export function toSlug(str: string, fallbackPrefix: string = "video"): string {
  if (!str) return "";

  // 1. Chuyển tiếng Nhật sang Romaji
  let text = japaneseToRomaji(str);

  // 2. Chuẩn hoá Tiếng Việt & ký tự có dấu
  text = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .replace(/[_\s]+/g, "-")
    // Giữ lại ký tự thường a-z, 0-9 và dấu gạch ngang
    .replace(/([^0-9a-z-])/g, "")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

  // 3. Nếu sau khi lọc mà kết quả bị rỗng (ví dụ toàn ký tự tượng hình không rõ âm, hoặc emoji):
  if (!text) {
    // Sinh fallback slug hợp lệ với tiền tố và chuỗi ngẫu nhiên ngắn dựa trên thời gian
    const timestampSuffix = Math.floor(Date.now() / 1000).toString(36);
    return `${fallbackPrefix}-${timestampSuffix}`;
  }

  return text;
}

/**
 * Chuyên dụng cho slug video (đồng bộ với type định nghĩa POST /api/videos)
 */
export function toVideoSlug(str: string, fallbackPrefix: string = "video"): string {
  return toSlug(str, fallbackPrefix);
}

/**
 * Làm sạch chuỗi khi người dùng gõ trực tiếp vào ô input slug
 * - Cho phép giữ dấu gạch ngang '-' ở cuối để người dùng gõ từ tiếp theo
 * - Chuyển ký tự tiếng Nhật/Việt thành romaji/ascii
 */
export function cleanInputSlug(val: string): string {
  if (!val) return "";
  let text = japaneseToRomaji(val);
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .replace(/[_\s]+/g, "-")
    .replace(/([^0-9a-z-])/g, "")
    .replace(/-+/g, "-")
    .replace(/^-+/g, "");
}

/**
 * Ghép userSlug và videoSlug theo định dạng: user-slug/video-slug
 */
export function generateVideoSlug(
  titleStr: string,
  fullNameStr?: string
): string {
  const baseTitleSlug = toSlug(titleStr || "", "video");
  const userSlug = toSlug(fullNameStr || "", "user");

  if (!baseTitleSlug) return "";
  if (userSlug) {
    return `${userSlug}/${baseTitleSlug}`;
  }
  return baseTitleSlug;
}

