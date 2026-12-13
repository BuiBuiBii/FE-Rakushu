"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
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
  Archive,
  Lock,
} from "lucide-react";
import toast from "react-hot-toast";
import { srsApi, normalizeBankQuestionSourceType } from "@/api/srs.api";
import { BankQuestionDto, UpdateBankQuestionPayload } from "@/types/srs-api";
import {
  resolveQuestionType,
  isTypingQuestionType,
  extractApiErrorMessage,
} from "@/types/question-bank";
import { QuestionDeleteModal } from "@/components/curator/question-bank/question-delete-modal";
import {
  MeaningMediaContextPanel,
  SelectedMediaContextPreview,
} from "@/components/curator/question-bank/meaning-media-context-panel";
import { QuestionLivePreview } from "@/components/curator/question-bank/question-live-preview";
import { QuestionSourceBadge } from "@/components/curator/question-bank/question-source-badge";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { formatVideoLessonTitle } from "@/services/video-thumbnail-service";

export default function CuratorQuestionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const questionId = params.id as string;
  const rawReturnTo = searchParams.get("returnTo");
  const safeReturnTo =
    rawReturnTo && rawReturnTo.startsWith("/curator/") ? rawReturnTo : null;
  const returnToLabel = safeReturnTo
    ? safeReturnTo.startsWith("/curator/question-bank")
      ? "Quay lại Hàng đợi duyệt"
      : safeReturnTo.startsWith("/curator/dashboard/high-error-questions")
      ? "Quay lại Câu hỏi hay sai"
      : safeReturnTo.startsWith("/curator/dashboard")
      ? "Quay lại Dashboard"
      : "Quay lại Báo cáo"
    : "Quay lại ngân hàng câu hỏi";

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
  const [selectedSegmentId, setSelectedSegmentId] = useState<string>("");
  const [selectedVideoId, setSelectedVideoId] = useState<string>("");
  const [previewMediaUrl, setPreviewMediaUrl] = useState<string>("");
  const [previewMetadata, setPreviewMetadata] = useState<any | null>(null);

  // Action states
  const [isPending, startTransition] = useTransition();
  const [isApproving, setIsApproving] = useState<boolean>(false);
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);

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
        const loadedSegId =
          data.mediaMetadata?.segmentId ||
          (data.mediaMetadata as any)?.segment_id ||
          (data.mediaMetadata as any)?.transcriptSegmentId ||
          "";
        setSelectedSegmentId(loadedSegId);
        setSelectedVideoId(data.mediaMetadata?.videoId || "");
        setPreviewMediaUrl(data.mediaUrl || "");
        setPreviewMetadata(data.mediaMetadata || null);

        // Chuẩn hóa danh sách choices từ API (luôn ép nhãn ô vuông về A, B, C, D)
        if (Array.isArray(data.answers) && data.answers.length > 0) {
          setChoices(
            data.answers.slice(0, 4).map((ans: any, idx) => {
              const fallbackId = String.fromCharCode(65 + idx);
              const rawId =
                typeof ans === "string" ? "" : String(ans?.id ?? "").trim().toUpperCase();
              const normalizedId = ["A", "B", "C", "D"].includes(rawId)
                ? rawId
                : fallbackId;
              const normalizedText =
                typeof ans === "string" ? ans : String(ans?.text ?? "");
              return {
                id: normalizedId,
                text: normalizedText,
              };
            })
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

  const baseTypeInfo = resolveQuestionType(
    questionTypeId || question?.questionTypeId,
    question?.questionTypeCode
  );
  const typeInfo = {
    ...baseTypeInfo,
    answerMode: question?.questionTypeAnswerMode ?? baseTypeInfo.answerMode,
    srsStage: question?.questionTypeSrsStage ?? baseTypeInfo.srsStage,
  };

  const isAudioDictation = typeInfo.code === "AUDIO_DICTATION";
  const isVideoCloze = typeInfo.code === "VIDEO_CLOZE";
  const mediaType = isVideoCloze ? "VIDEO" : isAudioDictation ? "AUDIO" : "NONE";
  const isTypingMode = isTypingQuestionType(typeInfo);
  const isTypingQuestion = isTypingMode && !isAudioDictation;
  const isMultipleChoice = !isTypingMode;

  const targetMeaningId =
    question?.meaningId ||
    (question as any)?.knowledgeMeaningId ||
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

    if ((isVideoCloze || isAudioDictation) && !selectedSegmentId.trim()) {
      toast.error("Dạng câu hỏi này yêu cầu chọn 1 câu thoại từ video/audio bài học!");
      return null;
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
      mediaMetadata:
        (isVideoCloze || isAudioDictation) && selectedSegmentId.trim()
          ? { segmentId: selectedSegmentId.trim() }
          : null,
    };
  };

  // Handler: Click chọn đoạn video ngữ cảnh từ CỘT BÊN TRÁI -> GẮN SEGMENT VÀ XEM TRƯỚC Ở CỘT PHẢI
  const handleSelectMediaContext = (ctx: SelectedMediaContextPreview) => {
    const formattedTitle = formatVideoLessonTitle(ctx.videoTitle).displayTitle;
    setSelectedSegmentId(ctx.segmentId);
    setSelectedVideoId(ctx.videoId);
    setPreviewMediaUrl(ctx.videoUrl);
    setPreviewMetadata({
      startTime: ctx.startTime,
      start_time: ctx.startTime,
      endTime: ctx.endTime,
      end_time: ctx.endTime,
      segmentId: ctx.segmentId,
      fullSentence: ctx.originalSentence,
      clozeSentence: ctx.clozeSentence,
      vietnameseSub: ctx.translatedSentence,
      videoId: ctx.videoId,
      videoTitle: formattedTitle,
      targetWord: question?.expression || "",
    });

    // Chỉ gợi ý điền câu hỏi nếu prompt hiện tại đang trống để không ghi đè câu hỏi của Curator
    if (!questionText.trim()) {
      if (isVideoCloze && ctx.clozeSentence) {
        setQuestionText(ctx.clozeSentence);
      } else if (isAudioDictation) {
        setQuestionText(
          "Lắng nghe đoạn âm thanh thoại của người Nhật và gõ lại chính xác từ vựng hoặc câu thoại:"
        );
      }
    }

    toast.success("✓ Đã gắn media và mở xem trước ở cột phải!");
  };

  const handleUseClozeSentence = (cloze: string) => {
    if (cloze) {
      setQuestionText(cloze);
      toast.success("✓ Đã điền câu đục lỗ vào nội dung câu hỏi!");
    }
  };

  const handleClearMedia = () => {
    setSelectedSegmentId("");
    setPreviewMediaUrl("");
    setPreviewMetadata(null);
    toast("Đã gỡ bỏ phân đoạn video/audio khỏi câu hỏi");
  };

  // Handler: Duyệt câu hỏi (Khi đang duyệt: Lưu toàn bộ nội dung mới chỉnh sửa và Duyệt câu hỏi)
  const handleApprove = async () => {
    if (!question) return;
    if (
      question.status !== "Draft" &&
      String(question.status) !== "1" &&
      question.isActive === false
    ) {
      return;
    }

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
    if (
      question.status !== "Draft" &&
      String(question.status) !== "1" &&
      question.isActive === false
    ) {
      return;
    }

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
          href={safeReturnTo || "/curator/question-bank"}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#5B8267] hover:bg-[#4a6b54] rounded-xl transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{returnToLabel}</span>
        </Link>
      </div>
    );
  }

  const isDraft =
    question.status === "Draft" || String(question.status) === "1";
  const isArchived = !isDraft && question.isActive === false;
  const isAiSource =
    normalizeBankQuestionSourceType(question.sourceType, question.status) === "Ai";

  return (
    <div className="w-full h-[calc(100vh-56px)] flex flex-col overflow-hidden">
      {/* ── 1. Top Breadcrumbs & Header Actions ───────────────────────────── */}
      <div className="shrink-0 pb-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 flex-wrap">
          {safeReturnTo && (
            <Link
              href={safeReturnTo}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#5B8267]" />
              <span>{returnToLabel}</span>
            </Link>
          )}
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
            <span className="text-[#5B8267] dark:text-[#b5dec0] font-medium">
              {isArchived ? "Bản lưu trữ (Chỉ đọc)" : "Chi tiết & Biên tập"}
            </span>
          </nav>
        </div>

        {/* Header Actions & Trạng thái 3-state (Draft | Published | Archived) */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Nguồn tạo (AI / Curator) */}
          <QuestionSourceBadge
            sourceType={question.sourceType}
            fallbackStatus={question.status}
            size="md"
          />

          {/* Trạng thái */}
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
              isArchived
                ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800"
                : isDraft
                ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800"
                : "bg-[#5B8267]/12 text-[#3d654a] border-[#5B8267]/25 dark:bg-[#5B8267]/25 dark:text-[#b5dec0] dark:border-[#7da78c]/45"
            }`}
          >
            {isArchived ? (
              <>
                <Archive className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                <span>Đã gỡ / Ngừng sử dụng</span>
              </>
            ) : isDraft ? (
              <>
                <Clock className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
                <span>Bản nháp (Chờ duyệt)</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#b5dec0]" />
                <span>Đã duyệt (Chính thức)</span>
              </>
            )}
          </span>

          {isArchived ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-semibold border border-slate-200 dark:border-slate-700">
              <Lock className="w-3.5 h-3.5" />
              <span>Chỉ đọc</span>
            </span>
          ) : (
            <>
              {/* Nút Xóa */}
              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-xl transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa</span>
              </button>

              {/* Nút Duyệt / Lưu */}
              {isDraft ? (
                <button
                  type="button"
                  disabled={isApproving || isPending}
                  onClick={handleApprove}
                  className="inline-flex items-center justify-center gap-2 px-4 py-1.5 text-xs font-bold text-white bg-[#5B8267] hover:bg-[#4a6b54] dark:hover:bg-[#6b9678] rounded-xl shadow-xs transition-all hover:shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {isApproving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang duyệt...</span>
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
                  className="inline-flex items-center justify-center gap-2 px-4 py-1.5 text-xs font-bold text-white bg-[#5B8267] hover:bg-[#4a6b54] rounded-xl shadow-xs transition-all hover:shadow-md disabled:opacity-50 cursor-pointer"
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
            </>
          )}
        </div>
      </div>

      {/* ── 2. Bố cục 2 Cột: Trái Điền/Sửa thông tin - Phải Show kết quả & Thao tác ── */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 pt-4 overflow-hidden">
        {/* ══════════════════════════════════════════════════════════════════════
            BÊN TRÁI (lg:col-span-7 xl:col-span-7): CÁC PHẦN ĐIỀN THÔNG TIN
            ══════════════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-7 xl:col-span-7 h-full overflow-y-auto pr-2 pb-16 space-y-6">
          {isArchived && (
            <div className="p-4 rounded-2xl bg-rose-50/90 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 flex items-start gap-3 text-xs text-rose-900 dark:text-rose-200">
              <Archive className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1 leading-relaxed">
                <p className="font-bold">
                  Câu hỏi này đã bị gỡ khỏi Ngân hàng đề (Xóa mềm — Lưu trữ chỉ đọc)
                </p>
                <p className="text-rose-800/90 dark:text-rose-300/90">
                  Hệ thống giữ lại bản lưu trữ này nhằm bảo toàn lịch sử ôn tập SRS và đối chiếu báo cáo Curation. Câu hỏi sẽ không còn xuất hiện trong các đề thi mới và không thể chỉnh sửa hoặc kích hoạt lại.
                </p>
              </div>
            </div>
          )}

          <form
            id="edit-question-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (isArchived) return;
              if (isDraft) {
                handleApprove();
              } else {
                handleSave();
              }
            }}
            className="space-y-6"
          >
            <fieldset
              disabled={isArchived}
              className={
                isArchived
                  ? "space-y-6 opacity-80 pointer-events-none select-text"
                  : "space-y-6"
              }
            >
            {/* Header Form */}
            <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="border-b border-slate-100 dark:border-slate-800/80 pb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                    Nội dung câu hỏi
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {isAiSource && isDraft
                      ? "Bản nháp do AI khởi tạo — kiểm tra, hoàn thiện câu hỏi và đáp án trước khi phê duyệt."
                      : isAiSource
                      ? "Câu hỏi khởi tạo bởi AI và đã qua giám tuyển — kiểm tra hoặc chỉnh sửa nếu cần."
                      : "Kiểm tra, hoàn thiện các trường dữ liệu và phương án trả lời."}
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

              {/* Dạng câu hỏi (Thẻ thông tin cố định) */}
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
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#5B8267]/15 dark:bg-[#5B8267]/25 text-[#3d654a] dark:text-[#b5dec0] border border-[#5B8267]/20 dark:border-[#7da78c]/45">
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
                      <span className="font-semibold">
                        {typeInfo.expectedDurationSeconds}s
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Ngữ cảnh Video bài học (Nếu là Video hoặc Audio) */}
            {!isArchived && (isVideoCloze || isAudioDictation) && (
              <MeaningMediaContextPanel
                meaningId={targetMeaningId}
                selectedSegmentId={selectedSegmentId || undefined}
                initialVideoId={selectedVideoId || previewMetadata?.videoId}
                initialVideoTitle={previewMetadata?.videoTitle}
                targetWord={question.expression || undefined}
                mediaType={isVideoCloze ? "VIDEO" : "AUDIO"}
                onSelectContext={handleSelectMediaContext}
                onUseClozeSentence={handleUseClozeSentence}
              />
            )}

            {/* Nội dung câu hỏi (Question Prompt) */}
            <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="border-b border-slate-100 dark:border-slate-800/80 pb-3 flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Nội dung đề bài (Question Prompt) <span className="text-rose-500">*</span>
                </label>
                {previewMetadata?.clozeSentence && (
                  <button
                    type="button"
                    onClick={() => handleUseClozeSentence(previewMetadata.clozeSentence)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold bg-[#5B8267]/10 text-[#5B8267] hover:bg-[#5B8267]/20 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Dùng câu đục lỗ mẫu</span>
                  </button>
                )}
              </div>
              <textarea
                rows={3}
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                placeholder="Nhập nội dung đề bài (vd: Điền từ thích hợp vào chỗ trống...)"
                className="w-full px-3.5 py-2.5 font-japanese text-sm bg-slate-50 dark:bg-[#18232e] border border-slate-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267] leading-relaxed resize-y"
              />
            </div>

            {/* Phương án trả lời */}
            <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="border-b border-slate-100 dark:border-slate-800/80 pb-3 flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {isMultipleChoice ? "Các phương án lựa chọn (A, B, C, D)" : "Đáp án gõ chính xác"} <span className="text-rose-500">*</span>
                </label>
                {isMultipleChoice && (
                  <span className="text-xs text-slate-400">
                    Click chữ [A, B, C, D] để chọn đáp án đúng
                  </span>
                )}
              </div>

              {isMultipleChoice ? (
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
              ) : (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={correctAnswer}
                    onChange={(e) => setCorrectAnswer(e.target.value)}
                    placeholder={
                      typeInfo.code === "TYPE_READING"
                        ? "Nhập cách đọc Hiragana đúng..."
                        : isAudioDictation
                        ? "Nhập câu/từ vựng đúng nghe được trong đoạn hội thoại..."
                        : "Nhập đáp án chính xác cần người học gõ lại..."
                    }
                    className="w-full px-3.5 py-2.5 font-japanese text-sm bg-slate-50 dark:bg-[#18232e] border border-slate-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
                  />
                </div>
              )}
            </div>

            {/* Giải thích ngữ pháp */}
            <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                Giải thích ngữ pháp (Tùy chọn)
              </label>
              <RichTextEditor
                value={explanation}
                onChange={setExplanation}
                placeholder="Giải thích tại sao đáp án này đúng, lưu ý cách dùng từ..."
                minHeight="120px"
                maxHeight="320px"
                disabled={isArchived}
                disableLinks
              />
            </div>
            </fieldset>
          </form>
        </div>

        {/* ══════════════════════════════════════════════════════════════════════
            BÊN PHẢI (lg:col-span-5 xl:col-span-5): SHOW KẾT QUẢ XEM TRƯỚC
            ══════════════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-5 xl:col-span-5 h-full overflow-y-auto pr-1 pb-16 space-y-5 shrink-0">
          {/* SHOW KẾT QUẢ: Thẻ Xem trước Thực tế (Live Preview & Media Player) */}
          <QuestionLivePreview
            questionTypeId={questionTypeId}
            typeInfoOverride={typeInfo}
            questionText={questionText}
            choices={choices}
            correctAnswer={correctAnswer}
            explanation={explanation}
            selectedUnit={
              question
                ? {
                    expression: question.expression,
                    reading: question.reading || question.mediaMetadata?.reading,
                  }
                : undefined
            }
            meaningText={question?.meaning || undefined}
            mediaType={mediaType}
            mediaUrl={previewMediaUrl}
            mediaMetadata={previewMetadata}
            onClearMedia={isArchived ? undefined : handleClearMedia}
            onUseClozeSentence={isArchived ? undefined : handleUseClozeSentence}
          />
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {!isArchived && (
        <QuestionDeleteModal
          question={question}
          isOpen={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          onDeleted={() => {
            toast.success("✓ Đã xóa / gỡ câu hỏi khỏi ngân hàng đề");
            router.push(safeReturnTo || "/curator/question-bank");
          }}
        />
      )}
    </div>
  );
}
