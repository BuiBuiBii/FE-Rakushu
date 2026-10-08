"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CuratorLayout } from "@/components/layout/curator-layout";
import { ChevronDown, ChevronRight, FileVideo, Clock, CheckCircle2, AlertCircle } from "lucide-react";

// Mock Data for Requests (1 Request -> N Videos)
const mockRequests = [
  {
    id: "REQ-001",
    user: "nva@example.com",
    tier: "Pro",
    status: "Pending",
    date: "2026-10-09",
    videos: [
      { id: "vid_01", title: "Bản tin NHK 1", duration: "05:20", status: "Pending" },
      { id: "vid_02", title: "Bản tin NHK 2", duration: "04:15", status: "Approved" },
    ]
  },
  {
    id: "REQ-002",
    user: "tranb@example.com",
    tier: "Free",
    status: "Completed",
    date: "2026-10-08",
    videos: [
      { id: "vid_03", title: "Vlog du lịch Kyoto", duration: "10:05", status: "Approved" },
    ]
  }
];

export default function RequestListPage() {
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});

  const toggleRow = (id: string) => {
    setExpandedRows(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <CuratorLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Quản lý Yêu cầu (Requests)</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Danh sách các đợt nộp video từ học viên chờ kiểm duyệt.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#151f28] shadow-sm overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-[#0e161e] border-b border-slate-200/80 dark:border-slate-800/80 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="p-4 w-10"></th>
                <th className="p-4 font-medium">Mã Request</th>
                <th className="p-4 font-medium">Người nộp</th>
                <th className="p-4 font-medium">Gói cước</th>
                <th className="p-4 font-medium">Tiến độ</th>
                <th className="p-4 font-medium">Trạng thái</th>
                <th className="p-4 font-medium">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
              {mockRequests.map((req) => {
                const isExpanded = expandedRows[req.id];
                const approvedCount = req.videos.filter(v => v.status === "Approved").length;
                
                return (
                  <React.Fragment key={req.id}>
                    <tr className="hover:bg-slate-50/50 dark:hover:bg-[#1a2632]/50 transition-colors">
                      <td className="p-4">
                        <button onClick={() => toggleRow(req.id)} className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700">
                          {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                        </button>
                      </td>
                      <td className="p-4 font-medium text-slate-900 dark:text-slate-100">{req.id}</td>
                      <td className="p-4 text-slate-600 dark:text-slate-300">{req.user}</td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded text-[11px] font-medium ${req.tier === 'Pro' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}>
                          {req.tier}
                        </span>
                      </td>
                      <td className="p-4 text-slate-600 dark:text-slate-300">
                        {approvedCount} / {req.videos.length} Video
                      </td>
                      <td className="p-4">
                         <span className={`px-2 py-1 rounded-full text-[11px] font-medium ${req.status === 'Completed' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'}`}>
                          {req.status}
                        </span>
                      </td>
                      <td className="p-4">
                        <Link href={`/curator/requests/${req.id}`} className="text-[#5B8267] hover:underline text-sm font-medium">
                          Xử lý Hồ sơ
                        </Link>
                      </td>
                    </tr>
                    
                    {/* Expandable row for videos */}
                    {isExpanded && (
                      <tr className="bg-slate-50/50 dark:bg-[#0e161e]/30">
                        <td colSpan={7} className="p-0">
                          <div className="px-14 py-4 border-l-4 border-[#5B8267]">
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">Danh sách Video trong Request</h4>
                            <div className="space-y-2">
                              {req.videos.map((vid) => (
                                <div key={vid.id} className="flex items-center justify-between bg-white dark:bg-[#151f28] p-3 rounded-lg border border-slate-200/80 dark:border-slate-800/80">
                                  <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                                      <FileVideo className="w-4 h-4 text-slate-400" />
                                    </div>
                                    <div>
                                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{vid.title}</p>
                                      <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {vid.duration}</span>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-4">
                                    {vid.status === 'Approved' ? (
                                      <span className="flex items-center gap-1 text-xs text-green-600 dark:text-green-400"><CheckCircle2 className="w-3.5 h-3.5" /> Đã duyệt</span>
                                    ) : (
                                      <span className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400"><AlertCircle className="w-3.5 h-3.5" /> Chờ duyệt</span>
                                    )}
                                    <Link href={`/curator/videos/${vid.id}`} className="px-3 py-1.5 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded text-xs font-medium hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors">
                                      Bắt đầu duyệt
                                    </Link>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </CuratorLayout>
  );
}
