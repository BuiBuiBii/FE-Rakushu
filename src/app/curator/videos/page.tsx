"use client";
// src/app/curator/videos/page.tsx
import React, { useState, useEffect } from "react";
import Link from "next/link";

// Simple mock data for KPI cards – replace with real API later
const kpis = [
  { label: "Tổng video", value: 128, bg: "bg-[#5B8267]/10" },
  { label: "Chờ duyệt", value: 34, bg: "bg-[#5B8267]/10" },
  { label: "Cần chỉnh timestamp", value: 12, bg: "bg-[#5B8267]/10" },
  { label: "Đã duyệt", value: 78, bg: "bg-[#5B8267]/10" },
];

// Mock video data – in real app this would come from an API
interface Video {
  id: string;
  title: string;
  category: string;
  proficiency: string;
  status: "pending" | "approved" | "rejected";
  thumbnailUrl: string;
  duration: string; // formatted "mm:ss"
}

const mockVideos: Video[] = [
  {
    id: "v1",
    title: "Anime Episode 1 – こんにちは",
    category: "Anime",
    proficiency: "N5",
    status: "pending",
    thumbnailUrl: "/placeholder.png",
    duration: "12:34",
  },
  {
    id: "v2",
    title: "NHK News 2023-09-01 – 経済ニュース",
    category: "News",
    proficiency: "N2",
    status: "approved",
    thumbnailUrl: "/placeholder.png",
    duration: "05:20",
  },
  {
    id: "v3",
    title: "Vlog: Tokyo Street – 今日は東京",
    category: "Vlog",
    proficiency: "N4",
    status: "rejected",
    thumbnailUrl: "/placeholder.png",
    duration: "08:45",
  },
  {
    id: "v4",
    title: "Drama Clip – 恋愛ドラマ",
    category: "Drama",
    proficiency: "N3",
    status: "pending",
    thumbnailUrl: "/placeholder.png",
    duration: "10:15",
  },
  {
    id: "v5",
    title: "Lecture: Business Japanese – ビジネス日本語",
    category: "Lecture",
    proficiency: "N1",
    status: "pending",
    thumbnailUrl: "/placeholder.png",
    duration: "45:00",
  },
  {
    id: "v6",
    title: "Anime Episode 2 – ありがとう",
    category: "Anime",
    proficiency: "N5",
    status: "approved",
    thumbnailUrl: "/placeholder.png",
    duration: "13:00",
  },
];

// Simple Toast component
function Toast({ message, show }: { message: string; show: boolean }) {
  if (!show) return null;
  return (
    <div className="fixed bottom-4 right-4 bg-[#5B8267]/90 text-white px-4 py-2 rounded shadow-md animate-bounce">
      {message}
    </div>
  );
}

export default function CuratorVideosPage() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [toastMsg, setToastMsg] = useState("");
  const [showToast, setShowToast] = useState(false);

  // Simulate async fetch – replace with real fetch logic later
  useEffect(() => {
    const timer = setTimeout(() => {
      setVideos(mockVideos);
      setLoading(false);
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  // Select or deselect all videos
  const toggleSelectAll = () => {
    if (videos.length > 0 && selectedIds.length === videos.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(videos.map((v) => v.id));
    }
  };

  const batchApprove = () => {
    setVideos((prev) =>
      prev.map((v) => (selectedIds.includes(v.id) ? { ...v, status: "approved" } : v))
    );
    setToastMsg(`Đã duyệt ${selectedIds.length} video`);
    setShowToast(true);
    setSelectedIds([]);
    setTimeout(() => setShowToast(false), 3000);
  };

  const statusBadge = (status: Video["status"]) => {
    const map: Record<Video["status"], { bg: string; text: string }> = {
      pending: { bg: "bg-yellow-100 text-yellow-800", text: "Pending" },
      approved: { bg: "bg-green-100 text-green-800", text: "Approved" },
      rejected: { bg: "bg-red-100 text-red-800", text: "Rejected" },
    };
    const { bg, text } = map[status];
    return (
      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${bg}`}> {text} </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className={`rounded-lg border border-slate-200 dark:border-slate-800 p-4 ${kpi.bg}`}
          >
            <h3 className="text-sm font-medium text-slate-600 dark:text-slate-300">{kpi.label}</h3>
            <p className="mt-2 text-2xl font-bold text-slate-800 dark:text-white">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-3 bg-white dark:bg-[#0e161e] rounded-lg shadow-sm border border-slate-200 dark:border-slate-800/80">
        <input
          type="text"
          placeholder="Tìm video…"
          className="flex-1 max-w-xs rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0e161e] px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]"
        />
        <select className="w-[150px] rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0e161e] px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]">
          <option value="all">Tất cả</option>
          <option value="anime">Anime</option>
          <option value="news">Tin tức</option>
          <option value="vlog">Vlog</option>
        </select>
        <select className="w-[150px] rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0e161e] px-2 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#5B8267]">
          <option value="all">Tất cả</option>
          <option value="N5">N5</option>
          <option value="N4">N4</option>
          <option value="N3">N3</option>
          <option value="N2">N2</option>
          <option value="N1">N1</option>
        </select>
        <button type="button" className="ml-auto rounded-md border border-[#5B8267] px-3 py-1.5 text-sm font-medium text-[#5B8267] hover:bg-[#5B8267]/10">
          Áp dụng
        </button>
      </div>

      {/* Batch actions */}
      {selectedIds.length > 0 && (
        <button
          onClick={batchApprove}
          className="rounded-md bg-[#5B8267] text-white px-4 py-2 hover:bg-[#5B8267]/90"
        >
          Duyệt hàng loạt ({selectedIds.length})
        </button>
      )}

      {/* Video Data Table */}
      {loading ? (
        // Skeleton loading – 3 rows placeholder
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex items-center p-3 border border-slate-200 dark:border-slate-800 rounded animate-pulse">
              <div className="w-4 h-4 bg-slate-300 dark:bg-slate-700 rounded mr-2" />
              <div className="w-12 h-8 bg-slate-300 dark:bg-slate-700 rounded mr-4" />
              <div className="flex-1 space-y-1">
                <div className="h-4 bg-slate-300 dark:bg-slate-700 rounded w-3/4" />
                <div className="h-3 bg-slate-300 dark:bg-slate-700 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : videos.length === 0 ? (
        // Empty state
        <div className="p-4 text-center text-slate-500 dark:text-slate-400">
          <span className="inline-block bg-amber-100 text-amber-800 px-2 py-1 rounded">
            Không có video nào trong danh sách – hãy tải lên hoặc chờ duyệt.
          </span>
        </div>
      ) : (
        // Table of videos
        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
          <table className="min-w-full text-sm text-left text-slate-600 dark:text-slate-300">
            <thead className="bg-slate-100 dark:bg-slate-800">
              <tr>
                <th className="px-2 py-2"><input type="checkbox" onChange={toggleSelectAll} checked={videos.length > 0 && selectedIds.length === videos.length} /></th>
                <th className="px-4 py-2">Thumbnail</th>
                <th className="px-4 py-2">Tiêu đề</th>
                <th className="px-4 py-2">Thể loại</th>
                <th className="px-4 py-2">Trình độ</th>
                <th className="px-4 py-2">Thời lượng</th>
                <th className="px-4 py-2">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {videos.map((video) => (
                <tr key={video.id} className="border-t border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700">
                  <td className="px-2 py-2 text-center">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(video.id)}
                      onChange={() => toggleSelect(video.id)}
                    />
                  </td>
                  <td className="px-4 py-2"><img src={video.thumbnailUrl} alt="thumb" className="w-20 h-auto rounded" /></td>
                  <td className="px-4 py-2 font-medium text-slate-800 dark:text-white">
                    <Link
                      href={`/curator/videos/${video.id}`}
                      className="hover:text-[#5B8267] transition-colors hover:underline"
                    >
                      {video.title}
                    </Link>
                  </td>
                  <td className="px-4 py-2">{video.category}</td>
                  <td className="px-4 py-2">{video.proficiency}</td>
                  <td className="px-4 py-2">{video.duration}</td>
                  <td className="px-4 py-2">{statusBadge(video.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Toast */}
      <Toast message={toastMsg} show={showToast} />
    </div>
  );
}
