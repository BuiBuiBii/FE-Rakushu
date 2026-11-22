import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk } from "next/font/google";
import { AppShell } from "@/components/layout/app-shell";
import "./globals.css";

const hanken = Hanken_Grotesk({
  subsets: ["latin", "vietnamese"],
  variable: "--font-hanken",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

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
    <html lang="vi" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const storedTheme = localStorage.getItem('rakushu_theme');
                const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                if (storedTheme === 'dark' || (!storedTheme && prefersDark)) {
                  document.documentElement.classList.add('dark');
                  document.documentElement.classList.remove('light');
                } else {
                  document.documentElement.classList.remove('dark');
                  document.documentElement.classList.add('light');
                }
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className={`${hanken.variable} font-sans antialiased bg-[#f8fafc] dark:bg-slate-950 text-[#2d3436] dark:text-slate-100 min-h-screen selection:bg-primary-100 selection:text-primary-800 transition-colors duration-200`}
      >
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
