import type { Metadata } from "next";
import { LearnerDashboardClient } from "@/components/analytics/learner-dashboard-client";

export const metadata: Metadata = {
  title: "Trang thống kê | Rakushu",
  description:
    "Theo dõi tiến độ SRS, độ phủ kiến thức N5-N1, hiệu suất Quiz, Shadowing và hạn mức gói học trên Rakushu.",
};

export default function LearnerStatisticsPage() {
  return <LearnerDashboardClient />;
}
