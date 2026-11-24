import React from "react";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminMainShell } from "@/components/admin/admin-main-shell";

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
      <main className="admin-portal flex-1 min-w-0 h-screen overflow-y-auto">
        <AdminMainShell>{children}</AdminMainShell>
      </main>
    </div>
  );
}

