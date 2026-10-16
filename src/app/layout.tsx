import type { Metadata } from "next";
import { Hanken_Grotesk } from "next/font/google";
import { AppShell } from "@/components/layout/app-shell";
import "./globals.css";

const hanken = Hanken_Grotesk({
  subsets: ["latin", "vietnamese"],
  variable: "--font-hanken",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Học qua video | 楽習 Rakushu - Japanese Immersion",
  description: "Nền tảng thụ đắc tiếng Nhật qua video tương tác thông minh, Furigana và SRS",
  icons: {
    icon: "/logo-light.svg",
    shortcut: "/logo-light.svg",
    apple: "/logo-light.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className="light" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={`${hanken.variable} font-sans antialiased bg-[#f8fafc] text-[#2d3436] min-h-screen selection:bg-primary-100 selection:text-primary-800`}
      >
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
