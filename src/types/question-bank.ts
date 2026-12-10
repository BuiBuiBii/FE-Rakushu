import {
  BankQuestionMediaType,
  QuestionAnswerDto,
  QuestionAnswerMode,
  QuestionSrsStage,
} from "./srs-api";

export interface SrsQuestionTypeInfo {
  id: string;
  code: string;
  name: string;
  description: string;
  iconName: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  expectedDurationSeconds?: number;
  answerMode: QuestionAnswerMode;
  srsStage: QuestionSrsStage;
}

export const QUESTION_ANSWER_MODE_META: Record<
  QuestionAnswerMode,
  { label: string; shortLabel: string; description: string }
> = {
  MultipleChoice: {
    label: "Trắc nghiệm (A/B/C/D)",
    shortLabel: "Trắc nghiệm",
    description: "Người học chọn 1 phương án đúng từ 2–4 lựa chọn.",
  },
  Typing: {
    label: "Gõ phím (Tự nhập)",
    shortLabel: "Gõ phím",
    description: "Người học tự gõ câu trả lời chính xác vào ô nhập.",
  },
};

export const QUESTION_SRS_STAGE_META: Record<
  QuestionSrsStage,
  { label: string; shortLabel: string; description: string }
> = {
  Recognition: {
    label: "Nhận diện",
    shortLabel: "Nhận diện",
    description: "Ưu tiên cho từ mới lưu hoặc mới ôn lần đầu.",
  },
  Contextual: {
    label: "Ngữ cảnh",
    shortLabel: "Ngữ cảnh",
    description: "Ưu tiên cho từ đang củng cố qua câu thoại / ngữ cảnh.",
  },
  Production: {
    label: "Chủ động",
    shortLabel: "Chủ động",
    description: "Ưu tiên cho từ đã quen thuộc cần tự nhớ và tái tạo.",
  },
};

export function inferDefaultAnswerMode(code?: string | null): QuestionAnswerMode {
  const upper = (code || "").trim().toUpperCase();
  if (
    upper === "TYPE_READING" ||
    upper === "TYPE_MEANING" ||
    upper === "AUDIO_DICTATION"
  ) {
    return "Typing";
  }
  return "MultipleChoice";
}

export function inferDefaultSrsStage(code?: string | null): QuestionSrsStage {
  const upper = (code || "").trim().toUpperCase();
  if (
    upper === "TYPE_READING" ||
    upper === "TYPE_MEANING" ||
    upper === "AUDIO_DICTATION"
  ) {
    return "Production";
  }
  if (
    upper === "READING_TO_KANJI" ||
    upper === "TEXT_CLOZE" ||
    upper === "VIDEO_CLOZE"
  ) {
    return "Contextual";
  }
  return "Recognition";
}

export function isTypingQuestionType(
  type?: { code?: string | null; answerMode?: QuestionAnswerMode | null } | null
): boolean {
  if (!type) return false;
  if (inferDefaultAnswerMode(type.code) === "Typing") return true;
  if (type.answerMode === "Typing") return true;
  if (type.answerMode === "MultipleChoice") return false;
  return false;
}

export const SRS_QUESTION_TYPES: SrsQuestionTypeInfo[] = [
  {
    id: "10000000-0000-0000-0000-000000000001",
    code: "WORD_TO_MEANING",
    name: "Từ vựng sang Ý nghĩa",
    description: "Đọc từ vựng/cụm từ tiếng Nhật và chọn ý nghĩa tiếng Việt chính xác nhất.",
    iconName: "BookOpen",
    badgeBg: "bg-emerald-50 dark:bg-emerald-950/40",
    badgeText: "text-emerald-700 dark:text-emerald-300",
    badgeBorder: "border-emerald-200 dark:border-emerald-800",
    expectedDurationSeconds: 15,
    answerMode: "MultipleChoice",
    srsStage: "Recognition",
  },
  {
    id: "10000000-0000-0000-0000-000000000002",
    code: "KANJI_TO_READING",
    name: "Kanji sang Cách đọc",
    description: "Xem chữ Hán/từ vựng và chọn cách đọc Hiragana đúng nhất.",
    iconName: "Languages",
    badgeBg: "bg-sky-50 dark:bg-sky-950/40",
    badgeText: "text-sky-700 dark:text-sky-300",
    badgeBorder: "border-sky-200 dark:border-sky-800",
    expectedDurationSeconds: 15,
    answerMode: "MultipleChoice",
    srsStage: "Recognition",
  },
  {
    id: "10000000-0000-0000-0000-000000000003",
    code: "READING_TO_KANJI",
    name: "Cách đọc sang Kanji",
    description: "Cho cách phát âm Hiragana/Katakana, chọn từ viết bằng chữ Hán đúng nhất.",
    iconName: "Type",
    badgeBg: "bg-indigo-50 dark:bg-indigo-950/40",
    badgeText: "text-indigo-700 dark:text-indigo-300",
    badgeBorder: "border-indigo-200 dark:border-indigo-800",
    expectedDurationSeconds: 15,
    answerMode: "MultipleChoice",
    srsStage: "Contextual",
  },
  {
    id: "10000000-0000-0000-0000-000000000004",
    code: "TYPE_READING",
    name: "Gõ cách phát âm",
    description: "Nhập trực tiếp cách đọc Hiragana chính xác cho từ hoặc cụm Kanji.",
    iconName: "Keyboard",
    badgeBg: "bg-amber-50 dark:bg-amber-950/40",
    badgeText: "text-amber-700 dark:text-amber-300",
    badgeBorder: "border-amber-200 dark:border-amber-800",
    expectedDurationSeconds: 20,
    answerMode: "Typing",
    srsStage: "Production",
  },
  {
    id: "10000000-0000-0000-0000-000000000005",
    code: "TEXT_CLOZE",
    name: "Điền từ vào ngữ cảnh câu",
    description: "Đọc câu thoại thực tế trong dự án và chọn từ/cụm từ thích hợp nhất để điền.",
    iconName: "FileText",
    badgeBg: "bg-teal-50 dark:bg-teal-950/40",
    badgeText: "text-teal-700 dark:text-teal-300",
    badgeBorder: "border-teal-200 dark:border-teal-800",
    expectedDurationSeconds: 30,
    answerMode: "MultipleChoice",
    srsStage: "Contextual",
  },
  {
    id: "10000000-0000-0000-0000-000000000006",
    code: "VIDEO_CLOZE",
    name: "Điền từ qua video hội thoại",
    description: "Xem đoạn clip video (3-8s), lắng nghe và chọn từ điền vào phụ đề đục lỗ.",
    iconName: "Film",
    badgeBg: "bg-purple-50 dark:bg-purple-950/40",
    badgeText: "text-purple-700 dark:text-purple-300",
    badgeBorder: "border-purple-200 dark:border-purple-800",
    expectedDurationSeconds: 45,
    answerMode: "MultipleChoice",
    srsStage: "Contextual",
  },
  {
    id: "10000000-0000-0000-0000-000000000007",
    code: "AUDIO_DICTATION",
    name: "Nghe audio gõ chính tả",
    description: "Lắng nghe đoạn âm thanh thoại và gõ lại chính xác từ vựng hoặc câu thoại.",
    iconName: "Headphones",
    badgeBg: "bg-rose-50 dark:bg-rose-950/40",
    badgeText: "text-rose-700 dark:text-rose-300",
    badgeBorder: "border-rose-200 dark:border-rose-800",
    expectedDurationSeconds: 45,
    answerMode: "Typing",
    srsStage: "Production",
  },
];

let _dynamicQuestionTypes: SrsQuestionTypeInfo[] = [];

export function registerDynamicQuestionTypes(types: SrsQuestionTypeInfo[]) {
  if (Array.isArray(types) && types.length > 0) {
    _dynamicQuestionTypes = types;
  }
}

export function getQuestionTypeById(id?: string | null): SrsQuestionTypeInfo | undefined {
  if (!id) return undefined;
  const lower = id.toLowerCase();
  return (
    _dynamicQuestionTypes.find((t) => t.id.toLowerCase() === lower) ||
    SRS_QUESTION_TYPES.find((t) => t.id.toLowerCase() === lower)
  );
}

export function getQuestionTypeByCode(code?: string | null): SrsQuestionTypeInfo | undefined {
  if (!code) return undefined;
  const upper = code.toUpperCase();
  return (
    _dynamicQuestionTypes.find((t) => t.code.toUpperCase() === upper) ||
    SRS_QUESTION_TYPES.find((t) => t.code.toUpperCase() === upper)
  );
}

export function resolveQuestionType(id?: string | null, code?: string | null): SrsQuestionTypeInfo {
  return (
    getQuestionTypeById(id) ||
    getQuestionTypeByCode(code) || {
      id: id || "unknown",
      code: code || "UNKNOWN",
      name: code || "Câu hỏi ôn tập",
      description: "Dạng câu hỏi trong ngân hàng ôn tập",
      iconName: "HelpCircle",
      badgeBg: "bg-slate-100 dark:bg-slate-800",
      badgeText: "text-slate-700 dark:text-slate-300",
      badgeBorder: "border-slate-200 dark:border-slate-700",
      answerMode: inferDefaultAnswerMode(code),
      srsStage: inferDefaultSrsStage(code),
    }
  );
}

export interface BankQuestionFormValues {
  knowledgeMeaningId: string;
  meaningDisplay?: string;
  expressionDisplay?: string;
  questionTypeId: string;
  question: string;
  answers: QuestionAnswerDto[];
  correctAnswer: string;
  explanation: string;
  isActive: boolean;
  mediaType: BankQuestionMediaType;
  mediaUrl: string;
  mediaMetadataJson?: string;
}

/**
 * Trích xuất và dịch thông báo lỗi từ API (ProblemDetails, ValidationErrors) sang tiếng Việt thân thiện
 */
export function extractApiErrorMessage(err: any, fallbackMessage: string): string {
  if (!err) return fallbackMessage;

  const data = err?.response?.data;
  const rawDetailText = String(data?.detail || data?.message || "");
  if (
    data?.errorCode === "BANK_QUESTION.CANNOT_DELETE_LAST_QUESTION" ||
    /cannot delete the last/i.test(rawDetailText)
  ) {
    return "Không thể xóa câu hỏi cuối cùng của tầng ý nghĩa này khi từ vựng đang hoạt động. Hãy tắt kích hoạt từ vựng trước hoặc thêm câu hỏi thay thế.";
  }

  // 1. Kiểm tra validation errors từ ASP.NET Core ValidationProblemDetails:
  // err.response?.data?.errors = { Answers: ["Answer choices cannot have identical text."], ... }
  const errorsObj = err?.response?.data?.errors;
  if (errorsObj && typeof errorsObj === "object") {
    const errorMessages: string[] = [];
    for (const key of Object.keys(errorsObj)) {
      const val = errorsObj[key];
      if (Array.isArray(val)) {
        errorMessages.push(...val.map(String));
      } else if (typeof val === "string") {
        errorMessages.push(val);
      }
    }

    if (errorMessages.length > 0) {
      // Dịch / chuẩn hóa các thông báo lỗi phổ biến từ backend sang tiếng Việt thân thiện
      const translated = errorMessages.map((m) => {
        if (/cannot have identical text/i.test(m) || /identical/i.test(m)) {
          return "Nội dung các phương án lựa chọn không được trùng lặp với nhau.";
        }
        if (/at least 2/i.test(m) || /minimum/i.test(m)) {
          return "Cần tối thiểu 2 phương án lựa chọn có nội dung.";
        }
        if (/knowledgeMeaningId/i.test(m) || /meaning/i.test(m)) {
          return "Vui lòng chọn từ vựng mục tiêu và ngữ nghĩa liên kết.";
        }
        if (/question.*required/i.test(m) || /question cannot be empty/i.test(m)) {
          return "Nội dung câu hỏi không được để trống.";
        }
        if (/correctAnswer.*required/i.test(m)) {
          return "Vui lòng chỉ định đáp án đúng cho câu hỏi.";
        }
        return m;
      });

      return translated.join(" • ");
    }
  }

  // 2. Kiểm tra message / detail / title
  if (typeof data === "string" && data.trim()) {
    return data;
  }
  if (data?.message && typeof data.message === "string") {
    return data.message;
  }
  if (data?.detail && typeof data.detail === "string" && !data.detail.includes("One or more validation errors occurred")) {
    return data.detail;
  }
  if (data?.title && typeof data.title === "string" && data.title !== "Validation") {
    return data.title;
  }

  // 3. Status 404 (Không tìm thấy / Đã bị xóa)
  if (err?.response?.status === 404 || err?.response?.data?.errorCode === "BANK_QUESTION_NOT_FOUND") {
    return "Câu hỏi này không tồn tại hoặc đã bị xóa khỏi hệ thống.";
  }

  // 4. Status 400 fallback
  if (err?.response?.status === 400) {
    return "Dữ liệu không hợp lệ. Vui lòng kiểm tra lại nội dung câu hỏi, từ vựng hoặc các phương án.";
  }

  // 5. err.message
  if (err?.message && !err.message.includes("status code")) {
    return err.message;
  }

  return fallbackMessage;
}
