import React from "react";
import { CuratorHeader } from "@/components/curator/curator-header";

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
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0b1118] text-[#2D3436] dark:text-slate-100 transition-colors">
      {/* Curator Top Navigation */}
      <CuratorHeader />

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {children}
      </main>
    </div>
  );
}
