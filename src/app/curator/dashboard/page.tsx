import type { Metadata } from "next";
import { Suspense } from "react";
import { CuratorDashboardClient } from "@/components/curator/dashboard/CuratorDashboardClient";
import { CuratorDashboardSkeleton } from "@/components/curator/dashboard/CuratorDashboardSkeleton";

export const metadata: Metadata = {
  title: "Thống kê số liệu kiểm định ngôn ngữ (Curator Analytics) | Rakushu",
  description:
    "Trung tâm phân tích số liệu kiểm định phụ đề Whisper, thích ứng từ mới OOV, tỷ lệ giải quyết sự cố và độ phủ ngân hàng câu hỏi SRS trên Rakushu.",
};

export default function CuratorDashboardPage() {
  return (
    <Suspense fallback={<CuratorDashboardSkeleton />}>
      <CuratorDashboardClient />
    </Suspense>
  );
}
 