"use client";

import React from "react";
import {
  Laptop,
  Handshake,
  Building2,
  Coffee,
  Film,
  Landmark,
  HeartPulse,
  Sparkles,
  Compass,
  Folder,
  BookOpen,
} from "lucide-react";

export interface CategoryBadgeStyle {
  badgeBg: string;
  textClass: string;
  borderClass: string;
  bgClass: string;
  hex: string;
}

/**
 * Trả về style màu sắc và viền đồng bộ cho từng thể loại video
 */
export function getCategoryBadgeStyle(categoryKey?: string): CategoryBadgeStyle {
  const key = (categoryKey || "").toLowerCase().trim();

  // 1. IT & Phát triển phần mềm / Công nghệ / Learning & Development
  if (
    key === "it-software" ||
    key.includes("it &") ||
    key.includes("phần mềm") ||
    key.includes("software") ||
    key.includes("công nghệ") ||
    key.includes("tech") ||
    key.includes("learning") ||
    key.includes("học tập")
  ) {
    return {
      hex: "#6366F1",
      bgClass: "bg-[#6366F1]",
      badgeBg: "bg-indigo-50 dark:bg-indigo-950/60",
      textClass: "text-[#6366F1] dark:text-indigo-400",
      borderClass: "border-indigo-200/80 dark:border-indigo-800/80",
    };
  }

  // 2. Họp hành & Đàm phán
  if (
    key === "business-meeting" ||
    key.includes("họp hành") ||
    key.includes("đàm phán") ||
    key.includes("meeting") ||
    key.includes("negotiation")
  ) {
    return {
      hex: "#10B981",
      bgClass: "bg-[#10B981]",
      badgeBg: "bg-emerald-50 dark:bg-emerald-950/60",
      textClass: "text-[#10B981] dark:text-emerald-400",
      borderClass: "border-emerald-200/80 dark:border-emerald-800/80",
    };
  }

  // 3. Giao tiếp công sở (Business) / Kinh doanh & Tài chính
  if (
    key === "office-communication" ||
    key.includes("giao tiếp công sở") ||
    key.includes("công sở") ||
    key.includes("business & finance") ||
    key.includes("kinh doanh") ||
    key.includes("tài chính") ||
    key.includes("corporate") ||
    key.includes("office")
  ) {
    return {
      hex: "#F59E0B",
      bgClass: "bg-[#F59E0B]",
      badgeBg: "bg-amber-50 dark:bg-amber-950/60",
      textClass: "text-[#F59E0B] dark:text-amber-400",
      borderClass: "border-amber-200/80 dark:border-amber-800/80",
    };
  }

  // 4. Đời sống & Sinh hoạt Nhật Bản / Du lịch & Khám phá
  if (
    key === "daily-life" ||
    key.includes("đời sống") ||
    key.includes("sinh hoạt") ||
    key.includes("daily life") ||
    key.includes("travel") ||
    key.includes("du lịch")
  ) {
    return {
      hex: "#8B5CF6",
      bgClass: "bg-[#8B5CF6]",
      badgeBg: "bg-purple-50 dark:bg-purple-950/60",
      textClass: "text-[#8B5CF6] dark:text-purple-400",
      borderClass: "border-purple-200/80 dark:border-purple-800/80",
    };
  }

  // 5. Giải trí & Truyền thông / Anime
  if (
    key.includes("entertainment") ||
    key.includes("giải trí") ||
    key.includes("anime") ||
    key.includes("media")
  ) {
    return {
      hex: "#E11D48",
      bgClass: "bg-[#E11D48]",
      badgeBg: "bg-rose-50 dark:bg-rose-950/60",
      textClass: "text-[#E11D48] dark:text-rose-400",
      borderClass: "border-rose-200/80 dark:border-rose-800/80",
    };
  }

  // 6. Văn hóa & Xã hội
  if (
    key.includes("culture") ||
    key.includes("văn hóa") ||
    key.includes("society") ||
    key.includes("xã hội")
  ) {
    return {
      hex: "#E8A33D",
      bgClass: "bg-[#E8A33D]",
      badgeBg: "bg-amber-50 dark:bg-amber-950/60",
      textClass: "text-[#E8A33D] dark:text-amber-400",
      borderClass: "border-amber-200/80 dark:border-amber-800/80",
    };
  }

  // 7. Sức khỏe & Đời sống
  if (key.includes("health") || key.includes("sức khỏe") || key.includes("wellness")) {
    return {
      hex: "#0D9488",
      bgClass: "bg-[#0D9488]",
      badgeBg: "bg-teal-50 dark:bg-teal-950/60",
      textClass: "text-[#0D9488] dark:text-teal-400",
      borderClass: "border-teal-200/80 dark:border-teal-800/80",
    };
  }

  // 8. Khoa học & Tự nhiên
  if (key.includes("science") || key.includes("khoa học") || key.includes("nature")) {
    return {
      hex: "#0284C7",
      bgClass: "bg-[#0284C7]",
      badgeBg: "bg-sky-50 dark:bg-sky-950/60",
      textClass: "text-[#0284C7] dark:text-sky-400",
      borderClass: "border-sky-200/80 dark:border-sky-800/80",
    };
  }

  // Default Fallback
  return {
    hex: "#5B8267",
    bgClass: "bg-[#5B8267]",
    badgeBg: "bg-emerald-50 dark:bg-emerald-950/60",
    textClass: "text-[#5B8267] dark:text-emerald-400",
    borderClass: "border-emerald-200/80 dark:border-emerald-800/80",
  };
}

/**
 * Render Icon Lucide vector đồng bộ tuyệt đối giữa ngoài Dashboard và bên trong trang Thể loại
 */
export function renderCategoryIcon(
  categoryKey?: string,
  className = "w-3.5 h-3.5"
): React.ReactNode {
  const key = (categoryKey || "").toLowerCase().trim();

  // 1. IT & Phát triển phần mềm / Công nghệ
  if (
    key === "it-software" ||
    key.includes("it &") ||
    key.includes("phần mềm") ||
    key.includes("software") ||
    key.includes("công nghệ") ||
    key.includes("tech")
  ) {
    return <Laptop className={`${className} text-[#6366F1] dark:text-indigo-400`} />;
  }

  // 2. Họp hành & Đàm phán
  if (
    key === "business-meeting" ||
    key.includes("họp hành") ||
    key.includes("đàm phán") ||
    key.includes("meeting") ||
    key.includes("negotiation")
  ) {
    return <Handshake className={`${className} text-[#10B981] dark:text-emerald-400`} />;
  }

  // 3. Giao tiếp công sở (Business) / Kinh doanh & Tài chính
  if (
    key === "office-communication" ||
    key.includes("giao tiếp công sở") ||
    key.includes("công sở") ||
    key.includes("business & finance") ||
    key.includes("kinh doanh") ||
    key.includes("tài chính") ||
    key.includes("corporate") ||
    key.includes("office")
  ) {
    return <Building2 className={`${className} text-[#F59E0B] dark:text-amber-400`} />;
  }

  // 4. Đời sống & Sinh hoạt Nhật Bản / Du lịch
  if (
    key === "daily-life" ||
    key.includes("đời sống") ||
    key.includes("sinh hoạt") ||
    key.includes("daily life") ||
    key.includes("travel") ||
    key.includes("du lịch")
  ) {
    return <Coffee className={`${className} text-[#8B5CF6] dark:text-purple-400`} />;
  }

  // 5. Học tập & Phát triển (Learning & Development)
  if (key.includes("learning") || key.includes("học tập")) {
    return <BookOpen className={`${className} text-[#6366F1] dark:text-indigo-400`} />;
  }

  // 6. Giải trí & Truyền thông / Anime
  if (
    key.includes("entertainment") ||
    key.includes("giải trí") ||
    key.includes("anime") ||
    key.includes("media")
  ) {
    return <Film className={`${className} text-[#E11D48] dark:text-rose-400`} />;
  }

  // 7. Văn hóa & Xã hội
  if (
    key.includes("culture") ||
    key.includes("văn hóa") ||
    key.includes("society") ||
    key.includes("xã hội")
  ) {
    return <Landmark className={`${className} text-[#E8A33D] dark:text-amber-400`} />;
  }

  // 8. Sức khỏe & Đời sống
  if (key.includes("health") || key.includes("sức khỏe") || key.includes("wellness")) {
    return <HeartPulse className={`${className} text-[#0D9488] dark:text-teal-400`} />;
  }

  // 9. Khoa học & Tự nhiên
  if (key.includes("science") || key.includes("khoa học") || key.includes("nature")) {
    return <Sparkles className={`${className} text-[#0284C7] dark:text-sky-400`} />;
  }

  // Default Icon
  return <Compass className={`${className} text-[#5B8267] dark:text-emerald-400`} />;
}
