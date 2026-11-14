"use client";

import React, { useState, useEffect, useTransition, useMemo, useRef } from "react";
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
  Volume2,
  ImageIcon,
  Loader2,
  AlertCircle,
  Clock,
  Sparkles,
  Layers,
  Keyboard,
  Headphones,
  UploadCloud,
  X,
  Copy,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { srsApi } from "@/api/srs.api";
import { storageApi } from "@/api/storage.api";
import { BankQuestionDto, UpdateBankQuestionPayload } from "@/types/srs-api";
import {
  SRS_QUESTION_TYPES,
  resolveQuestionType,
  extractApiErrorMessage,
} from "@/types/question-bank";
import { QuizMediaViewer } from "@/components/srs/quiz/quiz-media-viewer";
import { QuestionDeleteModal } from "@/components/curator/question-bank/question-delete-modal";
import { SystemVideoSegmentPicker } from "@/components/curator/question-bank/system-video-segment-picker";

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
  const [isUploadingImage, setIsUploadingImage] = useState<boolean>(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
        if (err?.response?.status === 404 || err?.response?.data?.errorCode === "BANK_QUESTION_NOT_FOUND") {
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

  const typeInfo = resolveQuestionType(questionTypeId || question?.questionTypeId, question?.questionTypeCode);

  const isTypingQuestion = typeInfo.code === "TYPE_READING";
  const isAudioDictation = typeInfo.code === "AUDIO_DICTATION";
  const isVideoCloze = typeInfo.code === "VIDEO_CLOZE";
  const isMultipleChoice = !isTypingQuestion && !isAudioDictation;

  // Handler: Sửa text phương án
  const handleChoiceTextChange = (idx: number, text: string) => {
    const updated = [...choices];
    updated[idx].text = text;
    setChoices(updated);
  };

  // Handler: Tải ảnh từ máy tính
  const handleImageFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const localBlobUrl = URL.createObjectURL(file);
    setImagePreviewUrl(localBlobUrl);
    setMediaType("IMAGE");
    setIsUploadingImage(true);

    try {
      const res = await storageApi.uploadFile(file);
      const finalUrl = res.key || localBlobUrl;
      setMediaUrl(finalUrl);
      toast.success("✓ Đã tải ảnh lên thành công!");
    } catch (err) {
      console.error("Lỗi khi tải ảnh lên máy chủ:", err);
      toast.error("Không thể đẩy ảnh lên máy chủ S3. Sử dụng preview tạm thời.");
      setMediaUrl(localBlobUrl);
    } finally {
      setIsUploadingImage(false);
    }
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
        toast.error("Câu hỏi trắc nghiệm cần tối thiểu 2 phương án lựa chọn có nội dung!");
        return null;
      }

      // Kiểm tra trùng lặp nội dung giữa các phương án
      const normalizedTexts = validChoices.map((c) => c.text.trim().toLowerCase());
      const uniqueTexts = new Set(normalizedTexts);
      if (uniqueTexts.size !== normalizedTexts.length) {
        toast.error("Nội dung các phương án lựa chọn không được trùng lặp với nhau! Vui lòng kiểm tra lại đáp án.");
        return null;
      }

      if (!correctAnswer.trim()) {
        toast.error("Vui lòng chọn đáp án đúng (click vào nút A, B, C hoặc D)!");
        return null;
      }

      // Đảm bảo phương án được chọn làm đáp án đúng đã có nội dung
      const chosenChoice = choices.find((c) => c.id === correctAnswer.trim());
      if (!chosenChoice || !chosenChoice.text.trim()) {
        toast.error(`Phương án ${correctAnswer} đang được chọn làm đáp án đúng nhưng chưa có nội dung. Vui lòng nhập nội dung cho phương án ${correctAnswer}!`);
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
        ? choices.filter((c) => c.text.trim() !== "").map((c) => ({ id: c.id, text: c.text.trim() }))
        : [],
      correctAnswer: correctAnswer.trim(),
      explanation: explanation.trim() || null,
      difficulty: difficulty,
      mediaType: mediaType,
      mediaUrl: mediaUrl.trim() || null,
      mediaMetadata: mediaMetadata || null,
    };
  };

  // Handler: Duyệt câu hỏi (Khi đang duyệt: Lưu toàn bộ nội dung mới chỉnh sửa và Duyệt câu hỏi)
  const handleApprove = async () => {
    if (!question) return;

    const payload = validateAndBuildPayload();
    if (!payload) return;

    setIsApproving(true);
    try {
      // 1. Lưu lại toàn bộ nội dung mới nhất mà Curator đã sửa trên form (cập nhật từ mới/nội dung mới)
      await srsApi.updateQuestion(question.id, payload);

      // 2. Phê duyệt câu hỏi để xuất bản (Draft -> Published)
      await srsApi.approveQuestion(question.id);

      toast.success("✓ Đã lưu thay đổi và duyệt câu hỏi thành công! (Trạng thái: Đã duyệt)");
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
      const msg = extractApiErrorMessage(err, "Không thể duyệt câu hỏi. Vui lòng thử lại.");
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
        const msg = extractApiErrorMessage(err, "Không thể lưu thay đổi. Vui lòng kiểm tra lại.");
        toast.error(msg, { duration: 6000 });
      }
    });
  };

  if (isLoading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center space-y-3 text-slate-400">
        <Loader2 className="w-9 h-9 animate-spin text-[#5B8267]" />
        <span className="text-sm font-medium">Đang tải thông tin chi tiết câu hỏi...</span>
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
  const effectiveImageUrl = imagePreviewUrl || (mediaType === "IMAGE" ? mediaUrl : "");
  const hasMedia = (mediaType !== "NONE" && !!mediaUrl) || (mediaType === "IMAGE" && !!effectiveImageUrl);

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
      <div className="shrink-0 pb-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        {/* Breadcrumb sát góc trên đồng bộ */}
        <nav className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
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
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
            isDraft
              ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800"
              : "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
          }`}
        >
          {isDraft ? (
            <>
              <Clock className="w-3 h-3 text-amber-600 animate-pulse" />
              <span>Bản nháp LLM (Chờ duyệt)</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>Đã duyệt (Chính thức)</span>
            </>
          )}
        </span>
      </div>

      {/* ── 2. Cố định 2 phần, độc lập cuộn nội bộ, không trượt trang ──────── */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-5 pt-3 overflow-hidden">
        {/* ══════════════════════════════════════════════════════════════════════
            BÊN TRÁI (lg:col-span-8): KHU VỰC NHẬP / SỬA NỘI DUNG CÂU HỎI
            ══════════════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-8 h-full overflow-y-auto pr-1 pb-10 space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (isDraft) {
                handleApprove();
              } else {
                handleSave();
              }
            }}
            className="p-5 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-5"
          >
            {/* Header Form */}
            <div className="border-b border-slate-100 dark:border-slate-800/80 pb-2.5 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  <span>Nội dung câu hỏi {isDraft && "(Do AI tạo ra)"}</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Kiểm tra, hoàn thiện các trường dữ liệu và phương án trả lời.
                </p>
              </div>

              {/* Nhóm phân loại dạng */}
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {isMultipleChoice ? "Trắc nghiệm (MC)" : isTypingQuestion ? "Gõ từ / Viết" : "Nghe chính tả"}
              </span>
            </div>

            {/* Dạng câu hỏi (Cố định - Không thể thay đổi theo quy tắc PUT API) */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center justify-between">
                <span>Dạng câu hỏi kiểm tra</span>
                <span className="text-[10px] text-slate-400 font-normal italic">
                  (Cố định theo hệ thống, không thể thay đổi)
                </span>
              </label>
              <div className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-100/70 dark:bg-[#131b23] border border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#5B8267]" />
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {typeInfo.name}
                  </span>
                </div>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-white dark:bg-[#1a2632] border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400">
                  {isMultipleChoice ? "Trắc nghiệm" : isTypingQuestion ? "Gõ phím" : "Nghe chính tả"}
                </span>
              </div>
            </div>

            {/* Nội dung câu hỏi (Question Prompt) */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Nội dung câu hỏi (Question Prompt) <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={2}
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                placeholder="Nhập nội dung đề bài (vd: Điền từ thích hợp vào câu...)"
                className="w-full px-3 py-2 font-japanese text-xs sm:text-sm bg-slate-50 dark:bg-[#18232e] border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267] leading-relaxed resize-y"
              />
            </div>

            {/* ── Khu vực Phương án (A ngang B, C ngang D, bỏ nút thêm) ────── */}
            {isMultipleChoice ? (
              <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Các phương án lựa chọn (A, B, C, D) <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] text-slate-400">
                    Click chữ [A, B, C, D] để chọn đáp án đúng
                  </span>
                </div>

                {/* Grid 2x2: A ngang B, C ngang D */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {choices.slice(0, 4).map((c, idx) => {
                    const isSelectedCorrect =
                      correctAnswer.trim().toUpperCase() === c.id.trim().toUpperCase() ||
                      (c.text.trim() !== "" && correctAnswer.trim().toLowerCase() === c.text.trim().toLowerCase());

                    return (
                      <div
                        key={idx}
                        className={`flex items-center gap-2 p-2 rounded-xl border transition-all ${
                          isSelectedCorrect
                            ? "bg-[#5B8267]/10 border-[#5B8267] ring-1 ring-[#5B8267]/30"
                            : "bg-slate-50 dark:bg-[#18232e] border-slate-200 dark:border-slate-700/80"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setCorrectAnswer(c.id)}
                          className={`w-7 h-7 rounded-lg font-bold text-xs flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                            isSelectedCorrect
                              ? "bg-[#5B8267] text-white"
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
                          className="flex-1 px-2.5 py-1.5 text-xs sm:text-sm font-japanese bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#5B8267]"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Dạng Gõ chữ / Viết hoặc Nghe: Người học tự gõ bàn phím */
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                  {isAudioDictation ? <Headphones className="w-3.5 h-3.5 text-[#5B8267]" /> : <Keyboard className="w-3.5 h-3.5 text-[#5B8267]" />}
                  <span>Đáp án đúng cần người học gõ chính xác <span className="text-rose-500">*</span></span>
                </label>
                <input
                  type="text"
                  value={correctAnswer}
                  onChange={(e) => setCorrectAnswer(e.target.value)}
                  placeholder={isTypingQuestion ? "Nhập cách đọc Hiragana đúng (vd: せいごみ)..." : "Nhập câu/từ vựng đúng nghe được..."}
                  className="w-full px-3 py-2 font-japanese text-xs sm:text-sm bg-slate-50 dark:bg-[#18232e] border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
                />
              </div>
            )}

            {/* Giải thích ngữ pháp & ngữ cảnh */}
            <div className="space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800/80">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Giải thích ngữ pháp (Tùy chọn)
              </label>
              <textarea
                rows={2}
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                placeholder="Giải thích tại sao đáp án này đúng, lưu ý cách dùng từ..."
                className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-[#18232e] border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267] leading-relaxed resize-y"
              />
            </div>

            {/* ── Cấu hình Đa phương thức thông minh (Smart Media Context) ── */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-slate-200 dark:border-slate-700/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Phương tiện đính kèm
                </span>

                {!isAudioDictation && !isVideoCloze && (
                  <select
                    value={mediaType}
                    onChange={(e) => setMediaType(e.target.value)}
                    className="text-xs px-2.5 py-1 bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#5B8267] cursor-pointer"
                  >
                    <option value="NONE">Không đính kèm phương tiện</option>
                    <option value="IMAGE">Hình ảnh minh họa</option>
                  </select>
                )}
              </div>

              {/* Khi là dạng Audio Dictation hoặc Video Cloze: Sử dụng Bộ chọn Video & Phân đoạn hệ thống */}
              {(isVideoCloze || isAudioDictation) && (
                <SystemVideoSegmentPicker
                  mediaType={isVideoCloze ? "VIDEO" : "AUDIO"}
                  initialMediaUrl={mediaUrl}
                  initialMetadata={mediaMetadata}
                  targetWord={question?.expression || question?.mediaMetadata?.targetWord || undefined}
                  onSelectSegment={(sel) => {
                    setMediaUrl(sel.mediaUrl);
                    setMediaMetadata(sel.mediaMetadata);
                    // Tự động gợi ý prompt nếu prompt hiện tại đang trống hoặc đang ở dạng mặc định
                    if (
                      sel.suggestedPrompt &&
                      (!questionText.trim() ||
                        questionText.includes("( ? )") ||
                        questionText.includes("(?)") ||
                        questionText.startsWith("Xem đoạn video") ||
                        questionText.startsWith("Lắng nghe đoạn"))
                    ) {
                      setQuestionText(sel.suggestedPrompt);
                    }
                    if (isAudioDictation && sel.suggestedAnswer && !correctAnswer.trim()) {
                      setCorrectAnswer(sel.suggestedAnswer);
                    }
                  }}
                  onClear={() => {
                    setMediaUrl("");
                    setMediaMetadata(null);
                  }}
                />
              )}

              {/* Khi là dạng Hình ảnh (Image) */}
              {mediaType === "IMAGE" && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] text-slate-500 dark:text-slate-400">
                      Hình ảnh minh họa (Nhập link hoặc tải ảnh từ máy):
                    </label>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploadingImage}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#5B8267] bg-[#5B8267]/10 hover:bg-[#5B8267]/20 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isUploadingImage ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Đang tải ảnh...</span>
                        </>
                      ) : (
                        <>
                          <UploadCloud className="w-3.5 h-3.5" />
                          <span>Tải ảnh từ máy</span>
                        </>
                      )}
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileSelect}
                      className="hidden"
                    />
                  </div>

                  <input
                    type="text"
                    value={mediaUrl}
                    onChange={(e) => {
                      setMediaUrl(e.target.value);
                      setImagePreviewUrl(e.target.value);
                    }}
                    placeholder="https://... hoặc đường dẫn hình ảnh"
                    className="w-full px-3 py-1.5 text-xs font-mono bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#5B8267]"
                  />
                </div>
              )}

              {/* Xem trước Media: Dàn hàng ngang cho Audio, Preview rõ cho Ảnh & Video */}
              {hasMedia && (
                <div className="pt-1.5">
                  <div className="text-[10px] font-semibold text-slate-400 mb-1">
                    Xem trước phương tiện ({mediaType}):
                  </div>

                  {mediaType === "IMAGE" && effectiveImageUrl && (
                    <div className="relative inline-block rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 max-h-40 bg-slate-900/5">
                      <img
                        src={effectiveImageUrl}
                        alt="Xem trước hình ảnh"
                        className="max-h-40 w-auto object-contain rounded-xl"
                        onError={(e) => {
                          (e.target as any).style.display = "none";
                          toast.error("Không thể tải hình ảnh từ đường dẫn này!");
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setMediaUrl("");
                          setImagePreviewUrl("");
                        }}
                        className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
                        title="Xóa ảnh"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  {!isAudioDictation && !isVideoCloze && (mediaType === "AUDIO" || mediaType === "VIDEO") && (
                    <div className="w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
                      <QuizMediaViewer
                        type={mediaType}
                        videoUrl={mediaType === "VIDEO" ? mediaUrl : undefined}
                        audioUrl={mediaType === "AUDIO" ? mediaUrl : undefined}
                        imageUrl={undefined}
                        videoTitle={`Audio thoại: ${question.expression || ""}`}
                        compact={true}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </form>
        </div>

        {/* ══════════════════════════════════════════════════════════════════════
            BÊN PHẢI (lg:col-span-4): CỐ ĐỊNH HOÀN TOÀN (SET CỨNG, KHÔNG DI CHUYỂN)
            ══════════════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-4 h-full overflow-hidden flex flex-col space-y-3 shrink-0">
          {/* 1. Hộp Hành động & Phê duyệt */}
          <div className="p-3.5 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-2 shrink-0">
            <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
              Thao tác kiểm định
            </span>

            <div className="space-y-1.5 pt-0.5">
              {isDraft ? (
                /* Khi đang ở trạng thái Chờ duyệt: Bỏ nút Lưu, chỉ hiển thị nút Duyệt (Tự động lưu từ/nội dung mới rồi duyệt) */
                <button
                  type="button"
                  disabled={isApproving || isPending}
                  onClick={handleApprove}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition-all hover:shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {isApproving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang lưu & duyệt...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Duyệt câu hỏi này</span>
                    </>
                  )}
                </button>
              ) : (
                /* Khi câu hỏi đã duyệt: Chuyển về nút Lưu thay đổi để lưu các chỉnh sửa */
                <button
                  type="button"
                  disabled={isPending || isApproving}
                  onClick={() => handleSave()}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#5B8267] hover:bg-[#4a6b54] rounded-xl shadow-xs transition-all hover:shadow-md disabled:opacity-50 cursor-pointer"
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
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-900 rounded-xl transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa câu hỏi này</span>
              </button>
            </div>
          </div>

          {/* 2. Thẻ Từ vựng mục tiêu (Target Word Card - Cho phép bôi đen copy) */}
          <div className="p-3.5 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-2 flex-1 min-h-0 flex flex-col justify-between shrink-0 select-text">
            <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
              Từ vựng mục tiêu
            </span>

            <div className="pt-0.5 select-text">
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
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-1 select-text cursor-text">
                  — {question.meaning}
                </p>
              )}
            </div>

            <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800/80 select-text">
              Tạo lúc: {formattedCreated}
            </div>
          </div>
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
    </div>
  );
}
