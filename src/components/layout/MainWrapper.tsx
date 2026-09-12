"use client";

import { usePathname } from "next/navigation";

export function MainWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthPage = pathname?.startsWith("/login") || pathname?.startsWith("/register");

  if (isAuthPage) {
    return <main className="flex-1 w-full min-h-screen flex flex-col">{children}</main>;
  }

  return <main className="flex-1 max-w-7xl w-full mx-auto p-4">{children}</main>;
}
