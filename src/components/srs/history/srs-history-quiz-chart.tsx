"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { ChartConfig } from "@/components/ui/chart";
import { srsApi } from "@/api/srs.api";
import type { QuizHistorySummaryDto } from "@/types/srs-api";
import {
  SrsHistoryDistributionCard,
  SrsHistoryDistributionSlice,
} from "./srs-history-distribution-card";

const quizChartConfig: ChartConfig = {
  Correct: { label: "Đúng (Correct)", color: "#5B8267" },
  Incorrect: { label: "Sai (Incorrect)", color: "#E11D48" },
  Unanswered: { label: "Chưa làm", color: "#94A3B8" },
};

const EMPTY_QUIZ_SUMMARY: QuizHistorySummaryDto = {
  correct: 0,
  incorrect: 0,
  unanswered: 0,
};

interface SrsHistoryQuizChartProps {
  /** Dữ liệu tổng hợp Quiz truyền từ trang cha để tránh gọi trùng API */
  summary?: QuizHistorySummaryDto | null;
  isLoading?: boolean;
}

export function SrsHistoryQuizChart({
  summary: propSummary,
  isLoading: propLoading,
}: SrsHistoryQuizChartProps = {}) {
  const isControlled = propSummary !== undefined || propLoading !== undefined;
  const [localSummary, setLocalSummary] = useState<QuizHistorySummaryDto | null>(
    null
  );
  const [localLoading, setLocalLoading] = useState<boolean>(!isControlled);

  useEffect(() => {
    if (isControlled) return;

    let isCancelled = false;
    async function loadData() {
      try {
        const res = await srsApi.getHistorySummary();
        if (!isCancelled) {
          setLocalSummary(res.quiz);
        }
      } catch (err) {
        console.warn("Không thể tải thống kê phân bổ kết quả Quiz:", err);
      } finally {
        if (!isCancelled) setLocalLoading(false);
      }
    }

    void loadData();
    return () => {
      isCancelled = true;
    };
  }, [isControlled]);

  const effectiveSummary = (isControlled ? propSummary : localSummary) ?? EMPTY_QUIZ_SUMMARY;
  const effectiveLoading = isControlled ? Boolean(propLoading) : localLoading;

  const totalQuestions =
    effectiveSummary.correct +
    effectiveSummary.incorrect +
    effectiveSummary.unanswered;

  const slices = useMemo<SrsHistoryDistributionSlice[]>(
    () => [
      {
        key: "Correct",
        name: "Đúng (Correct)",
        value: effectiveSummary.correct,
        fill: "#5B8267",
      },
      {
        key: "Incorrect",
        name: "Sai (Incorrect)",
        value: effectiveSummary.incorrect,
        fill: "#E11D48",
      },
      {
        key: "Unanswered",
        name: "Chưa làm",
        value: effectiveSummary.unanswered,
        fill: "#94A3B8",
      },
    ],
    [effectiveSummary]
  );

  return (
    <SrsHistoryDistributionCard
      icon={<CheckCircle2 className="w-3.5 h-3.5" />}
      title="Phân bổ kết quả Quiz"
      subtitle={
        totalQuestions > 0
          ? `Thống kê ${totalQuestions} câu đã làm`
          : "Chưa có câu hỏi nào"
      }
      centerLabel="câu đã làm"
      chartConfig={quizChartConfig}
      slices={slices}
      isLoading={effectiveLoading}
    />
  );
}
