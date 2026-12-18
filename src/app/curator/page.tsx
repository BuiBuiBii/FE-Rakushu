import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Video & Phụ đề (Curator) | Rakushu",
  description:
    "Quản lý, kiểm định và xử lý nội dung video, phụ đề và đơn vị học tập trên Rakushu.",
};

export default function CuratorPage() {
  redirect("/curator/videos");
}
