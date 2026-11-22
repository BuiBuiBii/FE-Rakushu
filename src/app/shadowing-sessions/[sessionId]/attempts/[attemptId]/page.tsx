"use client";

import React, { useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Volume2,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  Award,
  Headphones,
  Activity,
} from "lucide-react";
import { MOCK_SHADOWING_HISTORY_ALL } from "@/mocks/shadowing-analytics.mock";
import { cn } from "@/lib/utils";

interface SentenceDialogueDetail {
  id: string;
  order: number;
  timeRange: string;
  japaneseText: string;
  romaji: string;
  vietnameseMeaning: string;
  accuracyScore: number;
  pitchScore: number;
  overallScore: number;
  feedback: string;
  words: {
    text: string;
    reading?: string;
    score: number;
    status: "good" | "warning" | "error";
    tag?: string;
  }[];
}

export default function ShadowingAttemptResultPage() {
  const params = useParams();
  const sessionId = (params?.sessionId as string) || "ses-sh-07";
  const attemptId = (params?.attemptId as string) || "att-sh-07";

  const [activeSentenceId, setActiveSentenceId] = useState<string>("line-1");
  const [playingAudio, setPlayingAudio] = useState<{
    lineId: string;
    type: "native" | "user";
  } | null>(null);

  // Fallback / Grounded attempt info
  const matchedAttempt = useMemo(() => {
    return (
      MOCK_SHADOWING_HISTORY_ALL.find(
        (h) => h.attemptId === attemptId || h.sessionId === sessionId
      ) || MOCK_SHADOWING_HISTORY_ALL[0]
    );
  }, [attemptId, sessionId]);

  // Demo sentence breakdown grounded on the lesson
  const sampleSentences: SentenceDialogueDetail[] = useMemo(() => {
    if (matchedAttempt.materialJapaneseName?.includes("週末") || matchedAttempt.materialName.includes("cuối tuần")) {
      return [
        {
          id: "line-1",
          order: 1,
          timeRange: "00:04 - 00:09",
          japaneseText: "今週末は何か予定がありますか。",
          romaji: "Konshuumatsu wa nanika yotei ga arimasu ka.",
          vietnameseMeaning: "Cuối tuần này bạn có kế hoạch gì không?",
          accuracyScore: 92.0,
          pitchScore: 88.5,
          overallScore: 90.3,
          feedback: "Phát âm rất lưu loát, trường âm 'shuumatsu' kéo dài vừa chuẩn, ngữ điệu nghi vấn cuối câu tự nhiên.",
          words: [
            { text: "今週末", reading: "こんしゅうまつ", score: 94, status: "good" },
            { text: "は", reading: "わ", score: 96, status: "good" },
            { text: "何か", reading: "なにか", score: 89, status: "good" },
            { text: "予定", reading: "よてい", score: 91, status: "good" },
            { text: "が", reading: "が", score: 95, status: "good" },
            { text: "ありますか", reading: "ありますか", score: 88, status: "good" },
          ],
        },
        {
          id: "line-2",
          order: 2,
          timeRange: "00:15 - 00:22",
          japaneseText: "友達と上野の美術館へ行くつもりです。",
          romaji: "Tomodachi to Ueno no bijutsukan e iku tsumori desu.",
          vietnameseMeaning: "Tôi dự định đi bảo tàng mỹ thuật ở Ueno với bạn bè.",
          accuracyScore: 89.5,
          pitchScore: 84.0,
          overallScore: 86.8,
          feedback: "Từ '美術館' (bijutsukan) cao độ âm 'tsu' còn hơi cao so với giọng bản xứ, các từ còn lại rất chuẩn.",
          words: [
            { text: "友達", reading: "ともだち", score: 92, status: "good" },
            { text: "と", reading: "と", score: 94, status: "good" },
            { text: "上野", reading: "うえの", score: 90, status: "good" },
            { text: "の", reading: "の", score: 95, status: "good" },
            { text: "美術館", reading: "びじゅつかん", score: 79, status: "warning", tag: "Lệch pitch 79đ" },
            { text: "へ", reading: "え", score: 93, status: "good" },
            { text: "行く", reading: "いく", score: 88, status: "good" },
            { text: "つもりです", reading: "つもりです", score: 87, status: "good" },
          ],
        },
        {
          id: "line-3",
          order: 3,
          timeRange: "00:28 - 00:35",
          japaneseText: "天気がよければ、公園も散歩しようと思っています。",
          romaji: "Tenki ga yokereba, kouen mo sanpo shiyou to omotte imasu.",
          vietnameseMeaning: "Nếu thời tiết đẹp, tôi cũng tính đi dạo công viên nữa.",
          accuracyScore: 89.8,
          pitchScore: 85.2,
          overallScore: 87.5,
          feedback: "Âm ngắt trong '思っています' (omotte) chuẩn xác, nhịp điệu ngắt sau dấu phẩy rất tự nhiên.",
          words: [
            { text: "天気", reading: "てんき", score: 93, status: "good" },
            { text: "が", reading: "が", score: 95, status: "good" },
            { text: "よければ", reading: "よければ", score: 88, status: "good" },
            { text: "公園", reading: "こうえん", score: 86, status: "good" },
            { text: "も", reading: "も", score: 94, status: "good" },
            { text: "散歩しよう", reading: "さんぽしよう", score: 84, status: "good" },
            { text: "と", reading: "と", score: 95, status: "good" },
            { text: "思っています", reading: "おもっています", score: 91, status: "good" },
          ],
        },
      ];
    }

    return [
      {
        id: "line-1",
        order: 1,
        timeRange: "00:03 - 00:08",
        japaneseText: "いつも大変お世話になっております。",
        romaji: "Itsumo taihen osewa ni natte orimasu.",
        vietnameseMeaning: "Cảm ơn vì đã luôn giúp đỡ chúng tôi.",
        accuracyScore: 91.0,
        pitchScore: 86.0,
        overallScore: 88.5,
        feedback: "Kính ngữ trang trọng, trường âm 'taihen' và ngữ điệu chào hỏi đạt chuẩn công sở Nhật.",
        words: [
          { text: "いつも", reading: "いつも", score: 94, status: "good" },
          { text: "大変", reading: "たいへん", score: 90, status: "good" },
          { text: "お世話", reading: "おせわ", score: 88, status: "good" },
          { text: "になっております", reading: "になっております", score: 87, status: "good" },
        ],
      },
      {
        id: "line-2",
        order: 2,
        timeRange: "00:12 - 00:18",
        japaneseText: "本日の打ち合わせの件ですが、資料をご確認いただけましたでしょうか。",
        romaji: "Honjitsu no uchiawase no ken desu ga, shiryou o gokakunin itadakemashita deshou ka.",
        vietnameseMeaning: "Về cuộc họp hôm nay, anh/chị đã xem qua tài liệu chưa ạ?",
        accuracyScore: 86.5,
        pitchScore: 82.0,
        overallScore: 84.3,
        feedback: "Từ '打ち合わせ' hơi nuốt âm 'chi', chú ý ngắt nghỉ sau '件ですが'.",
        words: [
          { text: "本日", reading: "ほんじつ", score: 92, status: "good" },
          { text: "の", reading: "の", score: 95, status: "good" },
          { text: "打ち合わせ", reading: "うちあわせ", score: 76, status: "warning", tag: "Nuốt âm 76đ" },
          { text: "の件ですが", reading: "のけんですが", score: 85, status: "good" },
          { text: "資料を", reading: "しりょうを", score: 89, status: "good" },
          { text: "ご確認", reading: "ごかくにん", score: 88, status: "good" },
          { text: "いただけましたでしょうか", reading: "いただけましたでしょうか", score: 84, status: "good" },
        ],
      },
    ];
  }, [matchedAttempt]);

  const activeSentence = useMemo(() => {
    return sampleSentences.find((s) => s.id === activeSentenceId) || sampleSentences[0];
  }, [sampleSentences, activeSentenceId]);

  // Audio simulation playback
  const handleTogglePlay = (lineId: string, type: "native" | "user") => {
    if (playingAudio?.lineId === lineId && playingAudio.type === type) {
      setPlayingAudio(null);
    } else {
      setPlayingAudio({ lineId, type });
      setTimeout(() => {
        setPlayingAudio(null);
      }, 3500);
    }
  };

  const isCurator = matchedAttempt.assessmentType === "CuratorReevaluation";

  return (
    <div className="w-full space-y-5 pb-12 pt-1 text-slate-900 dark:text-slate-100">
      {/* TOP BREADCRUMB */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        <Link
          href="/analytics/shadowing"
          className="inline-flex items-center gap-1.5 font-medium hover:text-slate-900 dark:hover:text-slate-100 transition-colors py-1 group cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform text-[#5B8267]" />
          <span>Quay lại Thống kê Chi tiết Shadowing</span>
        </Link>
      </nav>

      {/* HERO CARD: THÔNG TIN BÀI LUYỆN & 3 ĐIỂM SỐ CHÍNH */}
        <div className="rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
            {/* Title & Metadata */}
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ca889] border border-[#5B8267]/30">
                  Vai đóng: {matchedAttempt.roleName}
                </span>

                <span
                  className={cn(
                    "px-2 py-0.5 rounded-md text-xs font-bold border",
                    isCurator
                      ? "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30"
                      : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                  )}
                >
                  {isCurator ? "Curator đã thẩm định" : "AI Automated"}
                </span>

                <span className="text-xs text-slate-400">
                  Mã bài: <code className="font-mono text-slate-500 dark:text-slate-300">{attemptId}</code>
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-japanese tracking-tight mt-1">
                {matchedAttempt.materialJapaneseName ? (
                  <>
                    <span>{matchedAttempt.materialJapaneseName}</span>{" "}
                    <span className="text-slate-500 dark:text-slate-400 text-base font-normal">
                      ({matchedAttempt.materialName})
                    </span>
                  </>
                ) : (
                  matchedAttempt.materialName
                )}
              </h1>

              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <span>Thời gian nộp: 18:50 · 20/11/2026</span>
                <span>·</span>
                <span>Thời lượng nói thực tế: {Math.floor(matchedAttempt.durationSeconds / 60)}m {matchedAttempt.durationSeconds % 60}s</span>
              </p>
            </div>

            {/* Quick Action: Luyện tập lại */}
            <Link
              href="/shadowing"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#5B8267] hover:bg-[#4d6f57] text-white shadow-xs transition-all hover:scale-[1.02] cursor-pointer min-h-[38px] shrink-0 self-start md:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Vào phòng luyện lại</span>
            </Link>
          </div>

          {/* 3 HERO SCORE CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Card 1: Tổng điểm */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0b1017] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Tổng điểm phát âm</span>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-2xl font-extrabold text-[#5B8267] dark:text-[#7ca889] tabular-nums">
                    {matchedAttempt.overallScore.toFixed(1)}
                  </span>
                  <span className="text-xs text-slate-400">/ 100đ</span>
                </div>
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                  Xuất sắc (Tự nhiên &amp; mượt mà)
                </p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-[#5B8267]/15 border border-[#5B8267]/30 text-[#5B8267] dark:text-[#7ca889] flex items-center justify-center shrink-0">
                <Award className="w-4 h-4" />
              </div>
            </div>

            {/* Card 2: Độ chính xác âm vị */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0b1017] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Độ chính xác</span>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-2xl font-extrabold text-sky-600 dark:text-sky-400 tabular-nums">
                    {matchedAttempt.accuracyScore.toFixed(1)}
                  </span>
                  <span className="text-xs text-slate-400">/ 100đ</span>
                </div>
                <p className="text-[11px] text-sky-600 dark:text-sky-300 font-medium mt-0.5">
                  Mora &amp; Âm vị rõ nét
                </p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-500 dark:text-sky-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>

            {/* Card 3: Cao độ Pitch Accent */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0b1017] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Ngữ điệu cao độ</span>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
                    {matchedAttempt.pitchScore.toFixed(1)}
                  </span>
                  <span className="text-xs text-slate-400">/ 100đ</span>
                </div>
                <p className="text-[11px] text-amber-600 dark:text-amber-300 font-medium mt-0.5">
                  Đường lượn chuẩn 85.9%
                </p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-500 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Activity className="w-4 h-4" />
              </div>
            </div>
          </div>
        </div>

        {/* PHÂN TÍCH TỪNG CÂU THOẠI & ĐỐI CHIẾU AUDIO (F3 CORE FEATURE) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* CỘT TRÁI: DANH SÁCH CÂU THOẠI (4 CỘT) */}
          <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Headphones className="w-4 h-4 text-[#5B8267]" />
                <span>Các câu trong bài ({sampleSentences.length})</span>
              </h3>
              <span className="text-[11px] text-slate-400">Chọn câu để soi chi tiết</span>
            </div>

            <div className="space-y-2">
              {sampleSentences.map((sentence) => {
                const isSelected = sentence.id === activeSentenceId;
                return (
                  <button
                    key={sentence.id}
                    type="button"
                    onClick={() => setActiveSentenceId(sentence.id)}
                    className={cn(
                      "w-full p-2.5 rounded-xl text-left border transition-all cursor-pointer flex flex-col gap-1",
                      isSelected
                        ? "bg-slate-50 dark:bg-[#0b1017] border-[#5B8267] ring-1 ring-[#5B8267]/50 shadow-xs"
                        : "bg-white dark:bg-[#0b1017]/50 border-slate-200/80 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-[#0b1017]"
                    )}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-700 dark:text-slate-300">
                        Câu #{sentence.order}{" "}
                        <span className="font-normal text-slate-400">({sentence.timeRange})</span>
                      </span>
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-full text-[10.5px] font-bold tabular-nums",
                          sentence.overallScore >= 85
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                        )}
                      >
                        {sentence.overallScore.toFixed(0)}đ
                      </span>
                    </div>

                    <p className="font-japanese font-bold text-sm text-slate-900 dark:text-slate-100 truncate leading-relaxed">
                      {sentence.japaneseText}
                    </p>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {sentence.vietnameseMeaning}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* CỘT PHẢI: CHI TIẾT CÂU ĐANG CHỌN (8 CỘT) */}
          <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-5">
            {/* Header câu thoại */}
            <div className="space-y-2 pb-3.5 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center justify-between gap-3">
                <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  Câu #{activeSentence.order} · Đoạn: {activeSentence.timeRange}
                </span>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-sky-600 dark:text-sky-400 font-semibold">
                    Độ chính xác: <strong>{activeSentence.accuracyScore.toFixed(0)}đ</strong>
                  </span>
                  <span className="text-slate-300 dark:text-slate-700">|</span>
                  <span className="text-xs text-amber-600 dark:text-amber-400 font-semibold">
                    Cao độ: <strong>{activeSentence.pitchScore.toFixed(0)}đ</strong>
                  </span>
                </div>
              </div>

              {/* Japanese Sentence Text */}
              <div className="pt-1">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-japanese leading-loose">
                  {activeSentence.japaneseText}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-japanese mt-0.5">
                  {activeSentence.romaji}
                </p>
                <p className="text-xs text-[#5B8267] dark:text-[#7ca889] font-medium mt-1">
                  Dịch nghĩa: {activeSentence.vietnameseMeaning}
                </p>
              </div>
            </div>

            {/* TRÌNH PHÁT AUDIO ĐỐI CHIẾU (NGHE LẠI BẢN XỨ VS HỌC VIÊN) */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0b1017] border border-slate-200/80 dark:border-slate-800 space-y-2.5">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Volume2 className="w-4 h-4 text-[#5B8267]" />
                <span>Đối chiếu phát âm trực tiếp</span>
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Audio 1: Người bản xứ */}
                <div className="p-2.5 rounded-xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Giọng bản xứ (Mẫu chuẩn)</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Audio video gốc</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleTogglePlay(activeSentence.id, "native")}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer min-h-[36px]",
                      playingAudio?.lineId === activeSentence.id && playingAudio.type === "native"
                        ? "bg-[#5B8267] text-white shadow-xs"
                        : "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                    )}
                  >
                    {playingAudio?.lineId === activeSentence.id && playingAudio.type === "native" ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>Đang phát</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Nghe mẫu</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Audio 2: Giọng học viên */}
                <div className="p-2.5 rounded-xl bg-white dark:bg-[#111923] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Giọng của bạn (Thu âm)</p>
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                      Đạt {activeSentence.overallScore.toFixed(1)}đ
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleTogglePlay(activeSentence.id, "user")}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer min-h-[36px]",
                      playingAudio?.lineId === activeSentence.id && playingAudio.type === "user"
                        ? "bg-[#2E90D9] text-white shadow-xs"
                        : "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                    )}
                  >
                    {playingAudio?.lineId === activeSentence.id && playingAudio.type === "user" ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>Đang phát</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Nghe giọng bạn</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* MỔ XẺ TỪNG TỪ (WORD-LEVEL ACCURACY) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                <span>Soi độ chuẩn xác từng từ vựng trong câu:</span>
                <span className="text-[11px] text-slate-400 font-normal">
                  🟢 Chuẩn | 🟡 Lệch Pitch nhẹ | 🔴 Nuốt âm
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {activeSentence.words.map((w, idx) => (
                  <div
                    key={idx}
                    className={cn(
                      "px-2.5 py-1.5 rounded-xl border flex flex-col items-center gap-0.5",
                      w.status === "good"
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                        : w.status === "warning"
                        ? "bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300"
                        : "bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-300"
                    )}
                  >
                    <span className="font-japanese font-bold text-sm text-slate-900 dark:text-slate-100">
                      {w.text}
                    </span>
                    {w.reading && (
                      <span className="text-[10px] text-slate-400 font-japanese">
                        ({w.reading})
                      </span>
                    )}
                    <span className="text-[10.5px] font-extrabold tabular-nums">
                      {w.score}đ
                    </span>
                    {w.tag && (
                      <span className="text-[9.5px] font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                        {w.tag}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* NHẬN XÉT SƯ PHẠM / CURATOR FEEDBACK */}
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
              <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200">
                <Sparkles className="w-3.5 h-3.5 text-[#5B8267]" />
                <span>Nhận xét sư phạm từ hệ thống:</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed pl-5">
                {activeSentence.feedback}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }
