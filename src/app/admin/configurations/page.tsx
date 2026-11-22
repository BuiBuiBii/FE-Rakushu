import { redirect } from "next/navigation";

export default function AdminConfigurationsRedirect() {
  redirect("/admin/system");
}
