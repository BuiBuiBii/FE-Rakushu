"use client";

import React, { useState, useTransition, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Home,
  Search,
  Save,
  Loader2,
  Check,
  Copy,
  Sparkles,
  Layers,
  Film,
  Headphones,
  Keyboard,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { srsApi } from "@/api/srs.api";
import { knowledgeUnitApi } from "@/api/knowledge-unit.api";
import { knowledgeMeaningApi } from "@/api/knowledge-meaning.api";
import { CreateBankQuestionPayload } from "@/types/srs-api";
import { MeaningMediaContextDto } from "@/types/knowledge-meaning";
import {
  SRS_QUESTION_TYPES,
  extractApiErrorMessage,
} from "@/types/question-bank";
import { QuestionTypeSelect } from "@/components/curator/question-bank/question-type-select";
import { MeaningMediaContextPanel } from "@/components/curator/question-bank/meaning-media-context-panel";
import { SelectedMediaPreview } from "@/components/curator/question-bank/selected-media-preview";
import { SystemVideoSegmentPicker } from "@/components/curator/question-bank/system-video-segment-picker";
import { formatVideoLessonTitle } from "@/services/video-thumbnail-service";

export default function CuratorCreateQuestionPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Step 1: Vocabulary & Meaning Selection (Right Column)
  const [searchUnitTerm, setSearchUnitTerm] = useState<string>("");
  const [searchingUnits, setSearchingUnits] = useState<boolean>(false);
  const [unitResults, setUnitResults] = useState<any[]>([]);
  const [selectedUnit, setSelectedUnit] = useState<any | null>(null);
  const [meanings, setMeanings] = useState<any[]>([]);
  const [loadingMeanings, setLoadingMeanings] = useState<boolean>(false);
  const [meaningId, setMeaningId] = useState<string>("");

  // Step 2: Question Type (Left Column)
  const [questionTypeId, setQuestionTypeId] = useState<string>(SRS_QUESTION_TYPES[0].id);

  // Step 3: Question Text & Content
  const [questionText, setQuestionText] = useState<string>("");

  // Step 4: Media Configuration
  const [mediaType, setMediaType] = useState<string>("NONE");
  const [mediaUrl, setMediaUrl] = useState<string>("");
  const [mediaMetadata, setMediaMetadata] = useState<any | null>(null);
  const [showManualPicker, setShowManualPicker] = useState<boolean>(false);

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

  const currentTypeInfo =
    SRS_QUESTION_TYPES.find((t) => t.id === questionTypeId) || SRS_QUESTION_TYPES[0];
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
    // Reset media khi đổi từ vựng mục tiêu để tránh hiển thị video cũ
    setMediaUrl("");
    setMediaMetadata(null);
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

  // Handler: Đổi dạng câu hỏi -> Tự động nhận diện media context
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
      if (mediaType === "AUDIO" || mediaType === "VIDEO") {
        setMediaType("NONE");
        setMediaUrl("");
        setMediaMetadata(null);
      }
    }
  };

  // Handler: Click chọn đoạn video ngữ cảnh từ CỘT BÊN PHẢI -> GẮN MEDIA VÀO POST BODY VÀ XEM TRƯỚC Ở CỘT TRÁI
  const handleSelectContextFromRight = (ctx: MeaningMediaContextDto) => {
    const formattedTitle = formatVideoLessonTitle(ctx.videoTitle).displayTitle;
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
      targetWord: selectedUnit?.expression || "",
    });

    // Chỉ gợi ý điền câu hỏi nếu Curator chưa soạn nội dung để không ghi đè câu hỏi của Curator
    if (!questionText.trim()) {
      if (isVideoCloze && ctx.clozeSentence) {
        setQuestionText(ctx.clozeSentence);
      } else if (isAudioDictation) {
        setQuestionText("Lắng nghe đoạn âm thanh thoại và gõ lại chính xác từ vựng hoặc câu thoại:");
      }
    }

    toast.success("✓ Đã gắn media và mở xem trước ở cột trái!");
  };

  const handleUseClozeSentence = (cloze: string) => {
    if (cloze) {
      setQuestionText(cloze);
      toast.success("✓ Đã điền câu đục lỗ vào nội dung câu hỏi!");
    }
  };

  // Sửa text phương án
  const handleChoiceTextChange = (idx: number, text: string) => {
    const updated = [...choices];
    updated[idx].text = text;
    setChoices(updated);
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

      const chosenChoice = choices.find((c) => c.id === correctAnswer.trim());
      if (!chosenChoice || !chosenChoice.text.trim()) {
        toast.error(`Phương án ${correctAnswer} đang được chọn làm đáp án đúng nhưng chưa có nội dung!`);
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

  return (
    <div className="w-full h-[calc(100vh-56px)] flex flex-col overflow-hidden">
      <Toaster position="top-right" />

      {/* ── 1. Top Breadcrumbs ── */}
      <div className="shrink-0 pb-3 border-b border-slate-200 dark:border-slate-800">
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
            Tạo câu hỏi mới
          </span>
        </nav>
      </div>

      {/* ── 2. Grid 2 cột thông thoáng (Đưa ra một xíu với gap rộng hơn) ── */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 pt-4 overflow-hidden">
        {/* ══════════════════════════════════════════════════════════════════════
            BÊN TRÁI (lg:col-span-8): FORM DỮ LIỆU CÂU HỎI (BODY POST)
            ══════════════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-8 h-full overflow-y-auto pr-1 pb-12 space-y-6">
          <form
            onSubmit={handleSubmit}
            className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-6"
          >
            {/* Header Form */}
            <div className="border-b border-slate-100 dark:border-slate-800/80 pb-3.5 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  Nội dung câu hỏi mới
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Chọn dạng câu hỏi, soạn đề bài và thiết lập các phương án trả lời.
                </p>
              </div>

              <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {isMultipleChoice ? "Trắc nghiệm (MC)" : isTypingQuestion ? "Gõ từ / Viết" : "Nghe chính tả"}
              </span>
            </div>

            {/* ── DẠNG CÂU HỎI KIỂM TRA (SỬ DỤNG COMPONENT MỚI THÔNG THOÁNG) ── */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                DẠNG CÂU HỎI KIỂM TRA:
              </label>
              <QuestionTypeSelect
                value={questionTypeId}
                onChange={handleTypeChange}
              />
            </div>

            {/* ── NỘI DUNG CÂU HỎI (QUESTION PROMPT) ── */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                NỘI DUNG CÂU HỎI (QUESTION PROMPT) <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={2}
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                placeholder="Nhập nội dung đề bài (vd: Xem đoạn video và chọn từ thích hợp điền vào phụ đề...)"
                className="w-full px-4 py-2.5 font-japanese text-sm bg-slate-50 dark:bg-[#18232e] border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267] leading-relaxed resize-y"
              />
            </div>

            {/* ── CÁC PHƯƠNG ÁN LỰA CHỌN HOẶC Ô NHẬP TỰ GÕ ── */}
            {isMultipleChoice ? (
              <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    CÁC PHƯƠNG ÁN LỰA CHỌN (A, B, C, D) <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-xs text-slate-400">
                    Click chữ [A, B, C, D] để chọn đáp án đúng
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {choices.map((c, idx) => {
                    const isSelected = correctAnswer === c.id;
                    return (
                      <div
                        key={c.id}
                        className={`flex items-center gap-2.5 p-2 rounded-xl border transition-all ${
                          isSelected
                            ? "border-[#5B8267] bg-[#5B8267]/10 dark:bg-[#5B8267]/15 ring-2 ring-[#5B8267]/30"
                            : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#18232e]"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setCorrectAnswer(c.id)}
                          className={`w-7 h-7 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 flex items-center justify-center ${
                            isSelected
                              ? "bg-[#5B8267] text-white"
                              : "bg-white dark:bg-[#151f28] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-[#5B8267]"
                          }`}
                          title={`Chọn phương án ${c.id} làm đáp án đúng`}
                        >
                          {c.id}
                        </button>

                        <input
                          type="text"
                          value={c.text}
                          onChange={(e) => handleChoiceTextChange(idx, e.target.value)}
                          placeholder={`Phương án ${c.id}...`}
                          className="flex-1 px-3 py-1.5 text-sm font-japanese bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#5B8267]"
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
                  className="w-full px-4 py-2.5 font-japanese text-sm bg-slate-50 dark:bg-[#18232e] border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
                />
              </div>
            )}

            {/* ── GIẢI THÍCH NGỮ PHÁP ── */}
            <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800/80">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                GIẢI THÍCH NGỮ PHÁP (TÙY CHỌN):
              </label>
              <textarea
                rows={2}
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                placeholder="Giải thích tại sao đáp án này đúng, nghĩa câu thoại tiếng Việt..."
                className="w-full px-4 py-2 text-sm bg-slate-50 dark:bg-[#18232e] border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267] leading-relaxed resize-y"
              />
            </div>

            {/* ── PHƯƠNG TIỆN ĐÍNH KÈM (PREVIEW PLAYER CHO VIDEO / AUDIO) ── */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#18232e] border border-slate-200 dark:border-slate-700/80 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  {mediaType === "VIDEO" ? (
                    <Film className="w-4 h-4 text-[#5B8267]" />
                  ) : mediaType === "AUDIO" ? (
                    <Headphones className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  ) : null}
                  <span>Phương tiện đính kèm</span>
                </span>

                {!isAudioDictation && !isVideoCloze ? (
                  <span className="text-xs text-slate-400 font-normal">
                    Không đính kèm (Chỉ áp dụng cho câu hỏi Video/Audio)
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-[#5B8267]">
                    {isVideoCloze ? "Video bài học" : "Audio bài học (Ẩn hình)"}
                  </span>
                )}
              </div>

              {/* Nếu là dạng Video hoặc Audio */}
              {(isVideoCloze || isAudioDictation) && (
                <>
                  {mediaUrl && mediaMetadata ? (
                    /* Đã chọn đoạn video từ cột phải: Hiện Player Preview */
                    <SelectedMediaPreview
                      mediaType={isVideoCloze ? "VIDEO" : "AUDIO"}
                      mediaUrl={mediaUrl}
                      mediaMetadata={mediaMetadata}
                      onClear={() => {
                        setMediaUrl("");
                        setMediaMetadata(null);
                      }}
                      onUseClozeSentence={handleUseClozeSentence}
                    />
                  ) : (
                    /* Chưa chọn đoạn video: Hiển thị hướng dẫn chọn ở cột phải */
                    <div className="p-4 rounded-2xl border border-dashed border-[#5B8267]/40 bg-white dark:bg-[#151f28] text-center space-y-2">
                      <Film className="w-5 h-5 text-[#5B8267] mx-auto" />
                      <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        Chưa chọn đoạn media bài học nào.
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        👉 Hãy chọn 1 đoạn trích từ danh sách <strong>«Đoạn video ngữ cảnh bài học»</strong> ở <strong>CỘT BÊN PHẢI</strong> để gắn media và xem trước tại đây.
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowManualPicker(true)}
                        className="text-xs text-[#5B8267] hover:underline cursor-pointer"
                      >
                        Hoặc click vào đây để chọn thủ công từ 15 bài học...
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </form>
        </div>

        {/* ══════════════════════════════════════════════════════════════════════
            BÊN PHẢI (lg:col-span-4): KHU VỰC TRA CỨU TỪ VỰNG & CHỌN VIDEO NGỮ CẢNH
            ══════════════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-4 h-full overflow-y-auto pr-1 pb-12 space-y-4">
          {/* 1. Hộp Hành động (Nút Tạo) */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-2.5">
            <span className="text-xs uppercase tracking-wider font-bold text-slate-700 dark:text-slate-300">
              Thao tác tạo
            </span>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleSubmit()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-[#5B8267] hover:bg-[#4a6b54] rounded-xl shadow-xs transition-all hover:shadow-md disabled:opacity-50 cursor-pointer"
              >
                {isPending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang tạo câu hỏi...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>Tạo câu hỏi</span>
                  </>
                )}
              </button>

              <Link
                href="/curator/question-bank"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700/80 rounded-xl transition-colors cursor-pointer"
              >
                <span>Hủy bỏ</span>
              </Link>
            </div>
          </div>

          {/* 2. Khung Tra cứu & Chọn từ vựng mục tiêu */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-3 select-text">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider font-bold text-slate-700 dark:text-slate-300">
                1. Từ vựng mục tiêu (Target Word)
              </span>
            </div>

            {/* Ô tìm kiếm từ vựng */}
            <div className="space-y-1.5">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchUnitTerm}
                    onChange={(e) => setSearchUnitTerm(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleSearchUnits())}
                    placeholder="Tìm chữ Hán, Hiragana..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-[#18232e] border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-[#5B8267]"
                  />
                </div>
                <button
                  type="button"
                  disabled={searchingUnits}
                  onClick={handleSearchUnits}
                  className="px-3 py-2 text-xs font-bold text-white bg-[#5B8267] hover:bg-[#4a6b54] rounded-xl transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
                >
                  {searchingUnits ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Tìm"}
                </button>
              </div>
            </div>

            {/* Kết quả tìm kiếm từ vựng */}
            {unitResults.length > 0 && (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                <div className="text-[10px] font-bold text-slate-400 uppercase">
                  Chọn từ trong danh sách:
                </div>
                {unitResults.map((u) => {
                  const isSelected = selectedUnit?.id === u.id;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => handleSelectUnit(u)}
                      className={`w-full text-left p-2 rounded-xl border text-xs transition-colors flex items-center justify-between cursor-pointer ${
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
            {selectedUnit && (
              <div className="p-3.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/60 space-y-2 select-text">
                <div className="text-[10px] uppercase font-bold text-emerald-800 dark:text-emerald-300">
                  ✓ Đã chọn từ mục tiêu:
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="font-japanese text-base font-bold text-slate-900 dark:text-slate-50 select-text cursor-text">
                    {selectedUnit.expression}{" "}
                    {selectedUnit.reading && (
                      <span className="text-xs font-normal text-slate-500 font-sans">
                        ({selectedUnit.reading})
                      </span>
                    )}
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
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#5B8267]" />
                    <span>Đang tải danh sách nghĩa...</span>
                  </div>
                ) : meanings.length > 0 ? (
                  <div className="space-y-1.5 pt-1 border-t border-emerald-200/60 dark:border-emerald-800/40">
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block">
                      2. Chọn Nghĩa tiếng Việt:
                    </label>
                    <select
                      value={meaningId}
                      onChange={(e) => {
                        setMeaningId(e.target.value);
                        // Reset media khi đổi nghĩa để tránh hiển thị video cũ
                        setMediaUrl("");
                        setMediaMetadata(null);
                      }}
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-[#5B8267] cursor-pointer"
                    >
                      {meanings.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.meaning || m.vietnameseMeaning || m.definition || `Nghĩa #${m.id.slice(0, 6)}`}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="text-xs text-slate-400">Từ này chưa có ngữ nghĩa tiếng Việt.</div>
                )}
              </div>
            )}
          </div>

          {/* 3. Khung Đoạn Video Ngữ cảnh bài học - Hiện khi là Video Cloze hoặc Audio Dictation */}
          {(isVideoCloze || isAudioDictation) && (
            <MeaningMediaContextPanel
              meaningId={meaningId}
              selectedSegmentId={mediaMetadata?.segmentId}
              targetWord={selectedUnit?.expression}
              mediaType={isVideoCloze ? "VIDEO" : "AUDIO"}
              onSelectContext={handleSelectContextFromRight}
              onOpenManualFallback={() => setShowManualPicker(true)}
              onUseClozeSentence={handleUseClozeSentence}
            />
          )}
        </div>
      </div>

      {/* ── MODAL CHỌN THỦ CÔNG TỪ 15 BÀI HỌC (NẾU CẦN DUYỆT THỦ CÔNG) ── */}
      {showManualPicker && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#5B8267]" />
                <span>Bộ chọn thủ công từ 15 bài học hệ thống</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowManualPicker(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            <SystemVideoSegmentPicker
              mediaType={isVideoCloze ? "VIDEO" : "AUDIO"}
              meaningId={meaningId}
              initialMediaUrl={mediaUrl}
              initialMetadata={mediaMetadata}
              targetWord={selectedUnit?.expression}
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
                setShowManualPicker(false);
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
