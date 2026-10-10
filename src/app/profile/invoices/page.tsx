import { redirect } from "next/navigation";

export default function InvoicesPage() {
  redirect("/profile?tab=subscription");
}
