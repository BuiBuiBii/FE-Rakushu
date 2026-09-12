import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { MainWrapper } from "@/components/layout/MainWrapper";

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
    <html lang="vi" className="light">
      <body className="antialiased bg-slate-950 text-slate-100 flex flex-col min-h-screen">
        <Header />
        <MainWrapper>{children}</MainWrapper>
      </body>
    </html>
  );
}
