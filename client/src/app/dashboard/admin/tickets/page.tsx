import { headers } from "next/headers";
import { redirect } from "next/navigation";

import AdminDashboardShell from "@/components/dashboard/admin-dashboard-shell";
import AdminSupportTicketManagementClient from "@/components/dashboard/admin/admin-support-ticket-management-client";
import { auth } from "@/lib/auth";

export const instant = false;

export default async function AdminSupportTicketsPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  if (session.user.role !== "admin") {
    redirect("/dashboard");
  }

  return (
    <AdminDashboardShell>
      <AdminSupportTicketManagementClient />
    </AdminDashboardShell>
  );
}
