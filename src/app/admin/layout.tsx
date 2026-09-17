import React from "react";
import { AdminSidebar } from "@/components/admin/admin-sidebar";

export const metadata = {
  title: "Quản trị hệ thống - Rakushu",
  description: "Trang quản trị hệ thống Rakushu Immersion Platform",
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen overflow-hidden bg-[#f8fafc] dark:bg-[#0b1118]">
      {/* Dedicated Admin Sidebar */}
      <AdminSidebar />

      {/* Main Admin Content View */}
      <main className="flex-1 min-w-0 h-screen overflow-y-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </div>
      </main>
    </div>
  );
}

