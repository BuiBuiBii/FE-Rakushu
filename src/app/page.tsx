import type { Metadata } from "next";
import { LandingPageClient } from "@/components/landing/landing-page-client";

export const metadata: Metadata = {
  title: "Rakushu — Nền tảng học tiếng Nhật qua video phụ đề tương tác",
  description:
    "Học tiếng Nhật tự nhiên qua từng thước phim với phụ đề tách cụm thông minh, phiên âm tức thì, trợ lý AI giải thích ngữ cảnh, luyện nói nhại giọng và ôn tập thông minh.",
};

export default function HomePage() {
  return <LandingPageClient />;
}
