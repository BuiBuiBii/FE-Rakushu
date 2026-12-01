import { NextRequest, NextResponse } from "next/server";
import path from "path";
import kuromoji from "kuromoji";
import {
  TranscriptToken,
  TranscriptBunsetsu,
  TranscriptItem,
  TranscriptLearningUnit,
  TimestampValidationResult,
  JapanesePartOfSpeech,
  DependencyRelationship,
} from "@/types/curator-transcript";

// ============================================================================
// KUROMOJI SINGLETON INITIALIZATION
// ============================================================================
let tokenizerPromise: Promise<kuromoji.Tokenizer<kuromoji.IpadicFeatures>> | null = null;

function getTokenizer(): Promise<kuromoji.Tokenizer<kuromoji.IpadicFeatures>> {
  if (!tokenizerPromise) {
    tokenizerPromise = new Promise((resolve, reject) => {
      // Path to dictionary in node_modules/kuromoji/dict
      const dicPath = path.join(process.cwd(), "node_modules", "kuromoji", "dict");
      kuromoji.builder({ dicPath }).build((err, tokenizer) => {
        if (err) {
          console.error("[Kuromoji API] Error building tokenizer:", err);
          tokenizerPromise = null;
          reject(err);
        } else {
          resolve(tokenizer);
        }
      });
    });
  }
  return tokenizerPromise;
}

// ============================================================================
// TIME HELPERS
// ============================================================================
function timeSpanToSeconds(timeSpan: string | null | undefined): number {
  if (!timeSpan) return 0;
  const parts = timeSpan.trim().split(":");
  if (parts.length < 3) return 0;
  const hours = parseFloat(parts[0]) || 0;
  const minutes = parseFloat(parts[1]) || 0;
  const seconds = parseFloat(parts[2]) || 0;
  return hours * 3600 + minutes * 60 + seconds;
}

function secondsToTimeSpan(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const totalTicks = Math.round(clamped * 10000000);
  const fractionTicks = totalTicks % 10000000;
  const wholeSeconds = Math.floor(totalTicks / 10000000);
  const hours = Math.floor(wholeSeconds / 3600);
  const minutes = Math.floor((wholeSeconds % 3600) / 60);
  const seconds = wholeSeconds % 60;



  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(fractionTicks).padStart(7, "0")}`;
}

// ============================================================================
// GRAMMAR & POS MAPPING HELPERS
// ============================================================================
function mapPartOfSpeech(kToken: kuromoji.IpadicFeatures): JapanesePartOfSpeech {
  const pos = kToken.pos;
  const d1 = kToken.pos_detail_1;
  const code = d1 && d1 !== "*" ? `${pos}-${d1}` : pos;

  if (pos === "接頭辞") {
    return {
      id: `pos-${code}`,
      code,
      name: "Tiếp đầu ngữ (Tiền tố)",
      japaneseName: "接頭辞",
      description: "Đứng trước danh từ/động từ để biểu đạt lịch sự hoặc bổ nghĩa (お, ご, 第, 超)",
    };
  }
  if (pos === "接尾辞") {
    return {
      id: `pos-${code}`,
      code,
      name: "Tiếp vĩ ngữ (Hậu tố)",
      japaneseName: "接尾辞",
      description: "Gắn sau từ để chỉ sự kính trọng hoặc đơn vị đếm (さん, 様, たち, 的)",
    };
  }
  if (pos === "名詞") {
    if (d1 === "数詞") {
      return {
        id: `pos-${code}`,
        code,
        name: "Số từ",
        japaneseName: "数詞",
        description: "Chữ số, số lượng đếm (1, 2, 一, 二, 箇)",
      };
    }
    if (d1 === "固有名詞") {
      return {
        id: `pos-${code}`,
        code,
        name: "Danh từ riêng",
        japaneseName: "固有名詞",
        description: "Tên người, địa danh, tên tổ chức riêng biệt",
      };
    }
    if (d1 === "代名詞") {
      return {
        id: `pos-${code}`,
        code,
        name: "Đại từ nhân xưng / chỉ thị",
        japaneseName: "代名詞",
        description: "Từ xưng hô hoặc chỉ thị vị trí (私, あなた, これ, それ)",
      };
    }
    return {
      id: `pos-${code}`,
      code,
      name: "Danh từ",
      japaneseName: "普通名詞",
      description: "Chỉ người, đồ vật, khái niệm hoặc sự việc",
    };
  }
  if (pos === "動詞") {
    return {
      id: `pos-${code}`,
      code,
      name: "Động từ",
      japaneseName: "動詞",
      description: "Biểu thị hành động, trạng thái hoặc chuyển động",
    };
  }
  if (pos === "形容詞") {
    return {
      id: `pos-${code}`,
      code,
      name: "Tính từ đuôi い",
      japaneseName: "イ形容詞",
      description: "Bổ nghĩa cho danh từ hoặc làm vị ngữ tính chất",
    };
  }
  if (pos === "形状詞") {
    return {
      id: `pos-${code}`,
      code,
      name: "Tính từ đuôi な (Hình trạng từ)",
      japaneseName: "ナ形容詞",
      description: "Tính từ đuôi な biểu thị tính chất, diện mạo",
    };
  }
  if (pos === "助詞") {
    return {
      id: `pos-${code}`,
      code,
      name: `Trợ từ ${d1 !== "*" ? `(${d1})` : ""}`,
      japaneseName: "助詞",
      description: "Liên kết ngữ pháp giữa các thành phần câu (は, が, を, に, で, と)",
    };
  }
  if (pos === "助動詞") {
    return {
      id: `pos-${code}`,
      code,
      name: "Trợ động từ",
      japaneseName: "助動詞",
      description: "Bổ sung ý nghĩa thời thì, lịch sự, khả năng, phủ định (ます, た, ない, らしい)",
    };
  }
  if (pos === "感動詞") {
    return {
      id: `pos-${code}`,
      code,
      name: "Thán từ (Cảm thán/Chào hỏi)",
      japaneseName: "感動詞",
      description: "Từ dùng chào hỏi hoặc bộc lộ cảm xúc (こんにちは, はい, ええ)",
    };
  }
  if (pos === "副詞") {
    return {
      id: `pos-${code}`,
      code,
      name: "Phó từ",
      japaneseName: "副詞",
      description: "Bổ nghĩa cho động từ, tính từ hoặc toàn câu (とても, もう, すぐ)",
    };
  }
  if (pos === "記号" || pos === "補助記号") {
    return {
      id: `pos-${code}`,
      code,
      name: "Dấu câu / Ký hiệu",
      japaneseName: "句読点・記号",
      description: "Dấu chấm tròn, phẩy, hỏi hoặc dấu ngoặc (。, 、, ？, ！)",
    };
  }

  return {
    id: `pos-${code}`,
    code,
    name: pos || "Từ loại khác",
    japaneseName: pos || "品詞",
    description: "Thành phần từ tố ngôn ngữ học",
  };
}

function mapDependency(kToken: kuromoji.IpadicFeatures, index: number, total: number): DependencyRelationship {
  const surface = kToken.surface_form;
  const pos = kToken.pos;

  if (surface === "。" || surface === "？" || surface === "！") {
    return {
      id: "dep-punct",
      code: "punct",
      name: "Dấu câu kết thúc",
      japaneseName: "句読点",
      description: "Dấu câu phân tách hoặc kết thúc câu",
    };
  }
  if (surface === "、") {
    return {
      id: "dep-punct-comma",
      code: "punct",
      name: "Dấu phẩy ngắt nhịp",
      japaneseName: "読点",
      description: "Dấu ngắt nhịp giữa các vế câu",
    };
  }
  if (surface === "は") {
    return {
      id: "dep-case-wa",
      code: "case",
      name: "Trợ từ chủ đề (Topic Marker)",
      japaneseName: "係助詞・題目標識",
      description: "Đánh dấu chủ đề trung tâm của câu nói",
    };
  }
  if (surface === "が") {
    return {
      id: "dep-case-ga",
      code: "case",
      name: "Trợ từ chủ ngữ (Subject Marker)",
      japaneseName: "格助詞・主語標識",
      description: "Đánh dấu chủ thể của hành động hoặc trạng thái",
    };
  }
  if (surface === "を") {
    return {
      id: "dep-case-o",
      code: "case",
      name: "Trợ từ tân ngữ (Direct Object)",
      japaneseName: "格助詞・目的語標識",
      description: "Đánh dấu đối tượng tiếp nhận tác động của ngoại động từ",
    };
  }
  if (pos === "助動詞") {
    return {
      id: "dep-aux",
      code: "aux",
      name: "Trợ động từ bổ trợ",
      japaneseName: "助動詞",
      description: "Bổ trợ ý nghĩa thời, thể, lịch sự cho vị ngữ",
    };
  }
  if (pos === "動詞" || (pos === "名詞" && index === total - 2)) {
    return {
      id: "dep-root",
      code: "root",
      name: "Vị ngữ trung tâm (Gốc câu)",
      japaneseName: "文の根（ルート）",
      description: "Đóng vai trò hạt nhân trung tâm ngữ pháp của toàn bộ câu",
    };
  }
  if (pos === "形容詞") {
    return {
      id: "dep-amod",
      code: "amod",
      name: "Bổ ngữ tính từ",
      japaneseName: "連体修飾語",
      description: "Bổ nghĩa phẩm chất cho danh từ đi liền kề",
    };
  }
  if (pos === "接頭辞" || pos === "接尾辞") {
    return {
      id: "dep-compound",
      code: "compound",
      name: "Từ ghép phức hợp",
      japaneseName: "複合語",
      description: "Thành phần gắn kết tạo nên từ ghép phái sinh",
    };
  }

  return {
    id: "dep-dep",
    code: "dep",
    name: "Quan hệ cú pháp phụ thuộc",
    japaneseName: "従属関係",
    description: "Thành phần phụ thuộc ngữ nghĩa trong câu",
  };
}

// ============================================================================
// TIMESTAMP VALIDATION LOGIC
// ============================================================================
function validateItemsTimestamps(
  items: TranscriptItem[],
  segmentStartSec: number,
  segmentEndSec: number
): TimestampValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const details: { itemId: string; surface: string; issue: string }[] = [];

  let missingCount = 0;

  items.forEach((item, idx) => {
    if (!item.startTime || !item.endTime) {
      missingCount++;
      const issue = `Item #${item.sequence} ("${item.surface}") chưa có mốc timestamp!`;
      warnings.push(issue);
      details.push({ itemId: item.id, surface: item.surface, issue });
      return;
    }

    const startSec = timeSpanToSeconds(item.startTime);
    const endSec = timeSpanToSeconds(item.endTime);

    if (startSec >= endSec) {
      const issue = `Item #${item.sequence} ("${item.surface}") có startTime (${item.startTime}) >= endTime (${item.endTime})!`;
      errors.push(issue);
      details.push({ itemId: item.id, surface: item.surface, issue });
    }

    if (startSec < segmentStartSec - 0.05) {
      const issue = `Item #${item.sequence} ("${item.surface}") bắt đầu trước segment: ${item.startTime} < ${secondsToTimeSpan(segmentStartSec)}`;
      warnings.push(issue);
      details.push({ itemId: item.id, surface: item.surface, issue });
    }

    if (endSec > segmentEndSec + 0.05) {
      const issue = `Item #${item.sequence} ("${item.surface}") kết thúc sau segment: ${item.endTime} > ${secondsToTimeSpan(segmentEndSec)}`;
      warnings.push(issue);
      details.push({ itemId: item.id, surface: item.surface, issue });
    }

    // Check order with previous item
    if (idx > 0 && items[idx - 1].endTime) {
      const prevEnd = timeSpanToSeconds(items[idx - 1].endTime!);
      if (startSec < prevEnd - 0.1) {
        const issue = `Item #${item.sequence} ("${item.surface}") bị chồng chéo thời gian với từ trước: bắt đầu lúc ${item.startTime} nhưng từ trước kết thúc ${items[idx - 1].endTime}`;
        warnings.push(issue);
        details.push({ itemId: item.id, surface: item.surface, issue });
      }
    }
  });

  return {
    isValid: errors.length === 0 && missingCount === 0,
    hasMissingTimestamps: missingCount > 0,
    missingItemCount: missingCount,
    errors,
    warnings,
    details,
  };
}

// ============================================================================
// API POST HANDLER
// ============================================================================
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { text, segmentStartTime = "00:00:00.0000000", segmentEndTime = "00:00:05.0000000" } = body;

    if (!text || typeof text !== "string") {
      return NextResponse.json(
        { error: "Văn bản tiếng Nhật 'text' không được để trống" },
        { status: 400 }
      );
    }

    const hasJapanese = /[\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf\u3400-\u4dbf\u31f0-\u31ff\uff66-\uff9f]/.test(text);
    if (!hasJapanese) {
      return NextResponse.json(
        {
          error: "Văn bản không phải là chữ Nhật. Kuromoji chỉ phân rã các câu chứa chữ Nhật (Kanji, Hiragana hoặc Katakana).",
        },
        { status: 422 }
      );
    }

    const tokenizer = await getTokenizer();
    const allRawTokens = tokenizer.tokenize(text.trim());
    // Loại bỏ token chỉ chứa khoảng trắng để item gửi backend luôn có text hợp lệ
    const rawTokens: Array<{ kToken: kuromoji.IpadicFeatures; charStart: number; charEnd: number }> = [];
    let scanCharIdx = 0;
    for (const kt of allRawTokens) {
      const len = (kt.surface_form || "").length;
      const start = scanCharIdx;
      const end = start + len;
      scanCharIdx = end;
      if (kt.surface_form && kt.surface_form.trim().length > 0) {
        rawTokens.push({ kToken: kt, charStart: start, charEnd: end });
      }
    }

    const segmentStartSec = timeSpanToSeconds(segmentStartTime);
    const segmentEndSec = Math.max(segmentStartSec, timeSpanToSeconds(segmentEndTime));
    const duration = Math.max(0, segmentEndSec - segmentStartSec);

    // Tính tổng trọng số ký tự để chia tỉ lệ timestamp cho từng token
    const totalCharWeight =
      rawTokens.reduce((acc, { kToken: t }) => {
        const len = t.surface_form.trim().length;
        return acc + (t.pos === "記号" || t.pos === "補助記号" ? 0.3 : Math.max(1, len));
      }, 0) || 1;

    let currentOffset = segmentStartSec;

    const tokens: TranscriptToken[] = [];
    const items: TranscriptItem[] = [];
    const suggestedLearningUnits: TranscriptLearningUnit[] = [];

    rawTokens.forEach(({ kToken, charStart, charEnd }, idx) => {
      const surface = kToken.surface_form.trim();
      const reading = (kToken.reading || surface).trim() || surface;
      const lemma = (kToken.basic_form || surface).trim() || surface;
      const pos = mapPartOfSpeech(kToken);
      const dep = mapDependency(kToken, idx, rawTokens.length);

      const isPunctuation =
        kToken.pos === "記号" ||
        kToken.pos === "補助記号" ||
        surface === "。" ||
        surface === "、" ||
        surface === "？" ||
        surface === "！";

      const weight = isPunctuation ? 0.3 : Math.max(1, surface.length);
      const tokenDuration = (weight / totalCharWeight) * duration;
      const tokenStart = Math.min(currentOffset, segmentEndSec);
      const isLastToken = idx === rawTokens.length - 1;
      const tokenEnd = isLastToken
        ? Math.max(tokenStart, segmentEndSec)
        : Math.max(tokenStart, Math.min(segmentEndSec, tokenStart + tokenDuration));
      currentOffset = tokenEnd;

      const startTimeStr = secondsToTimeSpan(tokenStart);
      const endTimeStr = secondsToTimeSpan(tokenEnd);

      const startIndex = charStart;
      const endIndex = charEnd;

      // Token object
      const tokenObj: TranscriptToken = {
        id: `tok-${Date.now()}-${idx}`,
        sequence: idx,
        startIndex,
        endIndex,
        surface,
        lemma,
        reading,
        japanesePartOfSpeech: pos,
        dependencyRelationship: dep,
        confidence: isPunctuation ? 1.0 : 0.95,
        startTime: startTimeStr,
        endTime: endTimeStr,
      };
      tokens.push(tokenObj);

      // Item object (AWS Transcribe item style)
      const itemObj: TranscriptItem = {
        id: `item-${Date.now()}-${idx}`,
        sequence: idx + 1,
        type: isPunctuation ? "punctuation" : "pronunciation",
        surface,
        text: surface,
        confidence: isPunctuation ? 1.0 : 0.95,
        startTime: startTimeStr,
        endTime: endTimeStr,
        reading,
        posCode: pos.code,
      };
      items.push(itemObj);

      // Không tự động tạo mock learning unit giả lập trong tokenize API
      // Learning Unit chỉ được tạo thông qua API tri thức chính thức từ hệ thống
    });

    // Gom cụm Bunsetsu đơn giản dựa trên trợ từ / dấu câu
    const bunsetsus: TranscriptBunsetsu[] = [];
    let currentBunTokens: TranscriptToken[] = [];
    let bunSeq = 0;

    tokens.forEach((t) => {
      currentBunTokens.push(t);
      const isBoundary =
        t.japanesePartOfSpeech.code.startsWith("助詞") ||
        t.surface === "。" ||
        t.surface === "、" ||
        t.surface === "？" ||
        t.surface === "！";

      if (isBoundary) {
        const bunText = currentBunTokens.map((bt) => bt.surface).join("");
        bunsetsus.push({
          id: `bun-${Date.now()}-${bunSeq}`,
          sequence: bunSeq,
          text: bunText,
          startIndex: currentBunTokens[0].startIndex,
          endIndex: currentBunTokens[currentBunTokens.length - 1].endIndex,
          tokens: [...currentBunTokens],
        });
        bunSeq++;
        currentBunTokens = [];
      }
    });

    if (currentBunTokens.length > 0) {
      const bunText = currentBunTokens.map((bt) => bt.surface).join("");
      bunsetsus.push({
        id: `bun-${Date.now()}-${bunSeq}`,
        sequence: bunSeq,
        text: bunText,
        startIndex: currentBunTokens[0].startIndex,
        endIndex: currentBunTokens[currentBunTokens.length - 1].endIndex,
        tokens: [...currentBunTokens],
      });
    }

    // Kiểm tra timestamp tính hợp lệ
    const timestampValidation = validateItemsTimestamps(items, segmentStartSec, segmentEndSec);

    return NextResponse.json({
      success: true,
      text,
      segmentStartTime,
      segmentEndTime,
      tokens,
      items,
      bunsetsus,
      suggestedLearningUnits,
      timestampValidation,
    });
  } catch (error) {
    console.error("[Kuromoji Tokenize API Error]:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Lỗi khi phân rã với Kuromoji",
      },
      { status: 500 }
    );
  }
}
