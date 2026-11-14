"use client";

import React, { useState, useTransition, useMemo, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Home,
  BookOpen,
  Search,
  Sparkles,
  Save,
  Plus,
  Loader2,
  Film,
  Volume2,
  ImageIcon,
  Check,
  CheckCircle2,
  Layers,
  Keyboard,
  Headphones,
  UploadCloud,
  X,
  Copy,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { srsApi } from "@/api/srs.api";
import { knowledgeUnitApi } from "@/api/knowledge-unit.api";
import { knowledgeMeaningApi } from "@/api/knowledge-meaning.api";
import { storageApi } from "@/api/storage.api";
import { CreateBankQuestionPayload } from "@/types/srs-api";
import {
  SRS_QUESTION_TYPES,
  SrsQuestionTypeInfo,
  extractApiErrorMessage,
} from "@/types/question-bank";
import { QuizMediaViewer } from "@/components/srs/quiz/quiz-media-viewer";
import { SystemVideoSegmentPicker } from "@/components/curator/question-bank/system-video-segment-picker";

export default function CuratorCreateQuestionPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Step 1: Vocabulary & Meaning Selection
  const [searchUnitTerm, setSearchUnitTerm] = useState<string>("");
  const [searchingUnits, setSearchingUnits] = useState<boolean>(false);
  const [unitResults, setUnitResults] = useState<any[]>([]);
  const [selectedUnit, setSelectedUnit] = useState<any | null>(null);
  const [meanings, setMeanings] = useState<any[]>([]);
  const [loadingMeanings, setLoadingMeanings] = useState<boolean>(false);
  const [meaningId, setMeaningId] = useState<string>("");

  // Step 2: Question Type
  const [questionTypeId, setQuestionTypeId] = useState<string>(SRS_QUESTION_TYPES[0].id);

  // Step 3: Question Text & Content
  const [questionText, setQuestionText] = useState<string>("");

  // Step 4: Media Configuration
  const [mediaType, setMediaType] = useState<string>("NONE");
  const [mediaUrl, setMediaUrl] = useState<string>("");
  const [mediaMetadata, setMediaMetadata] = useState<any | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState<boolean>(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Step 5: Choices & Correct Answer (Cố định 4 phương án A, B, C, D)
  const [choices, setChoices] = useState<{ id: string; text: string }[]>([
    { id: "A", text: "" },
    { id: "B", text: "" },
    { id: "C", text: "" },
    { id: "D", text: "" },
  ]);
  const [correctAnswer, setCorrectAnswer] = useState<string>("A");
  const [explanation, setExplanation] = useState<string>("");
  const [difficulty, setDifficulty] = useState<string>("EASY");

  const currentTypeInfo = SRS_QUESTION_TYPES.find((t) => t.id === questionTypeId) || SRS_QUESTION_TYPES[0];
  const isTypingQuestion = currentTypeInfo.code === "TYPE_READING";
  const isAudioDictation = currentTypeInfo.code === "AUDIO_DICTATION";
  const isVideoCloze = currentTypeInfo.code === "VIDEO_CLOZE";
  const isMultipleChoice = !isTypingQuestion && !isAudioDictation;

  // Handler: Tìm từ vựng
  const handleSearchUnits = async () => {
    if (!searchUnitTerm.trim()) {
      toast.error("Vui lòng nhập từ khóa tìm kiếm!");
      return;
    }
    setSearchingUnits(true);
    try {
      const res = await knowledgeUnitApi.getKnowledgeUnits({
        searchTerm: searchUnitTerm.trim(),
        pageSize: 6,
      });
      const items = Array.isArray(res) ? res : (res as any)?.items || [];
      setUnitResults(items);
      if (items.length === 0) {
        toast("Không tìm thấy từ vựng nào khớp với từ khóa.", { icon: "ℹ️" });
      }
    } catch (err) {
      console.error("Lỗi khi tìm từ vựng:", err);
      toast.error("Không thể tìm kiếm từ vựng. Vui lòng thử lại!");
    } finally {
      setSearchingUnits(false);
    }
  };

  // Handler: Chọn từ vựng -> Tải meanings
  const handleSelectUnit = async (unit: any) => {
    setSelectedUnit(unit);
    setLoadingMeanings(true);
    setMeanings([]);
    setMeaningId("");
    try {
      const ms = await knowledgeMeaningApi.getKnowledgeMeanings({
        knowledgeUnitId: unit.id,
      });
      const list = Array.isArray(ms) ? ms : [];
      setMeanings(list);
      if (list.length > 0) {
        setMeaningId(list[0].id);
      }
    } catch (err) {
      console.error("Lỗi khi tải ngữ nghĩa:", err);
      toast.error("Không thể tải danh sách ngữ nghĩa của từ này!");
    } finally {
      setLoadingMeanings(false);
    }
  };

  // Handler: Đổi dạng câu hỏi -> Tự động nhận diện media context thông minh
  const handleTypeChange = (typeId: string) => {
    setQuestionTypeId(typeId);
    const selectedType = SRS_QUESTION_TYPES.find((t) => t.id === typeId);
    if (!selectedType) return;

    if (selectedType.code === "VIDEO_CLOZE") {
      setMediaType("VIDEO");
      if (!questionText.trim()) {
        setQuestionText("Xem đoạn video và chọn từ thích hợp điền vào phụ đề đục lỗ: 「(?)」");
      }
    } else if (selectedType.code === "AUDIO_DICTATION") {
      setMediaType("AUDIO");
      if (!questionText.trim()) {
        setQuestionText("Lắng nghe đoạn âm thanh thoại và gõ lại chính xác từ vựng bạn nghe được.");
      }
    } else if (selectedType.code === "TYPE_READING") {
      if (mediaType === "AUDIO" || mediaType === "VIDEO") {
        setMediaType("NONE");
        setMediaUrl("");
        setMediaMetadata(null);
      }
      if (!questionText.trim() && selectedUnit) {
        setQuestionText(`Gõ cách đọc Hiragana chính xác cho từ vựng: 「${selectedUnit.expression}」`);
      }
    } else {
      // Các dạng trắc nghiệm chữ thông thường
      if (mediaType === "AUDIO" || mediaType === "VIDEO") {
        setMediaType("NONE");
        setMediaUrl("");
        setMediaMetadata(null);
      }
    }
  };

  // Sửa text phương án
  const handleChoiceTextChange = (idx: number, text: string) => {
    const updated = [...choices];
    updated[idx].text = text;
    setChoices(updated);
  };

  // Handler: Chọn file ảnh từ máy tính & Upload
  const handleImageFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Preview nhanh bằng blob URL local
    const localBlobUrl = URL.createObjectURL(file);
    setImagePreviewUrl(localBlobUrl);
    setMediaType("IMAGE");
    setIsUploadingImage(true);

    try {
      const res = await storageApi.uploadFile(file);
      // Gán key hoặc URL tải lên thành công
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

  // Submit Handler
  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!meaningId) {
      toast.error("Vui lòng tìm và chọn Từ vựng mục tiêu trước khi tạo câu hỏi!");
      return;
    }

    if (!questionText.trim()) {
      toast.error("Vui lòng nhập nội dung câu hỏi!");
      return;
    }

    if (isMultipleChoice) {
      const validChoices = choices.filter((c) => c.text.trim() !== "");
      if (validChoices.length < 2) {
        toast.error("Câu hỏi trắc nghiệm cần tối thiểu 2 phương án lựa chọn có nội dung!");
        return;
      }

      // Kiểm tra trùng lặp nội dung giữa các phương án
      const normalizedTexts = validChoices.map((c) => c.text.trim().toLowerCase());
      const uniqueTexts = new Set(normalizedTexts);
      if (uniqueTexts.size !== normalizedTexts.length) {
        toast.error("Nội dung các phương án lựa chọn không được trùng lặp với nhau! Vui lòng kiểm tra lại đáp án.");
        return;
      }

      if (!correctAnswer.trim()) {
        toast.error("Vui lòng chọn đáp án đúng (click vào nút A, B, C hoặc D)!");
        return;
      }

      // Đảm bảo phương án được chọn làm đáp án đúng đã có nội dung
      const chosenChoice = choices.find((c) => c.id === correctAnswer.trim());
      if (!chosenChoice || !chosenChoice.text.trim()) {
        toast.error(`Phương án ${correctAnswer} đang được chọn làm đáp án đúng nhưng chưa có nội dung. Vui lòng nhập nội dung cho phương án ${correctAnswer}!`);
        return;
      }
    } else {
      if (!correctAnswer.trim()) {
        toast.error("Vui lòng nhập đáp án đúng cần người học gõ chính xác!");
        return;
      }
    }

    startTransition(async () => {
      try {
        const payload: CreateBankQuestionPayload = {
          knowledgeMeaningId: meaningId,
          questionTypeId: questionTypeId,
          question: questionText.trim(),
          answers: isMultipleChoice
            ? choices.filter((c) => c.text.trim() !== "").map((c) => ({ id: c.id, text: c.text.trim() }))
            : [],
          correctAnswer: correctAnswer.trim(),
          explanation: explanation.trim() || undefined,
          isActive: true,
          mediaType: mediaType,
          mediaUrl: mediaUrl.trim() || undefined,
          mediaMetadata: mediaMetadata || undefined,
        };

        const newId = await srsApi.createQuestion(payload);
        toast.success("✓ Đã tạo câu hỏi mới thành công!");
        router.push(newId ? `/curator/question-bank/${newId}` : "/curator/question-bank");
      } catch (err: any) {
        console.error("Lỗi khi tạo câu hỏi:", err);
        const msg = extractApiErrorMessage(err, "Không thể tạo câu hỏi. Vui lòng kiểm tra lại thông tin!");
        toast.error(msg, { duration: 6000 });
      }
    });
  };

  const effectiveImageUrl = imagePreviewUrl || (mediaType === "IMAGE" ? mediaUrl : "");
  const hasMedia = (mediaType !== "NONE" && !!mediaUrl) || (mediaType === "IMAGE" && !!effectiveImageUrl);

  return (
    <div className="w-full h-[calc(100vh-56px)] flex flex-col overflow-hidden">
      <Toaster position="top-right" />

      {/* ── 1. Top Breadcrumbs (Chỉ hiển thị breadcrumb ở góc trên) ───────── */}
      <div className="shrink-0 pb-2.5 border-b border-slate-200 dark:border-slate-800">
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
            Tạo câu hỏi mới
          </span>
        </nav>
      </div>

      {/* ── 2. Cố định 2 phần, độc lập cuộn nội bộ, không trượt trang ──────── */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-5 pt-3 overflow-hidden">
        {/* ══════════════════════════════════════════════════════════════════════
            BÊN TRÁI (lg:col-span-8): KHU VỰC NHẬP NỘI DUNG CÂU HỎI
            ══════════════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-8 h-full overflow-y-auto pr-1 pb-10 space-y-5">
          <form
            onSubmit={handleSubmit}
            className="p-5 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-5"
          >
            {/* Header Form */}
            <div className="border-b border-slate-100 dark:border-slate-800/80 pb-2.5 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  <span>Nội dung câu hỏi mới</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Chọn dạng câu hỏi, soạn đề bài và thiết lập các phương án.
                </p>
              </div>

              {/* Nhóm phân loại dạng */}
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {isMultipleChoice ? "Trắc nghiệm (MC)" : isTypingQuestion ? "Gõ từ / Viết" : "Nghe chính tả"}
              </span>
            </div>

            {/* Dạng câu hỏi (Question Type Selector) */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Dạng câu hỏi kiểm tra
              </label>
              <select
                value={questionTypeId}
                onChange={(e) => handleTypeChange(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-[#18232e] border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267] cursor-pointer"
              >
                <optgroup label="Nhóm Trắc nghiệm">
                  <option value="10000000-0000-0000-0000-000000000001">Từ vựng sang Ý nghĩa</option>
                  <option value="10000000-0000-0000-0000-000000000002">Kanji sang Cách đọc</option>
                  <option value="10000000-0000-0000-0000-000000000003">Cách đọc sang Kanji</option>
                  <option value="10000000-0000-0000-0000-000000000005">Điền từ vào ngữ cảnh câu</option>
                  <option value="10000000-0000-0000-0000-000000000006">Điền từ qua video hội thoại</option>
                </optgroup>
                <optgroup label="Nhóm Gõ chữ / Viết">
                  <option value="10000000-0000-0000-0000-000000000004">Gõ cách phát âm</option>
                </optgroup>
                <optgroup label="Nhóm Nghe chính tả">
                  <option value="10000000-0000-0000-0000-000000000007">Nghe audio gõ chính tả</option>
                </optgroup>
              </select>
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

                {/* Nếu là dạng text thông thường thì mới có dropdown chọn, nếu là audio/video thì khóa cứng */}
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
                  targetWord={selectedUnit?.expression}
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

              {/* Khi là dạng Hình ảnh (Image): Hỗ trợ cả dán link URL và nút tải ảnh từ máy tính */}
              {mediaType === "IMAGE" && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] text-slate-500 dark:text-slate-400">
                      Hình ảnh minh họa (Nhập link hoặc tải ảnh từ máy):
                    </label>

                    {/* Nút chọn ảnh từ máy */}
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

                  {/* Preview ảnh có xử lý lỗi fallback */}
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

                  {/* Preview Audio hoặc Video (Mở rộng toàn bộ w-full nằm trên 1 hàng gọn gàng) */}
                  {!isAudioDictation && !isVideoCloze && (mediaType === "AUDIO" || mediaType === "VIDEO") && (
                    <div className="w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
                      <QuizMediaViewer
                        type={mediaType}
                        videoUrl={mediaType === "VIDEO" ? mediaUrl : undefined}
                        audioUrl={mediaType === "AUDIO" ? mediaUrl : undefined}
                        imageUrl={undefined}
                        videoTitle={`Audio thoại: ${selectedUnit?.expression || ""}`}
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
          {/* 1. Hộp Hành động (Đổi tên thành TẠO CÂU HỎI, nút Tạo) */}
          <div className="p-3.5 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-2 shrink-0">
            <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
              Tạo câu hỏi
            </span>

            <div className="space-y-1.5 pt-0.5">
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleSubmit()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#5B8267] hover:bg-[#4a6b54] rounded-xl shadow-xs transition-all hover:shadow-md disabled:opacity-50 cursor-pointer"
              >
                {isPending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang tạo...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>Tạo</span>
                  </>
                )}
              </button>

              <Link
                href="/curator/question-bank"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700/80 rounded-xl transition-colors cursor-pointer"
              >
                <span>Hủy bỏ</span>
              </Link>
            </div>
          </div>

          {/* 2. Khung Tra cứu & Chọn từ vựng mục tiêu */}
          <div className="p-3.5 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-2 flex-1 min-h-0 flex flex-col overflow-hidden select-text">
            <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 shrink-0">
              Từ vựng mục tiêu (Target Word)
            </span>

            {/* Ô tìm kiếm từ vựng */}
            <div className="space-y-1 shrink-0">
              <div className="flex gap-1.5">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchUnitTerm}
                    onChange={(e) => setSearchUnitTerm(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleSearchUnits())}
                    placeholder="Tìm chữ Hán, Hiragana..."
                    className="w-full pl-7 pr-2.5 py-1.5 text-xs bg-slate-50 dark:bg-[#18232e] border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#5B8267]"
                  />
                </div>
                <button
                  type="button"
                  disabled={searchingUnits}
                  onClick={handleSearchUnits}
                  className="px-2.5 py-1.5 text-xs font-semibold text-white bg-[#5B8267] hover:bg-[#4a6b54] rounded-lg transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
                >
                  {searchingUnits ? <Loader2 className="w-3 h-3 animate-spin" /> : "Tìm"}
                </button>
              </div>
            </div>

            {/* Kết quả tìm kiếm từ vựng (nếu có, cuộn tiện lợi) */}
            {unitResults.length > 0 && (
              <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                <div className="text-[10px] font-semibold text-slate-400">
                  Chọn từ trong danh sách:
                </div>
                {unitResults.map((u) => {
                  const isSelected = selectedUnit?.id === u.id;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => handleSelectUnit(u)}
                      className={`w-full text-left p-1.5 rounded-lg border text-xs transition-colors flex items-center justify-between cursor-pointer ${
                        isSelected
                          ? "bg-[#5B8267]/10 border-[#5B8267] text-[#5B8267]"
                          : "bg-slate-50 dark:bg-[#18232e] border-slate-200 dark:border-slate-700 hover:border-[#5B8267]/40"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-japanese font-bold text-slate-900 dark:text-slate-100 text-xs truncate">
                          {u.expression} {u.reading && `(${u.reading})`}
                        </div>
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Từ vựng đã chọn & Ngữ nghĩa */}
            {selectedUnit ? (
              <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/60 space-y-1.5 shrink-0 select-text">
                <div className="text-[10px] uppercase font-semibold text-emerald-800 dark:text-emerald-300">
                  ✓ Đã chọn từ mục tiêu:
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="font-japanese text-base font-bold text-slate-900 dark:text-slate-50 select-text cursor-text">
                    {selectedUnit.expression} {selectedUnit.reading && <span className="text-xs font-normal text-slate-500 font-sans">({selectedUnit.reading})</span>}
                  </div>
                  {selectedUnit.expression && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(selectedUnit.expression || "");
                        toast.success("✓ Đã sao chép từ vựng!");
                      }}
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                      title="Sao chép từ vựng"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {loadingMeanings ? (
                  <div className="text-xs text-slate-400 flex items-center gap-1.5 py-0.5">
                    <Loader2 className="w-3 h-3 animate-spin text-[#5B8267]" />
                    <span>Đang tải nghĩa...</span>
                  </div>
                ) : meanings.length > 0 ? (
                  <div className="space-y-1 pt-0.5">
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                      Ngữ nghĩa liên kết:
                    </label>
                    <select
                      value={meaningId}
                      onChange={(e) => setMeaningId(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#5B8267] cursor-pointer"
                    >
                      {meanings.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.meaning || m.vietnameseMeaning || m.definition || `Nghĩa #${m.id.slice(0, 6)}`}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="text-xs text-amber-600 dark:text-amber-400">
                    Từ này chưa có nghĩa trong hệ thống.
                  </div>
                )}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#18232e] border border-dashed border-slate-200 dark:border-slate-700 text-center text-xs text-slate-400 shrink-0">
                Hãy tra cứu từ vựng ở trên để liên kết câu hỏi này.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
