import { redirect } from "next/navigation";

export default function VideoRedirectPage({ params }: { params: { id: string } }) {
  // Điều hướng người dùng tới trang phát video bài giảng chính thức (/watch/[videoId])
  redirect(`/watch/${params.id}`);
}
