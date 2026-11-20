import type { Metadata } from "next";
import { CuratorDashboardClient } from "@/components/curator/analytics/curator-dashboard-client";

export const metadata: Metadata = {
  title: "Thống kê số liệu & Kiểm định | Rakushu Curator",
  description:
    "Trung tâm thống kê số liệu kiểm định phụ đề Whisper, xử lý báo cáo phụ đề và chuẩn hóa ngân hàng câu hỏi SRS trên Rakushu.",
};

export default function CuratorDashboardPage() {
  return <CuratorDashboardClient />;
}
