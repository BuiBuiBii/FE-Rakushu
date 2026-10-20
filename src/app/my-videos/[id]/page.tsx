import { redirect } from "next/navigation";

export default async function VideoDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/my-videos/${id}/edit`);
}
