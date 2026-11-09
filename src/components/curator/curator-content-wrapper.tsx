"use client";

import React from "react";
import { usePathname } from "next/navigation";

export function CuratorContentWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isUploadPage = pathname.startsWith("/curator/videos/upload");

  if (isUploadPage) {
    return (
      <main className="flex-1 min-w-0 h-screen overflow-hidden p-0">
        {children}
      </main>
    );
  }

  return (
    <main className="flex-1 min-w-0 h-screen overflow-y-auto">
      <div className="w-full px-4 sm:px-6 lg:px-8 py-6">
        {children}
      </div>
    </main>
  );
}

