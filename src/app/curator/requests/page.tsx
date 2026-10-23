import { redirect } from "next/navigation";

export default function CuratorRequestsRedirect() {
  redirect("/curator/videos");
}
