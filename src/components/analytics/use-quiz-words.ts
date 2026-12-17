"use client";

import { useEffect, useMemo, useState } from "react";
import type { AnalyticsPeriodDays, QuestionTypeDiagnosticDto, QuizWeakWordDto } from "@/types/learner-analytics";
import type { QuestionTypeWordEvidence } from "@/types/quiz-evidence";

type WordsByType = Record<string, QuestionTypeWordEvidence[]>;

export function rankWrongWords(rows: QuestionTypeWordEvidence[], limit: number): QuizWeakWordDto[] {
  return rows.filter((word) => word.wrongCount > 0)
    .sort((a, b) => b.wrongCount - a.wrongCount || b.avgTimeSeconds - a.avgTimeSeconds)
    .slice(0, limit)
    .map((word) => ({ ...word, statsTag: `Sai ${word.wrongCount} lần` }));
}

// The dashboard sends five words per type. The diagnostics endpoint returns all types for the period.
export function useQuizWords(item: QuestionTypeDiagnosticDto | undefined, days: AnalyticsPeriodDays, limit: number) {
  const [cache, setCache] = useState<{ days: number; words: WordsByType } | null>(null);
  const details = cache?.days === days ? cache.words : null;
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const preview = item?.weakWords ?? [];
  const expand = limit > 5 && preview.length >= 5;

  useEffect(() => {
    if (!expand || details) return;
    let cancelled = false;
    setFailed(false);
    async function load() {
      const { learnerAnalyticsService } = await import("@/services/learner-analytics.service");
      const response = await learnerAnalyticsService.getQuizDiagnostics({ days });
      if (!response.wordsByType) throw new Error("Thiếu dữ liệu từ vựng theo dạng câu hỏi.");
      if (!cancelled) setCache({ days, words: response.wordsByType });
    }
    load().catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [days, expand, details, attempt]);

  const code = item?.questionTypeCode.toUpperCase();
  const key = details && Object.keys(details).find((name) => name.toUpperCase() === code);
  const rows = key && details ? details[key] : undefined;
  const ranked = useMemo(() => Array.isArray(rows) ? rankWrongWords(rows, limit) : null, [rows, limit]);

  return {
    words: expand && ranked ? ranked : preview.slice(0, limit),
    loading: expand && !details && !failed,
    error: expand && (failed || (!!details && !Array.isArray(rows))),
    retry: () => { setCache(null); setAttempt((current) => current + 1); },
  };
}
