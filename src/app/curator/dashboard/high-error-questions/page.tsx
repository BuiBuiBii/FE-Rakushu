import React, { Suspense } from "react";
import type { Metadata } from "next";
import {
  HighErrorQuestionsClient,
  HighErrorQuestionsSkeleton,
} from "@/components/curator/dashboard/HighErrorQuestionsClient";

export const metadata: Metadata = {
  title: "Câu hỏi hay làm sai (Curator Analytics) | Rakushu",
  description:
    "Danh sách chi tiết các câu hỏi Quiz có tỷ lệ học viên trả lời sai cao, hỗ trợ lọc theo cấp độ JLPT, dạng câu hỏi và ngưỡng lượt làm tối thiểu.",
};

export default function CuratorHighErrorQuestionsPage() {
  return (
    <Suspense fallback={<HighErrorQuestionsSkeleton />}>
      <HighErrorQuestionsClient />
    </Suspense>
  );
}
 