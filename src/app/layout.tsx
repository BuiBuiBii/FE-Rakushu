import type { Metadata } from "next";
import { Hanken_Grotesk } from "next/font/google";
import { Sidebar } from "@/components/sidebar/sidebar";
import "./globals.css";

const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-hanken",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Học qua video | 楽習 Rakushu - Japanese Immersion",
  description: "Nền tảng thụ đắc tiếng Nhật qua video tương tác thông minh, Furigana và SRS",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body
        className={`${hanken.variable} antialiased bg-[#f8fafc] text-[#2d3436] min-h-screen selection:bg-primary-100 selection:text-primary-800`}
      >
        <div className="flex min-h-screen">
          {/* Main App Sidebar */}
          <Sidebar />

          {/* Main Content Area */}
          <main className="flex-1 min-w-0 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 overflow-x-hidden">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
