"use client";

import React from "react";
import { usePathname } from "next/navigation";

export function AdminMainShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isFullWidthPage =
    pathname === "/admin" || pathname.startsWith("/admin/processing-logs");

  return (
    <div
      className={
        isFullWidthPage
          ? "w-full px-4 sm:px-6 lg:px-8 py-6"
          : "max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6"
      }
    >
      {children}
    </div>
  );
}
