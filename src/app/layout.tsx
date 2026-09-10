import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rakushu - Nền tảng thụ đắc tiếng Nhật qua video",
  description: "Học tiếng Nhật bằng video tương tác thông minh với AI & SRS Flashcard",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="antialiased bg-slate-950 text-slate-100 flex flex-col min-h-screen">
        <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-2xl font-bold bg-gradient-to-r from-rose-500 to-orange-400 bg-clip-text text-transparent">
                楽習 Rakushu
              </span>
              <span className="text-xs bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded-full border border-rose-500/30">
                Immersion
              </span>
            </div>

            <nav className="flex items-center gap-6 text-sm font-medium text-slate-300">
              <a href="/" className="hover:text-rose-400 transition-colors">Trang chủ</a>
              <a href="/upload" className="hover:text-rose-400 transition-colors">Tải lên video</a>
              <a href="/srs/flashcards" className="hover:text-rose-400 transition-colors">Ôn tập SRS</a>
              <a href="/curator/oov-queue" className="hover:text-rose-400 transition-colors">Duyệt từ lóng</a>
            </nav>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto p-4">
          {children}
        </main>
      </body>
    </html>
  );
}
