"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Home,
  CheckCircle2,
  Save,
  Trash2,
  BookOpen,
  Film,
  Loader2,
  AlertCircle,
  Clock,
  Sparkles,
  Layers,
  Keyboard,
  Headphones,
  X,
  Copy,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { srsApi } from "@/api/srs.api";
import { BankQuestionDto, UpdateBankQuestionPayload } from "@/types/srs-api";
import { MeaningMediaContextDto } from "@/types/knowledge-meaning";
import {
  resolveQuestionType,
  extractApiErrorMessage,
} from "@/types/question-bank";
import { QuestionDeleteModal } from "@/components/curator/question-bank/question-delete-modal";
import { MeaningMediaContextPanel } from "@/components/curator/question-bank/meaning-media-context-panel";
import { SelectedMediaPreview } from "@/components/curator/question-bank/selected-media-preview";
import { SystemVideoSegmentPicker } from "@/components/curator/question-bank/system-video-segment-picker";
import { formatVideoLessonTitle } from "@/services/video-thumbnail-service";

export default function CuratorQuestionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const questionId = params.id as string;

  const [question, setQuestion] = useState<BankQuestionDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form editable states
  const [questionTypeId, setQuestionTypeId] = useState<string>("");
  const [questionText, setQuestionText] = useState<string>("");
  const [choices, setChoices] = useState<{ id: string; text: string }[]>([]);
  const [correctAnswer, setCorrectAnswer] = useState<string>("");
  const [explanation, setExplanation] = useState<string>("");
  const [difficulty, setDifficulty] = useState<string>("EASY");
  const [mediaType, setMediaType] = useState<string>("NONE");
  const [mediaUrl, setMediaUrl] = useState<string>("");
  const [mediaMetadata, setMediaMetadata] = useState<any | null>(null);

  // Action states
  const [isPending, startTransition] = useTransition();
  const [isApproving, setIsApproving] = useState<boolean>(false);
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [showManualPickerModal, setShowManualPickerModal] = useState<boolean>(false);

  // Load question detail
  useEffect(() => {
    if (!questionId) return;

    let isMounted = true;
    setIsLoading(true);
    setErrorMsg(null);

    srsApi
      .getQuestionById(questionId)
      .then((data) => {
        if (!isMounted) return;
        setQuestion(data);
        setQuestionTypeId(data.questionTypeId || "");
        setQuestionText(data.question || "");
        setCorrectAnswer(data.correctAnswer || "");
        setExplanation(data.explanation || "");
        setDifficulty(data.difficulty || "EASY");
        setMediaType(data.mediaType || "NONE");
        setMediaUrl(data.mediaUrl || "");
        setMediaMetadata(data.mediaMetadata || null);

        // Chuẩn hóa danh sách choices từ API (A, B, C, D)
        if (Array.isArray(data.answers) && data.answers.length > 0) {
          setChoices(
            data.answers.slice(0, 4).map((ans, idx) => ({
              id: ans.id || String.fromCharCode(65 + idx),
              text: ans.text || "",
            }))
          );
        } else {
          setChoices([
            { id: "A", text: "" },
            { id: "B", text: "" },
            { id: "C", text: "" },
            { id: "D", text: "" },
          ]);
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        console.error("Lỗi khi tải chi tiết câu hỏi:", err);
        if (
          err?.response?.status === 404 ||
          err?.response?.data?.errorCode === "BANK_QUESTION_NOT_FOUND"
        ) {
          setErrorMsg("Câu hỏi này không tồn tại hoặc đã bị xóa khỏi hệ thống.");
        } else {
          setErrorMsg("Không thể tải thông tin câu hỏi. Vui lòng thử lại sau.");
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [questionId]);

  const typeInfo = resolveQuestionType(
    questionTypeId || question?.questionTypeId,
    question?.questionTypeCode
  );

  const isTypingQuestion = typeInfo.code === "TYPE_READING";
  const isAudioDictation = typeInfo.code === "AUDIO_DICTATION";
  const isVideoCloze = typeInfo.code === "VIDEO_CLOZE";
  const isMultipleChoice = !isTypingQuestion && !isAudioDictation;

  const targetMeaningId =
    question?.meaningId ||
    (question as any)?.knowledgeMeaningId ||
    mediaMetadata?.meaningId ||
    mediaMetadata?.knowledgeMeaningId ||
    "";

  // Handler: Sửa text phương án
  const handleChoiceTextChange = (idx: number, text: string) => {
    const updated = [...choices];
    updated[idx].text = text;
    setChoices(updated);
  };

  // Helper: Kiểm tra tính hợp lệ và trích xuất payload cập nhật câu hỏi
  const validateAndBuildPayload = (): UpdateBankQuestionPayload | null => {
    if (!questionText.trim()) {
      toast.error("Vui lòng nhập nội dung câu hỏi!");
      return null;
    }

    if (isMultipleChoice) {
      const validChoices = choices.filter((c) => c.text.trim() !== "");
      if (validChoices.length < 2) {
        toast.error(
          "Câu hỏi trắc nghiệm cần tối thiểu 2 phương án lựa chọn có nội dung!"
        );
        return null;
      }

      // Kiểm tra trùng lặp nội dung giữa các phương án
      const normalizedTexts = validChoices.map((c) =>
        c.text.trim().toLowerCase()
      );
      const uniqueTexts = new Set(normalizedTexts);
      if (uniqueTexts.size !== normalizedTexts.length) {
        toast.error(
          "Nội dung các phương án lựa chọn không được trùng lặp với nhau! Vui lòng kiểm tra lại đáp án."
        );
        return null;
      }

      if (!correctAnswer.trim()) {
        toast.error(
          "Vui lòng chọn đáp án đúng (click vào nút A, B, C hoặc D)!"
        );
        return null;
      }

      // Đảm bảo phương án được chọn làm đáp án đúng đã có nội dung
      const chosenChoice = choices.find((c) => c.id === correctAnswer.trim());
      if (!chosenChoice || !chosenChoice.text.trim()) {
        toast.error(
          `Phương án ${correctAnswer} đang được chọn làm đáp án đúng nhưng chưa có nội dung. Vui lòng nhập nội dung cho phương án ${correctAnswer}!`
        );
        return null;
      }
    } else {
      if (!correctAnswer.trim()) {
        toast.error("Vui lòng nhập đáp án đúng cần người học gõ chính xác!");
        return null;
      }
    }

    return {
      question: questionText.trim(),
      answers: isMultipleChoice
        ? choices
            .filter((c) => c.text.trim() !== "")
            .map((c) => ({ id: c.id, text: c.text.trim() }))
        : [],
      correctAnswer: correctAnswer.trim(),
      explanation: explanation.trim() || null,
      difficulty: difficulty,
      mediaType: mediaType,
      mediaUrl: mediaUrl.trim() || null,
      mediaMetadata: mediaMetadata || null,
    };
  };

  // Handler: Click chọn đoạn video ngữ cảnh từ CỘT BÊN PHẢI -> TỰ ĐỘNG BẮN DỮ LIỆU SANG CỘT TRÁI
  const handleSelectMediaContext = (ctx: MeaningMediaContextDto) => {
    const formattedTitle = formatVideoLessonTitle(ctx.videoTitle).displayTitle;
    setMediaType(isVideoCloze ? "VIDEO" : "AUDIO");
    setMediaUrl(ctx.videoUrl);
    setMediaMetadata({
      startTime: ctx.startTime,
      start_time: ctx.startTime,
      endTime: ctx.endTime,
      end_time: ctx.endTime,
      segmentId: ctx.transcriptSegmentId,
      segment_id: ctx.transcriptSegmentId,
      fullSentence: ctx.originalSentence,
      full_sentence: ctx.originalSentence,
      clozeSentence: ctx.clozeSentence,
      cloze_sentence: ctx.clozeSentence,
      vietnameseSub: ctx.translatedSentence,
      vietnamese_sub: ctx.translatedSentence,
      videoId: ctx.videoId,
      videoTitle: formattedTitle,
      storageKey: ctx.storageKey,
      targetWord: question?.expression || "",
    });

    // Tự động điền prompt gợi ý
    if (isVideoCloze) {
      if (
        !questionText.trim() ||
        questionText.includes("Xem đoạn video và chọn từ thích hợp")
      ) {
        setQuestionText(
          ctx.clozeSentence ||
            `Xem đoạn video và chọn từ thích hợp điền vào phụ đề đục lỗ: 「${ctx.clozeSentence || "(?)"}」`
        );
      }
    } else if (isAudioDictation) {
      if (
        !questionText.trim() ||
        questionText.includes("Lắng nghe đoạn audio")
      ) {
        setQuestionText(
          "Lắng nghe đoạn âm thanh thoại của người Nhật và gõ lại chính xác từ vựng hoặc câu thoại:"
        );
      }
      if (!correctAnswer.trim() && ctx.originalSentence) {
        setCorrectAnswer(ctx.originalSentence);
      }
    }

    if (ctx.translatedSentence && !explanation.trim()) {
      setExplanation(`Dịch nghĩa: ${ctx.translatedSentence}`);
    }

    toast.success("✓ Đã chọn đoạn video và tự động điền thông tin vào form!");
  };

  const handleClearMedia = () => {
    setMediaUrl("");
    setMediaMetadata(null);
    toast("Đã gỡ bỏ phân đoạn video/audio khỏi câu hỏi");
  };

  // Handler: Duyệt câu hỏi (Khi đang duyệt: Lưu toàn bộ nội dung mới chỉnh sửa và Duyệt câu hỏi)
  const handleApprove = async () => {
    if (!question) return;

    const payload = validateAndBuildPayload();
    if (!payload) return;

    setIsApproving(true);
    try {
      await srsApi.updateQuestion(question.id, payload);
      await srsApi.approveQuestion(question.id);

      toast.success(
        "✓ Đã lưu thay đổi và duyệt câu hỏi thành công! (Trạng thái: Đã duyệt)"
      );
      setQuestion((prev) =>
        prev
          ? {
              ...prev,
              ...payload,
              status: "Published",
              isActive: true,
              updatedAt: new Date().toISOString(),
            }
          : null
      );
    } catch (err: any) {
      console.error("Lỗi khi duyệt câu hỏi:", err);
      const msg = extractApiErrorMessage(
        err,
        "Không thể duyệt câu hỏi. Vui lòng thử lại."
      );
      toast.error(msg, { duration: 6000 });
    } finally {
      setIsApproving(false);
    }
  };

  // Handler: Lưu chỉnh sửa (Chỉ áp dụng khi câu hỏi ĐÃ DUYỆT và đang được chỉnh sửa lại)
  const handleSave = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!question) return;

    const payload = validateAndBuildPayload();
    if (!payload) return;

    startTransition(async () => {
      try {
        await srsApi.updateQuestion(question.id, payload);
        toast.success("✓ Đã lưu thay đổi câu hỏi thành công!");
        setQuestion((prev) =>
          prev
            ? {
                ...prev,
                ...payload,
                updatedAt: new Date().toISOString(),
              }
            : null
        );
      } catch (err: any) {
        console.error("Lỗi khi cập nhật câu hỏi:", err);
        const msg = extractApiErrorMessage(
          err,
          "Không thể lưu thay đổi. Vui lòng kiểm tra lại."
        );
        toast.error(msg, { duration: 6000 });
      }
    });
  };

  if (isLoading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center space-y-3 text-slate-400">
        <Loader2 className="w-9 h-9 animate-spin text-[#5B8267]" />
        <span className="text-sm font-medium">
          Đang tải thông tin chi tiết câu hỏi...
        </span>
      </div>
    );
  }

  if (errorMsg || !question) {
    return (
      <div className="p-8 max-w-xl mx-auto rounded-2xl bg-white dark:bg-[#151f28] border border-rose-200 dark:border-rose-900/50 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
          Không tìm thấy câu hỏi
        </h2>
        <p className="text-xs text-rose-600 dark:text-rose-400">
          {errorMsg || "Dữ liệu câu hỏi không tồn tại hoặc đã bị xóa."}
        </p>
        <Link
          href="/curator/question-bank"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#5B8267] hover:bg-[#4a6b54] rounded-xl transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại ngân hàng câu hỏi</span>
        </Link>
      </div>
    );
  }

  const isDraft = question.status === "Draft" || !question.isActive;
  const hasMedia =
    (mediaType === "VIDEO" || mediaType === "AUDIO") && !!mediaUrl;

  const formattedCreated = question.createdAt
    ? new Date(question.createdAt).toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

  return (
    <div className="w-full h-[calc(100vh-56px)] flex flex-col overflow-hidden">
      <Toaster position="top-right" />

      {/* ── 1. Top Breadcrumbs & Header ───────────────────────────────────── */}
      <div className="shrink-0 pb-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <nav className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Link
            href="/curator"
            className="hover:text-[#5B8267] transition-colors flex items-center gap-1"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Giám tuyển</span>
          </Link>
          <span>/</span>
          <Link
            href="/curator/question-bank"
            className="hover:text-[#5B8267] transition-colors"
          >
            Ngân hàng Câu hỏi SRS
          </Link>
          <span>/</span>
          <span className="text-[#5B8267] dark:text-[#7ba989] font-medium">
            Chi tiết &amp; Biên tập
          </span>
        </nav>

        {/* Trạng thái duyệt */}
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
            isDraft
              ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800"
              : "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
          }`}
        >
          {isDraft ? (
            <>
              <Clock className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
              <span>Bản nháp LLM (Chờ duyệt)</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Đã duyệt (Chính thức)</span>
            </>
          )}
        </span>
      </div>

      {/* ── 2. Bố cục 2 Cột Rộng Rãi & Thoải Mái (gap-7 lg:gap-8, pt-4) ─────── */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 pt-4 overflow-hidden">
        {/* ══════════════════════════════════════════════════════════════════════
            BÊN TRÁI (lg:col-span-8): KHU VỰC FORM CÂU HỎI
            ══════════════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-8 h-full overflow-y-auto pr-1 pb-12 space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (isDraft) {
                handleApprove();
              } else {
                handleSave();
              }
            }}
            className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-6"
          >
            {/* Header Form */}
            <div className="border-b border-slate-100 dark:border-slate-800/80 pb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  <span>Nội dung câu hỏi {isDraft && "(Do AI tạo ra - Bản nháp)"}</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Kiểm tra, hoàn thiện các trường dữ liệu và phương án trả lời.
                </p>
              </div>

              <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {isMultipleChoice
                  ? "Trắc nghiệm (MC)"
                  : isTypingQuestion
                  ? "Gõ từ / Viết"
                  : "Nghe chính tả"}
              </span>
            </div>

            {/* Dạng câu hỏi (Thẻ hiển thị thông tin dạng câu hỏi hiện tại) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Dạng câu hỏi kiểm tra
                </label>
                <span className="text-[11px] text-slate-400 font-normal italic">
                  (Cố định theo hệ thống khi chỉnh sửa)
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#18232e] border border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center shrink-0">
                    {isVideoCloze ? (
                      <Film className="w-5 h-5" />
                    ) : isAudioDictation ? (
                      <Headphones className="w-5 h-5" />
                    ) : isTypingQuestion ? (
                      <Keyboard className="w-5 h-5" />
                    ) : (
                      <BookOpen className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                        {typeInfo.name}
                      </span>
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#5B8267]/15 text-[#5B8267] border border-[#5B8267]/20">
                        {typeInfo.code}
                      </span>
                    </div>
                    {typeInfo.description && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {typeInfo.description}
                      </p>
                    )}
                  </div>
                </div>

                {typeInfo.expectedDurationSeconds && (
                  <div className="shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#131b23] border border-slate-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
                    <Clock className="w-3.5 h-3.5 text-[#5B8267]" />
                    <span className="font-semibold">{typeInfo.expectedDurationSeconds}s</span>
                  </div>
                )}
              </div>
            </div>

            {/* Nội dung câu hỏi (Question Prompt) */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Nội dung câu hỏi (Question Prompt) <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                placeholder="Nhập nội dung đề bài (vd: Điền từ thích hợp vào chỗ trống...)"
                className="w-full px-3.5 py-2.5 font-japanese text-sm bg-slate-50 dark:bg-[#18232e] border border-slate-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267] leading-relaxed resize-y"
              />
            </div>

            {/* ── Khu vực Phương án lựa chọn / Đáp án gõ ────────────────────── */}
            {isMultipleChoice ? (
              <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Các phương án lựa chọn (A, B, C, D) <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-xs text-slate-400">
                    Click chữ [A, B, C, D] để chọn đáp án đúng
                  </span>
                </div>

                {/* Grid 2x2: A ngang B, C ngang D */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {choices.slice(0, 4).map((c, idx) => {
                    const isSelectedCorrect =
                      correctAnswer.trim().toUpperCase() === c.id.trim().toUpperCase() ||
                      (c.text.trim() !== "" &&
                        correctAnswer.trim().toLowerCase() === c.text.trim().toLowerCase());

                    return (
                      <div
                        key={idx}
                        className={`flex items-center gap-2.5 p-2.5 rounded-2xl border transition-all ${
                          isSelectedCorrect
                            ? "bg-[#5B8267]/10 border-[#5B8267] ring-1 ring-[#5B8267]/30"
                            : "bg-slate-50 dark:bg-[#18232e] border-slate-200 dark:border-slate-700/80"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setCorrectAnswer(c.id)}
                          className={`w-8 h-8 rounded-xl font-bold text-xs flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                            isSelectedCorrect
                              ? "bg-[#5B8267] text-white shadow-xs"
                              : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-300"
                          }`}
                          title="Chọn làm đáp án đúng"
                        >
                          {c.id}
                        </button>

                        <input
                          type="text"
                          value={c.text}
                          onChange={(e) => handleChoiceTextChange(idx, e.target.value)}
                          placeholder={`Phương án ${c.id}...`}
                          className="flex-1 px-3 py-1.5 text-sm font-japanese bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-[#5B8267]"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  {isAudioDictation ? (
                    <Headphones className="w-4 h-4 text-[#5B8267]" />
                  ) : (
                    <Keyboard className="w-4 h-4 text-[#5B8267]" />
                  )}
                  <span>
                    Đáp án đúng cần người học gõ chính xác <span className="text-rose-500">*</span>
                  </span>
                </label>
                <input
                  type="text"
                  value={correctAnswer}
                  onChange={(e) => setCorrectAnswer(e.target.value)}
                  placeholder={
                    isTypingQuestion
                      ? "Nhập cách đọc Hiragana đúng..."
                      : "Nhập câu/từ vựng đúng nghe được trong đoạn hội thoại..."
                  }
                  className="w-full px-3.5 py-2.5 font-japanese text-sm bg-slate-50 dark:bg-[#18232e] border border-slate-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
                />
              </div>
            )}

            {/* Giải thích ngữ pháp & ngữ cảnh */}
            <div className="space-y-1.5 pt-3 border-t border-slate-100 dark:border-slate-800/80">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Giải thích ngữ pháp (Tùy chọn)
              </label>
              <textarea
                rows={2}
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                placeholder="Giải thích tại sao đáp án này đúng, lưu ý cách dùng từ..."
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-[#18232e] border border-slate-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267] leading-relaxed resize-y"
              />
            </div>

            {/* ── Khu vực Phương tiện đính kèm (Video / Audio Segment Preview) ─ */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  <span>Phương tiện đính kèm</span>
                  {isVideoCloze ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B8267] bg-[#5B8267]/10 px-2 py-0.5 rounded-md">
                      <Film className="w-3 h-3" />
                      Video bài học
                    </span>
                  ) : isAudioDictation ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-600 bg-sky-50 dark:bg-sky-950/40 px-2 py-0.5 rounded-md">
                      <Headphones className="w-3 h-3" />
                      Audio bài học (Ẩn khung hình)
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400 font-normal">
                      (Không áp dụng)
                    </span>
                  )}
                </span>

                {/* Nút mở bộ chọn thủ công nếu cần tìm video khác */}
                {(isVideoCloze || isAudioDictation) && (
                  <button
                    type="button"
                    onClick={() => setShowManualPickerModal(true)}
                    className="text-xs font-semibold text-[#5B8267] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Tìm video khác trong hệ thống</span>
                  </button>
                )}
              </div>

              {/* Trình chiếu Preview đoạn Video / Audio đã liên kết */}
              {(isVideoCloze || isAudioDictation) && (
                <>
                  {hasMedia ? (
                    <SelectedMediaPreview
                      mediaType={isVideoCloze ? "VIDEO" : "AUDIO"}
                      mediaUrl={mediaUrl}
                      mediaMetadata={mediaMetadata}
                      onClear={handleClearMedia}
                    />
                  ) : (
                    <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50 flex items-start gap-3">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div className="text-xs text-amber-800 dark:text-amber-300">
                        <p className="font-semibold">Chưa có đoạn video/audio liên kết</p>
                        <p className="mt-0.5 text-amber-700/80 dark:text-amber-400/90 leading-relaxed">
                          Hãy chọn 1 đoạn trích từ danh sách <strong>«Đoạn trích video bài học»</strong> ở cột bên phải để tự động liên kết phân đoạn media.
                        </p>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </form>
        </div>

        {/* ══════════════════════════════════════════════════════════════════════
            BÊN PHẢI (lg:col-span-4): THAO TÁC, TỪ VỰNG & NGỮ CẢNH VIDEO BÀI HỌC
            ══════════════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-4 h-full overflow-y-auto pr-1 pb-12 space-y-5 shrink-0">
          {/* 1. Hộp Hành động & Phê duyệt */}
          <div className="p-5 rounded-3xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-3 shrink-0">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Thao tác kiểm định
            </span>

            <div className="space-y-2 pt-1">
              {isDraft ? (
                <button
                  type="button"
                  disabled={isApproving || isPending}
                  onClick={handleApprove}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-2xl shadow-xs transition-all hover:shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {isApproving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang lưu &amp; duyệt...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Duyệt câu hỏi này</span>
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isPending || isApproving}
                  onClick={() => handleSave()}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#5B8267] hover:bg-[#4a6b54] rounded-2xl shadow-xs transition-all hover:shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang lưu...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>Lưu thay đổi</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-900 rounded-2xl transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa câu hỏi này</span>
              </button>
            </div>
          </div>

          {/* 2. Thẻ Từ vựng mục tiêu (Target Word Card) */}
          <div className="p-5 rounded-3xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-3 shrink-0 select-text">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Từ vựng mục tiêu
            </span>

            <div className="pt-1 select-text">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-japanese text-xl font-bold text-slate-900 dark:text-slate-50 leading-tight select-text cursor-text flex items-baseline gap-2 flex-wrap">
                  <span>{question.expression || "(Không có từ vựng)"}</span>
                  {(question.reading || question.mediaMetadata?.reading) && (
                    <span className="text-sm font-normal text-slate-500 font-sans">
                      ({question.reading || question.mediaMetadata?.reading})
                    </span>
                  )}
                </h2>
                {question.expression && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(question.expression || "");
                      toast.success("✓ Đã sao chép từ vựng!");
                    }}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                    title="Sao chép từ vựng"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              {question.meaning && (
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-1.5 select-text cursor-text">
                  — {question.meaning}
                </p>
              )}
            </div>

            <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800/80 select-text">
              Tạo lúc: {formattedCreated}
            </div>
          </div>

          {/* 3. Panel Đoạn trích Video Ngữ cảnh bài học (API mới: GET /api/knowledge-meanings/{meaningId}/media-contexts) */}
          {(isVideoCloze || isAudioDictation) && (
            <MeaningMediaContextPanel
              meaningId={targetMeaningId}
              selectedSegmentId={
                mediaMetadata?.segmentId ||
                mediaMetadata?.segment_id ||
                mediaMetadata?.transcriptSegmentId
              }
              targetWord={question.expression || undefined}
              mediaType={isVideoCloze ? "VIDEO" : "AUDIO"}
              onSelectContext={handleSelectMediaContext}
              onOpenManualFallback={() => setShowManualPickerModal(true)}
            />
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <QuestionDeleteModal
        question={question}
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onDeleted={() => {
          toast.success("✓ Đã xóa câu hỏi khỏi ngân hàng");
          router.push("/curator/question-bank");
        }}
      />

      {/* Modal: Bộ chọn Video & Phân đoạn thủ công mở rộng */}
      {showManualPickerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-4xl max-h-[90vh] bg-white dark:bg-[#151f28] rounded-3xl border border-slate-200 dark:border-slate-800 p-6 overflow-y-auto space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Film className="w-5 h-5 text-[#5B8267]" />
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  Tìm kiếm &amp; Chọn video bài học trong hệ thống
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowManualPickerModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <SystemVideoSegmentPicker
              mediaType={isVideoCloze ? "VIDEO" : "AUDIO"}
              meaningId={targetMeaningId}
              initialMediaUrl={mediaUrl}
              initialMetadata={mediaMetadata}
              targetWord={question.expression || undefined}
              onSelectSegment={(sel) => {
                setMediaUrl(sel.mediaUrl);
                setMediaMetadata(sel.mediaMetadata);
                if (sel.suggestedPrompt) {
                  setQuestionText(sel.suggestedPrompt);
                }
                if (sel.suggestedExplanation && !explanation.trim()) {
                  setExplanation(sel.suggestedExplanation);
                }
                if (isAudioDictation && sel.suggestedAnswer && !correctAnswer.trim()) {
                  setCorrectAnswer(sel.suggestedAnswer);
                }
                setShowManualPickerModal(false);
                toast.success("✓ Đã chọn phân đoạn video bài học!");
              }}
              onClear={() => {
                setMediaUrl("");
                setMediaMetadata(null);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
