"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  Film,
  RotateCcw,
  Plus,
  Eye,
  Filter,
  Inbox,
  X,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type UserRequestStatus = "approved" | "pending" | "rejected";

export interface UserVideoRequestItem {
  id: string;
  requestCode: string;
  createdAt: string;
  videoTitle: string;
  japaneseTitle?: string;
  videoCount: number;
  category: string;
  durationMinutes: number;
  status: UserRequestStatus;
  rejectionReason?: string;
  videoUrl?: string;
}

export const INITIAL_USER_REQUESTS: UserVideoRequestItem[] = [
  {
    id: "req-user-01",
    requestCode: "REQ-2026-0042",
    createdAt: "2026-10-08T10:15:00.000Z",
    videoTitle: "Cuộc gặp gỡ trên chuyến tàu Tokyo (Tokyo Train Encounter)",
    japaneseTitle: "東京の電車での出会い",
    videoCount: 1,
    category: "Anime",
    durationMinutes: 5,
    status: "pending",
  },
  {
    id: "req-user-02",
    requestCode: "REQ-2026-0041",
    createdAt: "2026-10-08T08:45:00.000Z",
    videoTitle: "Tập 1: Công nghệ trí tuệ nhân tạo hỗ trợ nông nghiệp Nhật Bản",
    japaneseTitle: "日本の農業を支えるAI技術",
    videoCount: 3,
    category: "Tin tức",
    durationMinutes: 10,
    status: "pending",
  },
  {
    id: "req-user-03",
    requestCode: "REQ-2026-0040",
    createdAt: "2026-10-08T05:10:00.000Z",
    videoTitle: "Dạo quanh khu chợ Osu Kannon và mua đồ ăn vặt",
    japaneseTitle: "大須観音商店街を食べ歩き",
    videoCount: 1,
    category: "Vlog Đời sống",
    durationMinutes: 6,
    status: "approved",
    videoUrl: "/video_library",
  },
  {
    id: "req-user-04",
    requestCode: "REQ-2026-0038",
    createdAt: "2026-10-07T14:30:00.000Z",
    videoTitle: "Phỏng vấn đường phố Shibuya: Người trẻ Nhật Bản nghĩ gì về công việc",
    japaneseTitle: "渋谷街頭インタビュー：若者の仕事観",
    videoCount: 1,
    category: "Phỏng vấn",
    durationMinutes: 8,
    status: "approved",
    videoUrl: "/video_library",
  },
  {
    id: "req-user-05",
    requestCode: "REQ-2026-0039",
    createdAt: "2026-10-07T23:20:00.000Z",
    videoTitle: "VS Arashi Gameshow Tập 280",
    japaneseTitle: "VS嵐 第280回",
    videoCount: 1,
    category: "Show Truyền hình",
    durationMinutes: 12,
    status: "rejected",
    rejectionReason:
      "Video vi phạm bản quyền thương mại của Fuji TV (Nhật Bản). Hệ thống từ chối nạp để bảo vệ chính sách bản quyền.",
  },
];

interface ProfileRequestTabProps {
  onToast?: (message: string) => void;
}

export function ProfileRequestTab({ onToast }: ProfileRequestTabProps) {
  const [requests, setRequests] = useState<UserVideoRequestItem[]>(INITIAL_USER_REQUESTS);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | UserRequestStatus>("all");

  // Modal State
  const [selectedRequest, setSelectedRequest] = useState<UserVideoRequestItem | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("Anime");
  const [newMinutes, setNewMinutes] = useState(5);
  const [newUrl, setNewUrl] = useState("");

  // Filtering
  const filteredRequests = useMemo(() => {
    return requests.filter((req) => {
      if (statusFilter !== "all" && req.status !== statusFilter) return false;
      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase().trim();
        const matchCode = req.requestCode.toLowerCase().includes(q);
        const matchTitle = req.videoTitle.toLowerCase().includes(q);
        const matchCat = req.category.toLowerCase().includes(q);
        return matchCode || matchTitle || matchCat;
      }
      return true;
    });
  }, [requests, statusFilter, searchQuery]);

  const hasActiveFilters = statusFilter !== "all" || searchQuery.trim() !== "";

  const resetFilters = () => {
    setStatusFilter("all");
    setSearchQuery("");
  };

  // Submit new request
  const handleCreateRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      onToast?.("Vui lòng nhập tên video!");
      return;
    }
    const newReq: UserVideoRequestItem = {
      id: `req-user-${Date.now()}`,
      requestCode: `REQ-2026-00${requests.length + 43}`,
      createdAt: new Date().toISOString(),
      videoTitle: newTitle.trim(),
      videoCount: 1,
      category: newCategory,
      durationMinutes: newMinutes,
      status: "pending",
      videoUrl: newUrl.trim() || undefined,
    };

    setRequests([newReq, ...requests]);
    setIsCreateModalOpen(false);
    setNewTitle("");
    setNewUrl("");
    onToast?.("Đã gửi yêu cầu nạp video thành công! Vui lòng chờ kiểm định.");
  };

  return (
    <div className="w-full space-y-5 text-slate-800 dark:text-slate-100">
      {/* ── Top Header (Không có badge "5 bài học") ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Danh sách Yêu cầu Video
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Theo dõi tiến độ duyệt và nạp video cá nhân của bạn vào thư viện học tập Rakushu
          </p>
        </div>

        {/* Action Button: Gửi yêu cầu mới */}
        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B8267] hover:bg-[#4d7057] text-white text-xs sm:text-sm font-bold shadow-md shadow-[#5B8267]/25 transition-all active:scale-98 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Gửi yêu cầu video mới</span>
        </button>
      </div>

      {/* ── Search & Filter Controls (Chỉ lọc Trạng thái: Đã duyệt / Chờ kiểm định / Bị từ chối) ── */}
      <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200/90 dark:border-slate-800/80 p-3.5 sm:p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 justify-between">
          {/* Search bar */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm theo mã REQ, tên video, thể loại..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-lg focus:outline-none focus:border-[#5B8267] dark:focus:border-[#5B8267] text-slate-900 dark:text-white transition-colors"
            />
          </div>

          {/* Quick Filters */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-[#0e161e] border border-slate-200 dark:border-slate-700/80 rounded-lg px-2.5 py-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-xs text-slate-500 dark:text-slate-400">Trạng thái:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as "all" | UserRequestStatus)}
                className="bg-transparent text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="all">Tất cả</option>
                <option value="pending">Chờ kiểm định</option>
                <option value="approved">Đã duyệt</option>
                <option value="rejected">Bị từ chối</option>
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Đặt lại bộ lọc"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Đặt lại</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Table View: Đã bỏ cột Bản quyền, Thời lượng chỉ hiển thị số phút (bỏ giây và MB) ── */}
      <div className="bg-white dark:bg-[#151f28] rounded-xl border border-slate-200/90 dark:border-slate-800/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50/80 dark:bg-[#0e161e]/80 border-b border-slate-200/90 dark:border-slate-800/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 whitespace-nowrap">
              <tr>
                <th className="py-3.5 pl-5 pr-3">Mã yêu cầu</th>
                <th className="py-3.5 px-3">Tên video</th>
                <th className="py-3.5 px-3">Thời lượng</th>
                <th className="py-3.5 px-3">Trạng thái</th>
                <th className="py-3.5 pl-3 pr-5 text-right">Thao tác</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-sans">
              {filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800/80 flex items-center justify-center text-slate-400">
                        <Inbox className="w-6 h-6" />
                      </div>
                      <p className="font-medium text-slate-700 dark:text-slate-300 text-sm">
                        Không tìm thấy yêu cầu video nào phù hợp
                      </p>
                      <p className="text-xs text-slate-400 max-w-sm">
                        Thử điều chỉnh lại từ khóa tìm kiếm hoặc chọn bộ lọc trạng thái khác.
                      </p>
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 rounded-lg bg-[#5B8267] text-white hover:bg-[#4a6b54] transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Đặt lại bộ lọc</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredRequests.map((req) => (
                  <tr
                    key={req.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-[#1a2632]/50 transition-colors group"
                  >
                    {/* 1. Mã Yêu Cầu */}
                    <td className="py-3.5 pl-5 pr-3 align-middle whitespace-nowrap">
                      <div className="flex flex-col">
                        <span className="font-mono font-bold text-xs text-slate-900 dark:text-white">
                          {req.requestCode}
                        </span>
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                          {new Date(req.createdAt).toLocaleDateString("vi-VN", {
                            hour: "2-digit",
                            minute: "2-digit",
                            day: "2-digit",
                            month: "2-digit",
                          })}
                        </span>
                      </div>
                    </td>

                    {/* 2. Tên Video (Badge video + Thể loại + Tên video) */}
                    <td className="py-3.5 px-3 align-middle">
                      <div className="max-w-md space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap",
                              req.videoCount > 1
                                ? "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-400/30"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                            )}
                          >
                            <Film className="w-3 h-3 shrink-0" />
                            {req.videoCount === 1 ? "1 Video" : `${req.videoCount} Videos`}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                            {req.category}
                          </span>
                        </div>

                        <p className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-slate-100 line-clamp-1">
                          {req.videoTitle}
                        </p>
                      </div>
                    </td>

                    {/* 3. Thời lượng (Chỉ hiển thị số phút - Không có giây và dung lượng MB) */}
                    <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                      <span className="font-semibold text-xs text-slate-800 dark:text-slate-200 font-mono">
                        {req.durationMinutes} phút
                      </span>
                    </td>

                    {/* 4. Trạng thái (Chỉ 3 trạng thái: "Đã duyệt", "Chờ kiểm định", "Bị từ chối") */}
                    <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                      {req.status === "pending" && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-400/30">
                          <Clock className="w-3 h-3" />
                          Chờ kiểm định
                        </span>
                      )}
                      {req.status === "approved" && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#5B8267]/15 text-[#5B8267] dark:text-[#7ba989] border border-[#5B8267]/30">
                          <CheckCircle2 className="w-3 h-3" />
                          Đã duyệt
                        </span>
                      )}
                      {req.status === "rejected" && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-400/30">
                          <XCircle className="w-3 h-3" />
                          Bị từ chối
                        </span>
                      )}
                    </td>

                    {/* 5. Thao tác */}
                    <td className="py-3.5 pl-3 pr-5 align-middle text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedRequest(req)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-slate-500" />
                        <span>Chi tiết</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Modal Chi tiết Yêu cầu ── */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <span className="text-[11px] font-mono font-bold text-[#5B8267]">
                  {selectedRequest.requestCode}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Chi tiết Yêu cầu Video
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <span className="text-slate-400 block mb-0.5">Tên video:</span>
                <p className="font-bold text-sm text-slate-800 dark:text-slate-100">
                  {selectedRequest.videoTitle}
                </p>
                {selectedRequest.japaneseTitle && (
                  <p className="text-slate-500 font-medium">{selectedRequest.japaneseTitle}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-[#0e161e] border border-slate-100 dark:border-slate-800">
                <div>
                  <span className="text-slate-400 block">Thể loại:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {selectedRequest.category}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Thời lượng:</span>
                  <span className="font-semibold font-mono text-slate-700 dark:text-slate-300">
                    {selectedRequest.durationMinutes} phút
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Trạng thái:</span>
                  <span className="font-semibold">
                    {selectedRequest.status === "approved"
                      ? "Đã duyệt"
                      : selectedRequest.status === "pending"
                      ? "Chờ kiểm định"
                      : "Bị từ chối"}
                  </span>
                </div>
              </div>

              {selectedRequest.rejectionReason && (
                <div>
                  <span className="text-rose-500 font-bold block mb-0.5">Lý do từ chối:</span>
                  <p className="text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/30 p-2.5 rounded-lg border border-rose-200 dark:border-rose-900/40">
                    {selectedRequest.rejectionReason}
                  </p>
                </div>
              )}
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
              >
                Đóng
              </button>
              {selectedRequest.status === "approved" && (
                <a
                  href="/video_library"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#5B8267] hover:bg-[#4a6b54] text-white transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Vào học ngay</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Modal Gửi Yêu Cầu Mới ── */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#151f28] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Gửi Đề xuất Video Bài học Mới
              </h3>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRequest} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Tên video đề xuất <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Phỏng vấn nghệ nhân làm kiếm Nhật Bản..."
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] focus:outline-none focus:border-[#5B8267] text-slate-900 dark:text-white font-medium"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Đường dẫn (Link YouTube / Nguồn video)
                </label>
                <input
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] focus:outline-none focus:border-[#5B8267] text-slate-900 dark:text-white font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Thể loại / Chủ đề
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] focus:outline-none focus:border-[#5B8267] text-slate-900 dark:text-white font-medium"
                  >
                    <option value="Anime">Anime</option>
                    <option value="Tin tức">Tin tức</option>
                    <option value="Vlog Đời sống">Vlog Đời sống</option>
                    <option value="Phỏng vấn">Phỏng vấn</option>
                    <option value="Âm nhạc">Âm nhạc</option>
                    <option value="Kinh doanh">Kinh doanh</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Thời lượng ước tính (phút)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={newMinutes}
                    onChange={(e) => setNewMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0e161e] focus:outline-none focus:border-[#5B8267] text-slate-900 dark:text-white font-medium"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#5B8267] hover:bg-[#4d7057] text-white transition-colors cursor-pointer"
                >
                  Gửi đề xuất
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
