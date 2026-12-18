"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  BookOpen,
  Bot,
  Clock,
  FileText,
  History,
  Home,
  Play,
  Sparkles,
  Tv,
  Video,
} from "lucide-react";
import { motion } from "framer-motion";
import { getAccessToken } from "@/api/axios-client";
import { srsApi } from "@/api/srs.api";
import { subscriptionApi } from "@/api/subscription.api";
import { videoTrackingApi } from "@/api/video-tracking.api";
import { learnerAnalyticsService } from "@/services/learner-analytics.service";
import { WatchedVideoHistoryItem } from "@/services/watch-history-service";
import { mapDtoToHistoryItem } from "@/lib/watch-history-mapper";
import {
  KnowledgeTypeCoverageDto,
  KnowledgeUnitType,
  LearnerAnalyticsBundle,
  ProficiencyLevelCode,
} from "@/types/learner-analytics";
import { SrsItemDto } from "@/types/srs-api";
import { SubscriptionItem, SubscriptionUsageItem } from "@/types/subscription-api";
import { WatchedVideoHistoryItemDto } from "@/types/video-tracking";
import {
  F1DashboardSectionData,
  normalizeF1VideoData,
} from "@/components/analytics/VideoLearningSummaryCard";
import { cn } from "@/lib/utils";

type LogoArcId = "pink" | "yellow" | "green" | "blue" | "purple";

interface LogoArcConfig {
  id: LogoArcId;
  name: string;
  short: string;
  metric: string;
  sub: string;
  color: string;
  textClass: string;
  badgeTextClass: string;
  rgbaTintDark: string;
  rgbaSoftDark: string;
  rgbaTintLight: string;
  rgbaSoftLight: string;
  rgbaBorderLight: string;
  start: number;
  end: number;
}

interface ChartTooltipState {
  visible: boolean;
  x: number;
  y: number;
  title: string;
  body: string;
}

const ARC_ORDER: LogoArcId[] = ["pink", "yellow", "green", "blue", "purple"];
const JLPT_ORDER: ProficiencyLevelCode[] = ["N5", "N4", "N3", "N2", "N1"];

const KNOWLEDGE_TYPE_LABELS: Record<KnowledgeUnitType | string, string> = {
  Word: "Từ vựng",
  Grammar: "Ngữ pháp",
  Collocation: "Cụm từ",
  Terminology: "Thuật ngữ",
  ProperNoun: "Danh từ riêng",
};

function polarToCartesian(cx: number, cy: number, radius: number, angleInDegrees: number) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
  return {
    x: cx + radius * Math.cos(angleInRadians),
    y: cy + radius * Math.sin(angleInRadians),
  };
}

function describeArc(cx: number, cy: number, radius: number, startAngle: number, endAngle: number): string {
  const start = polarToCartesian(cx, cy, radius, endAngle);
  const end = polarToCartesian(cx, cy, radius, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function formatVietnameseStudyDate(iso?: string | null): string {
  if (!iso) return "Chưa học";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Chưa học";
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const targetStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((todayStart - targetStart) / 86_400_000);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  if (diffDays === 0) return `Hôm nay (${dd}/${mm})`;
  if (diffDays === 1) return `Hôm qua (${dd}/${mm})`;
  return `${dd}/${mm}/${d.getFullYear()}`;
}

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function formatRecordedSeconds(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs} giây`;
  if (secs === 0) return `${mins} phút`;
  return `${mins}p ${secs}s`;
}

type UsageIconType = "video" | "quiz" | "audio" | "material" | "bot";
type UsageSlotKey = "video" | "ai" | "quiz" | "material" | "speaking" | "other";

const USAGE_FEATURE_META: Record<
  string,
  { label: string; unit: string; color: string; icon: UsageIconType; slot: UsageSlotKey }
> = {
  VIDEO: { label: "Tạo video", unit: "video", color: "#ff7ea8", icon: "video", slot: "video" },
  CHAT: { label: "Trợ lý AI", unit: "lượt", color: "#78a9ee", icon: "bot", slot: "ai" },
  QUIZ: { label: "Tạo bài kiểm tra", unit: "bài", color: "#ffd11a", icon: "quiz", slot: "quiz" },
  CHARACTER: { label: "Luyện nói", unit: "phút", color: "#7ed957", icon: "audio", slot: "speaking" },
};

function getUsageFeatureMeta(usage: SubscriptionUsageItem): {
  label: string;
  unit: string;
  color: string;
  icon: UsageIconType;
  slot: UsageSlotKey;
} {
  const rawName = usage.feature?.name || "";
  const combined = `${usage.feature?.code || ""} ${rawName}`.toUpperCase();

  if (combined.includes("VIDEO")) {
    return { ...USAGE_FEATURE_META.VIDEO, label: rawName || USAGE_FEATURE_META.VIDEO.label };
  }
  if (combined.includes("QUIZ") || combined.includes("KIỂM TRA")) {
    return { ...USAGE_FEATURE_META.QUIZ, label: rawName || USAGE_FEATURE_META.QUIZ.label };
  }
  if (
    combined.includes("MATERIAL") ||
    combined.includes("TẠO TÀI LIỆU") ||
    combined.includes("HỌC LIỆU") ||
    combined.includes("PHÂN ĐOẠN")
  ) {
    const replaced = rawName
      ? rawName
          .replace(/tạo\s+học\s+liệu/gi, "Tạo phân đoạn")
          .replace(/học\s+liệu/gi, "phân đoạn")
          .replace(/tài\s+liệu\s+shadowing/gi, "phân đoạn")
          .replace(/tài\s+liệu/gi, "phân đoạn")
          .replace(/shadowing/gi, "phân đoạn")
      : "Tạo phân đoạn";
    const cleanLabel = /phân đoạn/i.test(replaced) ? replaced : "Tạo phân đoạn";
    return { label: cleanLabel, unit: "phân đoạn", color: "#c054ff", icon: "material", slot: "material" };
  }
  if (
    combined.includes("SHADOWING") ||
    combined.includes("PRONUNCIATION") ||
    combined.includes("TALK") ||
    combined.includes("LUYỆN TẬP") ||
    combined.includes("LUYỆN NÓI")
  ) {
    const cleanLabel = rawName
      ? rawName
        .replace(/luyện\s*tập\s+shadowing/gi, "Luyện nói")
        .replace(/shadowing/gi, "Luyện nói")
      : "Luyện nói";
    return {
      label: cleanLabel,
      unit: "phút",
      color: "#7ed957",
      icon: "audio",
      slot: "speaking",
    };
  }
  if (combined.includes("CHARACTER")) {
    return { ...USAGE_FEATURE_META.CHARACTER, label: rawName || USAGE_FEATURE_META.CHARACTER.label };
  }
  if (combined.includes("CHAT") || combined.includes("AI")) {
    return { ...USAGE_FEATURE_META.CHAT, label: rawName || USAGE_FEATURE_META.CHAT.label };
  }
  return {
    label: rawName || usage.feature?.code || "Tính năng",
    unit: "lượt",
    color: "#ff7ea8",
    icon: "bot",
    slot: "other",
  };
}

function extractTodaySubscriptionUsages(subscription: SubscriptionItem | null): SubscriptionUsageItem[] {
  const rawUsages = subscription?.subscriptionUsages ?? [];
  if (rawUsages.length === 0) return [];

  const featureMap = new Map<string, SubscriptionUsageItem[]>();
  for (const u of rawUsages) {
    const key = (u.feature?.code || u.feature?.name || u.feature?.id || "FEATURE").toUpperCase();
    const list = featureMap.get(key) ?? [];
    list.push(u);
    featureMap.set(key, list);
  }

  const orderedCodes = ["VIDEO", "CHAT", "QUIZ", "MATERIAL", "TẠO TÀI LIỆU", "SHADOWING", "CHARACTER"];
  const picked: SubscriptionUsageItem[] = [];

  featureMap.forEach((items) => {
    const sorted = [...items].sort((a, b) => {
      if (a.isExpired !== b.isExpired) return a.isExpired ? 1 : -1;
      if (a.isCanceled !== b.isCanceled) return a.isCanceled ? 1 : -1;
      const dateA = new Date(a.periodEnd || a.periodStart || a.updatedAt || a.createdAt || 0).getTime();
      const dateB = new Date(b.periodEnd || b.periodStart || b.updatedAt || b.createdAt || 0).getTime();
      if (dateA !== dateB) return dateB - dateA;
      return 0;
    });
    if (sorted[0]) picked.push(sorted[0]);
  });

  return picked.sort((a, b) => {
    const textA = `${a.feature?.code || ""} ${a.feature?.name || ""}`.toUpperCase();
    const textB = `${b.feature?.code || ""} ${b.feature?.name || ""}`.toUpperCase();
    const idxA = orderedCodes.findIndex((c) => textA.includes(c));
    const idxB = orderedCodes.findIndex((c) => textB.includes(c));
    return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
  });
}

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function buildLast7DaysVocabSeries(
  savedItems: SrsItemDto[],
  totalSavedWords: number,
  weeklyHarvestCount: number
) {
  const dayNames = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  const now = new Date();
  const countsByKey = new Map<string, number>();

  for (const item of savedItems) {
    if (!item.savedAt) continue;
    const d = new Date(item.savedAt);
    if (Number.isNaN(d.getTime())) continue;
    const key = toLocalDateKey(d);
    countsByKey.set(key, (countsByKey.get(key) ?? 0) + 1);
  }

  const days: Array<{
    dateKey: string;
    shortDay: string;
    dateLabel: string;
    added: number;
    cumulative: number;
    isToday: boolean;
  }> = [];

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    const key = toLocalDateKey(d);
    const added = countsByKey.get(key) ?? 0;
    days.push({
      dateKey: key,
      shortDay: offset === 0 ? "Nay" : dayNames[d.getDay()],
      dateLabel: `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`,
      added,
      cumulative: 0,
      isToday: offset === 0,
    });
  }

  const sumAdded7d = days.reduce((acc, item) => acc + item.added, 0);
  const effectiveAdded = sumAdded7d > 0 ? sumAdded7d : weeklyHarvestCount;
  let running = Math.max(0, totalSavedWords - effectiveAdded);

  if (sumAdded7d === 0 && weeklyHarvestCount > 0) {
    days[days.length - 1].added = weeklyHarvestCount;
  }

  for (const day of days) {
    running += day.added;
    day.cumulative = Math.min(totalSavedWords, running);
  }
  if (days.length > 0 && totalSavedWords > 0) {
    days[days.length - 1].cumulative = totalSavedWords;
  }

  return days;
}

export function VideoLibraryStatsStrip() {
  const router = useRouter();
  const [bundle, setBundle] = useState<LearnerAnalyticsBundle | null>(null);
  const [savedItems, setSavedItems] = useState<SrsItemDto[]>([]);
  const [dueItems, setDueItems] = useState<SrsItemDto[]>([]);
  const [watchHistory, setWatchHistory] = useState<WatchedVideoHistoryItem[]>([]);
  const [activeSubscription, setActiveSubscription] = useState<SubscriptionItem | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const [selectedJlptLevel, setSelectedJlptLevel] = useState<ProficiencyLevelCode>("N3");
  const [visibleSpeakingSeries, setVisibleSpeakingSeries] = useState({
    total: true,
    accuracy: true,
    pitch: true,
  });
  const [tooltip, setTooltip] = useState<ChartTooltipState>({
    visible: false,
    x: 0,
    y: 0,
    title: "",
    body: "",
  });

  useEffect(() => {
    let cancelled = false;

    async function loadStats() {
      if (!getAccessToken()) {
        setIsLoading(false);
        return;
      }

      try {
        const [analyticsRes, itemsRes, dueRes, subRes, historyRes] = await Promise.all([
          learnerAnalyticsService.getLearnerDashboardBundle({
            days: 30,
            forecastDays: 14,
          }),
          srsApi
            .getSavedItems({
              filter: "all",
              sortBy: "saved",
              sortOrder: "desc",
              page: 1,
              pageSize: 50,
            })
            .catch(() => [] as SrsItemDto[]),
          srsApi
            .getSavedItems({
              filter: "due",
              sortBy: "due",
              sortOrder: "asc",
              page: 1,
              pageSize: 4,
            })
            .catch(() => [] as SrsItemDto[]),
          subscriptionApi.getActiveSubscription().catch(() => null),
          videoTrackingApi
            .getWatchHistory()
            .catch(() => [] as WatchedVideoHistoryItemDto[]),
        ]);

        if (!cancelled) {
          setBundle(analyticsRes);
          setSavedItems(Array.isArray(itemsRes) ? itemsRes : []);
          setDueItems(Array.isArray(dueRes) ? dueRes.slice(0, 4) : []);
          setActiveSubscription(subRes);
          setWatchHistory(
            Array.isArray(historyRes) ? historyRes.map(mapDtoToHistoryItem) : []
          );

          const levelsWithWords = [
            ...(analyticsRes.dashboard.knowledgeCoverage?.byProficiencyLevel ?? []),
          ]
            .filter((l) => l.savedCount > 0)
            .sort((a, b) => JLPT_ORDER.indexOf(a.levelCode) - JLPT_ORDER.indexOf(b.levelCode));
          if (levelsWithWords.length > 0) {
            setSelectedJlptLevel(levelsWithWords[levelsWithWords.length - 1].levelCode);
          }
        }
      } catch {
        // Ẩn nhẹ nếu chưa đăng nhập hoặc endpoint thống kê tạm thời lỗi
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadStats();

    const handleSubscriptionRefresh = () => {
      subscriptionApi
        .getActiveSubscription()
        .then((subRes) => {
          if (!cancelled) setActiveSubscription(subRes);
        })
        .catch(() => { });
    };

    window.addEventListener("rakushu_subscription_updated", handleSubscriptionRefresh);
    window.addEventListener("storage", handleSubscriptionRefresh);

    return () => {
      cancelled = true;
      window.removeEventListener("rakushu_subscription_updated", handleSubscriptionRefresh);
      window.removeEventListener("storage", handleSubscriptionRefresh);
    };
  }, []);

  const hideChartTooltip = useCallback(() => {
    setTooltip((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  }, []);

  const showChartTooltip = useCallback(
    (event: React.MouseEvent<SVGElement | HTMLElement>, title: string, body: string) => {
      const pad = 14;
      const tipW = 210;
      const tipH = 58;
      let left = event.clientX + pad;
      let top = event.clientY - tipH - 10;
      if (typeof window !== "undefined") {
        if (left + tipW > window.innerWidth - 12) left = event.clientX - tipW - pad;
        if (top < 12) top = event.clientY + pad;
      }
      setTooltip({ visible: true, x: left, y: top, title, body });
    },
    []
  );

  const toggleSpeakingSeries = (seriesKey: keyof typeof visibleSpeakingSeries) => {
    setVisibleSpeakingSeries((prev) => {
      const activeCount = Object.values(prev).filter(Boolean).length;
      if (prev[seriesKey] && activeCount === 1) {
        return prev;
      }
      return { ...prev, [seriesKey]: !prev[seriesKey] };
    });
  };

  const highlightSrsWidget = () => {
    if (typeof document === "undefined") return;
    const srsCard = document.getElementById("srs-widget-card");
    if (!srsCard) {
      router.push("/srs");
      return;
    }
    srsCard.scrollIntoView({ behavior: "smooth", block: "center" });
    srsCard.classList.remove("srs-highlight");
    void srsCard.offsetWidth;
    srsCard.classList.add("srs-highlight");
  };

  const derived = useMemo(() => {
    if (!bundle) return null;

    const { srsMetrics, dashboard } = bundle;
    const videoSummary = dashboard.videoLearningSummary;
    const shadowing = dashboard.shadowingProgress;
    const quizSummary = dashboard.practicePerformance.quizSummary;
    const coverage = dashboard.knowledgeCoverage;

    const exploredVideos = videoSummary?.exploredVideosCount ?? 0;
    const avgWordsPerVideo = videoSummary?.avgWordsPerVideo ?? 0;
    const lastStudiedText = formatVietnameseStudyDate(videoSummary?.lastStudiedAt);

    const totalSavedWords = videoSummary?.totalSavedWords ?? srsMetrics.totalActiveWords ?? 0;
    const weeklyHarvestCount = videoSummary?.weeklyHarvestCount ?? 0;
    const topCategoryName = videoSummary?.topCategoryName || "Chưa có dữ liệu";
    const topCategoryPercentage = Math.round(videoSummary?.topCategoryPercentage ?? 0);

    const dueCount = srsMetrics.totalDueCount ?? 0;
    const totalCards = Math.max(srsMetrics.totalActiveWords ?? 0, dueCount);
    const scheduledCount = Math.max(0, totalCards - dueCount);
    const masteredCount = srsMetrics.masteredWordsCount ?? 0;
    const retentionPct = Math.round(srsMetrics.trueRetentionRate ?? 0);
    const quizScore = Math.round(quizSummary.averageScore ?? 0);
    const quizCount = quizSummary.totalCompletedAttempts ?? 0;

    const assessedSessions = shadowing.assessedAttempts ?? 0;
    const totalSessions = shadowing.totalAttempts ?? 0;
    const completionRate =
      dashboard.assessmentCompletionRate !== undefined
        ? Math.round(dashboard.assessmentCompletionRate)
        : totalSessions > 0
          ? Math.round((assessedSessions / totalSessions) * 100)
          : 0;

    const avgTotal = shadowing.averageOverallScore;
    const avgAccuracy = shadowing.averageAccuracyScore;
    const avgPitch = shadowing.averagePitchSimilarityScore;

    const levelsData = JLPT_ORDER.map((lvl) => {
      const found = coverage.byProficiencyLevel.find((p) => p.levelCode === lvl);
      const saved = found?.savedCount ?? 0;
      const mastered = found?.masteredCount ?? 0;

      const matrixItems = (coverage.matrix ?? []).filter(
        (m) => m.levelCode === lvl && m.savedCount > 0
      );
      const fallbackTypes: KnowledgeTypeCoverageDto[] = [];
      const coreSummary =
        matrixItems.length > 0
          ? matrixItems
            .map(
              (m) =>
                `${KNOWLEDGE_TYPE_LABELS[m.knowledgeType] ?? m.knowledgeType} (${m.masteredCount}/${m.savedCount})`
            )
            .join(" • ")
          : saved > 0
            ? `${mastered}/${saved} thành thạo`
            : fallbackTypes.length > 0
              ? ""
              : "Chưa có đơn vị lưu";

      return {
        level: lvl,
        saved,
        mastered,
        coreSummary,
      };
    });

    const totalCoverageSaved = levelsData.reduce((acc, l) => acc + l.saved, 0);
    const totalCoverageMastered = levelsData.reduce((acc, l) => acc + l.mastered, 0);
    const nonZeroLevelsSub =
      levelsData
        .filter((l) => l.saved > 0)
        .map((l) => `${l.level}:${l.saved}`)
        .join(" • ") || "N5→N1";

    const todayUsages = extractTodaySubscriptionUsages(activeSubscription);
    const usedUsageFeaturesCount = todayUsages.filter((u) => u.usedValue > 0).length;
    const nowDate = new Date();
    const todayDdMm = `${String(nowDate.getDate()).padStart(2, "0")}/${String(
      nowDate.getMonth() + 1
    ).padStart(2, "0")}`;

    const logoArcs: LogoArcConfig[] = [
      {
        id: "pink",
        name: "Hạn mức sử dụng hôm nay",
        short: "Gói hôm nay",
        metric:
          activeSubscription && todayUsages.length > 0
            ? `${usedUsageFeaturesCount}/${todayUsages.length} dùng`
            : activeSubscription?.plan?.name || "Chưa có gói",
        sub: activeSubscription
          ? `${activeSubscription.plan?.name || "Gói đang dùng"} • Hôm nay (${todayDdMm})`
          : "Chưa kích hoạt gói cước",
        color: "#ff7ea8",
        textClass: "text-pink-600 dark:text-[#ff7ea8]",
        badgeTextClass: "bg-pink-500/12 text-pink-700 dark:bg-[#ff7ea8]/20 dark:text-[#ff7ea8]",
        rgbaTintDark: "rgba(255, 126, 168, 0.22)",
        rgbaSoftDark: "rgba(255, 126, 168, 0.08)",
        rgbaTintLight: "rgba(255, 126, 168, 0.14)",
        rgbaSoftLight: "rgba(255, 126, 168, 0.04)",
        rgbaBorderLight: "rgba(236, 72, 153, 0.38)",
        start: 10,
        end: 62,
      },
      {
        id: "yellow",
        name: "Ôn tập SRS cần làm ngay & Quiz",
        short: "SRS • Quiz",
        metric: `${dueCount} SRS`,
        sub: `Độ nhớ ${retentionPct}% • Quiz ${quizCount > 0 ? `${quizScore}%` : "--"}`,
        color: "#ffd11a",
        textClass: "text-amber-600 dark:text-[#ffd11a]",
        badgeTextClass: "bg-amber-500/15 text-amber-800 dark:bg-[#ffd11a]/20 dark:text-[#ffd11a]",
        rgbaTintDark: "rgba(255, 209, 26, 0.20)",
        rgbaSoftDark: "rgba(255, 209, 26, 0.07)",
        rgbaTintLight: "rgba(245, 158, 11, 0.14)",
        rgbaSoftLight: "rgba(245, 158, 11, 0.04)",
        rgbaBorderLight: "rgba(245, 158, 11, 0.42)",
        start: 82,
        end: 134,
      },
      {
        id: "green",
        name: "Tiến độ Shadowing & Luyện phát âm",
        short: "Luyện nói",
        metric: avgTotal !== null && assessedSessions > 0 ? `${avgTotal.toFixed(1)}đ` : "--",
        sub: `${assessedSessions}/${totalSessions} lượt • Pitch ${avgPitch !== null && assessedSessions > 0 ? avgPitch.toFixed(1) : "--"
          }`,
        color: "#7ed957",
        textClass: "text-emerald-600 dark:text-[#7ed957]",
        badgeTextClass: "bg-emerald-500/12 text-emerald-700 dark:bg-[#7ed957]/20 dark:text-[#7ed957]",
        rgbaTintDark: "rgba(126, 217, 87, 0.20)",
        rgbaSoftDark: "rgba(126, 217, 87, 0.07)",
        rgbaTintLight: "rgba(34, 197, 94, 0.13)",
        rgbaSoftLight: "rgba(34, 197, 94, 0.04)",
        rgbaBorderLight: "rgba(34, 197, 94, 0.38)",
        start: 154,
        end: 206,
      },
      {
        id: "blue",
        name: "Từ mới đã lưu & Độ phủ JLPT (N5 → N1)",
        short: "Từ mới & JLPT",
        metric: `${totalSavedWords} từ`,
        sub: `+${weeklyHarvestCount} (7 ngày) • ${topCategoryName} • ${nonZeroLevelsSub}`,
        color: "#78a9ee",
        textClass: "text-blue-600 dark:text-[#78a9ee]",
        badgeTextClass: "bg-blue-500/12 text-blue-700 dark:bg-[#78a9ee]/20 dark:text-[#78a9ee]",
        rgbaTintDark: "rgba(120, 169, 238, 0.22)",
        rgbaSoftDark: "rgba(120, 169, 238, 0.08)",
        rgbaTintLight: "rgba(59, 130, 246, 0.13)",
        rgbaSoftLight: "rgba(59, 130, 246, 0.04)",
        rgbaBorderLight: "rgba(59, 130, 246, 0.38)",
        start: 226,
        end: 278,
      },
      {
        id: "purple",
        name: "Video bài giảng đã học",
        short: "Video học",
        metric: `${exploredVideos} video`,
        sub: `~${avgWordsPerVideo} từ / video • ${lastStudiedText}`,
        color: "#c054ff",
        textClass: "text-purple-600 dark:text-[#c054ff]",
        badgeTextClass: "bg-purple-500/12 text-purple-700 dark:bg-[#c054ff]/20 dark:text-[#e5b8ff]",
        rgbaTintDark: "rgba(192, 84, 255, 0.22)",
        rgbaSoftDark: "rgba(192, 84, 255, 0.08)",
        rgbaTintLight: "rgba(168, 85, 247, 0.13)",
        rgbaSoftLight: "rgba(168, 85, 247, 0.04)",
        rgbaBorderLight: "rgba(168, 85, 247, 0.38)",
        start: 298,
        end: 350,
      },
    ];

    const vocab7dSeries = buildLast7DaysVocabSeries(
      savedItems,
      totalSavedWords,
      weeklyHarvestCount
    );

    return {
      exploredVideos,
      avgWordsPerVideo,
      lastStudiedText,
      totalSavedWords,
      weeklyHarvestCount,
      topCategoryName,
      topCategoryPercentage,
      topVideos: videoSummary?.topVideos ?? [],
      totalTopicsCount: videoSummary?.totalTopicsCount ?? 0,
      dueCount,
      totalCards,
      scheduledCount,
      masteredCount,
      retentionPct,
      quizScore,
      quizCount,
      assessedSessions,
      totalSessions,
      completionRate,
      practiceSeconds: shadowing.totalRecordedSeconds ?? 0,
      skipRate: shadowing.skipRate ?? 0,
      skippedLines: shadowing.skippedLinesCount ?? 0,
      totalLinesSubmitted: shadowing.totalLinesSubmitted ?? 0,
      scoreTrend: (shadowing.scoreTrend ?? []).slice(-6),
      avgTotal: avgTotal ?? 0,
      avgAccuracy: avgAccuracy ?? 0,
      avgPitch: avgPitch ?? 0,
      levelsData,
      totalCoverageSaved,
      totalCoverageMastered,
      todayUsages,
      usedUsageFeaturesCount,
      todayDdMm,
      logoArcs,
      vocab7dSeries,
      f1VideoActivity: normalizeF1VideoData(videoSummary),
    };
  }, [bundle, savedItems, activeSubscription]);

  const usageBySlot = useMemo(() => {
    const pick = (slot: UsageSlotKey) =>
      derived?.todayUsages.find((u) => getUsageFeatureMeta(u).slot === slot) ?? null;
    return {
      video: pick("video"),
      ai: pick("ai"),
      quiz: pick("quiz"),
      speaking: pick("speaking"),
      material: pick("material"),
    };
  }, [derived?.todayUsages]);

  if (isLoading) {
    return (
      <section aria-label="Đang tải bảng điều khiển thống kê" className="space-y-5 animate-pulse">
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 pb-1">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"
          >
            <span className="flex items-center gap-1 font-semibold text-[#5B8267] dark:text-[#88be96]">
              <Home className="w-3.5 h-3.5 shrink-0" />
              <span>Kho video</span>
            </span>
          </nav>
          <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 h-[380px] rounded-2xl bg-white dark:bg-[#141926] border border-slate-200/80 dark:border-white/[0.08]" />
          <div className="lg:col-span-6 flex flex-col gap-4">
            <div className="h-[182px] rounded-2xl bg-white dark:bg-[#141926] border border-slate-200/80 dark:border-white/[0.08]" />
            <div className="h-[182px] rounded-2xl bg-white dark:bg-[#141926] border border-slate-200/80 dark:border-white/[0.08]" />
          </div>
        </div>
      </section>
    );
  }

  if (!derived) {
    return (
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 pt-2 pb-1"
      >
        <span className="flex items-center gap-1 font-semibold text-[#5B8267] dark:text-[#88be96]">
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>Kho video</span>
        </span>
      </nav>
    );
  }

  const duePreviewList =
    dueItems.length > 0
      ? dueItems
      : savedItems
        .filter(
          (item) =>
            item.isActive !== false &&
            item.dueAt &&
            new Date(item.dueAt).getTime() <= Date.now()
        )
        .slice(0, 4);

  return (
    <>
      <section aria-label="Bảng điều khiển thống kê học tập" className="space-y-5">
        {/* Top Row: Breadcrumb chuẩn Kho video */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 pb-1">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"
          >
            <span className="flex items-center gap-1 font-semibold text-[#5B8267] dark:text-[#88be96]">
              <Home className="w-3.5 h-3.5 shrink-0" />
              <span>Kho video</span>
            </span>
          </nav>
        </div>

        {/* 3-Card Bento Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* LEFT LARGE BENTO BOX: Tạo video & Trợ lý AI Usage + Video học Data */}
          <div className="lg:col-span-6 h-full rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white/95 dark:bg-[#141926] p-4 sm:p-5 shadow-sm flex flex-col gap-4">
            <div className="space-y-3.5">
              {/* Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{
                      backgroundColor: "#c054ff",
                      boxShadow: "0 0 10px #c054ff88",
                    }}
                  />
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-tight">
                      Tạo video, Trợ lý AI &amp; Video học
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Hạn mức hôm nay ({derived.todayDdMm}) kết hợp tiến độ video bài giảng
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <Link
                    href="/subscription"
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold bg-pink-500/12 text-pink-700 dark:bg-[#ff7ea8]/20 dark:text-[#ffb3cd] hover:underline shrink-0"
                  >
                    {activeSubscription?.plan?.name ? (
                      <>
                        <span className="h-1.5 w-1.5 rounded-full bg-[#ff7ea8] shrink-0" />
                        <span>
                          {activeSubscription.plan.name.toLowerCase().includes("gói")
                            ? activeSubscription.plan.name
                            : `Gói ${activeSubscription.plan.name}`}
                        </span>
                        <span className="opacity-50">•</span>
                        <span>Quản lý</span>
                      </>
                    ) : (
                      <span>Quản lý gói</span>
                    )}
                    <ArrowUpRight className="w-3 h-3" />
                  </Link>

                  <Link
                    href="/statistics"
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold bg-[#5B8267]/12 text-[#395342] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] hover:underline shrink-0"
                  >
                    <span>Xem chi tiết thống kê</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>

              {/* 2 Subscription Usages: Tạo video trên, Trợ lý AI dưới */}
              <div className="flex flex-col gap-2.5">
                <SubscriptionUsageCard
                  usage={usageBySlot.video}
                  fallbackLabel="Tạo video"
                  fallbackUnit="video"
                  fallbackColor="#ff7ea8"
                  fallbackIcon="video"
                />
                <SubscriptionUsageCard
                  usage={usageBySlot.ai}
                  fallbackLabel="Trợ lý AI"
                  fallbackUnit="lượt"
                  fallbackColor="#78a9ee"
                  fallbackIcon="bot"
                />
              </div>
            </div>

            {/* Combined Học tập qua Video Data: Video đã học + Video đã đăng + History */}
            <div className="flex-1 flex flex-col pt-3 border-t border-slate-100 dark:border-white/[0.06]">
              <VideoLearningOverviewWithHistory
                data={derived.f1VideoActivity}
                historyItems={watchHistory}
              />
            </div>
          </div>

          {/* RIGHT COLUMN: Stacked Top + Bottom Bento Boxes */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            {/* RIGHT TOP BENTO BOX: Tạo bài kiểm tra Usage + SRS Quiz + Độ phủ JLPT */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white/95 dark:bg-[#141926] p-4 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{
                      backgroundColor: "#ffd11a",
                      boxShadow: "0 0 10px #ffd11a88",
                    }}
                  />
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-tight">
                      Kiểm tra, SRS Quiz &amp; Độ phủ JLPT
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {derived.dueCount} SRS đến hạn • {derived.totalSavedWords} từ đã lưu (+{derived.weeklyHarvestCount} / 7 ngày)
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={highlightSrsWidget}
                  className="rounded-full px-3 py-1 text-[11px] font-bold text-slate-950 transition hover:brightness-110 cursor-pointer shadow-xs shrink-0"
                  style={{ backgroundColor: "#ffd11a" }}
                >
                  {derived.dueCount > 0 ? `Ôn ${derived.dueCount} thẻ SRS →` : "Xem thẻ SRS →"}
                </button>
              </div>

              {/* Subscription Usage: Tạo bài kiểm tra */}
              <SubscriptionUsageCard
                usage={usageBySlot.quiz}
                fallbackLabel="Tạo bài kiểm tra"
                fallbackUnit="bài"
                fallbackColor="#ffd11a"
                fallbackIcon="quiz"
              />

              {/* Combined SRS Quiz + Độ phủ JLPT (N5 -> N1) */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-stretch">
                {/* SRS Quiz Compact Panel */}
                <div className="xl:col-span-6 rounded-xl border border-slate-200/90 dark:border-white/[0.07] bg-slate-50/70 dark:bg-black/25 p-3 flex flex-col justify-between gap-2.5">
                  <SrsQuizCompactCard
                    dueCount={derived.dueCount}
                    totalCards={derived.totalCards}
                    masteredCount={derived.masteredCount}
                    retentionPct={derived.retentionPct}
                    quizScore={derived.quizScore}
                    quizCount={derived.quizCount}
                    dueItems={duePreviewList}
                  />
                </div>

                {/* Độ phủ JLPT Compact Panel */}
                <div className="xl:col-span-6 rounded-xl border border-slate-200/90 dark:border-white/[0.07] bg-slate-50/70 dark:bg-black/25 p-3 flex flex-col justify-between gap-2">
                  <JlptCoverageCompactCard
                    levelsData={derived.levelsData}
                    totalSaved={derived.totalCoverageSaved}
                    totalMastered={derived.totalCoverageMastered}
                    selectedLevel={selectedJlptLevel}
                    onSelectLevel={setSelectedJlptLevel}
                    onShowTooltip={showChartTooltip}
                    onHideTooltip={hideChartTooltip}
                  />
                </div>
              </div>
            </div>

            {/* RIGHT BOTTOM BENTO BOX: Luyện nói & Tạo học liệu Usage + Luyện nói Chart */}
            <div className="flex-1 rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white/95 dark:bg-[#141926] p-4 shadow-sm flex flex-col justify-between gap-3">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3 w-3 rounded-full shrink-0"
                      style={{
                        backgroundColor: "#7ed957",
                        boxShadow: "0 0 10px #7ed95788",
                      }}
                    />
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-tight">
                        Luyện nói &amp; Tạo phân đoạn
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {derived.assessedSessions}/{derived.totalSessions} phiên chấm điểm • TB {derived.avgTotal.toFixed(1)}đ
                      </p>
                    </div>
                  </div>
                </div>

                {/* 2 Subscription Usages: Luyện nói + Tạo phân đoạn */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <SubscriptionUsageCard
                    usage={usageBySlot.speaking}
                    fallbackLabel="Luyện nói"
                    fallbackUnit="phút"
                    fallbackColor="#7ed957"
                    fallbackIcon="audio"
                  />
                  <SubscriptionUsageCard
                    usage={usageBySlot.material}
                    fallbackLabel="Tạo phân đoạn"
                    fallbackUnit="phân đoạn"
                    fallbackColor="#c054ff"
                    fallbackIcon="material"
                  />
                </div>
              </div>

              {/* Combined Speaking Trend Chart */}
              <SpeakingArcChart
                derived={derived}
                visibleSeries={visibleSpeakingSeries}
                onToggleSeries={toggleSpeakingSeries}
                onShowTooltip={showChartTooltip}
                onHideTooltip={hideChartTooltip}
                compact
              />
            </div>
          </div>
        </div>
      </section>

      {/* Floating Chart Tooltip */}
      {tooltip.visible && (
        <div
          className="pointer-events-none fixed z-[60] rounded-xl border border-slate-200 dark:border-white/15 bg-white/95 dark:bg-[#0f1626]/95 px-3 py-2 text-[11px] text-slate-700 dark:text-slate-100 shadow-2xl backdrop-blur-md"
          style={{ left: tooltip.x, top: tooltip.y }}
        >
          <div className="font-semibold text-slate-900 dark:text-white">{tooltip.title}</div>
          <div className="mt-0.5 text-slate-600 dark:text-slate-300">{tooltip.body}</div>
        </div>
      )}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* SUB-CHARTS FOR EACH OF THE 5 BRAND ARCS                                    */
/* -------------------------------------------------------------------------- */

function SpeakingArcChart({
  derived,
  visibleSeries,
  onToggleSeries,
  onShowTooltip,
  onHideTooltip,
  compact = false,
}: {
  derived: {
    assessedSessions: number;
    totalSessions: number;
    completionRate: number;
    practiceSeconds: number;
    skipRate: number;
    skippedLines: number;
    totalLinesSubmitted: number;
    scoreTrend: LearnerAnalyticsBundle["dashboard"]["shadowingProgress"]["scoreTrend"];
    avgTotal: number;
    avgAccuracy: number;
    avgPitch: number;
  };
  visibleSeries: { total: boolean; accuracy: boolean; pitch: boolean };
  onToggleSeries: (key: "total" | "accuracy" | "pitch") => void;
  onShowTooltip: (e: React.MouseEvent<SVGElement>, title: string, body: string) => void;
  onHideTooltip: () => void;
  compact?: boolean;
}) {
  const width = 760;
  const height = 160;
  const padL = 34;
  const padR = 26;
  const padT = 16;
  const padB = 24;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const yOf = (v: number) => padT + ((100 - Math.max(50, Math.min(100, v))) / 50) * plotH;

  const legendItems: Array<{
    key: "total" | "accuracy" | "pitch";
    label: string;
    val: string;
    color: string;
    textClass: string;
  }> = [
      {
        key: "total",
        label: "Tổng điểm",
        val: derived.avgTotal.toFixed(1),
        color: "#7ed957",
        textClass: "text-emerald-600 dark:text-[#7ed957]",
      },
      {
        key: "accuracy",
        label: "Độ chính xác",
        val: derived.avgAccuracy.toFixed(1),
        color: "#78a9ee",
        textClass: "text-blue-600 dark:text-[#78a9ee]",
      },
      {
        key: "pitch",
        label: "Ngữ điệu Pitch",
        val: derived.avgPitch.toFixed(1),
        color: "#ffd11a",
        textClass: "text-amber-600 dark:text-[#ffd11a]",
      },
    ];

  const points = derived.scoreTrend;
  const getX = (idx: number) =>
    points.length <= 1
      ? padL + plotW / 2
      : padL + 16 + (idx / (points.length - 1)) * (plotW - 32);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="rounded-lg border border-slate-200/90 dark:border-white/10 bg-white/90 dark:bg-black/30 px-2.5 py-1 text-slate-600 dark:text-slate-300">
            Lượt chấm:{" "}
            <strong className="text-slate-900 dark:text-white">
              {derived.assessedSessions}/{derived.totalSessions}
            </strong>{" "}
            ({derived.completionRate}%)
          </span>
          <span className="rounded-lg border border-slate-200/90 dark:border-white/10 bg-white/90 dark:bg-black/30 px-2.5 py-1 text-slate-600 dark:text-slate-300">
            Thời lượng:{" "}
            <strong className="text-emerald-600 dark:text-[#7ed957]">
              {formatRecordedSeconds(derived.practiceSeconds)}
            </strong>
          </span>
          <span className="rounded-lg border border-slate-200/90 dark:border-white/10 bg-white/90 dark:bg-black/30 px-2.5 py-1 text-slate-600 dark:text-slate-300">
            Bỏ qua:{" "}
            <strong className="text-blue-600 dark:text-[#78a9ee]">
              {derived.skipRate.toFixed(1)}%
            </strong>{" "}
            ({derived.skippedLines}/{derived.totalLinesSubmitted} câu thoại)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {legendItems.map((it) => {
            const on = visibleSeries[it.key];
            return (
              <button
                key={it.key}
                type="button"
                onClick={() => onToggleSeries(it.key)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-medium transition cursor-pointer",
                  on
                    ? "border-slate-200 dark:border-white/15 bg-white dark:bg-white/[0.06] text-slate-800 dark:text-slate-100 shadow-2xs dark:shadow-none"
                    : "border-slate-200/60 dark:border-white/[0.05] bg-transparent text-slate-400 dark:text-slate-500 opacity-60 line-through"
                )}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: it.color }} />
                <span>{it.label}</span>
                <strong className={cn("font-bold", on ? it.textClass : "text-slate-400")}>
                  ({it.val})
                </strong>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200/90 dark:border-white/[0.07] bg-slate-50/70 dark:bg-black/25 p-3">
        {points.length === 0 ? (
          <div
            className={cn(
              "flex flex-col items-center justify-center gap-1.5 text-center text-xs text-slate-500 dark:text-slate-400",
              compact ? "h-[124px]" : "h-[156px]"
            )}
          >
            <p className="font-semibold text-slate-800 dark:text-slate-200">
              Chưa có phiên luyện Shadowing được chấm điểm trong 30 ngày qua
            </p>
            <p className="text-[11px]">
              Hãy hoàn thành một lượt Shadowing để xem xu hướng điểm và ngữ điệu Pitch.
            </p>
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className={cn("w-full overflow-visible", compact ? "h-[128px]" : "h-[156px]")}
          >
            {[
              { tick: 100, label: "100", dash: "3 3", lineCls: "stroke-slate-200 dark:stroke-white/[0.07]", textCls: "fill-slate-500 dark:fill-slate-400" },
              { tick: 80, label: "80", dash: "5 4", lineCls: "stroke-emerald-500/60 dark:stroke-[#7ed957]/55", textCls: "fill-emerald-600 dark:fill-[#7ed957]" },
              { tick: 65, label: "65", dash: "3 3", lineCls: "stroke-slate-200/70 dark:stroke-white/[0.05]", textCls: "fill-slate-500 dark:fill-slate-400" },
              { tick: 50, label: "50", dash: undefined, lineCls: "stroke-slate-300 dark:stroke-white/[0.14]", textCls: "fill-slate-500 dark:fill-slate-400" },
            ].map((g) => {
              const y = yOf(g.tick);
              return (
                <g key={g.tick}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={width - padR}
                    y2={y}
                    className={g.lineCls}
                    strokeWidth={g.tick === 80 ? 1.3 : 1}
                    strokeDasharray={g.dash}
                  />
                  <text
                    x={padL - 8}
                    y={y + 3}
                    textAnchor="end"
                    fontSize="10"
                    fontWeight={g.tick === 80 ? "700" : "400"}
                    className={g.textCls}
                  >
                    {g.label}
                  </text>
                </g>
              );
            })}

            <text
              x={width - padR - 4}
              y={yOf(80) + 13}
              textAnchor="end"
              fontSize="9.5"
              fontWeight="600"
              className="fill-emerald-600 dark:fill-[#7ed957]"
            >
              Mốc chuẩn (80đ)
            </text>

            {visibleSeries.total && points.length >= 2 && (
              <path
                className="motion-area-fade"
                d={
                  `M ${getX(0)},${yOf(50)} ` +
                  points.map((p, i) => `L ${getX(i).toFixed(1)},${yOf(p.overallScore).toFixed(1)}`).join(" ") +
                  ` L ${getX(points.length - 1).toFixed(1)},${yOf(50)} Z`
                }
                fill="#7ed957"
                fillOpacity={0.08}
              />
            )}

            {(
              [
                {
                  key: "accuracy" as const,
                  name: "Độ chính xác",
                  color: "#78a9ee",
                  textCls: "fill-blue-600 dark:fill-[#78a9ee]",
                  avg: derived.avgAccuracy,
                  delay: "60ms",
                  getVal: (p: (typeof points)[number]) => p.accuracyScore,
                },
                {
                  key: "total" as const,
                  name: "Tổng điểm",
                  color: "#7ed957",
                  textCls: "fill-emerald-600 dark:fill-[#7ed957]",
                  avg: derived.avgTotal,
                  delay: "160ms",
                  getVal: (p: (typeof points)[number]) => p.overallScore,
                },
                {
                  key: "pitch" as const,
                  name: "Ngữ điệu Pitch",
                  color: "#ffd11a",
                  textCls: "fill-amber-600 dark:fill-[#ffd11a]",
                  avg: derived.avgPitch,
                  delay: "260ms",
                  getVal: (p: (typeof points)[number]) => p.pitchSimilarityScore,
                },
              ] as const
            ).map((sr) => {
              if (!visibleSeries[sr.key]) return null;
              const polyPts = points
                .map((p, i) => `${getX(i).toFixed(1)},${yOf(sr.getVal(p)).toFixed(1)}`)
                .join(" ");

              return (
                <g key={sr.key}>
                  {points.length >= 2 && (
                    <polyline
                      fill="none"
                      stroke={sr.color}
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={polyPts}
                      className="motion-draw-line"
                      style={{ "--line-len": 900, "--delay": sr.delay } as React.CSSProperties}
                    />
                  )}
                  {points.map((p, i) => {
                    const cx = getX(i);
                    const cy = yOf(sr.getVal(p));
                    const val = sr.getVal(p);
                    const isLatest = i === points.length - 1;
                    return (
                      <g key={`${sr.key}-${p.attemptId || i}`}>
                        {isLatest && (
                          <circle
                            cx={cx}
                            cy={cy}
                            r="6.5"
                            fill="none"
                            stroke={sr.color}
                            strokeWidth="1.5"
                            className="motion-ripple pointer-events-none"
                          />
                        )}
                        <circle
                          cx={cx}
                          cy={cy}
                          r={isLatest ? 5.5 : 4.6}
                          fill={sr.color}
                          className="motion-pop-node cursor-pointer stroke-white dark:stroke-[#0f1420]"
                          strokeWidth={1.8}
                          style={{ "--delay": `${140 + i * 90}ms` } as React.CSSProperties}
                          onMouseMove={(e) =>
                            onShowTooltip(
                              e,
                              `${sr.name} • ${formatShortDate(p.completedAt)}`,
                              `${p.materialName}: ${val.toFixed(1)}đ (TB: ${sr.avg.toFixed(1)}đ)`
                            )
                          }
                          onMouseLeave={onHideTooltip}
                        />
                        {isLatest && (
                          <text
                            x={cx - 10}
                            y={cy - 8}
                            textAnchor="end"
                            fontSize="10"
                            fontWeight="700"
                            className={sr.textCls}
                          >
                            {val.toFixed(1)}đ
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>
              );
            })}

            {points.map((p, i) => {
              const isLatest = i === points.length - 1;
              return (
                <text
                  key={`x-${p.attemptId || i}`}
                  x={getX(i)}
                  y={height - 4}
                  textAnchor={
                    i === 0 && points.length > 1
                      ? "start"
                      : isLatest && points.length > 1
                        ? "end"
                        : "middle"
                  }
                  fontSize="10"
                  fontWeight={isLatest ? "700" : "500"}
                  className={
                    isLatest
                      ? "fill-slate-900 dark:fill-white"
                      : "fill-slate-500 dark:fill-slate-300"
                  }
                >
                  {formatShortDate(p.completedAt)} (L{i + 1})
                </text>
              );
            })}
          </svg>
        )}
      </div>
    </div>
  );
}

function KnowledgeAndVocabArcChart({
  levelsData,
  totalSaved,
  totalMastered,
  selectedLevel,
  onSelectLevel,
  totalSavedWords,
  weeklyHarvestCount,
  topCategoryName,
  topCategoryPercentage,
  series,
  onShowTooltip,
  onHideTooltip,
}: {
  levelsData: Array<{ level: ProficiencyLevelCode; saved: number; mastered: number; coreSummary: string }>;
  totalSaved: number;
  totalMastered: number;
  selectedLevel: ProficiencyLevelCode;
  onSelectLevel: (level: ProficiencyLevelCode) => void;
  totalSavedWords: number;
  weeklyHarvestCount: number;
  topCategoryName: string;
  topCategoryPercentage: number;
  series: Array<{
    dateKey: string;
    shortDay: string;
    dateLabel: string;
    added: number;
    cumulative: number;
    isToday: boolean;
  }>;
  onShowTooltip: (e: React.MouseEvent<SVGElement>, title: string, body: string) => void;
  onHideTooltip: () => void;
}) {
  const selObj = levelsData.find((l) => l.level === selectedLevel) ?? levelsData[2];

  // Setup biểu đồ cột Độ phủ JLPT (bên phải)
  const jlptWidth = 430;
  const jlptHeight = 148;
  const padL = 26;
  const padR = 14;
  const padT = 18;
  const padB = 26;
  const plotW = jlptWidth - padL - padR;
  const plotH = jlptHeight - padT - padB;
  const stepX = plotW / levelsData.length;
  const maxVal = Math.max(3, ...levelsData.map((l) => l.saved));
  const ticks = [0, Math.ceil(maxVal / 3), Math.ceil((2 * maxVal) / 3), maxVal];

  // Setup biểu đồ đường Từ mới tích lũy 7 ngày (bên trái)
  const vocabWidth = 430;
  const vocabHeight = 148;
  const maxY = Math.max(5, totalSavedWords, ...series.map((d) => d.cumulative));
  const yOf = (val: number) => 118 - (val / maxY) * 90;
  const xOf = (i: number) => 38 + i * 60;
  const polyPts = series.map((d, i) => `${xOf(i)},${yOf(d.cumulative).toFixed(1)}`).join(" ");
  const areaD =
    `M ${xOf(0)},118 ` +
    series.map((d, i) => `L ${xOf(i)},${yOf(d.cumulative).toFixed(1)}`).join(" ") +
    ` L ${xOf(series.length - 1)},118 Z`;

  return (
    <div className="space-y-3">
      {/* Hàng badge tổng hợp Từ mới + Độ phủ JLPT */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-2 text-slate-600 dark:text-slate-300">
          <span className="rounded-lg border border-slate-200/90 dark:border-white/10 bg-white/90 dark:bg-black/30 px-2.5 py-0.5">
            Từ mới: <strong className="text-blue-600 dark:text-[#78a9ee]">{totalSavedWords} từ</strong>
          </span>
          <span className="rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold bg-blue-500/12 text-blue-700 dark:bg-[#78a9ee]/20 dark:text-[#a6c8f7]">
            +{weeklyHarvestCount} (7 ngày)
          </span>
          <span className="rounded-lg border border-slate-200/90 dark:border-white/10 bg-white/90 dark:bg-black/30 px-2.5 py-0.5">
            Chủ đạo: <strong className="text-slate-900 dark:text-white">{topCategoryName}</strong>{" "}
            <span className="text-blue-600 dark:text-[#78a9ee]">({topCategoryPercentage}%)</span>
          </span>
          <span className="rounded-lg border border-slate-200/90 dark:border-white/10 bg-white/90 dark:bg-black/30 px-2.5 py-0.5 text-slate-700 dark:text-slate-200">
            <strong className="text-blue-600 dark:text-[#78a9ee]">{selObj.level}:</strong>{" "}
            {selObj.saved} đơn vị • {selObj.coreSummary}
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-slate-200/90 dark:border-white/10 bg-white/90 dark:bg-black/30 p-0.5">
          {levelsData.map((l) => {
            const isSel = l.level === selectedLevel;
            return (
              <button
                key={l.level}
                type="button"
                onClick={() => onSelectLevel(l.level)}
                className={cn(
                  "rounded-lg px-2.5 py-0.5 text-[11px] font-bold transition cursor-pointer",
                  isSel
                    ? "bg-blue-600 dark:bg-[#78a9ee] text-white dark:text-slate-950 shadow"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                {l.level}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2 biểu đồ song song: Trái (Từ mới 7 ngày) + Phải (Độ phủ JLPT N5 → N1) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Trái: Tăng trưởng từ mới 7 ngày */}
        <div className="lg:col-span-6 rounded-xl border border-slate-200/90 dark:border-white/[0.07] bg-white/80 dark:bg-black/25 p-3">
          <div className="flex items-center justify-between mb-1 text-[10.5px] text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              Từ mới tích lũy (7 ngày)
            </span>
            <span>{totalSavedWords} từ</span>
          </div>
          <svg viewBox={`0 0 ${vocabWidth} ${vocabHeight}`} className="w-full h-[132px] overflow-visible">
            <line
              x1="24"
              y1="28"
              x2={vocabWidth - 14}
              y2="28"
              className="stroke-slate-200 dark:stroke-white/[0.07]"
              strokeDasharray="3 3"
            />
            <text x="16" y="32" textAnchor="end" fontSize="10" className="fill-slate-500 dark:fill-slate-400">
              {maxY}
            </text>
            <line
              x1="24"
              y1="118"
              x2={vocabWidth - 14}
              y2="118"
              className="stroke-slate-300 dark:stroke-white/[0.16]"
            />
            <text x="16" y="122" textAnchor="end" fontSize="10" className="fill-slate-500 dark:fill-slate-400">
              0
            </text>

            <path className="motion-area-fade" d={areaD} fill="#78a9ee" fillOpacity={0.12} />
            <polyline
              fill="none"
              stroke="#78a9ee"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="motion-draw-line"
              style={{ "--line-len": 600, "--delay": "70ms" } as React.CSSProperties}
              points={polyPts}
            />

            {series.map((d, i) => {
              const x = xOf(i);
              const y = yOf(d.cumulative);
              return (
                <g
                  key={d.dateKey}
                  className="cursor-pointer"
                  onMouseMove={(e) =>
                    onShowTooltip(
                      e,
                      `${d.shortDay} (${d.dateLabel})`,
                      `Tổng từ mới tích lũy: ${d.cumulative} từ (+${d.added} trong ngày)`
                    )
                  }
                  onMouseLeave={onHideTooltip}
                >
                  {d.isToday && (
                    <circle
                      cx={x}
                      cy={y}
                      r="7"
                      fill="none"
                      stroke="#78a9ee"
                      strokeWidth="1.5"
                      className="motion-ripple"
                    />
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={d.isToday ? 5.5 : 4}
                    fill="#78a9ee"
                    strokeWidth="2"
                    className="motion-pop-node stroke-white dark:stroke-[#0f1420]"
                    style={{ "--delay": `${140 + i * 55}ms` } as React.CSSProperties}
                  />
                  <text
                    x={x}
                    y={y - 9}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    className="fill-blue-600 dark:fill-[#a6c8f7]"
                  >
                    {d.cumulative}
                  </text>
                  <text
                    x={x}
                    y="138"
                    textAnchor="middle"
                    fontSize="9.5"
                    className={
                      d.isToday
                        ? "fill-slate-900 dark:fill-white font-semibold"
                        : "fill-slate-500 dark:fill-slate-400"
                    }
                  >
                    {d.shortDay} ({d.dateLabel})
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Phải: Độ phủ JLPT N5 -> N1 */}
        <div className="lg:col-span-6 rounded-xl border border-slate-200/90 dark:border-white/[0.07] bg-white/80 dark:bg-black/25 p-3">
          <div className="flex items-center justify-between mb-1 text-[10.5px] text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              Độ phủ theo cấp độ N5 → N1
            </span>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-xs bg-[#78a9ee]" />
                Đã lưu: <strong className="text-slate-900 dark:text-white">{totalSaved}</strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-xs bg-[#7ed957]" />
                Thành thạo: <strong className="text-slate-900 dark:text-white">{totalMastered}</strong>
              </span>
            </div>
          </div>
          <svg viewBox={`0 0 ${jlptWidth} ${jlptHeight}`} className="w-full h-[132px] overflow-visible">
            {Array.from(new Set(ticks)).map((tick) => {
              const y = padT + plotH - (tick / maxVal) * plotH;
              return (
                <g key={tick}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={jlptWidth - padR}
                    y2={y}
                    className={
                      tick === 0
                        ? "stroke-slate-300 dark:stroke-white/[0.16]"
                        : "stroke-slate-200 dark:stroke-white/[0.07]"
                    }
                    strokeDasharray={tick > 0 ? "4 4" : undefined}
                  />
                  <text
                    x={padL - 8}
                    y={y + 3}
                    textAnchor="end"
                    fontSize="10"
                    className="fill-slate-500 dark:fill-slate-400"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {levelsData.map((item, idx) => {
              const cx = padL + stepX * idx + stepX / 2;
              const isSel = item.level === selectedLevel;
              const savedH = item.saved > 0 ? Math.max(16, (item.saved / maxVal) * plotH) : 6;
              const masterH = item.mastered > 0 ? Math.max(12, (item.mastered / maxVal) * plotH) : 6;
              const barW = 18;

              return (
                <g
                  key={item.level}
                  className="cursor-pointer"
                  onClick={() => onSelectLevel(item.level)}
                  onMouseMove={(e) =>
                    onShowTooltip(
                      e,
                      `Độ phủ ${item.level}`,
                      `Đã lưu: ${item.saved} • Thành thạo: ${item.mastered} • ${item.coreSummary}`
                    )
                  }
                  onMouseLeave={onHideTooltip}
                >
                  <rect
                    x={cx - barW - 2}
                    y={padT + plotH - savedH}
                    width={barW}
                    height={savedH}
                    rx="5"
                    className={cn(
                      "motion-bar-y",
                      item.saved > 0
                        ? isSel
                          ? "fill-blue-500 dark:fill-[#78a9ee]"
                          : "fill-blue-400/55 dark:fill-[#78a9ee]/45"
                        : "fill-slate-200 dark:fill-white/[0.08]"
                    )}
                    style={{ "--delay": `${idx * 70}ms` } as React.CSSProperties}
                  />
                  <rect
                    x={cx + 2}
                    y={padT + plotH - masterH}
                    width={barW}
                    height={masterH}
                    rx="5"
                    className={cn(
                      "motion-bar-y",
                      item.mastered > 0
                        ? "fill-emerald-500 dark:fill-[#7ed957]"
                        : "fill-emerald-500/20 dark:fill-[#7ed957]/18"
                    )}
                    style={{ "--delay": `${idx * 70 + 50}ms` } as React.CSSProperties}
                  />
                  {item.saved > 0 && (
                    <text
                      x={cx - barW / 2 - 2}
                      y={padT + plotH - savedH - 5}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="800"
                      className={
                        isSel
                          ? "fill-blue-600 dark:fill-[#78a9ee]"
                          : "fill-slate-600 dark:fill-slate-300"
                      }
                    >
                      {item.saved}
                    </text>
                  )}
                  <text
                    x={cx}
                    y={padT + plotH + 17}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight={isSel ? "800" : "600"}
                    className={
                      isSel
                        ? "fill-blue-600 dark:fill-[#a6c8f7]"
                        : "fill-slate-500 dark:fill-slate-400"
                    }
                  >
                    {item.level}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </div>
  );
}

function renderUsageFeatureIcon(iconType: UsageIconType, color: string) {
  if (iconType === "video") return <Video className="w-3.5 h-3.5 shrink-0" style={{ color }} />;
  if (iconType === "quiz") return <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color }} />;
  if (iconType === "material") return <FileText className="w-3.5 h-3.5 shrink-0" style={{ color }} />;
  if (iconType === "audio") return <AudioLines className="w-3.5 h-3.5 shrink-0" style={{ color }} />;
  return <Bot className="w-3.5 h-3.5 shrink-0" style={{ color }} />;
}

function SubscriptionUsageCard({
  usage,
  fallbackLabel,
  fallbackUnit,
  fallbackColor,
  fallbackIcon,
}: {
  usage: SubscriptionUsageItem | null;
  fallbackLabel: string;
  fallbackUnit: string;
  fallbackColor: string;
  fallbackIcon: UsageIconType;
}) {
  if (!usage) {
    return (
      <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.025] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 min-w-0">
            {renderUsageFeatureIcon(fallbackIcon, fallbackColor)}
            <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
              {fallbackLabel}
            </span>
          </div>
          <span className="font-mono text-[11px] font-bold text-slate-400 shrink-0">
            0 / 0 <span className="text-[10px] font-normal">{fallbackUnit}</span>
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-slate-200/80 dark:bg-white/10" />
        <div className="flex items-center justify-between text-[10.5px] text-slate-400">
          <span>Chưa kích hoạt gói hôm nay</span>
          <Link href="/subscription" className="text-pink-600 dark:text-[#ff7ea8] font-semibold hover:underline">
            Xem gói
          </Link>
        </div>
      </div>
    );
  }

  const meta = getUsageFeatureMeta(usage);
  const maxVal = Math.max(0, usage.maxValue || 0);
  const usedVal = Math.max(0, usage.usedValue || 0);
  const pct = maxVal > 0 ? Math.min(100, Math.round((usedVal / maxVal) * 100)) : 0;
  const isOver = usage.isOverLimit || (maxVal > 0 && usedVal >= maxVal);
  const isWarn = !isOver && pct >= 80;
  const remaining = Math.max(0, maxVal - usedVal);
  const barColor = isOver ? "#f43f5e" : isWarn ? "#ffd11a" : meta.color;

  return (
    <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-white/[0.03] p-3 space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 min-w-0">
          {renderUsageFeatureIcon(meta.icon, meta.color)}
          <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
            {meta.label}
          </span>
        </div>
        <span className="font-mono text-[11px] font-bold text-slate-900 dark:text-white shrink-0">
          {usedVal.toLocaleString("vi-VN")} / {maxVal.toLocaleString("vi-VN")}{" "}
          <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400">
            {meta.unit}
          </span>
        </span>
      </div>

      <div className="h-2 w-full rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden">
        <div
          className="motion-bar-x h-full rounded-full"
          style={{ width: `${pct}%`, backgroundColor: barColor }}
        />
      </div>

      <div className="flex items-center justify-between text-[10.5px] text-slate-500 dark:text-slate-400">
        <span>
          {isOver
            ? "Đã đạt giới hạn hôm nay"
            : `Còn lại ${remaining.toLocaleString("vi-VN")} ${meta.unit}`}
        </span>
        <span
          className={cn(
            "font-semibold tabular-nums",
            isOver
              ? "text-rose-600 dark:text-rose-400"
              : isWarn
                ? "text-amber-600 dark:text-[#ffd11a]"
                : "text-slate-700 dark:text-slate-200"
          )}
        >
          {pct}%
        </span>
      </div>
    </div>
  );
}

function SrsQuizCompactCard({
  dueCount,
  totalCards,
  masteredCount,
  retentionPct,
  quizScore,
  quizCount,
  dueItems,
}: {
  dueCount: number;
  totalCards: number;
  masteredCount: number;
  retentionPct: number;
  quizScore: number;
  quizCount: number;
  dueItems: SrsItemDto[];
}) {
  const donutR = 30;
  const donutC = 2 * Math.PI * donutR;
  const ratio = totalCards > 0 ? dueCount / totalCards : 0;
  const dueOffset = donutC * (1 - ratio);
  const duePreviewItems = dueItems.slice(0, 4);

  return (
    <div className="space-y-2.5">
      {/* Top row: SRS donut + Quiz / Retention progress bars */}
      <div className="flex items-center gap-3">
        <div className="relative flex shrink-0 items-center justify-center">
          <svg width="74" height="74" viewBox="0 0 76 76" className="-rotate-90">
            <circle
              cx="38"
              cy="38"
              r={donutR}
              fill="none"
              className="stroke-slate-200 dark:stroke-white/[0.08]"
              strokeWidth="8"
            />
            <circle
              cx="38"
              cy="38"
              r={donutR}
              fill="none"
              stroke="#ffd11a"
              strokeWidth="8"
              strokeDasharray={donutC.toFixed(1)}
              strokeLinecap="round"
              className="motion-donut-sweep"
              style={
                {
                  "--donut-c": donutC.toFixed(1),
                  "--donut-target": dueOffset.toFixed(1),
                } as React.CSSProperties
              }
            />
          </svg>
          <div className="absolute text-center">
            <div className="text-xs font-extrabold text-amber-600 dark:text-[#ffd11a] leading-none">
              {dueCount}/{totalCards}
            </div>
            <div className="text-[9px] text-slate-500 dark:text-slate-300 mt-0.5">đến hạn</div>
          </div>
        </div>

        <div className="flex-1 min-w-0 space-y-2 text-[11px]">
          <div>
            <div className="flex justify-between mb-0.5">
              <span className="text-slate-700 dark:text-slate-200 truncate">
                Quiz ({quizCount} bài)
              </span>
              <strong className="text-emerald-600 dark:text-[#7ed957] shrink-0">
                {quizCount > 0 ? `${quizScore}%` : "--"}
              </strong>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden">
              <div
                className="motion-bar-x h-full rounded-full bg-[#7ed957]"
                style={{ width: `${quizCount > 0 ? quizScore : 0}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between mb-0.5">
              <span className="text-slate-700 dark:text-slate-200 truncate">
                Độ nhớ SRS ({masteredCount}/{totalCards} thạo)
              </span>
              <strong className="text-amber-600 dark:text-[#ffd11a] shrink-0">{retentionPct}%</strong>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden">
              <div
                className="motion-bar-x h-full rounded-full bg-[#ffd11a]"
                style={{ width: `${retentionPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom row: Due word chips */}
      {duePreviewItems.length > 0 && (
        <div className="grid grid-cols-2 gap-1.5">
          {duePreviewItems.map((item, idx) => (
            <Link
              key={item.id || idx}
              href="/srs"
              title={`${item.expression}${item.reading ? `【${item.reading}】` : ""} — ${item.meaning}`}
              className="flex items-center justify-between gap-1 rounded-lg border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-white/[0.04] hover:border-amber-400/70 dark:hover:border-[#ffd11a]/60 px-2 py-1 transition-colors"
            >
              <span className="font-japanese text-[11px] font-bold text-slate-900 dark:text-white truncate">
                {item.expression}
              </span>
              {item.jlptLevel && (
                <span className="shrink-0 rounded px-1 text-[9px] font-bold bg-amber-500/15 text-amber-800 dark:bg-[#ffd11a]/20 dark:text-[#ffd11a]">
                  {item.jlptLevel}
                </span>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function JlptCoverageCompactCard({
  levelsData,
  totalSaved,
  totalMastered,
  selectedLevel,
  onSelectLevel,
  onShowTooltip,
  onHideTooltip,
}: {
  levelsData: Array<{ level: ProficiencyLevelCode; saved: number; mastered: number; coreSummary: string }>;
  totalSaved: number;
  totalMastered: number;
  selectedLevel: ProficiencyLevelCode;
  onSelectLevel: (level: ProficiencyLevelCode) => void;
  onShowTooltip: (e: React.MouseEvent<SVGElement>, title: string, body: string) => void;
  onHideTooltip: () => void;
}) {
  const selObj = levelsData.find((l) => l.level === selectedLevel) ?? levelsData[2];
  const jlptWidth = 340;
  const jlptHeight = 114;
  const padL = 22;
  const padR = 8;
  const padT = 14;
  const padB = 22;
  const plotW = jlptWidth - padL - padR;
  const plotH = jlptHeight - padT - padB;
  const stepX = plotW / levelsData.length;
  const maxVal = Math.max(3, ...levelsData.map((l) => l.saved));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-1.5 flex-wrap">
        <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100">
          Độ phủ JLPT (N5 → N1)
        </span>
        <div className="flex items-center gap-0.5 rounded-lg border border-slate-200/90 dark:border-white/10 bg-white/90 dark:bg-black/30 p-0.5">
          {levelsData.map((l) => {
            const isSel = l.level === selectedLevel;
            return (
              <button
                key={l.level}
                type="button"
                onClick={() => onSelectLevel(l.level)}
                className={cn(
                  "rounded-md px-1.5 py-0.5 text-[10px] font-bold transition cursor-pointer",
                  isSel
                    ? "bg-blue-600 dark:bg-[#78a9ee] text-white dark:text-slate-950 shadow-2xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                {l.level}
              </button>
            );
          })}
        </div>
      </div>

      <svg viewBox={`0 0 ${jlptWidth} ${jlptHeight}`} className="w-full h-[106px] overflow-visible">
        <line
          x1={padL}
          y1={padT + plotH}
          x2={jlptWidth - padR}
          y2={padT + plotH}
          className="stroke-slate-300 dark:stroke-white/[0.16]"
        />
        <line
          x1={padL}
          y1={padT}
          x2={jlptWidth - padR}
          y2={padT}
          className="stroke-slate-200 dark:stroke-white/[0.07]"
          strokeDasharray="3 3"
        />
        <text x={padL - 5} y={padT + 3} textAnchor="end" fontSize="9" className="fill-slate-400">
          {maxVal}
        </text>
        <text x={padL - 5} y={padT + plotH + 3} textAnchor="end" fontSize="9" className="fill-slate-400">
          0
        </text>

        {levelsData.map((item, idx) => {
          const cx = padL + stepX * idx + stepX / 2;
          const isSel = item.level === selectedLevel;
          const savedH = item.saved > 0 ? Math.max(12, (item.saved / maxVal) * plotH) : 4;
          const masterH = item.mastered > 0 ? Math.max(10, (item.mastered / maxVal) * plotH) : 4;
          const barW = 13;

          return (
            <g
              key={item.level}
              className="cursor-pointer"
              onClick={() => onSelectLevel(item.level)}
              onMouseMove={(e) =>
                onShowTooltip(
                  e,
                  `Độ phủ ${item.level}`,
                  `Đã lưu: ${item.saved} • Thành thạo: ${item.mastered} • ${item.coreSummary}`
                )
              }
              onMouseLeave={onHideTooltip}
            >
              <rect
                x={cx - barW - 1.5}
                y={padT + plotH - savedH}
                width={barW}
                height={savedH}
                rx="4"
                className={cn(
                  "motion-bar-y",
                  item.saved > 0
                    ? isSel
                      ? "fill-blue-500 dark:fill-[#78a9ee]"
                      : "fill-blue-400/55 dark:fill-[#78a9ee]/45"
                    : "fill-slate-200 dark:fill-white/[0.08]"
                )}
              />
              <rect
                x={cx + 1.5}
                y={padT + plotH - masterH}
                width={barW}
                height={masterH}
                rx="4"
                className={cn(
                  "motion-bar-y",
                  item.mastered > 0
                    ? "fill-emerald-500 dark:fill-[#7ed957]"
                    : "fill-emerald-500/20 dark:fill-[#7ed957]/18"
                )}
              />
              <text
                x={cx}
                y={padT + plotH + 14}
                textAnchor="middle"
                fontSize="10"
                fontWeight={isSel ? "800" : "600"}
                className={isSel ? "fill-blue-600 dark:fill-[#a6c8f7]" : "fill-slate-500 dark:fill-slate-400"}
              >
                {item.level}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex items-center justify-between gap-2 text-[10.5px] text-slate-500 dark:text-slate-400">
        <span className="truncate">
          <strong className="text-blue-600 dark:text-[#78a9ee]">{selObj.level}:</strong> {selObj.saved} đơn vị
        </span>
        <span className="shrink-0">
          Lưu: <strong className="text-slate-800 dark:text-white">{totalSaved}</strong> • Thạo:{" "}
          <strong className="text-emerald-600 dark:text-[#7ed957]">{totalMastered}</strong>
        </span>
      </div>
    </div>
  );
}

/**
 * Thay thế dữ liệu trong mục "Học tập qua Video" của Kho video:
 * 1) Video đã học, 2) Video đã đăng, 3) History (có điều hướng xem chi tiết ở /history).
 */
function VideoLearningOverviewWithHistory({
  data,
  historyItems,
}: {
  data: F1DashboardSectionData;
  historyItems: WatchedVideoHistoryItem[];
}) {
  const sortedHistory = useMemo(
    () =>
      [...historyItems].sort(
        (a, b) => new Date(b.lastWatchedAt).getTime() - new Date(a.lastWatchedAt).getTime()
      ),
    [historyItems]
  );

  const recentHistory = sortedHistory.slice(0, 3);

  return (
    <div className="flex-1 flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-indigo-500/10 dark:bg-indigo-500/20 text-[#6366F1] border border-[#6366F1]/20 flex items-center justify-center shrink-0">
            <Tv className="w-3.5 h-3.5 text-[#6366F1]" />
          </span>
          <h2 className="text-sm font-bold text-slate-800 dark:text-[#F8FAFC] tracking-tight truncate">
            Học tập qua Video
          </h2>
        </div>

        <Link
          href="/history"
          className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold bg-[#5B8267]/12 text-[#395342] dark:bg-[#5B8267]/25 dark:text-[#b5dec0] hover:underline shrink-0"
        >
          <span>Xem chi tiết History</span>
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      {/* Hàng 1: Video đã học + Video đã đăng */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {/* 1. Video đã học */}
        <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.07] bg-slate-50/75 dark:bg-black/25 p-3 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
              <BookOpen className="w-3.5 h-3.5 text-purple-500 dark:text-[#c054ff] shrink-0" />
              <span>Video đã học</span>
            </span>
          </div>

          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight">
              {data.exploredVideosCount}
            </span>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              video
            </span>
          </div>

          <div className="flex items-center gap-1 text-[10.5px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/70 dark:border-white/[0.06] truncate">
            <Clock className="w-3 h-3 shrink-0" />
            <span>Lần cuối: {data.lastStudiedDateText}</span>
          </div>
        </div>

        {/* 2. Video đã đăng */}
        <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.07] bg-slate-50/75 dark:bg-black/25 p-3 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
              <Video className="w-3.5 h-3.5 text-pink-500 dark:text-[#ff7ea8] shrink-0" />
              <span>Video đã đăng</span>
            </span>
          </div>

          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight">
              {data.uploadedVideosCount}
            </span>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              video
            </span>
          </div>

          <div className="text-[10.5px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/70 dark:border-white/[0.06]">
            Video cá nhân đã tải lên hệ thống
          </div>
        </div>
      </div>

      {/* Hàng 2: History (Lịch sử đã xem) kéo dài vừa khít phần còn lại của card */}
      <div className="flex-1 rounded-xl border border-slate-200/80 dark:border-white/[0.07] bg-slate-50/75 dark:bg-black/25 p-3 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <History className="w-3.5 h-3.5 text-[#5B8267] dark:text-[#88be96] shrink-0" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Lịch sử xem (History)
            </span>
          </div>
        </div>

        {recentHistory.length === 0 ? (
          <div className="flex-1 rounded-lg border border-dashed border-slate-200 dark:border-white/10 bg-white/60 dark:bg-white/[0.02] p-3 flex flex-col items-center justify-center text-center gap-1.5">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Chưa có lịch sử xem video nào
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Bắt đầu xem video bên dưới để theo dõi tiến độ và từ vựng đã chạm.
            </p>
          </div>
        ) : (
          <div
            className={cn(
              "flex-1 flex flex-col gap-2",
              recentHistory.length >= 3 ? "justify-between" : "justify-start"
            )}
          >
            {recentHistory.map((item) => {
              const isDone = item.watchCoveragePercent >= 90;
              return (
                <div
                  key={item.videoId}
                  className={cn(
                    "rounded-lg border border-slate-200/80 dark:border-white/[0.07] bg-white/95 dark:bg-white/[0.03] hover:border-[#5B8267]/50 p-2.5 flex items-center gap-2.5 transition-colors group",
                    recentHistory.length >= 3 && "flex-1"
                  )}
                >
                  <Link
                    href={`/watch/${item.videoId}`}
                    className="relative w-16 h-10 rounded-md overflow-hidden bg-slate-900 shrink-0"
                    title={`Tiếp tục xem ${item.title}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.thumbnail}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-85 group-hover:opacity-100 transition-opacity">
                      <Play className="w-3.5 h-3.5 text-white fill-white" />
                    </span>
                  </Link>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/watch/${item.videoId}`}
                        className="text-xs font-bold text-slate-800 dark:text-slate-100 hover:text-[#5B8267] dark:hover:text-[#88be96] truncate transition-colors"
                      >
                        {item.title}
                      </Link>
                      <span
                        className={cn(
                          "shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                          isDone
                            ? "bg-[#5B8267]/15 text-[#395342] dark:bg-[#5B8267]/30 dark:text-[#b5dec0]"
                            : "bg-amber-500/12 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
                        )}
                      >
                        {isDone ? `Hoàn thành ${item.watchCoveragePercent}%` : `${item.watchCoveragePercent}%`}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[10.5px] text-slate-500 dark:text-slate-400">
                      <span className="truncate">
                        {item.lastWatchedAtFormatted} • Chạm{" "}
                        <strong className="text-slate-700 dark:text-slate-200">
                          {item.encounteredUnitsCount}/{item.totalLearningUnitsCount}
                        </strong>{" "}
                        từ
                      </span>
                      <Link
                        href="/history"
                        className="shrink-0 font-semibold text-[#5B8267] dark:text-[#88be96] hover:underline"
                      >
                        Chi tiết →
                      </Link>
                    </div>

                    <div className="w-full h-1 rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#5B8267] dark:bg-[#7ed957]"
                        style={{ width: `${Math.min(100, Math.max(0, item.watchCoveragePercent))}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
