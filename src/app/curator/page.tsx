import { redirect } from "next/navigation";

export default function CuratorRootPage() {
  redirect("/curator/oov-queue");
}
