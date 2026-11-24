"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Layers } from "lucide-react";
import { ChartConfig } from "@/components/ui/chart";
import { srsApi } from "@/api/srs.api";
import type { FlashcardHistorySummaryDto } from "@/types/srs-api";
import {
  SrsHistoryDistributionCard,
  SrsHistoryDistributionSlice,
} from "./srs-history-distribution-card";

const ratingChartConfig: ChartConfig = {
  Easy: { label: "Easy (Dễ)", color: "#5B8267" },
  Hard: { label: "Hard (Khó)", color: "#E8A33D" },
  Forgot: { label: "Forgot (Quên)", color: "#E11D48" },
};

const EMPTY_FLASHCARD_SUMMARY: FlashcardHistorySummaryDto = {
  easy: 0,
  hard: 0,
  forgot: 0,
};

interface SrsHistoryFlashcardChartProps {
  /** Dữ liệu tổng hợp Flashcard truyền từ trang cha để tránh gọi trùng API */
  summary?: FlashcardHistorySummaryDto | null;
  isLoading?: boolean;
}

export function SrsHistoryFlashcardChart({
  summary: propSummary,
  isLoading: propLoading,
}: SrsHistoryFlashcardChartProps = {}) {
  const isControlled = propSummary !== undefined || propLoading !== undefined;
  const [localSummary, setLocalSummary] =
    useState<FlashcardHistorySummaryDto | null>(null);
  const [localLoading, setLocalLoading] = useState<boolean>(!isControlled);

  useEffect(() => {
    if (isControlled) return;

    let isCancelled = false;
    async function loadData() {
      try {
        const res = await srsApi.getHistorySummary();
        if (!isCancelled) {
          setLocalSummary(res.flashcard);
        }
      } catch (err) {
        console.warn("Không thể tải thống kê phân bổ phản xạ Flashcard:", err);
      } finally {
        if (!isCancelled) setLocalLoading(false);
      }
    }

    void loadData();
    return () => {
      isCancelled = true;
    };
  }, [isControlled]);

  const effectiveSummary =
    (isControlled ? propSummary : localSummary) ?? EMPTY_FLASHCARD_SUMMARY;
  const effectiveLoading = isControlled ? Boolean(propLoading) : localLoading;

  const totalReviewedCards =
    effectiveSummary.easy + effectiveSummary.hard + effectiveSummary.forgot;

  const slices = useMemo<SrsHistoryDistributionSlice[]>(
    () => [
      {
        key: "Easy",
        name: "Easy (Dễ)",
        value: effectiveSummary.easy,
        fill: "#5B8267",
      },
      {
        key: "Hard",
        name: "Hard (Khó)",
        value: effectiveSummary.hard,
        fill: "#E8A33D",
      },
      {
        key: "Forgot",
        name: "Forgot (Quên)",
        value: effectiveSummary.forgot,
        fill: "#E11D48",
      },
    ],
    [effectiveSummary]
  );

  return (
    <SrsHistoryDistributionCard
      icon={<Layers className="w-3.5 h-3.5" />}
      title="Phân bổ phản xạ Flashcard"
      subtitle={
        totalReviewedCards > 0
          ? `Thống kê ${totalReviewedCards} lượt thẻ`
          : "Chưa có thẻ nào được đánh giá"
      }
      centerLabel="lượt thẻ"
      chartConfig={ratingChartConfig}
      slices={slices}
      isLoading={effectiveLoading}
    />
  );
}
