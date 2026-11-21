import Link from "next/link";
import { ArrowLeft, BarChart3, HelpCircle } from "lucide-react";
import { QuizQuestionTypeAnalytics } from "@/components/analytics/quiz";

export default function QuizStatisticsPage() {
  return (
    <div className="w-full flex-1 flex flex-col space-y-3 pb-2 pt-1 text-[#2D3436] dark:text-slate-100 min-h-0 h-full">
      {/* Navigation Breadcrumb & Header */}
      <div className="space-y-1.5 shrink-0">
        <Link
          href="/statistics"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#5B8267] dark:hover:text-emerald-400 transition-colors py-0.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Quay lại Thống kê tổng quan</span>
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#2D3436] dark:text-slate-100 flex items-center gap-2.5">
            <span className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-[#5B8267] dark:text-emerald-400">
              <BarChart3 className="w-5 h-5" />
            </span>
            <span>Phân tích Hiệu suất 7 Dạng câu hỏi Quiz</span>
          </h1>
        </div>
      </div>

      {/* 2 Khối giao diện: Bảng tổng hợp 7 dạng (Khối 1) + Bảng từ vựng chứng minh (Khối 2) */}
      <div className="flex-1 min-h-0 w-full flex flex-col h-full">
        <QuizQuestionTypeAnalytics />
      </div>
    </div>
  );
}
