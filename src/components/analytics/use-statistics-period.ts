"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { AnalyticsPeriodDays } from "@/types/learner-analytics";

export function useStatisticsPeriod(defaultDays?: AnalyticsPeriodDays) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const raw = params.get("days");
  const days = raw === "7" ? 7 : raw === "30" ? 30 : raw === "90" ? 90
    : raw === "all" ? undefined : defaultDays;

  function setDays(next: AnalyticsPeriodDays | undefined) {
    const query = new URLSearchParams(params.toString());
    query.set("days", next?.toString() ?? "all");
    router.replace(`${pathname}?${query}`, { scroll: false });
  }

  return { days, setDays, backHref: days ? `/statistics?days=${days}` : "/statistics" };
}
