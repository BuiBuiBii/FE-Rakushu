"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";

export function Header() {
  const pathname = usePathname();
  const isAuthPage = pathname?.startsWith("/login") || pathname?.startsWith("/register");

  if (isAuthPage) {
    return null;
  }

  return (
    <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-2xl font-bold bg-gradient-to-r from-rose-500 to-orange-400 bg-clip-text text-transparent">
              楽習 Rakushu
            </span>
            <span className="text-xs bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded-full border border-rose-500/30">
              Immersion
            </span>
          </Link>
        </div>

        <nav className="flex items-center gap-6 text-sm font-medium text-slate-300">
          <Link href="/" className="hover:text-rose-400 transition-colors">
            Trang chủ
          </Link>
          <Link href="/upload" className="hover:text-rose-400 transition-colors">
            Tải lên video
          </Link>
          <Link href="/srs/flashcards" className="hover:text-rose-400 transition-colors">
            Ôn tập SRS
          </Link>
          <Link href="/curator/oov-queue" className="hover:text-rose-400 transition-colors">
            Duyệt từ lóng
          </Link>
          <Link
            href="/login"
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors"
          >
            Đăng nhập
          </Link>
        </nav>
      </div>
    </header>
  );
}
