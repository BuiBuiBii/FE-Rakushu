import React from "react";
import { CuratorSidebar } from "@/components/curator/curator-sidebar";

export const metadata = {
  title: "Linguistic Curator Portal - Rakushu",
  description: "Phân hệ kiểm định ngôn ngữ và từ vựng tiếng Nhật thông minh Rakushu",
};

export default function CuratorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen overflow-hidden bg-[#F8FAFC] dark:bg-[#0b1118] text-[#2D3436] dark:text-slate-100 transition-colors">
      {/* Dedicated Curator Sidebar (Thay thế hoàn toàn learner sidebar) */}
      <CuratorSidebar />

      {/* Main Curator Content View */}
      <main className="flex-1 min-w-0 h-screen overflow-y-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </div>
      </main>
    </div>
  );
}
