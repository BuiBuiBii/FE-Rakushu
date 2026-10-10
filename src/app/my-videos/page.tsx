"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Search,
  Filter,
  Layers,
  Sparkles,
  Video,
  CheckCircle2,
  Clock,
  XCircle,
  Loader2,
  AlertTriangle,
  RotateCw,
} from "lucide-react";
import { VideoStatusCard } from "@/components/video-management/video-status-card";
import { ImportVideoModal } from "@/components/video/import-video-modal";
import {
  MOCK_IMPORTED_VIDEOS,
  calculateVideoManagementStats,
} from "@/services/video-management-data";
import {
  ImportedVideo,
  VideoFilterTab,
} from "@/types/video-management";

export default function MyVideosPage() {
  const [videos, setVideos] = useState<ImportedVideo[]>(MOCK_IMPORTED_VIDEOS);
  const [statusFilter, setStatusFilter] = useState<VideoFilterTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  // Compute live stats
  const stats = useMemo(() => calculateVideoManagementStats(videos), [videos]);

  // Unique categories for filter dropdown
  const categories = useMemo(() => {
    const set = new Set(videos.map((v) => v.category));
    return Array.from(set);
  }, [videos]);

  // Filtered videos according to Moderation Flow (Flow 1: Digestion)
  const filteredVideos = useMemo(() => {
    return videos.filter((video) => {
      // 1. Status filter: Đang kiểm tra | Đã duyệt | Bị từ chối
      if (statusFilter !== "all") {
        if (statusFilter === "pending_review" && video.status !== "pending_review") {
          return false;
        }
        if (
          statusFilter === "approved" &&
          video.status !== "approved" &&
          video.status !== "completed"
        ) {
          return false;
        }
        if (statusFilter === "rejected" && video.status !== "rejected") {
          return false;
        }
      }

      // 2. Category filter
      if (categoryFilter !== "all" && video.category !== categoryFilter) {
        return false;
      }
      // 3. Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = video.title.toLowerCase().includes(query);
        const matchesJp = video.japaneseTitle?.toLowerCase().includes(query);
        const matchesDesc = video.description?.toLowerCase().includes(query);
        const matchesReq = video.requestId?.toLowerCase().includes(query);
        if (!matchesTitle && !matchesJp && !matchesDesc && !matchesReq) {
          return false;
        }
      }
      return true;
    });
  }, [videos, statusFilter, categoryFilter, searchQuery]);

  // Handler: Cancel processing or pending review
  const handleCancel = (id: string) => {
    setVideos((prev) =>
      prev.map((v) =>
        v.id === id
          ? {
            ...v,
            status: "canceled",
            cancelReason: "Người dùng đã chủ động hủy yêu cầu.",
          }
          : v
      )
    );
  };

  // Handler: Retry rejected video
  const handleRetry = (id: string) => {
    setVideos((prev) =>
      prev.map((v) =>
        v.id === id
          ? {
            ...v,
            status: "pending_review",
            rejectReason: undefined,
            curatorFeedback: undefined,
            processingStage: "Đã gửi lại yêu cầu: Đang chờ Curator thẩm định lại",
            importedAt: "Vừa xong",
          }
          : v
      )
    );
  };

  // Handler: Delete video
  const handleDelete = (id: string) => {
    if (confirm("Bạn có chắc chắn muốn xóa video này khỏi danh sách?")) {
      setVideos((prev) => prev.filter((v) => v.id !== id));
    }
  };

  // Handler: Import submit -> tạo mới yêu cầu gửi đến Curator (Mục 2 Flow 1)
  const handleImportSubmit = (data: {
    type: "url" | "upload";
    value: string;
    file?: File;
    files?: File[];
    category?: string;
    description?: string;
  }) => {
    const thumbnails = [
      "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1536098561742-ca998e48cbcc?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800&auto=format&fit=crop&q=80",
    ];

    const filesToImport =
      data.files && data.files.length > 0
        ? data.files
        : data.file
          ? [data.file]
          : [];

    if (filesToImport.length > 0) {
      const newVideos: ImportedVideo[] = filesToImport.map((f, idx) => {
        const randomReqNumber = `REQ-2026-${Math.floor(1000 + Math.random() * 9000)}-${idx + 1}`;
        const cleanName = f.name.replace(/\.[^/.]+$/, "");
        return {
          id: `imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          requestId: randomReqNumber,
          title: cleanName || f.name,
          japaneseTitle: "新規インポート動画・キュレーター審査中",
          sourceType: "upload",
          fileName: f.name,
          thumbnail: thumbnails[idx % thumbnails.length],
          category: data.category || "🎙 Podcast (Đàm thoại tự nhiên & Phỏng vấn)",
          description: data.description,
          status: "pending_review",
          processingStage: "Yêu cầu vừa gửi: Đang chờ Curator kiểm tra tính hợp lệ & bản quyền (Flow 1)",
          importedAt: "Vừa xong",
        };
      });

      setVideos((prev) => [...newVideos, ...prev]);
    } else {
      const randomReqNumber = `REQ-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      const newVideo: ImportedVideo = {
        id: `imp-${Date.now()}`,
        requestId: randomReqNumber,
        title:
          data.type === "url"
            ? "Video tiếng Nhật mới nhập từ URL"
            : "Video mới tải lên",
        japaneseTitle: "新規インポート動画・キュレーター審査中",
        sourceUrl: data.type === "url" ? data.value : undefined,
        sourceType: data.type,
        fileName: data.type === "upload" ? data.value : undefined,
        thumbnail: thumbnails[0],
        category: data.category || "🎙 Podcast (Đàm thoại tự nhiên & Phỏng vấn)",
        description: data.description,
        status: "pending_review",
        processingStage: "Yêu cầu vừa gửi: Đang chờ Curator kiểm tra tính hợp lệ & bản quyền (Flow 1)",
        importedAt: "Vừa xong",
      };

      setVideos((prev) => [newVideo, ...prev]);
    }
  };

  return (
    <div className="space-y-6 pb-20 pt-2 animate-in fade-in duration-300">
      {/* 1. Header Navigation & Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          {/* Breadcrumb back to Video Library */}
          <Link
            href="/video_library"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#5B8267] transition-colors group"
          >
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
            <span>Quay lại Thư viện video</span>
          </Link>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Danh sách Video đã nhập
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Theo dõi tiến trình tải lên, nhận diện phụ đề và phân tích từ vựng cho video cá nhân.
          </p>
        </div>

        {/* Right CTA: Import video button */}
        <button
          type="button"
          onClick={() => setIsImportModalOpen(true)}
          className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs sm:text-sm font-bold shadow-md shadow-[#5B8267]/25 inline-flex items-center gap-2 active:scale-98 transition-all shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Nhập video mới</span>
        </button>
      </div>

      {/* 2. Search Bar & Filter Controls */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm video đã nhập theo tiêu đề, ghi chú hoặc nội dung..."
              className="w-full pl-10 pr-4 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 focus:border-[#5B8267] transition-all"
            />
          </div>

          {/* Category Dropdown */}
          <div className="flex items-center gap-2 shrink-0">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3.5 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#5B8267]/20 cursor-pointer"
            >
              <option value="all">Tất cả thể loại</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Status Pill Tabs */}
        <div className="flex items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800 overflow-x-auto no-scrollbar">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
            Trạng thái:
          </span>
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 ${statusFilter === "all"
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-2xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900"
              }`}
          >
            Tất cả ({stats.total})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("pending_review")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 inline-flex items-center gap-1.5 cursor-pointer ${statusFilter === "pending_review"
                ? "bg-[#E8A33D] text-white shadow-2xs shadow-[#E8A33D]/25"
                : "bg-amber-50 dark:bg-amber-950/30 text-[#9A5C05] dark:text-[#E8A33D] border border-amber-200/80 dark:border-amber-900/30 hover:bg-amber-100"
              }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Đang kiểm tra ({stats.pendingReview})</span>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("approved")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 inline-flex items-center gap-1.5 cursor-pointer ${statusFilter === "approved"
                ? "bg-[#5B8267] text-white shadow-2xs shadow-[#5B8267]/25"
                : "bg-emerald-50 dark:bg-emerald-950/30 text-[#5B8267] dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-900/30 hover:bg-emerald-100"
              }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Đã duyệt ({stats.approved})</span>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("rejected")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 inline-flex items-center gap-1.5 cursor-pointer ${statusFilter === "rejected"
                ? "bg-rose-600 text-white shadow-2xs shadow-rose-600/25"
                : "bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 border border-rose-200/80 dark:border-rose-900/30 hover:bg-rose-100"
              }`}
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Bị từ chối ({stats.rejected})</span>
          </button>
        </div>
      </div>

      {/* 4. List of Imported Videos */}
      {filteredVideos.length > 0 ? (
        <div className="space-y-4">
          {filteredVideos.map((video) => (
            <VideoStatusCard
              key={video.id}
              video={video}
              onCancel={handleCancel}
              onRetry={handleRetry}
              onDelete={handleDelete}
            />
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 text-[#5B8267] flex items-center justify-center mx-auto shadow-inner">
            <Video className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Không tìm thấy video nào
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {searchQuery || statusFilter !== "all" || categoryFilter !== "all"
                ? "Không có video nào khớp với bộ lọc hiện tại. Thử chọn lại trạng thái hoặc tìm kiếm từ khóa khác."
                : "Bạn chưa nhập video bài học nào. Hãy dán link YouTube hoặc tải file video từ máy để bắt đầu phân tích AI."}
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            {(searchQuery || statusFilter !== "all" || categoryFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("all");
                  setCategoryFilter("all");
                }}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Đặt lại bộ lọc
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsImportModalOpen(true)}
              className="px-5 py-2 rounded-xl bg-[#5B8267] hover:bg-[#4d6f57] text-white text-xs font-bold shadow-xs active:scale-98 transition-all"
            >
              + Nhập video ngay
            </button>
          </div>
        </div>
      )}

      {/* 5. Import Video Modal */}
      <ImportVideoModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onSubmit={handleImportSubmit}
      />
    </div>
  );
}
