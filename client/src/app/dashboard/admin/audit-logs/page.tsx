import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import AdminDashboardShell from "@/components/dashboard/admin-dashboard-shell";
import AdminAuditLogManagementClient from "@/components/dashboard/admin/admin-audit-log-management-client";

export const instant = false;

export default async function AdminAuditLogsPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/login");
  }

  const user = session.user as typeof session.user & {
    role?: string;
  };

  if (user.role !== "admin") {
    redirect("/dashboard");
  }

  return (
    <AdminDashboardShell>
      <AdminAuditLogManagementClient />
    </AdminDashboardShell>
  );
}
