"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Video,
  Filter,
} from "lucide-react";

interface IssueReport {
  id: string;
  category: "subtitle" | "audio" | "video" | "feature" | "other";
  categoryLabel: string;
  title: string;
  description: string;
  videoTitle?: string;
  timestamp?: string;
  status: "pending" | "investigating" | "resolved";
  createdAt: string;
  curatorReply?: string;
}

const MOCK_ISSUES: IssueReport[] = [
  {
    id: "iss-1",
    category: "subtitle",
    categoryLabel: "Lỗi phụ đề & Dịch thuật",
    title: "Lệch timestamp phụ đề câu thoại tiếng Nhật ở phút 02:15",
    description: "Câu thoại '君のことが好き' xuất hiện trễ hơn âm thanh khoảng 400ms trong video Anime Jujutsu Kaisen.",
    videoTitle: "Hội thoại Anime & Tiếng lóng đời thường",
    timestamp: "02:15",
    status: "resolved",
    createdAt: "2 ngày trước",
    curatorReply: "Curator đã kiểm định và hiệu chỉnh lại timestamp khớp với âm thanh gốc. Cảm ơn bạn!",
  },
  {
    id: "iss-2",
    category: "audio",
    categoryLabel: "Lỗi âm thanh & Phát âm AI",
    title: "Phát âm từ '気まずい' ở tốc độ 1.0x chưa tự nhiên",
    description: "Âm nối giữa 'き' và 'ま' nghe bị ngắt đoạn nhẹ khi luyện phát âm câu này.",
    videoTitle: "Vlog đời sống Tokyo & Giao tiếp thực tế",
    timestamp: "04:30",
    status: "investigating",
    createdAt: "Hôm qua",
    curatorReply: "Đội ngũ chuyên môn ngôn ngữ đang tái hiện và tinh chỉnh trọng âm audio.",
  },
  {
    id: "iss-3",
    category: "feature",
    categoryLabel: "Đề xuất tính năng mới",
    title: "Thêm chế độ ẩn phiên âm Romaji hoàn toàn khi xem video",
    description: "Mong Rakushu có tùy chọn ẩn luôn chữ Romaji để học viên chỉ tập trung vào Kanji và Hiragana.",
    status: "pending",
    createdAt: "Vừa xong",
    curatorReply: "Đội ngũ sản phẩm đã tiếp nhận đề xuất để xem xét đưa vào bản cập nhật tới.",
  },
];

export default function IssuesPage() {
  const [issues] = useState<IssueReport[]>(MOCK_ISSUES);
  const [activeFilter, setActiveFilter] = useState<"all" | "pending" | "investigating" | "resolved">("all");

  const filteredIssues = issues.filter((iss) => {
    if (activeFilter === "all") return true;
    return iss.status === activeFilter;
  });

  return (
    <div className="w-full space-y-7 pb-12 pt-4">
      {/* 1. Header Hero */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200/90 dark:border-slate-800 p-6 md:p-8 shadow-sm">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#5B8267]/10 text-[#5B8267] text-xs font-bold">
            <AlertCircle className="w-4 h-4" />
            <span>Trung tâm Phản hồi &amp; Trợ giúp</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white">
            Báo cáo Sự cố &amp; Góp ý (Issues)
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
            Theo dõi tiến độ xử lý và phản hồi các sự cố về phụ đề, âm thanh, video và các đề xuất cải tiến hệ thống Rakushu.
          </p>
        </div>
      </div>

      {/* 2. Lịch sử báo cáo sự cố & phản hồi */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-200/90 dark:border-slate-800 p-3.5 shadow-sm">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Lịch sử phản hồi ({filteredIssues.length})
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: "all", label: "Tất cả" },
              { id: "pending", label: "Chờ xử lý" },
              { id: "investigating", label: "Đang kiểm tra" },
              { id: "resolved", label: "Đã xong" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveFilter(f.id as typeof activeFilter)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeFilter === f.id
                    ? "bg-[#5B8267] text-white shadow-2xs"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3.5">
          {filteredIssues.map((issue) => {
            const statusConfig = {
              resolved: {
                label: "Đã giải quyết",
                badgeClass: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
                icon: CheckCircle2,
              },
              investigating: {
                label: "Đang kiểm tra",
                badgeClass: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800",
                icon: Clock,
              },
              pending: {
                label: "Đã tiếp nhận",
                badgeClass: "bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800",
                icon: Clock,
              },
            }[issue.status];

            const StatusIcon = statusConfig.icon;

            return (
              <div
                key={issue.id}
                className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200/90 dark:border-slate-800 p-5 space-y-3 transition-all hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                        {issue.categoryLabel}
                      </span>
                      {issue.timestamp && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-50 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">
                          ⏱ {issue.timestamp}
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400">{issue.createdAt}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                      {issue.title}
                    </h3>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border shrink-0 ${statusConfig.badgeClass}`}
                  >
                    <StatusIcon className="w-3 h-3" />
                    <span>{statusConfig.label}</span>
                  </span>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50/60 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                  {issue.description}
                </p>

                {issue.videoTitle && (
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-medium">Video: {issue.videoTitle}</span>
                  </div>
                )}

                {issue.curatorReply && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs bg-emerald-50/50 dark:bg-emerald-950/20 p-3 rounded-xl border border-emerald-200/50 dark:border-emerald-800/50 space-y-1">
                    <div className="font-bold text-emerald-800 dark:text-emerald-300 text-[11px] flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Phản hồi từ đội ngũ Rakushu:</span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">
                      {issue.curatorReply}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
