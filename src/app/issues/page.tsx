"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  MessageSquarePlus,
  CheckCircle2,
  Clock,
  Send,
  HelpCircle,
  Video,
  FileQuestion,
  Headphones,
  Sparkles,
  ArrowRight,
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
    curatorReply: "Đã chuyển yêu cầu sang nhóm phát triển sản phẩm để đưa vào bản cập nhật tới.",
  },
];

export default function IssuesPage() {
  const [issues, setIssues] = useState<IssueReport[]>(MOCK_ISSUES);
  const [activeFilter, setActiveFilter] = useState<"all" | "pending" | "investigating" | "resolved">("all");

  // Form states
  const [category, setCategory] = useState<IssueReport["category"]>("subtitle");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [videoTitle, setVideoTitle] = useState("");
  const [timestamp, setTimestamp] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    const categoryLabels: Record<IssueReport["category"], string> = {
      subtitle: "Lỗi phụ đề & Dịch thuật",
      audio: "Lỗi âm thanh & Phát âm AI",
      video: "Lỗi phát video & Hình ảnh",
      feature: "Đề xuất tính năng mới",
      other: "Vấn đề khác",
    };

    const newIssue: IssueReport = {
      id: `iss-${Date.now()}`,
      category,
      categoryLabel: categoryLabels[category],
      title: title.trim(),
      description: description.trim(),
      videoTitle: videoTitle.trim() || undefined,
      timestamp: timestamp.trim() || undefined,
      status: "pending",
      createdAt: "Vừa xong",
    };

    setIssues([newIssue, ...issues]);
    setTitle("");
    setDescription("");
    setVideoTitle("");
    setTimestamp("");

    setToastMessage("Cảm ơn bạn! Báo cáo sự cố đã được gửi tới đội ngũ Rakushu.");
    setTimeout(() => setToastMessage(null), 3500);
  };

  const filteredIssues = issues.filter((iss) => {
    if (activeFilter === "all") return true;
    return iss.status === activeFilter;
  });

  return (
    <div className="w-full space-y-7 pb-12 pt-4">
      {/* 1. Header Hero */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200/90 dark:border-slate-800 p-6 md:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#5B8267]/10 text-[#5B8267] text-xs font-bold">
              <AlertCircle className="w-4 h-4" />
              <span>Trung tâm Phản hồi &amp; Trợ giúp</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white">
              Báo cáo Sự cố &amp; Góp ý (Issues)
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
              Bạn phát hiện lỗi dịch phụ đề, âm thanh phát âm chưa chuẩn hoặc muốn đóng góp ý tưởng cải tiến? Hãy gửi cho chúng tôi để được xử lý nhanh nhất.
            </p>
          </div>

          {/* Quick Stats Pill */}
          <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shrink-0">
            <div className="text-center px-3 border-r border-slate-200 dark:border-slate-700">
              <div className="text-lg font-black text-[#5B8267]">
                {issues.filter((i) => i.status === "resolved").length}
              </div>
              <div className="text-[11px] font-semibold text-slate-500">Đã giải quyết</div>
            </div>
            <div className="text-center px-3 border-r border-slate-200 dark:border-slate-700">
              <div className="text-lg font-black text-amber-500">
                {issues.filter((i) => i.status === "investigating" || i.status === "pending").length}
              </div>
              <div className="text-[11px] font-semibold text-slate-500">Đang xử lý</div>
            </div>
            <div className="text-center px-3">
              <div className="text-lg font-black text-slate-700 dark:text-slate-300">&lt; 24h</div>
              <div className="text-[11px] font-semibold text-slate-500">Phản hồi</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        {/* 2. Left Column: Form gửi báo cáo sự cố (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-200/90 dark:border-slate-800 p-6 shadow-sm">
            <div className="flex items-center gap-2.5 mb-5 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="w-8 h-8 rounded-xl bg-[#5B8267]/10 text-[#5B8267] flex items-center justify-center">
                <MessageSquarePlus className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  Gửi báo cáo / Góp ý mới
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Phản hồi trực tiếp tới đội ngũ Curator và Kỹ thuật
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Category */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Phân loại sự cố
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: "subtitle", label: "Lỗi phụ đề", icon: FileQuestion },
                    { id: "audio", label: "Lỗi âm thanh", icon: Headphones },
                    { id: "video", label: "Lỗi video", icon: Video },
                    { id: "feature", label: "Góp ý mới", icon: Sparkles },
                  ].map((cat) => {
                    const Icon = cat.icon;
                    const isSelected = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id as IssueReport["category"])}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                          isSelected
                            ? "bg-[#5B8267] text-white border-[#5B8267] shadow-xs"
                            : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Title */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Tiêu đề tóm tắt <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Phụ đề câu thoại bị lệch, âm thanh rè..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
                />
              </div>

              {/* Video Title (Optional) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Tên video (tùy chọn)
                  </label>
                  <input
                    type="text"
                    placeholder="Tên video hoặc link..."
                    value={videoTitle}
                    onChange={(e) => setVideoTitle(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Thời điểm (mm:ss)
                  </label>
                  <input
                    type="text"
                    placeholder="Ví dụ: 02:15"
                    value={timestamp}
                    onChange={(e) => setTimestamp(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
                  />
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Mô tả chi tiết <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Mô tả cụ thể vấn đề bạn gặp phải hoặc cách tái hiện..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#5B8267] hover:bg-[#4a6b54] text-white text-xs font-bold shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Gửi phản hồi cho Rakushu</span>
              </button>
            </form>
          </div>
        </div>

        {/* 3. Right Column: Lịch sử báo cáo sự cố (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-3 bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-200/90 dark:border-slate-800 p-3.5">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Lịch sử phản hồi ({filteredIssues.length})
              </span>
            </div>
            <div className="flex items-center gap-1.5">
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
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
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

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl border border-slate-700 animate-in fade-in slide-in-from-bottom-2 duration-200 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
