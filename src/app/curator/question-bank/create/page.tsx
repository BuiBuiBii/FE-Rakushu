"use client";

import React, { useState, useEffect, useTransition, useMemo, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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
  ArrowLeft,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { srsApi } from "@/api/srs.api";
import { knowledgeUnitApi } from "@/api/knowledge-unit.api";
import { knowledgeMeaningApi } from "@/api/knowledge-meaning.api";
import { CreateBankQuestionPayload } from "@/types/srs-api";
import { MeaningMediaContextDto } from "@/types/knowledge-meaning";
import {
  SRS_QUESTION_TYPES,
  SrsQuestionTypeInfo,
  resolveQuestionType,
  isTypingQuestionType,
  extractApiErrorMessage,
} from "@/types/question-bank";
import { QuestionTypeSelect } from "@/components/curator/question-bank/question-type-select";
import { MeaningMediaContextPanel } from "@/components/curator/question-bank/meaning-media-context-panel";
import { QuestionLivePreview } from "@/components/curator/question-bank/question-live-preview";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { formatVideoLessonTitle } from "@/services/video-thumbnail-service";

function CreateQuestionContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramUnitId = searchParams?.get("unitId");
  const paramMeaningId = searchParams?.get("meaningId");
  const [isPending, startTransition] = useTransition();

  // Step 1: Vocabulary & Meaning Selection (Left Column)
  const [searchUnitTerm, setSearchUnitTerm] = useState<string>("");
  const [searchingUnits, setSearchingUnits] = useState<boolean>(false);
  const [unitResults, setUnitResults] = useState<any[]>([]);
  const [selectedUnit, setSelectedUnit] = useState<any | null>(null);
  const [meanings, setMeanings] = useState<any[]>([]);
  const [loadingMeanings, setLoadingMeanings] = useState<boolean>(false);
  const [meaningId, setMeaningId] = useState<string>("");

  // Step 2: Question Type (Left Column)
  const [questionTypeId, setQuestionTypeId] = useState<string>("");
  const [selectedTypeInfo, setSelectedTypeInfo] =
    useState<SrsQuestionTypeInfo | null>(null);

  // Step 3: Question Text & Content
  const [questionText, setQuestionText] = useState<string>("");

  // Step 4: Media Configuration
  const [mediaType, setMediaType] = useState<string>("NONE");
  const [mediaUrl, setMediaUrl] = useState<string>("");
  const [mediaMetadata, setMediaMetadata] = useState<any | null>(null);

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
    selectedTypeInfo ||
    resolveQuestionType(questionTypeId);
  const isAudioDictation = currentTypeInfo.code === "AUDIO_DICTATION";
  const isVideoCloze = currentTypeInfo.code === "VIDEO_CLOZE";
  const isTypingMode = isTypingQuestionType(currentTypeInfo);
  const isTypingQuestion = isTypingMode && !isAudioDictation;
  const isMultipleChoice = !isTypingMode;

  const selectedMeaning = useMemo(() => {
    return meanings.find((m) => m.id === meaningId);
  }, [meanings, meaningId]);

  const meaningText =
    selectedMeaning?.meaning ||
    selectedMeaning?.vietnameseMeaning ||
    selectedMeaning?.definition ||
    "";

  // Tự động tải từ vựng & tầng ý nghĩa nếu có trên URL searchParams (?unitId=...&meaningId=...)
  useEffect(() => {
    if (!paramUnitId) return;

    let isMounted = true;
    const loadPrefilledUnit = async () => {
      setLoadingMeanings(true);
      try {
        const unit = await knowledgeUnitApi.getKnowledgeUnitById(paramUnitId);
        if (!isMounted || !unit) return;
        setSelectedUnit(unit);

        const ms = await knowledgeMeaningApi.getKnowledgeMeanings({
          knowledgeUnitId: unit.id,
        });
        if (!isMounted) return;
        const list = Array.isArray(ms) ? ms : [];
        setMeanings(list);
        if (paramMeaningId && list.some((m) => m.id === paramMeaningId)) {
          setMeaningId(paramMeaningId);
        } else if (list.length > 0) {
          setMeaningId(list[0].id);
        }
      } catch (err) {
        console.error("Lỗi khi tải từ vựng mục tiêu theo tham số URL:", err);
      } finally {
        if (isMounted) setLoadingMeanings(false);
      }
    };

    loadPrefilledUnit();
    return () => {
      isMounted = false;
    };
  }, [paramUnitId, paramMeaningId]);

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

  // Handler: Đổi dạng câu hỏi -> Tự động nhận diện media context & AnswerMode
  const handleTypeChange = (typeId: string, info?: SrsQuestionTypeInfo) => {
    setQuestionTypeId(typeId);
    if (!typeId) {
      setSelectedTypeInfo(null);
      return;
    }
    const selectedType = info || resolveQuestionType(typeId);
    setSelectedTypeInfo(selectedType);
    if (!selectedType) return;

    const nextIsTyping = isTypingQuestionType(selectedType);
    if (nextIsTyping && ["A", "B", "C", "D"].includes(correctAnswer.trim().toUpperCase())) {
      setCorrectAnswer("");
    } else if (!nextIsTyping && !["A", "B", "C", "D"].includes(correctAnswer.trim().toUpperCase())) {
      setCorrectAnswer("A");
    }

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

  // Handler: Click chọn đoạn video ngữ cảnh từ CỘT BÊN TRÁI -> GẮN MEDIA VÀO POST BODY VÀ XEM TRƯỚC Ở CỘT PHẢI
  const handleSelectContext = (ctx: MeaningMediaContextDto) => {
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

    // Tự động điền câu đục lỗ mẫu vào đề bài (hoặc prompt audio)
    if (
      !questionText.trim() ||
      questionText.startsWith("Xem đoạn video và chọn từ") ||
      questionText.startsWith("Lắng nghe đoạn âm thanh")
    ) {
      if (isVideoCloze && ctx.clozeSentence) {
        setQuestionText(ctx.clozeSentence);
      } else if (isAudioDictation) {
        setQuestionText(
          "Lắng nghe đoạn âm thanh thoại và gõ lại chính xác từ vựng hoặc câu thoại:"
        );
      }
    }

    // Tự động điền dịch nghĩa tiếng Việt vào ô giải thích nếu chưa có
    if (!explanation.trim() && ctx.translatedSentence) {
      setExplanation(`Dịch nghĩa câu thoại: ${ctx.translatedSentence}`);
    }

    // Tự động gán từ vựng mục tiêu vào đáp án đúng A (nếu chưa điền)
    if (selectedUnit?.expression) {
      if (isVideoCloze) {
        setChoices((prev) => {
          const updated = [...prev];
          if (!updated[0]?.text.trim()) {
            updated[0] = { ...updated[0], text: selectedUnit.expression };
          }
          return updated;
        });
      } else if (isAudioDictation && !correctAnswer.trim()) {
        setCorrectAnswer(selectedUnit.expression);
      }
    }

    toast.success("✓ Đã gắn video và mở xem trước ở cột phải!");
  };

  const handleUseClozeSentence = (cloze: string) => {
    if (cloze) {
      setQuestionText(cloze);
      toast.success("✓ Đã điền câu đục lỗ vào nội dung câu hỏi!");
    }
  };

  // Handler: Sửa text phương án
  const handleChoiceTextChange = (idx: number, text: string) => {
    const updated = [...choices];
    updated[idx].text = text;
    setChoices(updated);
  };

  // Handler: Submit Tạo câu hỏi mới
  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!questionTypeId) {
      toast.error("Hiện chưa có dạng câu hỏi nào đang hoạt động. Hãy kích hoạt ít nhất 1 dạng trước khi tạo!");
      return;
    }

    if (!meaningId) {
      toast.error("Vui lòng tra cứu và chọn 1 nghĩa từ vựng tiếng Việt (Bước 1)!");
      return;
    }

    if (!questionText.trim()) {
      toast.error("Vui lòng nhập nội dung đề bài câu hỏi!");
      return;
    }

    if (isMultipleChoice) {
      const validChoices = choices.filter((c) => c.text.trim() !== "");
      if (validChoices.length < 2) {
        toast.error("Câu hỏi trắc nghiệm cần tối thiểu 2 phương án lựa chọn có nội dung!");
        return;
      }

      // Kiểm tra trùng lặp nội dung
      const normalizedTexts = validChoices.map((c) => c.text.trim().toLowerCase());
      const uniqueTexts = new Set(normalizedTexts);
      if (uniqueTexts.size !== normalizedTexts.length) {
        toast.error("Nội dung các phương án lựa chọn không được trùng lặp với nhau!");
        return;
      }

      if (!correctAnswer.trim()) {
        toast.error("Vui lòng chọn đáp án đúng (A, B, C hoặc D)!");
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

    // Nếu là Video hoặc Audio nhưng chưa chọn media
    if ((isVideoCloze || isAudioDictation) && !mediaUrl) {
      toast.error("Dạng câu hỏi này yêu cầu đính kèm đoạn video/audio bài học. Vui lòng chọn 1 đoạn trích!");
      return;
    }

    startTransition(async () => {
      try {
        const payload: CreateBankQuestionPayload = {
          knowledgeMeaningId: meaningId,
          questionTypeId: questionTypeId,
          question: questionText.trim(),
          answers: isMultipleChoice
            ? choices
                .filter((c) => c.text.trim() !== "")
                .map((c) => ({ id: c.id, text: c.text.trim() }))
            : [],
          correctAnswer: correctAnswer.trim(),
          explanation: explanation.trim() || undefined,
          difficulty: difficulty,
          isActive: true,
          mediaType: mediaType as any,
          mediaUrl: mediaUrl.trim() || undefined,
          mediaMetadata: mediaMetadata || undefined,
        };

        const res = await srsApi.createQuestion(payload);
        toast.success("✓ Đã tạo câu hỏi thành công vào Ngân hàng SRS!");
        router.push(`/curator/question-bank/${res}`);
      } catch (err: any) {
        console.error("Lỗi khi tạo câu hỏi:", err);
        const msg = extractApiErrorMessage(err, "Không thể tạo câu hỏi. Vui lòng kiểm tra lại thông tin.");
        toast.error(msg, { duration: 6000 });
      }
    });
  };

  return (
    <div className="w-full h-[calc(100vh-56px)] flex flex-col overflow-hidden">
      <Toaster position="top-right" />

      {/* ── 1. Top Breadcrumbs & Header Actions ───────────────────────────── */}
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
          <span className="text-[#5B8267] dark:text-[#b5dec0] font-medium">
            Tạo câu hỏi mới
          </span>
        </nav>

        {/* Nút Tạo và Hủy trên thanh Header (Không chiếm thẻ ở cột phải) */}
        <div className="flex items-center gap-2.5">
          <Link
            href="/curator/question-bank"
            className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            Hủy bỏ
          </Link>

          <button
            type="submit"
            form="create-question-form"
            disabled={isPending || !questionTypeId}
            className="inline-flex items-center justify-center gap-2 px-5 py-2 text-xs font-bold text-white bg-[#5B8267] hover:bg-[#486751] rounded-xl shadow-xs transition-all hover:shadow-md disabled:opacity-50 cursor-pointer"
          >
            {isPending ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Đang tạo...</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>Tạo câu hỏi này</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── 2. Bố cục 2 Cột: Bên trái Điền thông tin, Bên phải Show kết quả & Nút tạo ── */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 pt-4 overflow-hidden">
        {/* ══════════════════════════════════════════════════════════════════════
            BÊN TRÁI (lg:col-span-7 xl:col-span-7): CÁC PHẦN ĐIỀN THÔNG TIN (INPUTS)
            ══════════════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-7 xl:col-span-7 h-full overflow-y-auto pr-2 pb-16 space-y-6">
          <form id="create-question-form" onSubmit={handleSubmit} className="space-y-6">
            {/* ── Khối 1: Từ vựng & Ngữ nghĩa mục tiêu ───────────────────────── */}
            <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="border-b border-slate-100 dark:border-slate-800/80 pb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center text-xs font-bold">
                      1
                    </span>
                    <span>Từ vựng &amp; Ngữ nghĩa mục tiêu</span>
                    <span className="text-rose-500">*</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Tra cứu và liên kết câu hỏi này với một nghĩa từ vựng tiếng Nhật.
                  </p>
                </div>
              </div>

              {/* Ô tìm kiếm từ vựng */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchUnitTerm}
                      onChange={(e) => setSearchUnitTerm(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleSearchUnits())}
                      placeholder="Tìm chữ Hán, Hiragana, Katakana, Romaji..."
                      className="w-full pl-9 pr-3.5 py-2.5 text-xs sm:text-sm font-japanese bg-slate-50 dark:bg-[#18232e] border border-slate-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={searchingUnits}
                    onClick={handleSearchUnits}
                    className="px-4 py-2.5 text-xs font-bold text-white bg-[#5B8267] hover:bg-[#486751] rounded-2xl transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                  >
                    {searchingUnits ? <Loader2 className="w-4 h-4 animate-spin" /> : "Tìm"}
                  </button>
                </div>

                {/* Danh sách kết quả tìm kiếm */}
                {unitResults.length > 0 && (
                  <div className="space-y-1 pt-1">
                    <span className="text-[11px] font-bold uppercase text-slate-400">
                      Chọn từ trong danh sách kết quả:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                      {unitResults.map((u) => {
                        const isSelected = selectedUnit?.id === u.id;
                        return (
                          <div
                            key={u.id}
                            onClick={() => handleSelectUnit(u)}
                            className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all flex items-center justify-between gap-2 ${
                              isSelected
                                ? "bg-[#5B8267]/15 border-[#5B8267] text-slate-900 dark:text-slate-100 font-bold"
                                : "bg-slate-50 dark:bg-[#18232e] border-slate-200 dark:border-slate-800 hover:border-[#5B8267]/60"
                            }`}
                          >
                            <div className="truncate">
                              <span className="text-xs font-japanese font-bold">{u.expression}</span>
                              {u.reading && u.reading !== u.expression && (
                                <span className="text-[11px] text-slate-500 dark:text-slate-400 ml-1.5 font-japanese">
                                  ({u.reading})
                                </span>
                              )}
                            </div>
                            {isSelected && <Check className="w-3.5 h-3.5 text-[#5B8267] shrink-0" />}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Thẻ từ vựng đã chọn & Dropdown chọn nghĩa */}
                {selectedUnit && (
                  <div className="p-3.5 rounded-2xl bg-[#5B8267]/10 dark:bg-[#5B8267]/20 border border-[#5B8267]/25 dark:border-[#7da78c]/45 space-y-2 mt-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[#3d654a] dark:text-[#b5dec0] uppercase">
                        ✓ Từ mục tiêu đã chọn:
                      </span>
                      <span className="text-xs font-japanese font-bold text-slate-900 dark:text-slate-100">
                        {selectedUnit.expression} {selectedUnit.reading && `(${selectedUnit.reading})`}
                      </span>
                    </div>

                    {loadingMeanings ? (
                      <div className="text-xs text-slate-400 flex items-center gap-1.5 py-1">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#5B8267]" />
                        <span>Đang tải danh sách nghĩa tiếng Việt...</span>
                      </div>
                    ) : meanings.length > 0 ? (
                      <div className="space-y-1 pt-1 border-t border-[#5B8267]/20 dark:border-[#7da78c]/35">
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                          Chọn Nghĩa tiếng Việt <span className="text-rose-500">*</span>:
                        </label>
                        <select
                          value={meaningId}
                          onChange={(e) => {
                            setMeaningId(e.target.value);
                            setMediaUrl("");
                            setMediaMetadata(null);
                          }}
                          className="w-full px-3 py-2 text-xs sm:text-sm bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-[#5B8267] cursor-pointer"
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
            </div>

            {/* ── Khối 2: Dạng câu hỏi kiểm tra ────────────────────────────── */}
            <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="border-b border-slate-100 dark:border-slate-800/80 pb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center text-xs font-bold">
                      2
                    </span>
                    <span>Dạng câu hỏi kiểm tra</span>
                    <span className="text-rose-500">*</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Chọn loại bài thi: Trắc nghiệm, Gõ phím, Điền qua Video hoặc Nghe audio.
                  </p>
                </div>
              </div>

              <QuestionTypeSelect value={questionTypeId} onChange={handleTypeChange} />
            </div>

            {/* ── Khối 3: Ngữ cảnh Video bài học (Hiện khi dạng là Video hoặc Audio) ── */}
            {(isVideoCloze || isAudioDictation) && (
              <div className="space-y-4">
                <MeaningMediaContextPanel
                  meaningId={meaningId}
                  selectedSegmentId={mediaMetadata?.segmentId}
                  targetWord={selectedUnit?.expression}
                  mediaType={isVideoCloze ? "VIDEO" : "AUDIO"}
                  onSelectContext={handleSelectContext}
                  onUseClozeSentence={handleUseClozeSentence}
                />
              </div>
            )}

            {/* ── Khối 4: Nội dung câu hỏi (Question Prompt) ────────────────── */}
            <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="border-b border-slate-100 dark:border-slate-800/80 pb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center text-xs font-bold">
                      3
                    </span>
                    <span>Nội dung đề bài (Question Prompt)</span>
                    <span className="text-rose-500">*</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Nhập câu hỏi hoặc câu có chỗ trống đục lỗ ( ? ) cho người học.
                  </p>
                </div>

                {mediaMetadata?.clozeSentence && (
                  <button
                    type="button"
                    onClick={() => handleUseClozeSentence(mediaMetadata.clozeSentence)}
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
                className="w-full px-4 py-3 font-japanese text-sm bg-slate-50 dark:bg-[#18232e] border border-slate-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267] leading-relaxed resize-y"
              />
            </div>

            {/* ── Khối 5: Thiết lập phương án trả lời ───────────────────────── */}
            <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="border-b border-slate-100 dark:border-slate-800/80 pb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#5B8267]/15 text-[#5B8267] flex items-center justify-center text-xs font-bold">
                      4
                    </span>
                    <span>Phương án trả lời</span>
                    <span className="text-rose-500">*</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {isMultipleChoice
                      ? "Soạn 4 phương án và click nút chữ cái để chọn đáp án đúng."
                      : "Nhập đáp án chính xác mà người học phải gõ lại."}
                  </p>
                </div>
              </div>

              {isMultipleChoice ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {choices.map((c, idx) => {
                    const isSelectedCorrect = correctAnswer === c.id;
                    return (
                      <div
                        key={c.id}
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
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    {isAudioDictation ? (
                      <Headphones className="w-4 h-4 text-[#5B8267]" />
                    ) : (
                      <Keyboard className="w-4 h-4 text-[#5B8267]" />
                    )}
                    <span>Đáp án đúng cần người học gõ chính xác:</span>
                  </label>
                  <input
                    type="text"
                    value={correctAnswer}
                    onChange={(e) => setCorrectAnswer(e.target.value)}
                    placeholder={
                      currentTypeInfo.code === "TYPE_READING"
                        ? "Nhập cách đọc Hiragana đúng..."
                        : isAudioDictation
                        ? "Nhập câu/từ vựng đúng nghe được trong đoạn hội thoại..."
                        : "Nhập đáp án chính xác cần người học gõ lại..."
                    }
                    className="w-full px-4 py-2.5 font-japanese text-sm bg-slate-50 dark:bg-[#18232e] border border-slate-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#5B8267]/30 focus:border-[#5B8267]"
                  />
                </div>
              )}
            </div>

            {/* ── Khối 6: Giải thích ngữ pháp (Tùy chọn) ───────────────────── */}
            <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-[#151f28] border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="border-b border-slate-100 dark:border-slate-800/80 pb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center text-xs font-bold">
                      5
                    </span>
                    <span>Giải thích ngữ pháp (Tùy chọn)</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Cung cấp lý do chọn đáp án đúng hoặc dịch nghĩa để hỗ trợ người học.
                  </p>
                </div>
              </div>

              <RichTextEditor
                value={explanation}
                onChange={setExplanation}
                placeholder="Giải thích tại sao đáp án này đúng, lưu ý cách dùng từ..."
                minHeight="120px"
                maxHeight="320px"
                disableLinks
              />
            </div>
          </form>
        </div>

        {/* ══════════════════════════════════════════════════════════════════════
            BÊN PHẢI (lg:col-span-5 xl:col-span-5): SHOW KẾT QUẢ XEM TRƯỚC
            ══════════════════════════════════════════════════════════════════════ */}
        <div className="lg:col-span-5 xl:col-span-5 h-full overflow-y-auto pr-1 pb-16 space-y-5 shrink-0">
          {/* SHOW KẾT QUẢ: Thẻ Xem trước Thực tế (Live Preview & Media Player) */}
          <QuestionLivePreview
            questionTypeId={questionTypeId}
            typeInfoOverride={currentTypeInfo}
            questionText={questionText}
            choices={choices}
            correctAnswer={correctAnswer}
            explanation={explanation}
            selectedUnit={selectedUnit}
            meaningText={meaningText}
            mediaType={mediaType}
            mediaUrl={mediaUrl}
            mediaMetadata={mediaMetadata}
            onClearMedia={() => {
              setMediaUrl("");
              setMediaMetadata(null);
            }}
            onUseClozeSentence={handleUseClozeSentence}
          />
        </div>
      </div>
    </div>
  );
}

export default function CuratorCreateQuestionPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-[#5B8267]" />
        </div>
      }
    >
      <CreateQuestionContent />
    </Suspense>
  );
}
