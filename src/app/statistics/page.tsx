import { Suspense } from "react";
import { LearnerDashboardClient } from "@/components/analytics/learner-dashboard-client";
import { LearnerDashboardSkeleton } from "@/components/analytics/learner-dashboard-skeleton";

export default function LearnerStatisticsPage() {
  return (
    <Suspense fallback={<LearnerDashboardSkeleton />}>
      <LearnerDashboardClient />
    </Suspense>
  );
}
