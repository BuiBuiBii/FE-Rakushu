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
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-[#0e161e] text-[#2D3436] dark:text-slate-100 transition-colors">
      {/* Dedicated Curator Sidebar (Fixed spacer 80px trong document flow) */}
      <CuratorSidebar />

      {/* Main Curator Content View - Full Width & Fluid to eliminate blank gutters on wide screens */}
      <main className="curator-portal flex-1 min-w-0 h-screen overflow-y-auto">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </div>
      </main>
    </div>
  );
}
